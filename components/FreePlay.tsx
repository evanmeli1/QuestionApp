'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import Link from 'next/link'
import { motion, AnimatePresence } from 'framer-motion'
import { getVoterId, onVoterChange } from '@/lib/voter'
import WyrCard from './WyrCard'
import type { QuestionWithCounts } from '@/lib/supabase'

export default function FreePlay({ category }: { category: string }) {
  const [current, setCurrent] = useState<QuestionWithCounts | null>(null)
  const [error, setError] = useState<string | null>(null)
  const nextRef = useRef<QuestionWithCounts | null>(null)

  const fetchOne = useCallback(
    async (exclude?: string): Promise<QuestionWithCounts | null> => {
      const params = new URLSearchParams({ category, voterId: getVoterId() })
      if (exclude) params.set('exclude', exclude)
      const res = await fetch(`/api/next?${params.toString()}`)
      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        setError(data.error || 'Could not load a question.')
        return null
      }
      return res.json()
    },
    [category]
  )

  // Initial load + prefetch the follow-up; reload when the voter changes.
  useEffect(() => {
    let active = true
    function load() {
      fetchOne().then((q) => {
        if (!active || !q) return
        setCurrent(q)
        fetchOne(q.id).then((nq) => { if (active) nextRef.current = nq })
      })
    }
    load()
    const unsub = onVoterChange(load)
    return () => { active = false; unsub() }
  }, [fetchOne])

  const advance = useCallback(() => {
    const prefetched = nextRef.current
    if (prefetched) {
      setCurrent(prefetched)
      nextRef.current = null
      fetchOne(prefetched.id).then((nq) => { nextRef.current = nq })
    } else {
      // Prefetch missed — fetch fresh.
      fetchOne(current?.id).then((q) => {
        if (q) setCurrent(q)
        fetchOne(q?.id).then((nq) => { nextRef.current = nq })
      })
    }
  }, [fetchOne, current?.id])

  if (error) {
    return (
      <div className="flex flex-col items-center gap-4 py-20 text-center">
        <h1 className="font-display text-2xl font-extrabold">Hmm.</h1>
        <p className="text-ink/60 font-medium">{error}</p>
        <Link href="/play" className="press px-6 py-3 rounded-full bg-teal text-cream font-display font-extrabold border-[3px] border-ink shadow-pop">Pick another category</Link>
      </div>
    )
  }

  if (!current) {
    return <div className="text-ink/50 font-medium py-20">Shuffling…</div>
  }

  return (
    <div className="flex flex-col items-center gap-6 w-full">
      <div className="flex items-center gap-3">
        <Link href="/play" className="text-sm font-bold text-ink/50 hover:text-ink transition-colors">← Categories</Link>
        <span className="bg-ink text-paper text-xs font-display font-extrabold uppercase tracking-widest px-3 py-1 rounded-full">{category}</span>
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={current.id}
          initial={{ opacity: 0, scale: 0.97 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.97 }}
          transition={{ duration: 0.2 }}
          className="w-full flex justify-center"
        >
          <WyrCard question={current} onNext={advance} nextLabel="Next" />
        </motion.div>
      </AnimatePresence>
    </div>
  )
}
