'use client'

import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'

const CATEGORIES = [
  'Politics', 'Sports', 'Tech', 'Money',
  'Society', 'Ethics', 'Relationships', 'Pop Culture', 'Other',
]

function todayKey() {
  const datePT = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Los_Angeles' }).format(new Date())
  return `dailypolly:catv:${datePT}`
}

export default function CategoryPicker() {
  const [counts, setCounts] = useState<Record<string, number>>({})
  const [voted, setVoted] = useState<string | null>(null)
  const [loading, setLoading] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const total = Object.values(counts).reduce((s, n) => s + n, 0)

  useEffect(() => {
    try {
      const stored = localStorage.getItem(todayKey())
      if (stored) setVoted(stored)
    } catch {}

    fetch('/api/category-vote')
      .then((r) => r.json())
      .then((data) => setCounts(data))
      .catch(() => {})
  }, [])

  async function handleVote(category: string) {
    if (voted || loading) return
    setLoading(category)
    setError(null)

    try {
      const res = await fetch('/api/category-vote', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ category }),
      })
      const data = await res.json()

      if (!res.ok) {
        setError(data.error || 'Something went wrong.')
        setLoading(null)
        return
      }

      setCounts(data.counts)
      setVoted(category)
      try { localStorage.setItem(todayKey(), category) } catch {}
    } catch {
      setError('Network error. Try again.')
    }
    setLoading(null)
  }

  return (
    <div className="w-full max-w-2xl space-y-4">
      <p className="text-xs font-semibold uppercase tracking-widest text-stone-400 dark:text-stone-500 text-center">
        What should tomorrow&apos;s question be about?
      </p>

      {error && <p className="text-rose-500 text-sm text-center">{error}</p>}

      <div className="flex flex-wrap gap-2 justify-center">
        {CATEGORIES.map((cat) => {
          const pct = total === 0 ? 0 : Math.round(((counts[cat] ?? 0) / total) * 100)
          const isMyPick = voted === cat
          const isDimmed = voted !== null && !isMyPick

          return (
            <motion.button
              key={cat}
              onClick={() => handleVote(cat)}
              disabled={!!voted || !!loading}
              whileHover={!voted ? { scale: 1.06 } : {}}
              whileTap={!voted ? { scale: 0.96 } : {}}
              className={`px-4 py-2 rounded-full text-sm font-semibold border transition-all duration-200 disabled:cursor-default
                ${isMyPick
                  ? 'bg-amber-400 dark:bg-amber-500 border-amber-400 dark:border-amber-500 text-stone-900'
                  : isDimmed
                    ? 'bg-white/30 dark:bg-white/5 border-stone-100 dark:border-stone-800 text-stone-400 dark:text-stone-600'
                    : 'bg-white/70 dark:bg-amber-950/40 border-orange-100 dark:border-amber-800/25 text-stone-700 dark:text-stone-200 hover:border-amber-300 dark:hover:border-amber-600 hover:bg-amber-50 dark:hover:bg-amber-900/40'
                }`}
            >
              {loading === cat ? (
                <span className="flex items-center gap-1.5">
                  <svg className="animate-spin h-3 w-3" viewBox="0 0 24 24" fill="none">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
                  </svg>
                  {cat}
                </span>
              ) : (
                <>
                  {cat}
                  {voted && (
                    <span className="ml-1.5 text-xs opacity-60">{pct}%</span>
                  )}
                </>
              )}
            </motion.button>
          )
        })}
      </div>

      <p className="text-xs text-stone-400 dark:text-stone-500 text-center">
        {voted
          ? `Your pick shapes tomorrow's question · ${total.toLocaleString()} votes today`
          : 'Results shown after you pick · one vote per day'}
      </p>
    </div>
  )
}
