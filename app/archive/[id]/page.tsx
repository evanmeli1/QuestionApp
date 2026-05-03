import { cache } from 'react'
import { getServiceClient } from '@/lib/supabase'
import ResultBars from '@/components/ResultBars'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import type { Metadata } from 'next'

export const dynamic = 'force-dynamic'

type Props = { params: { id: string } }

const getData = cache(async function getData(id: string) {
  const db = getServiceClient()

  const { data: question } = await db.from('questions').select('*').eq('id', id).single()
  if (!question || question.status === 'pending') return null

  const { data: votes } = await db.from('votes').select('choice').eq('question_id', id)
  const counts = { a: 0, b: 0, c: 0, d: 0, total: 0 }
  for (const v of votes ?? []) {
    counts.total++
    if (v.choice === 'a') counts.a++
    else if (v.choice === 'b') counts.b++
    else if (v.choice === 'c') counts.c++
    else if (v.choice === 'd') counts.d++
  }

  return { question, counts }
})

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const data = await getData(params.id)
  if (!data) return { title: 'Not Found | DailyPolly' }
  const pctA = data.counts.total === 0 ? 50 : Math.round((data.counts.a / data.counts.total) * 100)
  return {
    title: `${data.question.text} | DailyPolly`,
    description: `${data.question.option_a} ${pctA}% · ${data.counts.total} votes`,
  }
}

export default async function QuestionPage({ params }: Props) {
  const data = await getData(params.id)
  if (!data) notFound()

  const { question, counts } = data

  return (
    <div className="flex flex-col items-center gap-10 max-w-2xl mx-auto">
      <Link href="/archive" className="self-start text-sm text-stone-400 hover:text-amber-600 dark:hover:text-amber-300 transition-colors">
        ← Archive
      </Link>

      <div className="flex items-center gap-2 flex-wrap justify-center">
        {question.is_sponsored && (
          <span className="text-xs font-semibold text-stone-500 dark:text-stone-400 bg-stone-100 dark:bg-white/10 px-3 py-1 rounded-full border border-stone-200 dark:border-white/10">
            {question.sponsor_name ? `Sponsored by ${question.sponsor_name}` : 'Sponsored'}
          </span>
        )}
        {question.category && (
          <span className="text-xs font-semibold uppercase tracking-widest text-amber-700 dark:text-amber-400 bg-amber-100 dark:bg-amber-900/40 px-3 py-1 rounded-full border border-amber-200 dark:border-amber-700/30">
            {question.category}
          </span>
        )}
      </div>

      <h1 className="text-3xl sm:text-4xl font-extrabold text-center leading-tight text-stone-900 dark:text-amber-50">
        {question.text}
      </h1>

      <ResultBars
        options={[
          { key: 'a', text: question.option_a },
          { key: 'b', text: question.option_b },
          ...(question.option_c ? [{ key: 'c' as const, text: question.option_c }] : []),
          ...(question.option_d ? [{ key: 'd' as const, text: question.option_d }] : []),
        ]}
        counts={counts}
        userChoice={null}
      />

      {question.goes_live_at && (
        <p className="text-stone-400 text-sm">
          Ran on {new Date(question.goes_live_at).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}
        </p>
      )}
    </div>
  )
}
