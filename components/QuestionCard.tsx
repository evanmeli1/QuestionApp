'use client'

import { useState, useEffect, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import Link from 'next/link'
import { createBrowserClient, Question, VoteCounts } from '@/lib/supabase'
import VoteButtons from './VoteButtons'
import ResultBars from './ResultBars'
import ShareCard from './ShareCard'
import CategoryPicker from './CategoryPicker'
import BonusCard from './BonusCard'

type OptionKey = 'a' | 'b' | 'c' | 'd'
type StoredVote = { choice: OptionKey; counts: VoteCounts }

type Props = {
  question: Question
  initialCounts: VoteCounts
  bonusQuestion?: Question | null
  bonusInitialCounts?: VoteCounts | null
  showSponsorLink?: boolean
}

function storageKey(questionId: string) {
  return `dailypolly:vote:${questionId}`
}

function readStoredVote(questionId: string): StoredVote | null {
  try {
    const raw = localStorage.getItem(storageKey(questionId))
    if (!raw) return null
    const parsed = JSON.parse(raw) as StoredVote
    if (!['a', 'b', 'c', 'd'].includes(parsed.choice)) return null
    return parsed
  } catch {
    return null
  }
}

function writeStoredVote(questionId: string, data: StoredVote) {
  try {
    localStorage.setItem(storageKey(questionId), JSON.stringify(data))
  } catch {}
}

function getOptions(question: Question): Array<{ key: OptionKey; text: string }> {
  const opts: Array<{ key: OptionKey; text: string }> = [
    { key: 'a', text: question.option_a },
    { key: 'b', text: question.option_b },
  ]
  if (question.option_c) opts.push({ key: 'c', text: question.option_c })
  if (question.option_d) opts.push({ key: 'd', text: question.option_d })
  return opts
}

export default function QuestionCard({ question, initialCounts, bonusQuestion, bonusInitialCounts, showSponsorLink }: Props) {
  const [counts, setCounts] = useState(initialCounts)
  const [voted, setVoted] = useState(false)
  const [justVoted, setJustVoted] = useState(false)
  const [userChoice, setUserChoice] = useState<OptionKey | null>(null)
  const clientRef = useRef(createBrowserClient())

  const options = getOptions(question)

  useEffect(() => {
    const stored = readStoredVote(question.id)
    if (stored) {
      setUserChoice(stored.choice)
      setVoted(true)
    }
  }, [question.id])

  useEffect(() => {
    const client = clientRef.current
    const channel = client
      .channel('votes-live')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'votes',
          filter: `question_id=eq.${question.id}`,
        },
        (payload) => {
          const choice = payload.new.choice as OptionKey
          setCounts((prev) => ({
            ...prev,
            [choice]: (prev[choice] ?? 0) + 1,
            total: prev.total + 1,
          }))
        }
      )
      .subscribe()

    return () => { client.removeChannel(channel) }
  }, [question.id])

  function handleVoted(choice: OptionKey, newCounts: VoteCounts) {
    setUserChoice(choice)
    if (newCounts.total > 0) {
      setCounts(newCounts)
    } else {
      setCounts((prev) => ({
        ...prev,
        [choice]: (prev[choice] ?? 0) + 1,
        total: prev.total + 1,
      }))
    }
    setVoted(true)
    setJustVoted(true)
    writeStoredVote(question.id, { choice, counts: newCounts })
  }

  return (
    <div className="flex flex-col items-center gap-8 w-full">
      <div className="flex items-center gap-2 flex-wrap justify-center">
        {question.is_sponsored && (
          <span className="text-xs font-semibold text-stone-600 dark:text-stone-400 bg-stone-100 dark:bg-white/10 px-3 py-1 rounded-full border border-stone-200 dark:border-white/10">
            {question.sponsor_name ? `Sponsored by ${question.sponsor_name}` : 'Sponsored'}
          </span>
        )}
        {question.category && (
          <span className="text-xs font-semibold uppercase tracking-widest text-amber-800 dark:text-amber-400 bg-amber-200/60 dark:bg-amber-900/40 backdrop-blur-sm px-3 py-1 rounded-full border border-amber-300/50 dark:border-amber-700/30">
            {question.category}
          </span>
        )}
      </div>

      <h1 className="text-2xl sm:text-4xl lg:text-5xl font-extrabold text-center leading-tight max-w-3xl text-stone-900 dark:text-amber-50 px-2">
        {question.text}
      </h1>

      {/* Vote buttons: hidden when pre-loaded voted, ghost-fade when just voted this session */}
      {!voted || justVoted ? (
        <motion.div
          animate={{ opacity: voted ? 0.18 : 1 }}
          transition={{ duration: 0.5 }}
          className={`flex flex-col items-center gap-4 w-full${voted ? ' pointer-events-none select-none' : ''}`}
        >
          <VoteButtons
            questionId={question.id}
            options={options}
            onVoted={handleVoted}
          />
          {!voted && (
            <p className="text-stone-400 dark:text-stone-500 text-sm">
              {counts.total.toLocaleString()} {counts.total === 1 ? 'person has' : 'people have'} already voted
            </p>
          )}
        </motion.div>
      ) : null}

      {/* Results section animates in after voting */}
      <AnimatePresence>
        {voted && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className="flex flex-col items-center gap-5 w-full max-w-2xl"
          >
            <ResultBars
              options={options}
              counts={counts}
              userChoice={userChoice!}
            />
            <ShareCard
              questionText={question.text}
              choice={userChoice!}
              options={options}
              counts={counts}
            />

            <div className="w-full pt-2">
              <div className="flex items-center gap-3 mb-5">
                <div className="flex-1 h-px bg-orange-100 dark:bg-amber-900/30" />
                <p className="text-xs font-semibold uppercase tracking-widest text-stone-400 dark:text-stone-300 whitespace-nowrap">What&apos;s next</p>
                <div className="flex-1 h-px bg-orange-100 dark:bg-amber-900/30" />
              </div>
              <CategoryPicker />
            </div>

            {showSponsorLink && (
              <Link
                href="/submit"
                className="text-xs text-stone-400 dark:text-stone-400 hover:text-amber-600 dark:hover:text-amber-400 transition-colors"
              >
                Sponsor a question
              </Link>
            )}

            {bonusQuestion && bonusInitialCounts && (
              <div className="w-full pt-2">
                <div className="flex items-center gap-3 mb-5">
                  <div className="flex-1 h-px bg-orange-100 dark:bg-amber-900/30" />
                  <p className="text-xs font-semibold uppercase tracking-widest text-stone-400 dark:text-stone-300 whitespace-nowrap">One more</p>
                  <div className="flex-1 h-px bg-orange-100 dark:bg-amber-900/30" />
                </div>
                <BonusCard question={bonusQuestion} initialCounts={bonusInitialCounts} />
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
