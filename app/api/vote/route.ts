import { NextRequest, NextResponse } from 'next/server'
import { getServiceClient } from '@/lib/supabase'
import { getRedis, voteKey } from '@/lib/redis'
import { hashIP } from '@/lib/hashIP'
import { rateLimit } from '@/lib/rateLimit'
import { isValidUUID, isValidChoice, assertContentTypeJson } from '@/lib/validate'

function getClientIP(req: NextRequest): string {
  // req.ip is populated by Vercel's edge from the actual TCP connection — cannot be spoofed.
  // Fall back to x-real-ip (also set by Vercel/nginx), then x-forwarded-for as last resort.
  return (
    req.ip ||
    req.headers.get('x-real-ip') ||
    req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    '0.0.0.0'
  )
}

export async function POST(req: NextRequest) {
  // Reject non-JSON requests (blocks simple form-based CSRF)
  if (!assertContentTypeJson(req.headers.get('content-type'))) {
    return NextResponse.json({ error: 'Invalid content type.' }, { status: 415 })
  }

  let body: unknown
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON.' }, { status: 400 })
  }

  if (typeof body !== 'object' || body === null) {
    return NextResponse.json({ error: 'Invalid request.' }, { status: 400 })
  }

  const { questionId, choice } = body as Record<string, unknown>

  if (!isValidUUID(questionId)) {
    return NextResponse.json({ error: 'Invalid request.' }, { status: 400 })
  }

  if (!isValidChoice(choice)) {
    return NextResponse.json({ error: 'Invalid choice.' }, { status: 400 })
  }

  const ip = getClientIP(req)
  const ipHash = hashIP(ip)

  // Global per-IP rate limit: 5 votes per minute across all questions (burst protection)
  const globalLimit = await rateLimit(`vote:global:${ipHash}`, 5, 60)
  if (!globalLimit.allowed) {
    return NextResponse.json(
      { error: 'Too many requests. Slow down.' },
      {
        status: 429,
        headers: { 'Retry-After': String(globalLimit.retryAfterSeconds) },
      }
    )
  }

  const redis = getRedis()
  const key = voteKey(ipHash, questionId)

  // Atomic SET NX EX — set only if key doesn't exist.
  // This eliminates the check-then-set race condition. Returns "OK" if set, null if already exists.
  const wasSet = await redis.set(key, '1', { nx: true, ex: 60 * 60 * 48 })
  if (wasSet === null) {
    return NextResponse.json({ error: 'You already voted on this question.' }, { status: 409 })
  }

  try {
    const db = getServiceClient()

    // Verify question is active — prevents voting on archived/pending questions
    const { data: question, error: questionError } = await db
      .from('questions')
      .select('id, status')
      .eq('id', questionId)
      .maybeSingle()

    if (questionError || !question) {
      await redis.del(key) // Roll back the Redis key since vote is invalid
      return NextResponse.json({ error: 'Question not found.' }, { status: 404 })
    }

    if (question.status !== 'active' && question.status !== 'bonus') {
      await redis.del(key) // Roll back
      return NextResponse.json({ error: 'This question is no longer accepting votes.' }, { status: 410 })
    }

    const { error: insertError } = await db.from('votes').insert({
      question_id: questionId,
      choice,
      ip_hash: ipHash,
    })

    if (insertError) {
      if (insertError.code === '23505') {
        // DB-level duplicate (Redis key already expired or desync) — do NOT roll back Redis
        return NextResponse.json({ error: 'You already voted on this question.' }, { status: 409 })
      }
      await redis.del(key) // Roll back Redis on unexpected DB error
      throw insertError
    }

    // Fetch counts without exposing ip_hash — only select `choice`
    const { data: voteCounts, error: countError } = await db
      .from('votes')
      .select('choice')
      .eq('question_id', questionId)

    if (countError) {
      console.error('Vote count error:', countError)
      return NextResponse.json({ error: 'Server error.' }, { status: 500 })
    }

    const counts = { a: 0, b: 0, c: 0, d: 0, total: 0 }
    for (const v of voteCounts ?? []) {
      counts.total++
      if (v.choice === 'a') counts.a++
      else if (v.choice === 'b') counts.b++
      else if (v.choice === 'c') counts.c++
      else if (v.choice === 'd') counts.d++
    }

    return NextResponse.json({ success: true, counts })
  } catch (err) {
    console.error('Vote error:', err)
    return NextResponse.json({ error: 'Server error.' }, { status: 500 })
  }
}
