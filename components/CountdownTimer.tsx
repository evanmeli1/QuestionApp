'use client'

import { useState, useEffect, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { motion, AnimatePresence } from 'framer-motion'

function secsUntilMidnightPT() {
  const now = new Date()
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Los_Angeles',
    hour: 'numeric',
    minute: 'numeric',
    second: 'numeric',
    hour12: false,
  }).formatToParts(now)

  const get = (type: string) =>
    parseInt(parts.find((p) => p.type === type)?.value ?? '0')

  const elapsed = get('hour') * 3600 + get('minute') * 60 + get('second')
  if (isNaN(elapsed)) return 0
  return Math.max(0, 86400 - elapsed)
}

function pad(n: number) {
  return String(n).padStart(2, '0')
}

export default function CountdownTimer() {
  const [secs, setSecs] = useState<number | null>(null)
  const [dropping, setDropping] = useState(false)
  const router = useRouter()

  const onZero = useCallback(() => {
    setDropping(true)
    setTimeout(() => {
      router.refresh()
      setDropping(false)
    }, 3000)
  }, [router])

  useEffect(() => {
    let prev = secsUntilMidnightPT()
    setSecs(prev)
    const id = setInterval(() => {
      const s = secsUntilMidnightPT()
      setSecs(s)
      // secsUntilMidnightPT jumps from ~1 back to ~86400 at midnight (never passes through 0).
      // Detect the crossing: prev was near zero and s jumped up.
      if (prev <= 5 && s > prev) onZero()
      prev = s
    }, 1000)
    return () => clearInterval(id)
  }, [onZero])

  const h = secs === null ? 0 : Math.floor(secs / 3600)
  const m = secs === null ? 0 : Math.floor((secs % 3600) / 60)
  const s = secs === null ? 0 : secs % 60

  return (
    <AnimatePresence mode="wait">
      {dropping ? (
        <motion.p
          key="dropping"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
          className="text-lg sm:text-xl font-bold text-amber-600 animate-pulse"
        >
          New question dropping...
        </motion.p>
      ) : (
        <motion.div
          key="timer"
          initial={{ opacity: 0 }}
          animate={{ opacity: secs === null ? 0 : 1 }}
          className="text-center space-y-1.5"
        >
          <p className="font-mono tabular-nums text-4xl sm:text-5xl font-bold text-stone-800 dark:text-amber-100 leading-none tracking-tight">
            {pad(h)}
            <span className="text-amber-500 dark:text-amber-400 mx-1.5 animate-pulse">:</span>
            {pad(m)}
            <span className="text-amber-500 dark:text-amber-400 mx-1.5 animate-pulse">:</span>
            {pad(s)}
          </p>
          <p className="text-xs font-semibold uppercase tracking-widest text-stone-500 dark:text-stone-500">
            until next question · midnight PT
          </p>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
