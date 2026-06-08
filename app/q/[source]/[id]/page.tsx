import Link from 'next/link'
import { notFound } from 'next/navigation'
import { getServiceClient } from '@/lib/supabase'
import { readCounts } from '@/lib/counters'
import { isValidSource, isValidUUID } from '@/lib/validate'
import WyrCard from '@/components/WyrCard'
import type { Source, QuestionWithCounts } from '@/lib/supabase'

export const dynamic = 'force-dynamic'

const TABLE: Record<Source, string> = { daily: 'daily_questions', category: 'category_questions' }

async function fetchQuestion(source: string, id: string) {
  if (!isValidSource(source) || !isValidUUID(id)) return null
  const db = getServiceClient()
  const { data } = await db
    .from(TABLE[source])
    .select('id, option_a, option_b, category')
    .eq('id', id)
    .maybeSingle()
  return data ? { ...data, source: source as Source } : null
}

export async function generateMetadata({ params }: { params: { source: string; id: string } }) {
  const q = await fetchQuestion(params.source, params.id)
  if (!q) return { title: 'Would You Rather' }
  const phrase = `${q.option_a} or ${q.option_b}?`
  return {
    title: `${phrase} — Would You Rather`,
    description: `Tap a side and see what % of the crowd agrees: ${phrase}`,
    openGraph: { title: phrase, description: 'Tap a side. See what % of the crowd agrees.' },
    twitter: { card: 'summary_large_image', title: phrase },
  }
}

export default async function QuestionPage({ params }: { params: { source: string; id: string } }) {
  const q = await fetchQuestion(params.source, params.id)
  if (!q) notFound()

  const counts = await readCounts(q.source, q.id)
  const question: QuestionWithCounts = {
    id: q.id,
    option_a: q.option_a,
    option_b: q.option_b,
    category: q.category,
    source: q.source,
    counts,
    yourChoice: null,
  }

  return (
    <div className="flex flex-col items-center gap-6 w-full">
      <span className="bg-ink text-paper text-xs font-display font-extrabold uppercase tracking-widest px-3 py-1 rounded-full">
        Would you rather
      </span>
      <WyrCard question={question} />
      <Link href="/" className="text-sm font-bold text-ink/50 hover:text-ink transition-colors">
        Play the daily set →
      </Link>
    </div>
  )
}
