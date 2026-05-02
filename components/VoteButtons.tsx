'use client'

import { useState } from 'react'
import { motion } from 'framer-motion'
import { VoteCounts } from '@/lib/supabase'

type OptionKey = 'a' | 'b' | 'c' | 'd'

const STYLE: Record<OptionKey, { bg: string; text: string; shape: string; shadow: string }> = {
  a: { bg: 'bg-amber-400 hover:bg-amber-500',  text: 'text-stone-900', shape: '▲', shadow: 'shadow-amber-300/60' },
  b: { bg: 'bg-orange-500 hover:bg-orange-600', text: 'text-white',     shape: '◆', shadow: 'shadow-orange-400/60' },
  c: { bg: 'bg-rose-500 hover:bg-rose-600',     text: 'text-white',     shape: '●', shadow: 'shadow-rose-400/60'   },
  d: { bg: 'bg-yellow-400 hover:bg-yellow-500', text: 'text-stone-900', shape: '■', shadow: 'shadow-yellow-300/60' },
}

type Props = {
  questionId: string
  options: Array<{ key: OptionKey; text: string }>
  onVoted: (choice: OptionKey, counts: VoteCounts) => void
}

export default function VoteButtons({ questionId, options, onVoted }: Props) {
  const [loading, setLoading] = useState<OptionKey | null>(null)
  const [error, setError] = useState<string | null>(null)

  async function handleVote(choice: OptionKey) {
    setLoading(choice)
    setError(null)
    try {
      const res = await fetch('/api/vote', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ questionId, choice }),
      })
      const data = await res.json()
      if (!res.ok) {
        setError(data.error || 'Something went wrong.')
        setLoading(null)
        return
      }
      onVoted(choice, data.counts)
    } catch {
      setError('Network error. Please try again.')
      setLoading(null)
    }
  }

  const count = options.length
  // 2 options: side-by-side tall cards. 3-4: 2-column grid.
  const gridClass = count === 2
    ? 'grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4'
    : 'grid grid-cols-2 gap-3 sm:gap-4'

  return (
    <div className="w-full max-w-2xl space-y-3">
      {error && <p className="text-rose-500 text-sm text-center">{error}</p>}
      <div className={gridClass}>
        {options.map(({ key, text }, i) => {
          const s = STYLE[key]
          const spanFull = count === 3 && i === 2

          return (
            <motion.button
              key={key}
              whileHover={loading === null ? { scale: 1.02, y: -2 } : {}}
              whileTap={loading === null ? { scale: 0.97 } : {}}
              onClick={() => handleVote(key)}
              disabled={loading !== null}
              className={[
                'relative rounded-2xl p-5 sm:p-7 text-left flex flex-col justify-between',
                'min-h-[110px] sm:min-h-[130px]',
                'shadow-lg hover:shadow-xl transition-all duration-150',
                s.bg, s.text, s.shadow,
                'disabled:opacity-60 disabled:cursor-not-allowed',
                spanFull ? 'col-span-2' : '',
              ].join(' ')}
            >
              <span className="text-xl sm:text-2xl leading-none select-none">{s.shape}</span>
              <p className="text-base sm:text-xl font-bold leading-snug mt-4">
                {loading === key ? (
                  <span className="flex items-center gap-2 opacity-70">
                    <svg className="animate-spin h-4 w-4 shrink-0" viewBox="0 0 24 24" fill="none">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
                    </svg>
                    Voting...
                  </span>
                ) : text}
              </p>
            </motion.button>
          )
        })}
      </div>
    </div>
  )
}
