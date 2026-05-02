'use client'

import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { createBrowserClient, Question } from '@/lib/supabase'

export type Candidate = Question & { votes: number }

type Props = { candidates: Candidate[] }

function todayKey() {
  return `dailypolly:cv:${new Date().toISOString().slice(0, 10)}`
}

function readStoredVote(): string | null {
  try { return localStorage.getItem(todayKey()) } catch { return null }
}

function writeStoredVote(qid: string) {
  try { localStorage.setItem(todayKey(), qid) } catch {}
}

export default function CandidatePicker({ candidates: initial }: Props) {
  const [candidates, setCandidates] = useState(initial)
  const [voted, setVoted] = useState<string | null>(null)
  const [loading, setLoading] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const total = candidates.reduce((s, c) => s + c.votes, 0)

  useEffect(() => {
    const stored = readStoredVote()
    if (stored) setVoted(stored)
  }, [])

  // Live updates via Supabase Realtime
  useEffect(() => {
    const client = createBrowserClient()
    const ids = new Set(initial.map((c) => c.id))
    const channel = client
      .channel('candidate-votes-live')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'candidate_votes' }, (payload) => {
        const qid = payload.new.question_id as string
        if (ids.has(qid)) {
          setCandidates((prev) => prev.map((c) => c.id === qid ? { ...c, votes: c.votes + 1 } : c))
        }
      })
      .subscribe()
    return () => { client.removeChannel(channel) }
  }, [initial])

  async function handleVote(questionId: string) {
    if (voted || loading) return
    setLoading(questionId)
    setError(null)

    try {
      const res = await fetch('/api/candidate-vote', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ questionId }),
      })
      const data = await res.json()
      if (!res.ok) {
        setError(data.error || 'Something went wrong.')
        setLoading(null)
        return
      }
      setCandidates((prev) => prev.map((c) => c.id === questionId ? { ...c, votes: c.votes + 1 } : c))
      setVoted(questionId)
      writeStoredVote(questionId)
    } catch {
      setError('Network error. Try again.')
    }
    setLoading(null)
  }

  return (
    <div className="w-full max-w-2xl mx-auto space-y-5">
      {/* Header */}
      <div className="text-center space-y-1">
        <h2 className="text-xl font-bold text-stone-800 dark:text-amber-100">Pick tomorrow&apos;s question</h2>
        <p className="text-sm text-stone-400 dark:text-stone-500">The most voted drops at midnight</p>
      </div>

      {error && <p className="text-rose-500 text-sm text-center">{error}</p>}

      {/* Candidates */}
      <div className="space-y-3">
        {candidates.map((c) => {
          const pct = total === 0 ? 0 : Math.round((c.votes / total) * 100)
          const isMyPick = voted === c.id
          const isDimmed = voted !== null && !isMyPick

          return (
            <motion.button
              key={c.id}
              onClick={() => handleVote(c.id)}
              disabled={!!voted || !!loading}
              whileHover={!voted ? { scale: 1.01 } : {}}
              whileTap={!voted ? { scale: 0.99 } : {}}
              className={`w-full text-left rounded-2xl p-4 relative overflow-hidden border transition-all duration-200 disabled:cursor-default
                ${isMyPick
                  ? 'border-amber-400 dark:border-amber-500 bg-amber-50 dark:bg-amber-900/30'
                  : isDimmed
                    ? 'border-stone-100 dark:border-stone-800/50 bg-white/30 dark:bg-white/3 opacity-60'
                    : 'border-amber-200/60 dark:border-amber-800/25 bg-[#fef3d8]/80 dark:bg-amber-950/40 hover:border-amber-400 dark:hover:border-amber-600 hover:bg-[#fdecc0] dark:hover:bg-amber-900/30'
                }`}
            >
              {/* Vote bar fill (revealed after voting) */}
              {voted && (
                <motion.div
                  className="absolute inset-0 bg-amber-400/10 dark:bg-amber-400/8 origin-left"
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: pct / 100 }}
                  transition={{ duration: 0.8, ease: 'easeOut', delay: 0.1 }}
                />
              )}

              <div className="relative flex items-center justify-between gap-4">
                <div className="flex-1 space-y-0.5 min-w-0">
                  {c.category && (
                    <p className="text-xs font-semibold uppercase tracking-wider text-amber-600 dark:text-amber-400">{c.category}</p>
                  )}
                  <p className={`font-semibold leading-snug ${isMyPick ? 'text-stone-900 dark:text-amber-50' : 'text-stone-700 dark:text-stone-200'}`}>
                    {c.text}
                  </p>
                  {isMyPick && (
                    <p className="text-xs font-semibold text-amber-600 dark:text-amber-400 pt-0.5">your pick ✓</p>
                  )}
                </div>

                <div className="shrink-0">
                  {voted ? (
                    <div className="text-right">
                      <p className="text-lg font-bold text-stone-800 dark:text-amber-100">{pct}%</p>
                      <p className="text-xs text-stone-400">{c.votes} votes</p>
                    </div>
                  ) : loading === c.id ? (
                    <svg className="animate-spin h-5 w-5 text-amber-500" viewBox="0 0 24 24" fill="none">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
                    </svg>
                  ) : (
                    <div className="w-5 h-5 rounded-full border-2 border-stone-300 dark:border-stone-600" />
                  )}
                </div>
              </div>
            </motion.button>
          )
        })}
      </div>

      <p className="text-xs text-stone-400 dark:text-stone-600 text-center">
        {voted
          ? `${total.toLocaleString()} votes cast · winner announced at midnight UTC`
          : 'One pick per day · results revealed after you vote'}
      </p>
    </div>
  )
}
