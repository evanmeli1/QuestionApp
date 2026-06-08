'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { motion, AnimatePresence } from 'framer-motion'
import { getVoterId, onVoterChange } from '@/lib/voter'
import WyrCard from './WyrCard'
import ProgressDots from './ProgressDots'
import type { QuestionWithCounts } from '@/lib/supabase'

export default function DailyMode() {
  const [questions, setQuestions] = useState<QuestionWithCounts[] | null>(null)
  const [index, setIndex] = useState(0)
  const [done, setDone] = useState(false)

  useEffect(() => {
    let active = true
    function load() {
      fetch(`/api/daily?voterId=${encodeURIComponent(getVoterId())}`)
        .then((r) => r.json())
        .then((data) => {
          if (!active) return
          const qs: QuestionWithCounts[] = data.questions ?? []
          setQuestions(qs)
          setDone(false)
          const firstUnanswered = qs.findIndex((q) => q.yourChoice === null)
          setIndex(firstUnanswered === -1 ? 0 : firstUnanswered)
        })
        .catch(() => active && setQuestions([]))
    }
    load()
    const unsub = onVoterChange(load)
    return () => { active = false; unsub() }
  }, [])

  if (questions === null) {
    return <div className="text-ink/50 font-medium py-20">Loading today&apos;s questions…</div>
  }

  if (questions.length === 0) {
    return (
      <div className="flex flex-col items-center gap-4 py-20 text-center">
        <h1 className="font-display text-3xl font-extrabold">No daily set yet.</h1>
        <p className="text-ink/60 font-medium">Check back soon — or jump into free play.</p>
        <Link href="/play" className="press px-6 py-3 rounded-full bg-teal text-cream font-display font-extrabold border-[3px] border-ink shadow-pop">Free play →</Link>
      </div>
    )
  }

  const answered = questions.map((q) => q.yourChoice !== null)

  function next() {
    if (index < questions!.length - 1) setIndex((i) => i + 1)
    else setDone(true)
  }

  if (done) {
    return (
      <div className="flex flex-col items-center gap-5 py-24 text-center">
        <h1 className="font-display text-2xl sm:text-3xl font-extrabold">You&apos;re all caught up.</h1>
        <p className="text-ink/60 font-medium">New questions tomorrow.</p>
        <div className="flex gap-3">
          <button onClick={() => { setDone(false); setIndex(0) }} className="press px-6 py-3 rounded-full bg-paper border-2 border-ink font-display font-bold shadow-pop-sm">
            Review answers
          </button>
          <Link href="/play" className="press px-6 py-3 rounded-full bg-ink text-paper border-2 border-ink font-display font-bold shadow-pop-sm">
            Free play
          </Link>
        </div>
      </div>
    )
  }

  const current = questions[index]

  return (
    <div className="flex flex-col items-center gap-6 w-full">
      <div className="flex flex-col items-center gap-3">
        <span className="bg-ink text-paper text-xs font-display font-extrabold uppercase tracking-widest px-3 py-1 rounded-full">
          Daily · {index + 1} of {questions.length}
        </span>
        <ProgressDots total={questions.length} current={index} answered={answered} />
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={current.id}
          initial={{ opacity: 0, x: 30 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -30 }}
          transition={{ duration: 0.25 }}
          className="w-full flex justify-center"
        >
          <WyrCard
            question={current}
            onNext={next}
            nextLabel={index === questions.length - 1 ? 'Finish' : 'Next'}
          />
        </motion.div>
      </AnimatePresence>
    </div>
  )
}
