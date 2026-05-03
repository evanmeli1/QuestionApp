'use client'

import { useEffect, useState } from 'react'
import { animate } from 'framer-motion'
import { VoteCounts } from '@/lib/supabase'

type OptionKey = 'a' | 'b' | 'c' | 'd'

const COLORS: Record<OptionKey, string> = {
  a: '#fbbf24',
  b: '#f97316',
  c: '#f43f5e',
  d: '#facc15',
}

type Props = {
  options: Array<{ key: OptionKey; text: string }>
  counts: VoteCounts
  userChoice: OptionKey
}

export default function ResultBarsSlim({ options, counts, userChoice }: Props) {
  const [prog, setProg] = useState(0)

  useEffect(() => {
    const controls = animate(0, 1, { duration: 0.6, ease: 'easeOut', onUpdate: setProg })
    return () => controls.stop()
  }, [])

  const total = counts.total || 1

  return (
    <div className="w-full flex flex-col gap-3">
      {options.map(({ key, text }) => {
        const pct = Math.round(((counts[key] ?? 0) / total) * 100)
        const isUser = key === userChoice

        return (
          <div key={key} className="flex items-center gap-3">
            <span
              className="text-sm w-24 shrink-0 truncate font-semibold"
              style={isUser ? { color: COLORS[key] } : undefined}
            >
              <span className={isUser ? '' : 'text-stone-400 dark:text-stone-500'}>
                {text}
              </span>
            </span>
            <div className="flex-1 h-1.5 rounded-full bg-stone-100 dark:bg-white/10 overflow-hidden">
              <div
                className="h-full rounded-full transition-none"
                style={{
                  width: `${pct * prog}%`,
                  backgroundColor: COLORS[key],
                  opacity: isUser ? 1 : 0.5,
                }}
              />
            </div>
            <span className={`text-sm tabular-nums w-9 text-right shrink-0 ${isUser ? 'font-bold text-stone-900 dark:text-amber-50' : 'text-stone-400 dark:text-stone-500'}`}>
              {pct}%
            </span>
          </div>
        )
      })}
      <p className="text-xs text-stone-400 dark:text-stone-500 text-center">
        {counts.total.toLocaleString()} {counts.total === 1 ? 'vote' : 'votes'}
      </p>
    </div>
  )
}
