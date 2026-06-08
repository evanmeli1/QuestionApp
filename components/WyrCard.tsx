'use client'

import { useState, useEffect, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { getVoterId } from '@/lib/voter'
import { playTap, playReveal, playHotTake, playClick } from '@/lib/sfx'
import CountUp from './CountUp'
import type { Choice, QuestionWithCounts, Counts } from '@/lib/supabase'

type Props = {
  question: QuestionWithCounts
  onNext?: () => void
  nextLabel?: string
}

function pct(counts: Counts, side: Choice): number {
  if (counts.total === 0) return 0
  const n = side === 'a' ? counts.a : counts.b
  return Math.round((n / counts.total) * 100)
}

const SIDE = {
  a: { bg: 'bg-coral', label: 'A' },
  b: { bg: 'bg-teal', label: 'B' },
} as const

export default function WyrCard({ question, onNext, nextLabel = 'Next' }: Props) {
  const [counts, setCounts] = useState<Counts>(question.counts)
  const [choice, setChoice] = useState<Choice | null>(question.yourChoice)
  const [hotTake, setHotTake] = useState(false)
  const [loading, setLoading] = useState<Choice | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)

  const revealed = choice !== null

  // Reset when the question changes (free-play advances in place). Keyed on id only
  // so an unrelated re-render can't wipe a just-voted state.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => {
    setCounts(question.counts)
    setChoice(question.yourChoice)
    setHotTake(false)
    setLoading(null)
    setError(null)
  }, [question.id])

  const vote = useCallback(
    async (side: Choice) => {
      if (revealed || loading) return
      playTap()
      setLoading(side)
      setError(null)
      try {
        const res = await fetch('/api/vote', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            source: question.source,
            questionId: question.id,
            choice: side,
            voterId: getVoterId(),
          }),
        })
        const data = await res.json()
        if (!res.ok) {
          setError(data.error || 'Something went wrong.')
          setLoading(null)
          return
        }
        setCounts(data.counts)
        setChoice(data.choice)
        setHotTake(!!data.hotTake)
        if (data.hotTake) playHotTake()
        else playReveal()
      } catch {
        setError('Network error. Try again.')
      } finally {
        setLoading(null)
      }
    },
    [revealed, loading, question.id, question.source]
  )

  const share = useCallback(async () => {
    playClick()
    const url = `${window.location.origin}/q/${question.source}/${question.id}`
    const text = `${question.option_a} OR ${question.option_b}?`
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({ title: 'Would You Rather', text, url })
        return
      } catch { /* cancelled — fall through to copy */ }
    }
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    } catch { /* clipboard blocked */ }
  }, [question.id, question.source, question.option_a, question.option_b])

  const halves: Choice[] = ['a', 'b']

  return (
    <div className="w-full max-w-3xl flex flex-col gap-6">
      <div className="relative flex flex-col md:flex-row gap-4 md:gap-5 min-h-[60vh] md:min-h-[440px]">
        {halves.map((side) => {
          const text = side === 'a' ? question.option_a : question.option_b
          const p = pct(counts, side)
          const mine = choice === side
          const s = SIDE[side]
          const n = side === 'a' ? counts.a : counts.b
          const dim = revealed && !mine

          return (
            <motion.button
              key={side}
              onClick={() => vote(side)}
              disabled={revealed}
              aria-label={text}
              className={`press relative overflow-hidden rounded-4xl border-[3px] border-ink shadow-pop-lg ${s.bg} text-cream
                flex flex-col items-center justify-center text-center px-6 py-9
                ${revealed ? 'cursor-default' : 'cursor-pointer'} ${dim ? 'opacity-65' : ''}`}
              animate={{ flexGrow: revealed ? Math.max(p, 8) : 50 }}
              transition={{ type: 'spring', stiffness: 130, damping: 20 }}
              style={{ flexBasis: 0, flexGrow: 50 }}
              whileHover={!revealed ? { y: -3 } : undefined}
            >
              {/* corner letter chip */}
              <span className="absolute top-3 left-3 grid place-items-center w-8 h-8 rounded-xl bg-paper text-ink border-2 border-ink font-display font-extrabold text-sm rotate-[-6deg]">
                {s.label}
              </span>

              {mine && (
                <span className="absolute top-3 right-3 bg-sun text-coal text-[11px] font-display font-extrabold uppercase tracking-wide px-2.5 py-1 rounded-lg border-2 border-ink rotate-[5deg]">
                  Your pick
                </span>
              )}

              <AnimatePresence>
                {revealed && (
                  <motion.div
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.2, ease: 'easeOut' }}
                    className="mb-2"
                  >
                    <div className="font-display text-6xl sm:text-7xl font-extrabold leading-none">
                      <CountUp value={p} suffix="%" />
                    </div>
                    <div className="text-xs font-bold text-cream/85 mt-1.5">
                      {n.toLocaleString()} {n === 1 ? 'vote' : 'votes'}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              <span className={`font-display font-extrabold leading-tight ${revealed ? 'text-lg sm:text-xl' : 'text-2xl sm:text-[2rem]'}`}>
                {loading === side ? '…' : text}
              </span>

              {mine && hotTake && (
                <motion.span
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.15, duration: 0.2 }}
                  className="mt-4 inline-flex items-center gap-1 bg-sun text-coal text-xs font-display font-extrabold uppercase tracking-wide px-3 py-1.5 rounded-xl border-2 border-ink shadow-pop-sm -rotate-2"
                >
                  🔥 Hot take
                </motion.span>
              )}
            </motion.button>
          )
        })}

        {/* OR chip — fades out once a side is chosen (the halves resize past it). */}
        <motion.div
          animate={{ opacity: revealed ? 0 : 1 }}
          transition={{ duration: 0.2 }}
          className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-10"
        >
          <div className="bg-paper text-ink font-display font-extrabold text-sm w-12 h-12 rounded-full grid place-items-center border-[3px] border-ink shadow-pop">
            OR
          </div>
        </motion.div>
      </div>

      {error && <p className="text-coral text-sm text-center font-semibold">{error}</p>}

      {revealed && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="self-center flex items-center gap-3"
        >
          <button
            onClick={share}
            className="press px-6 py-3.5 rounded-full bg-paper text-ink font-display font-extrabold text-lg border-[3px] border-ink shadow-pop"
          >
            {copied ? 'Link copied' : 'Share'}
          </button>
          {onNext && (
            <button
              onClick={() => { playClick(); onNext() }}
              className="press px-9 py-3.5 rounded-full bg-ink text-paper font-display font-extrabold text-lg border-[3px] border-ink shadow-pop"
            >
              {nextLabel} →
            </button>
          )}
        </motion.div>
      )}
    </div>
  )
}
