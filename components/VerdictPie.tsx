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

function polarToCartesian(cx: number, cy: number, r: number, deg: number) {
  const rad = ((deg - 90) * Math.PI) / 180
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) }
}

function slicePath(cx: number, cy: number, r: number, startDeg: number, endDeg: number): string {
  const span = endDeg - startDeg
  if (span <= 0) return ''
  if (span >= 359.99) {
    return `M ${cx} ${cy - r} A ${r} ${r} 0 1 1 ${cx - 0.001} ${cy - r} Z`
  }
  const s = polarToCartesian(cx, cy, r, startDeg)
  const e = polarToCartesian(cx, cy, r, endDeg)
  const large = span > 180 ? 1 : 0
  return `M ${cx} ${cy} L ${s.x} ${s.y} A ${r} ${r} 0 ${large} 1 ${e.x} ${e.y} Z`
}

export default function VerdictPie({ options, counts, userChoice }: Props) {
  const [prog, setProg] = useState(0)

  useEffect(() => {
    const controls = animate(0, 1, { duration: 0.9, ease: 'easeOut', onUpdate: setProg })
    return () => controls.stop()
  }, [])

  const total = counts.total || 1
  const cx = 80, cy = 80, r = 62

  let angle = 0
  const slices = options.map(({ key }) => {
    const pct = (counts[key] ?? 0) / total
    const start = angle
    const end = angle + pct * 360 * prog
    angle = end
    const midDeg = (start + end) / 2
    const midRad = ((midDeg - 90) * Math.PI) / 180
    return { key, pct, start, end, midRad }
  })

  const userPct = Math.round(((counts[userChoice] ?? 0) / total) * 100)

  return (
    <div className="flex flex-col items-center gap-5 w-full max-w-xs mx-auto">
      <svg viewBox="0 0 160 160" className="w-44 h-44 drop-shadow-sm">
        {slices.map(({ key, start, end, midRad }) => {
          const isUser = key === userChoice
          const pop = isUser ? 7 : 0
          const dx = Math.cos(midRad) * pop
          const dy = Math.sin(midRad) * pop
          return (
            <path
              key={key}
              d={slicePath(cx + dx, cy + dy, r, start, end)}
              fill={COLORS[key]}
              opacity={isUser ? 1 : 0.65}
              stroke="white"
              strokeWidth={1.5}
              strokeLinejoin="round"
            />
          )
        })}
      </svg>

      <div className="w-full flex flex-col gap-1.5">
        {options.map(({ key, text }) => {
          const pct = Math.round(((counts[key] ?? 0) / total) * 100)
          const isUser = key === userChoice
          return (
            <div
              key={key}
              className={`flex items-center gap-3 px-3 py-2 rounded-xl ${
                isUser ? 'bg-black/5 dark:bg-white/8' : ''
              }`}
            >
              <div className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: COLORS[key] }} />
              <span className={`flex-1 text-sm truncate ${isUser ? 'font-semibold text-stone-900 dark:text-amber-50' : 'text-stone-400 dark:text-stone-500'}`}>
                {text}
              </span>
              {isUser && (
                <span className="text-xs font-medium text-stone-400 dark:text-stone-500 shrink-0">your pick</span>
              )}
              <span className={`text-sm font-bold tabular-nums shrink-0 ${isUser ? 'text-stone-900 dark:text-amber-50' : 'text-stone-400 dark:text-stone-500'}`}>
                {pct}%
              </span>
            </div>
          )
        })}
      </div>

      <p className="text-sm text-stone-400 dark:text-stone-500 text-center">
        {userPct < 50
          ? `You're in the ${userPct}% minority — ${counts.total.toLocaleString()} votes`
          : `You're with ${userPct}% of voters — ${counts.total.toLocaleString()} total`}
      </p>
    </div>
  )
}
