import { NextRequest, NextResponse } from 'next/server'
import { getServiceClient } from '@/lib/supabase'
import { readCountsBatch } from '@/lib/counters'
import { rateLimit } from '@/lib/rateLimit'
import { hashIP } from '@/lib/hashIP'
import { getClientIP } from '@/lib/ip'
import type { Choice, QuestionWithCounts } from '@/lib/supabase'

export const dynamic = 'force-dynamic'

const VOTER_RE = /^[A-Za-z0-9:_-]{8,80}$/

/** Today's shared daily set with live counts and the viewer's prior choices. */
export async function GET(req: NextRequest) {
  const limit = await rateLimit(`daily:${hashIP(getClientIP(req))}`, 60, 60)
  if (!limit.allowed) {
    return NextResponse.json(
      { error: 'Too many requests. Slow down.' },
      { status: 429, headers: { 'Retry-After': String(limit.retryAfterSeconds) } }
    )
  }

  const voterId = req.nextUrl.searchParams.get('voterId') ?? ''
  const hasVoter = VOTER_RE.test(voterId)

  const db = getServiceClient()
  const today = new Date().toISOString().slice(0, 10)

  // Prefer today's set; fall back to the most recent day available.
  let { data: rows } = await db
    .from('daily_questions')
    .select('id, option_a, option_b, category, day, position')
    .eq('day', today)
    .order('position', { ascending: true })

  if (!rows || rows.length === 0) {
    const { data: latest } = await db
      .from('daily_questions')
      .select('day')
      .order('day', { ascending: false })
      .limit(1)
      .maybeSingle()
    if (latest?.day) {
      const res = await db
        .from('daily_questions')
        .select('id, option_a, option_b, category, day, position')
        .eq('day', latest.day)
        .order('position', { ascending: true })
      rows = res.data
    }
  }

  if (!rows || rows.length === 0) {
    return NextResponse.json({ day: today, questions: [] })
  }

  const ids = rows.map((r) => r.id as string)

  const [countsMap, seenRows] = await Promise.all([
    readCountsBatch('daily', ids),
    hasVoter
      ? db.from('vote_history').select('question_id, choice').eq('voter_id', voterId).eq('source', 'daily').in('question_id', ids)
      : Promise.resolve({ data: [] as { question_id: string; choice: string }[] }),
  ])

  const seen = new Map<string, Choice>()
  for (const r of (seenRows.data ?? []) as { question_id: string; choice: string }[]) {
    seen.set(r.question_id, r.choice as Choice)
  }

  const questions: QuestionWithCounts[] = rows.map((r) => ({
    id: r.id,
    option_a: r.option_a,
    option_b: r.option_b,
    category: r.category,
    source: 'daily',
    counts: countsMap[r.id] ?? { a: 0, b: 0, total: 0 },
    yourChoice: seen.get(r.id) ?? null,
  }))

  return NextResponse.json({ day: rows[0].day, questions })
}
