import { NextRequest, NextResponse } from 'next/server'
import { getServiceClient } from '@/lib/supabase'
import { getRedis } from '@/lib/redis'
import { hashIP } from '@/lib/hashIP'
import { isValidUUID, assertContentTypeJson } from '@/lib/validate'

function getClientIP(req: NextRequest): string {
  return (
    req.ip ||
    req.headers.get('x-real-ip') ||
    req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    '0.0.0.0'
  )
}

function todayPT(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Los_Angeles' }).format(new Date())
}

function secondsUntilMidnightPT(): number {
  const now = new Date()
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Los_Angeles',
    hour: 'numeric', minute: 'numeric', second: 'numeric', hour12: false,
  }).formatToParts(now)
  const get = (t: string) => parseInt(parts.find((p) => p.type === t)?.value ?? '0')
  const elapsed = get('hour') * 3600 + get('minute') * 60 + get('second')
  return Math.max(60, 86400 - elapsed)
}

export async function POST(req: NextRequest) {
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

  const { questionId } = body as Record<string, unknown>
  if (!isValidUUID(questionId)) {
    return NextResponse.json({ error: 'Invalid request.' }, { status: 400 })
  }

  const ip = getClientIP(req)
  const ipHash = hashIP(ip)
  const redis = getRedis()

  // One candidate pick per IP per day — key expires at midnight UTC
  const dailyKey = `cv:voted:${ipHash}:${todayPT()}`
  const ttl = secondsUntilMidnightPT()
  const wasSet = await redis.set(dailyKey, questionId as string, { nx: true, ex: ttl })

  if (wasSet === null) {
    return NextResponse.json({ error: 'You already picked a candidate today.' }, { status: 409 })
  }

  try {
    const db = getServiceClient()

    const { data: question } = await db
      .from('questions')
      .select('id, status')
      .eq('id', questionId)
      .single()

    if (!question || question.status !== 'candidate') {
      await redis.del(dailyKey)
      return NextResponse.json({ error: 'Invalid candidate.' }, { status: 410 })
    }

    const { error: insertError } = await db.from('candidate_votes').insert({
      question_id: questionId,
      ip_hash: ipHash,
    })

    if (insertError) {
      if (insertError.code === '23505') {
        return NextResponse.json({ error: 'You already voted on this candidate.' }, { status: 409 })
      }
      await redis.del(dailyKey)
      throw insertError
    }

    return NextResponse.json({ success: true })
  } catch (err) {
    console.error('Candidate vote error:', err)
    return NextResponse.json({ error: 'Server error.' }, { status: 500 })
  }
}
