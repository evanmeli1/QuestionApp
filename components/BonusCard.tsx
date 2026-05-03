'use client'

import { useState, useEffect, useRef } from 'react'
import { createBrowserClient, Question, VoteCounts } from '@/lib/supabase'
import VoteButtons from './VoteButtons'
import ResultBars from './ResultBars'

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
  const options = getOptions(question)

  useEffect(() => {
    try {
      const raw = localStorage.getItem(storageKey(question.id))
      if (raw) {
        const parsed = JSON.parse(raw)
        if (['a', 'b', 'c', 'd'].includes(parsed.choice)) {
          setUserChoice(parsed.choice)
          setVoted(true)
        }
      }
    } catch {}
  }, [question.id])

  useEffect(() => {
    if (!question.expires_at) return
    const interval = setInterval(() => {
      setTimeLeft(formatTimeLeft(question.expires_at!))
    }, 30000)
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
      <div className="flex items-center gap-2 flex-wrap justify-center">
        <span className="text-xs font-semibold text-stone-600 dark:text-stone-400 bg-stone-100 dark:bg-white/10 px-3 py-1 rounded-full border border-stone-200 dark:border-white/10">
          {question.sponsor_name ? `Sponsored by ${question.sponsor_name}` : 'Sponsored'}
        </span>
        {question.category && (
          <span className="text-xs font-semibold uppercase tracking-widest text-amber-800 dark:text-amber-400 bg-amber-200/60 dark:bg-amber-900/40 px-3 py-1 rounded-full border border-amber-300/50 dark:border-amber-700/30">
            {question.category}
          </span>
        )}
        {timeLeft && (
          <span className="text-xs text-stone-400 dark:text-stone-400">
            {timeLeft}
          </span>
        )}
      </div>

      <h2 className="text-xl sm:text-2xl font-extrabold text-center leading-tight text-stone-900 dark:text-amber-50 px-2">
        {question.text}
      </h2>

      {!voted ? (
        <VoteButtons questionId={question.id} options={options} onVoted={handleVoted} />
      ) : (
        <ResultBars options={options} counts={counts} userChoice={userChoice} />
      )}
    </div>
  )
}
