import { NextResponse } from 'next/server'
import { getServiceClient } from '@/lib/supabase'

export const dynamic = 'force-dynamic'

export async function GET() {
  const db = getServiceClient()

  const { data: questions } = await db
    .from('questions')
    .select('*')
    .eq('status', 'candidate')
    .order('created_at', { ascending: true })

  if (!questions || questions.length === 0) {
    return NextResponse.json([])
  }

  const { data: votes } = await db
    .from('candidate_votes')
    .select('question_id')
    .in('question_id', questions.map((q) => q.id))

  const countMap: Record<string, number> = {}
  for (const v of votes ?? []) {
    countMap[v.question_id] = (countMap[v.question_id] ?? 0) + 1
  }

  return NextResponse.json(
    questions.map((q) => ({ ...q, votes: countMap[q.id] ?? 0 }))
  )
}
