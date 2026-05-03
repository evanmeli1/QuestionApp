import { getServiceClient } from '@/lib/supabase'
import QuestionCard from '@/components/QuestionCard'
import CountdownTimer from '@/components/CountdownTimer'

export const dynamic = 'force-dynamic'

async function getActiveQuestion() {
  const db = getServiceClient()
  const { data } = await db
    .from('questions')
    .select('*')
    .eq('status', 'active')
    .single()
  return data
}

async function getActiveBonusQuestion() {
  const db = getServiceClient()
  const now = new Date().toISOString()
  const { data } = await db
    .from('questions')
    .select('*')
    .eq('status', 'bonus')
    .lte('active_at', now)
    .gt('expires_at', now)
    .order('active_at', { ascending: true })
    .limit(1)
    .maybeSingle()
  return data
}

async function getVoteCounts(questionId: string) {
  const db = getServiceClient()
  const { data } = await db.from('votes').select('choice').eq('question_id', questionId)
  const counts = { a: 0, b: 0, c: 0, d: 0, total: 0 }
  for (const v of data ?? []) {
    counts.total++
    if (v.choice === 'a') counts.a++
    else if (v.choice === 'b') counts.b++
    else if (v.choice === 'c') counts.c++
    else if (v.choice === 'd') counts.d++
  }
  return counts
}

export default async function HomePage() {
  const [question, bonusQuestion] = await Promise.all([
    getActiveQuestion(),
    getActiveBonusQuestion(),
  ])

  if (!question) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] text-center gap-4">
        <h1 className="text-4xl font-extrabold text-stone-900 dark:text-amber-50">Coming soon.</h1>
        <p className="text-stone-400 text-lg">The first question drops soon. Check back tomorrow.</p>
        <Link href="/archive" className="text-amber-600 dark:text-amber-400 hover:text-amber-700 dark:hover:text-amber-300 transition-colors text-sm">
          Browse the archive
        </Link>
      </div>
    )
  }

  const [initialCounts, bonusCounts] = await Promise.all([
    getVoteCounts(question.id),
    bonusQuestion ? getVoteCounts(bonusQuestion.id) : Promise.resolve(null),
  ])

  return (
    <div className="flex flex-col items-center gap-8 w-full">
      <CountdownTimer />
      <QuestionCard
        question={question}
        initialCounts={initialCounts}
        bonusQuestion={bonusQuestion ?? null}
        bonusInitialCounts={bonusCounts}
        showSponsorLink={!question.is_sponsored}
      />
    </div>
  )
}
