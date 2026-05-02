'use client'

import { useState } from 'react'
import { VoteCounts } from '@/lib/supabase'

type OptionKey = 'a' | 'b' | 'c' | 'd'

type Props = {
  questionText: string
  choice: OptionKey
  options: Array<{ key: OptionKey; text: string }>
  counts: VoteCounts
}

export default function ShareCard({ questionText, choice, options, counts }: Props) {
  const [copied, setCopied] = useState(false)

  const chosenText = options.find(o => o.key === choice)?.text ?? ''
  const breakdown = options.map(o => {
    const pct = counts.total === 0 ? 0 : Math.round((counts[o.key] / counts.total) * 100)
    return `${o.text} ${pct}%`
  }).join(' · ')

  const shareText = `"${questionText}"\n\nI voted: ${chosenText}\n${breakdown}\n\ndailypolly.com`

  async function copy() {
    await navigator.clipboard.writeText(shareText)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  function shareNative() {
    if (navigator.share) {
      navigator.share({ text: shareText })
    } else {
      copy()
    }
  }

  return (
    <div className="w-full flex flex-col sm:flex-row items-center justify-between gap-4 bg-[#fef3d8]/80 dark:bg-amber-950/40 backdrop-blur-sm border border-orange-100 dark:border-amber-800/25 rounded-2xl px-5 py-4">
      <div className="space-y-0.5 min-w-0">
        <p className="text-xs font-semibold uppercase tracking-widest text-stone-400 dark:text-stone-500">Your pick</p>
        <p className="font-bold text-stone-800 dark:text-amber-100 truncate">{chosenText}</p>
      </div>
      <div className="flex gap-2 shrink-0">
        <button
          onClick={copy}
          className="px-5 py-2.5 rounded-xl bg-stone-100 dark:bg-amber-900/40 hover:bg-stone-200 dark:hover:bg-amber-900/60 text-stone-700 dark:text-amber-200 text-sm font-semibold transition-colors border border-stone-200 dark:border-transparent"
        >
          {copied ? 'Copied!' : 'Copy'}
        </button>
        <button
          onClick={shareNative}
          className="px-5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-500 text-stone-900 text-sm font-semibold transition-colors"
        >
          Share →
        </button>
      </div>
    </div>
  )
}
