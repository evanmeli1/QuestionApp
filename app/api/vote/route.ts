import { NextRequest, NextResponse } from 'next/server'
import { getServiceClient } from '@/lib/supabase'
import { getRedis, voteKey } from '@/lib/redis'
import { hashIP } from '@/lib/hashIP'
import { rateLimit } from '@/lib/rateLimit'
import { incrementCount, readCounts, isHotTake } from '@/lib/counters'
import { isValidUUID, isValidChoice, isValidSource, assertContentTypeJson } from '@/lib/validate'
import type { Choice, Source } from '@/lib/supabase'

const VOTER_RE = /^[A-Za-z0-9:_-]{8,80}$/

function getClientIP(req: NextRequest): string {
  return (
    req.ip ||
    req.headers.get('x-real-ip') ||
    req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    '0.0.0.0'
  )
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

  const { source, questionId, choice, voterId } = body as Record<string, unknown>

  if (!isValidSource(source) || !isValidUUID(questionId) || !isValidChoice(choice)) {
    return NextResponse.json({ error: 'Invalid request.' }, { status: 400 })
  }
  if (typeof voterId !== 'string' || !VOTER_RE.test(voterId)) {
    return NextResponse.json({ error: 'Invalid voter.' }, { status: 400 })
  }

  // Per-IP anti-abuse: caps how fast one connection can move counters.
  const ipHash = hashIP(getClientIP(req))
  const limit = await rateLimit(`vote:${ipHash}`, 30, 60)
  if (!limit.allowed) {
    return NextResponse.json(
      { error: 'Too many votes. Slow down.' },
      { status: 429, headers: { 'Retry-After': String(limit.retryAfterSeconds) } }
    )
  }

  const redis = getRedis()
  const key = voteKey(voterId, source as Source, questionId)

  // Atomic one-vote guard. Stores the choice so a re-tap can reveal the same side.
  const wasSet = await redis.set(key, choice, { nx: true, ex: 60 * 60 * 24 * 90 })

  if (wasSet === null) {
    // Already voted — reveal current standings without double-counting.
    const prev = (await redis.get<string>(key)) as Choice | null
    const counts = await readCounts(source as Source, questionId)
    return NextResponse.json({
      already: true,
      choice: prev ?? choice,
      counts,
      hotTake: isHotTake(counts, (prev ?? choice) as Choice),
    })
  }

  try {
    const counts = await incrementCount(source as Source, questionId, choice as Choice)

    // Durable record (also the hard one-vote guarantee via the PK).
    const db = getServiceClient()
    await db
      .from('vote_history')
      .upsert(
        { voter_id: voterId, source, question_id: questionId, choice, last_seen_at: new Date().toISOString() },
        { onConflict: 'voter_id,source,question_id', ignoreDuplicates: true }
      )

    return NextResponse.json({
      already: false,
      choice,
      counts,
      hotTake: isHotTake(counts, choice as Choice),
    })
  } catch (err) {
    console.error('Vote error:', err)
    return NextResponse.json({ error: 'Server error.' }, { status: 500 })
  }
}
