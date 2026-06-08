import { NextRequest, NextResponse } from 'next/server'
import { getServiceClient } from '@/lib/supabase'
import { getRedis, voteKey } from '@/lib/redis'
import { hashIP } from '@/lib/hashIP'
import { rateLimit } from '@/lib/rateLimit'
import { incrementCount, readCounts, isHotTake } from '@/lib/counters'
import { getClientIP } from '@/lib/ip'
import { isValidUUID, isValidChoice, isValidSource, assertContentTypeJson } from '@/lib/validate'
import type { Choice, Source } from '@/lib/supabase'

const VOTER_RE = /^[A-Za-z0-9:_-]{8,80}$/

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
  const db = getServiceClient()

  // Fast-path dedup: SET NX (90d). Stores the choice so a re-tap reveals the same side.
  const wasSet = await redis.set(key, choice, { nx: true, ex: 60 * 60 * 24 * 90 })

  if (wasSet === null) {
    // Recently voted — reveal current standings without double-counting.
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
    // The DB primary key is the AUTHORITATIVE one-vote guard — independent of the
    // Redis key's TTL, so a vote can never be counted twice even after it expires.
    const { error: insErr } = await db.from('vote_history').insert({
      voter_id: voterId,
      source,
      question_id: questionId,
      choice,
      last_seen_at: new Date().toISOString(),
    })

    if (insErr) {
      if (insErr.code === '23505') {
        // Already recorded in the DB (Redis key had expired) — reveal, don't recount.
        const { data: existing } = await db
          .from('vote_history')
          .select('choice')
          .eq('voter_id', voterId)
          .eq('source', source)
          .eq('question_id', questionId)
          .maybeSingle()
        const prev = (existing?.choice as Choice) ?? (choice as Choice)
        const counts = await readCounts(source as Source, questionId)
        return NextResponse.json({ already: true, choice: prev, counts, hotTake: isHotTake(counts, prev) })
      }
      // Unexpected DB error — roll back the guard so the user can retry.
      await redis.del(key)
      console.error('Vote insert error:', insErr)
      return NextResponse.json({ error: 'Server error.' }, { status: 500 })
    }

    // Genuinely new vote — now count it.
    const counts = await incrementCount(source as Source, questionId, choice as Choice)
    return NextResponse.json({
      already: false,
      choice,
      counts,
      hotTake: isHotTake(counts, choice as Choice),
    })
  } catch (err) {
    // The DB row (if written) still guards against recounting on retry; clearing the
    // Redis key lets the retry through to the 23505 reveal path.
    await redis.del(key)
    console.error('Vote error:', err)
    return NextResponse.json({ error: 'Server error.' }, { status: 500 })
  }
}
