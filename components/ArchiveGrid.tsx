import Link from 'next/link'
import { Question, VoteCounts } from '@/lib/supabase'

function formatDate(dateStr: string | null): string | null {
  if (!dateStr) return null
  const d = new Date(dateStr)
  if (isNaN(d.getTime())) return null
  const now = new Date()
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: d.getFullYear() !== now.getFullYear() ? 'numeric' : undefined,
  })
}

type ArchivedQuestion = Question & { counts: VoteCounts }
type OptionKey = 'a' | 'b' | 'c' | 'd'

const OPTION_COLORS: Record<OptionKey, string> = {
  a: 'bg-amber-400',
  b: 'bg-orange-500',
  c: 'bg-rose-500',
  d: 'bg-yellow-400',
}

type Props = {
  questions: ArchivedQuestion[]
}

export default function ArchiveGrid({ questions }: Props) {
  if (questions.length === 0) {
    return <p className="text-stone-400 text-center py-20">No questions yet.</p>
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {questions.map((q) => {
        const opts: Array<{ key: OptionKey; text: string }> = [
          { key: 'a', text: q.option_a },
          { key: 'b', text: q.option_b },
        ]
        if (q.option_c) opts.push({ key: 'c', text: q.option_c })
        if (q.option_d) opts.push({ key: 'd', text: q.option_d })

        return (
          <Link
            key={q.id}
            href={`/archive/${q.id}`}
            className="group bg-[#fef3d8]/80 dark:bg-amber-950/40 backdrop-blur-sm hover:bg-[#fdecc0]/90 dark:hover:bg-amber-900/30 border border-orange-100 dark:border-amber-800/25 rounded-2xl p-5 space-y-4 transition-all duration-200 hover:border-amber-200 dark:hover:border-amber-700/40 hover:shadow-md hover:shadow-amber-100 dark:hover:shadow-none"
          >
            <div className="flex items-center justify-between gap-2">
              {q.category && (
                <span className="text-xs font-semibold uppercase tracking-widest text-amber-600 dark:text-amber-400">
                  {q.category}
                </span>
              )}
              {q.is_sponsored && (
                <span className="text-xs text-stone-400 dark:text-stone-500 shrink-0">
                  {q.sponsor_name ? `by ${q.sponsor_name}` : 'Sponsored'}
                </span>
              )}
            </div>
            <p className="font-semibold text-stone-700 dark:text-stone-200 leading-snug group-hover:text-stone-900 dark:group-hover:text-amber-50 transition-colors line-clamp-3">
              {q.text}
            </p>

            <div className="space-y-2">
              {opts.map(({ key, text }) => {
                const pct = q.counts.total === 0
                  ? Math.round(100 / opts.length)
                  : Math.round((q.counts[key] / q.counts.total) * 100)
                return (
                  <div key={key} className="space-y-1">
                    <div className="flex justify-between text-xs text-stone-500 dark:text-stone-400">
                      <span className="truncate pr-2">{text}</span>
                      <span className="font-bold text-stone-700 dark:text-stone-200 shrink-0">{pct}%</span>
                    </div>
                    <div className="h-2 bg-orange-100 dark:bg-black/30 rounded-full overflow-hidden">
                      <div className={`h-full ${OPTION_COLORS[key]} rounded-full`} style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                )
              })}
            </div>

            <div className="flex items-center justify-between gap-2">
              <p className="text-xs text-stone-400 dark:text-stone-600">{q.counts.total.toLocaleString()} votes</p>
              {formatDate(q.goes_live_at ?? q.active_at ?? q.created_at) && (
                <p className="text-xs text-stone-300 dark:text-stone-700">
                  {formatDate(q.goes_live_at ?? q.active_at ?? q.created_at)}
                </p>
              )}
            </div>
          </Link>
        )
      })}
    </div>
  )
}
