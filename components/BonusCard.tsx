'use client'

import { useState, useEffect, useRef } from 'react'
import { createBrowserClient, Question, VoteCounts } from '@/lib/supabase'
import VoteButtons from './VoteButtons'
import ResultBarsSlim from './ResultBarsSlim'

type OptionKey = 'a' | 'b' | 'c' | 'd'

function storageKey(id: string) {
  return `dailypolly:vote:${id}`
}

function getOptions(q: Question): Array<{ key: OptionKey; text: string }> {
  const opts: Array<{ key: OptionKey; text: string }> = [
    { key: 'a', text: q.option_a },
    { key: 'b', text: q.option_b },
  ]
  if (q.option_c) opts.push({ key: 'c', text: q.option_c })
  if (q.option_d) opts.push({ key: 'd', text: q.option_d })
  return opts
}

function formatTimeLeft(expiresAt: string): string {
  const ms = new Date(expiresAt).getTime() - Date.now()
  if (ms <= 0) return 'Expired'
  const totalMins = Math.floor(ms / 60000)
  const hrs = Math.floor(totalMins / 60)
  const mins = totalMins % 60
  if (hrs > 0) return `${hrs}h ${mins}m left`
  if (mins > 0) return `${mins}m left`
  return 'Less than a minute left'
}

type Props = {
  question: Question
  initialCounts: VoteCounts
}

export default function BonusCard({ question, initialCounts }: Props) {
  const [counts, setCounts] = useState(initialCounts)
  const [voted, setVoted] = useState(false)
  const [userChoice, setUserChoice] = useState<OptionKey | null>(null)
  const [timeLeft, setTimeLeft] = useState(question.expires_at ? formatTimeLeft(question.expires_at) : null)
  const clientRef = useRef(createBrowserClient())
  const ownVoteRef = useRef<OptionKey | null>(null)
  const options = getOptions(question)

  useEffect(() => {
    try {
      const raw = localStorage.getItem(storageKey(question.id))
      if (raw) {
        const parsed = JSON.parse(raw)
        if (['a', 'b', 'c', 'd'].includes(parsed.choice)) {
          setUserChoice(parsed.choice)
          setVoted(true)
          // If server returned 0 votes (e.g. page loaded before vote committed),
          // fall back to the counts we saved at vote time so the UI stays consistent.
          if (parsed.counts?.total > 0) {
            setCounts(prev => prev.total > 0 ? prev : parsed.counts)
          }
        }
      }
    } catch {}
  }, [question.id])

  useEffect(() => {
    if (!question.expires_at) return
    const interval = setInterval(() => {
      setTimeLeft(formatTimeLeft(question.expires_at!))
    }, 5000)
    return () => clearInterval(interval)
  }, [question.expires_at])

  useEffect(() => {
    const client = clientRef.current
    const channel = client
      .channel(`bonus-votes-${question.id}`)
      .on('postgres_changes', {
        event: 'INSERT',
        schema: 'public',
        table: 'votes',
        filter: `question_id=eq.${question.id}`,
      }, (payload) => {
        const choice = payload.new.choice as OptionKey
        if (ownVoteRef.current === choice) {
          ownVoteRef.current = null
          return
        }
        setCounts((prev) => ({
          ...prev,
          [choice]: (prev[choice] ?? 0) + 1,
          total: prev.total + 1,
        }))
      })
      .subscribe()

    return () => { client.removeChannel(channel) }
  }, [question.id])

  function handleVoted(choice: OptionKey, newCounts: VoteCounts) {
    ownVoteRef.current = choice
    setUserChoice(choice)
    setCounts(newCounts.total > 0 ? newCounts : (prev) => ({
      ...prev,
      [choice]: (prev[choice] ?? 0) + 1,
      total: prev.total + 1,
    }))
    setVoted(true)
    try {
      localStorage.setItem(storageKey(question.id), JSON.stringify({ choice, counts: newCounts }))
    } catch {}
  }

  return (
    <div className="w-full max-w-2xl space-y-4 pt-2">
      <div className="flex flex-col items-center gap-1 text-center">
        <p className="text-xs font-semibold uppercase tracking-widest text-stone-400 dark:text-stone-500">Sponsored by</p>
        <p className="text-sm font-semibold text-amber-600 dark:text-amber-400">{question.sponsor_name ?? 'Anonymous'}</p>
        <div className="flex items-center justify-center w-full">
          {timeLeft && (
            <span className="flex items-center gap-1 text-xs font-medium text-amber-700 dark:text-amber-400">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10" />
                <polyline points="12 6 12 12 16 14" />
              </svg>
              {timeLeft}
            </span>
          )}
        </div>
      </div>

      <h2 className="text-xl sm:text-2xl font-extrabold text-center leading-tight text-stone-900 dark:text-amber-50 px-2">
        {question.text}
      </h2>

      {!voted ? (
        <VoteButtons questionId={question.id} options={options} onVoted={handleVoted} />
      ) : (
        <ResultBarsSlim options={options} counts={counts} userChoice={userChoice!} />
      )}
    </div>
  )
}
