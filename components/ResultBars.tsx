'use client'

import { motion } from 'framer-motion'
import { VoteCounts } from '@/lib/supabase'

type OptionKey = 'a' | 'b' | 'c' | 'd'

const STYLE: Record<OptionKey, { bg: string; text: string; shape: string }> = {
  a: { bg: 'bg-amber-400',  text: 'text-stone-900', shape: '▲' },
  b: { bg: 'bg-orange-500', text: 'text-white',     shape: '◆' },
  c: { bg: 'bg-rose-500',   text: 'text-white',     shape: '●' },
  d: { bg: 'bg-yellow-400', text: 'text-stone-900', shape: '■' },
}

type Props = {
  options: Array<{ key: OptionKey; text: string }>
  counts: VoteCounts
  userChoice: OptionKey | null
}

export default function ResultBars({ options, counts, userChoice }: Props) {
  const maxVotes = Math.max(...options.map(o => counts[o.key]))
  const gridClass = options.length === 2
    ? 'grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4'
    : 'grid grid-cols-2 gap-3 sm:gap-4'

  return (
    <div className="w-full max-w-2xl space-y-4">
      <div className={gridClass}>
        {options.map(({ key, text }, i) => {
          const votes = counts[key]
          const pct = counts.total === 0
            ? Math.round(100 / options.length)
            : Math.round((votes / counts.total) * 100)
          const s = STYLE[key]
          const isWinner = votes === maxVotes && maxVotes > 0
          const isMyPick = userChoice === key
          const spanFull = options.length === 3 && i === 2

          return (
            <motion.div
              key={key}
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: isWinner || counts.total === 0 ? 1 : 0.55, scale: 1 }}
              transition={{ duration: 0.4, delay: i * 0.07 }}
              className={[
                'relative rounded-2xl p-5 sm:p-6 flex flex-col justify-between',
                'min-h-[100px] sm:min-h-[120px]',
                s.bg, s.text,
                isWinner ? 'shadow-lg' : 'shadow-sm',
                spanFull ? 'col-span-2' : '',
              ].join(' ')}
            >
              <div className="flex items-start justify-between gap-2">
                <span className="text-xl leading-none select-none">{s.shape}</span>
                {isMyPick && !isWinner && (
                  <span className="text-xs font-bold bg-black/20 px-2 py-0.5 rounded-full shrink-0">
                    your pick
                  </span>
                )}
                {isWinner && !isMyPick && counts.total > 0 && (
                  <span className="text-base leading-none">🏆</span>
                )}
                {isWinner && isMyPick && counts.total > 0 && (
                  <span className="text-xs font-bold bg-black/20 px-2 py-0.5 rounded-full shrink-0">
                    your pick 🏆
                  </span>
                )}
              </div>
              <div className="mt-3 space-y-0.5">
                <p className="text-sm font-semibold leading-snug opacity-90">{text}</p>
                <p className="text-2xl sm:text-3xl font-black tabular-nums leading-none">{pct}%</p>
              </div>
            </motion.div>
          )
        })}
      </div>

      <p className="text-center text-sm text-stone-400 dark:text-stone-500">
        {counts.total.toLocaleString()} {counts.total === 1 ? 'person' : 'people'} voted
      </p>
    </div>
  )
}
