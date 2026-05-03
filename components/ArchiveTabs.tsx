'use client'

import { useState } from 'react'
import ArchiveGrid from './ArchiveGrid'
import { Question, VoteCounts } from '@/lib/supabase'

type ArchivedQuestion = Question & { counts: VoteCounts }

type Props = {
  daily: ArchivedQuestion[]
  sponsored: ArchivedQuestion[]
}

export default function ArchiveTabs({ daily, sponsored }: Props) {
  const [tab, setTab] = useState<'daily' | 'sponsored'>('daily')

  return (
    <div className="space-y-6">
      <div className="flex gap-1 bg-stone-100 dark:bg-white/5 p-1 rounded-xl w-fit">
        {(['daily', 'sponsored'] as const).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`px-5 py-2 rounded-lg text-sm font-semibold transition-all capitalize ${
              tab === t
                ? 'bg-white dark:bg-amber-950/80 text-stone-900 dark:text-amber-50 shadow-sm'
                : 'text-stone-400 dark:text-stone-500 hover:text-stone-600 dark:hover:text-stone-300'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      <ArchiveGrid questions={tab === 'daily' ? daily : sponsored} />
    </div>
  )
}
