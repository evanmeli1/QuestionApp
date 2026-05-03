import { getServiceClient } from '@/lib/supabase'
import ArchiveTabs from '@/components/ArchiveTabs'

export const dynamic = 'force-dynamic'

export const metadata = {
  title: 'Archive — DailyPolly',
  description: 'Browse all past DailyPolly questions and see how people voted.',
}

type VoteCounts = { a: number; b: number; c: number; d: number; total: number }

async function fetchWithCounts(ids: string[]) {
  if (ids.length === 0) return {}
  const db = getServiceClient()
  const { data: votes } = await db
    .from('votes')
    .select('question_id, choice')
    .in('question_id', ids)

  const map: Record<string, VoteCounts> = {}
  for (const v of votes ?? []) {
    if (!map[v.question_id]) map[v.question_id] = { a: 0, b: 0, c: 0, d: 0, total: 0 }
    map[v.question_id].total++
    if (v.choice === 'a') map[v.question_id].a++
    else if (v.choice === 'b') map[v.question_id].b++
    else if (v.choice === 'c') map[v.question_id].c++
    else if (v.choice === 'd') map[v.question_id].d++
  }
  return map
}

async function getDailyQuestions() {
  const db = getServiceClient()
  const { data: questions } = await db
    .from('questions')
    .select('*')
    .in('status', ['archived', 'active'])
    .eq('is_sponsored', false)
    .order('goes_live_at', { ascending: false, nullsFirst: false })

  if (!questions?.length) return []
  const counts = await fetchWithCounts(questions.map((q) => q.id))
  return questions.map((q) => ({ ...q, counts: counts[q.id] ?? { a: 0, b: 0, c: 0, d: 0, total: 0 } }))
}

async function getSponsoredQuestions() {
  const db = getServiceClient()
  const now = new Date().toISOString()

  const [{ data: mainSlot }, { data: bonus }] = await Promise.all([
    db.from('questions').select('*')
      .in('status', ['archived', 'active'])
      .eq('is_sponsored', true)
      .order('goes_live_at', { ascending: false, nullsFirst: false }),
    db.from('questions').select('*')
      .eq('status', 'bonus')
      .lt('expires_at', now)
      .order('expires_at', { ascending: false }),
  ])

  const questions = [...(mainSlot ?? []), ...(bonus ?? [])]
  if (!questions.length) return []
  const counts = await fetchWithCounts(questions.map((q) => q.id))
  return questions.map((q) => ({ ...q, counts: counts[q.id] ?? { a: 0, b: 0, c: 0, d: 0, total: 0 } }))
}

export default async function ArchivePage() {
  const [daily, sponsored] = await Promise.all([getDailyQuestions(), getSponsoredQuestions()])

  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <h1 className="text-3xl font-extrabold text-stone-900 dark:text-amber-50">Archive</h1>
        <p className="text-stone-500">Every question that ever ran on DailyPolly.</p>
      </div>
      <ArchiveTabs daily={daily} sponsored={sponsored} />
    </div>
  )
}
