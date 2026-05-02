import { getServiceClient } from '@/lib/supabase'
import ArchiveGrid from '@/components/ArchiveGrid'

export const dynamic = 'force-dynamic'

export const metadata = {
  title: 'Archive — DailyPolly',
  description: 'Browse all past DailyPolly questions and see how people voted.',
}

async function getArchivedQuestions() {
  const db = getServiceClient()

  const { data: questions } = await db
    .from('questions')
    .select('*')
    .in('status', ['archived', 'active'])
    .order('goes_live_at', { ascending: false, nullsFirst: false })

  if (!questions || questions.length === 0) return []

  const { data: votes } = await db
    .from('votes')
    .select('question_id, choice')
    .in('question_id', questions.map((q) => q.id))

  const countMap: Record<string, { a: number; b: number; c: number; d: number; total: number }> = {}
  for (const v of votes ?? []) {
    if (!countMap[v.question_id]) countMap[v.question_id] = { a: 0, b: 0, c: 0, d: 0, total: 0 }
    countMap[v.question_id].total++
    if (v.choice === 'a') countMap[v.question_id].a++
    else if (v.choice === 'b') countMap[v.question_id].b++
    else if (v.choice === 'c') countMap[v.question_id].c++
    else if (v.choice === 'd') countMap[v.question_id].d++
  }

  return questions.map((q) => ({
    ...q,
    counts: countMap[q.id] ?? { a: 0, b: 0, c: 0, d: 0, total: 0 },
  }))
}

export default async function ArchivePage() {
  const questions = await getArchivedQuestions()

  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <h1 className="text-3xl font-extrabold text-stone-900 dark:text-amber-50">Archive</h1>
        <p className="text-stone-500">Every question that ever ran on DailyPolly.</p>
      </div>
      <ArchiveGrid questions={questions} />
    </div>
  )
}
