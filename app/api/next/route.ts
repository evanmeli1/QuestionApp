import { NextRequest, NextResponse } from 'next/server'
import { getServiceClient } from '@/lib/supabase'
import { readCounts } from '@/lib/counters'
import { rateLimit } from '@/lib/rateLimit'
import { hashIP } from '@/lib/hashIP'
import { getClientIP } from '@/lib/ip'
import { isValidCategory } from '@/lib/validate'
import type { Choice, QuestionWithCounts } from '@/lib/supabase'

export const dynamic = 'force-dynamic'

const VOTER_RE = /^[A-Za-z0-9:_-]{8,80}$/

function pickRandom<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)]
}

/**
 * Next free-play question for a category.
 * Prefers unseen questions; when the unseen pool is empty, recycles the
 * least-recently-seen one (and bumps its last_seen_at). Always returns counts so
 * the % can show immediately on tap, even for recycled questions.
 */
export async function GET(req: NextRequest) {
  const { searchParams } = req.nextUrl
  const category = searchParams.get('category')
  const voterId = searchParams.get('voterId') ?? ''
  const exclude = searchParams.get('exclude')

  if (!isValidCategory(category)) {
    return NextResponse.json({ error: 'Invalid category.' }, { status: 400 })
  }
  if (!VOTER_RE.test(voterId)) {
    return NextResponse.json({ error: 'Invalid voter.' }, { status: 400 })
  }

  const limit = await rateLimit(`next:${hashIP(getClientIP(req))}`, 120, 60)
  if (!limit.allowed) {
    return NextResponse.json(
      { error: 'Too many requests. Slow down.' },
      { status: 429, headers: { 'Retry-After': String(limit.retryAfterSeconds) } }
    )
  }

  const db = getServiceClient()

  const [{ data: pool }, { data: seenRows }] = await Promise.all([
    db.from('category_questions').select('id').eq('category', category),
    db.from('vote_history').select('question_id, choice').eq('voter_id', voterId).eq('source', 'category'),
  ])

  if (!pool || pool.length === 0) {
    return NextResponse.json({ error: 'No questions in this category yet.' }, { status: 404 })
  }

  const seen = new Map<string, Choice>()
  for (const r of seenRows ?? []) seen.set(r.question_id as string, r.choice as Choice)

  let unseen = pool.map((q) => q.id as string).filter((id) => !seen.has(id))
  if (exclude && unseen.length > 1) unseen = unseen.filter((id) => id !== exclude)

  let questionId: string
  let yourChoice: Choice | null = null

  if (unseen.length > 0) {
    questionId = pickRandom(unseen)
  } else {
    // Everything's been seen — recycle the least-recently-seen IN THIS category.
    // Scoping the query to this category's ids (rather than scanning the N oldest
    // rows across all categories) guarantees we find the right one.
    const poolIds = pool.map((q) => q.id as string)
    const { data: recycle } = await db
      .from('vote_history')
      .select('question_id, choice')
      .eq('voter_id', voterId)
      .eq('source', 'category')
      .in('question_id', poolIds)
      .order('last_seen_at', { ascending: true })
      .limit(2)

    // Prefer not to immediately repeat the one just shown.
    const oldest = recycle?.find((r) => r.question_id !== exclude) ?? recycle?.[0]

    if (!oldest) {
      questionId = pickRandom(poolIds)
    } else {
      questionId = oldest.question_id as string
      yourChoice = oldest.choice as Choice
      await db
        .from('vote_history')
        .update({ last_seen_at: new Date().toISOString() })
        .eq('voter_id', voterId)
        .eq('source', 'category')
        .eq('question_id', questionId)
    }
  }

  const { data: q } = await db
    .from('category_questions')
    .select('id, option_a, option_b, category')
    .eq('id', questionId)
    .single()

  if (!q) {
    return NextResponse.json({ error: 'Question not found.' }, { status: 404 })
  }

  const counts = await readCounts('category', questionId)
  const payload: QuestionWithCounts = {
    id: q.id,
    option_a: q.option_a,
    option_b: q.option_b,
    category: q.category,
    source: 'category',
    counts,
    yourChoice,
  }
  return NextResponse.json(payload)
}
