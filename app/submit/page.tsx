'use client'

import { useState, useEffect } from 'react'
import { useSearchParams } from 'next/navigation'
import { Suspense } from 'react'

const CATEGORIES = ['Politics', 'Ethics', 'Tech', 'Society', 'Money', 'Relationships', 'Sports', 'Pop Culture', 'Other']

const inputClass = 'w-full bg-white dark:bg-[#1e1006] border border-orange-200 dark:border-amber-800/40 rounded-xl px-4 py-3 text-stone-900 dark:text-amber-50 placeholder-stone-400 dark:placeholder-stone-600 focus:outline-none focus:border-amber-400 dark:focus:border-amber-500 transition-colors'

const DURATIONS = [
  { hours: 1,  label: '1 hour',   price: 2  },
  { hours: 12, label: '12 hours', price: 10 },
  { hours: 24, label: '24 hours', price: 20 },
]

function SubmitPageInner() {
  const searchParams = useSearchParams()

  const [text, setText] = useState('')
  const [optA, setOptA] = useState('')
  const [optB, setOptB] = useState('')
  const [optC, setOptC] = useState('')
  const [optD, setOptD] = useState('')
  const [category, setCategory] = useState('')
  const [sponsorName, setSponsorName] = useState('')
  const [extraOptions, setExtraOptions] = useState(0)
  const [duration, setDuration] = useState(DURATIONS[2]) // default 24hr
  const [mainSlot, setMainSlot] = useState(false)
  const [status, setStatus] = useState<'idle' | 'loading' | 'error'>('idle')
  const [error, setError] = useState('')
  const [sponsoredSuccess, setSponsoredSuccess] = useState(false)
  const [guidelinesOpen, setGuidelinesOpen] = useState(false)

  useEffect(() => {
    if (searchParams.get('sponsored') === 'success') setSponsoredSuccess(true)
  }, [searchParams])

  function resetForm() {
    setText(''); setOptA(''); setOptB(''); setOptC(''); setOptD('')
    setCategory(''); setSponsorName(''); setExtraOptions(0)
    setDuration(DURATIONS[2]); setMainSlot(false); setStatus('idle'); setError('')
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setStatus('loading')
    setError('')

    const res = await fetch('/api/sponsor/checkout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        text, option_a: optA, option_b: optB,
        option_c: optC, option_d: optD,
        category, sponsor_name: sponsorName,
        duration_hours: mainSlot ? 24 : duration.hours,
        slot: mainSlot ? 'main' : 'bonus',
      }),
    })

    const data = await res.json()
    if (!res.ok) {
      setStatus('error')
      setError(data.error || 'Something went wrong.')
      return
    }

    window.location.href = data.url
  }

  if (sponsoredSuccess) {
    return (
      <div className="max-w-xl mx-auto space-y-8">
        <div className="bg-[#fef3d8]/80 dark:bg-amber-950/40 backdrop-blur-sm border border-amber-200/60 dark:border-amber-800/25 rounded-2xl p-10 text-center space-y-3">
          <p className="text-3xl">🎉</p>
          <p className="text-2xl font-bold text-stone-900 dark:text-amber-50">Payment received.</p>
          <p className="text-stone-500 text-sm">Payment received. We will review your question and schedule it once approved.</p>
          <button
            onClick={() => { setSponsoredSuccess(false); resetForm() }}
            className="mt-4 text-sm text-amber-600 dark:text-amber-400 hover:underline"
          >
            Submit another
          </button>
        </div>
      </div>
    )
  }

  const canSubmit = status !== 'loading' && text.trim().length >= 5 && optA.trim() && optB.trim() && !!category

  return (
    <div className="max-w-xl mx-auto space-y-8">
      <div className="space-y-2">
        <h1 className="text-3xl font-extrabold text-stone-900 dark:text-amber-50">Sponsor a question</h1>
        <p className="text-stone-500 dark:text-stone-400">Pick a slot, write your question, and pay via Stripe. We review before it goes live.</p>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => setMainSlot(false)}
          className={`flex flex-col items-start gap-2 p-4 rounded-xl border text-left transition-all ${
            !mainSlot
              ? 'bg-amber-400 dark:bg-amber-500 border-amber-400 dark:border-amber-500 text-stone-900'
              : 'bg-white/70 dark:bg-amber-950/40 border-orange-100 dark:border-amber-700/50 text-stone-700 dark:text-amber-100 hover:border-amber-300 dark:hover:border-amber-500'
          }`}
        >
          <span className="text-xs font-bold uppercase tracking-wider opacity-70">Bonus slot</span>
          <span className="font-extrabold text-xl leading-none">from $2</span>
          <span className="text-xs leading-snug opacity-75">Shown after the main question</span>
        </button>

        <button
          type="button"
          onClick={() => setMainSlot(true)}
          className={`flex flex-col items-start gap-2 p-4 rounded-xl border text-left transition-all ${
            mainSlot
              ? 'bg-amber-400 dark:bg-amber-500 border-amber-400 dark:border-amber-500 text-stone-900'
              : 'bg-white/70 dark:bg-amber-950/40 border-orange-100 dark:border-amber-700/50 text-stone-700 dark:text-amber-100 hover:border-amber-300 dark:hover:border-amber-500'
          }`}
        >
          <span className="text-xs font-bold uppercase tracking-wider opacity-70">Main daily slot</span>
          <span className="font-extrabold text-xl leading-none">$100</span>
          <span className="text-xs leading-snug opacity-75">Your question is the day&apos;s question</span>
        </button>
      </div>

      {!mainSlot && (
        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-stone-500 dark:text-stone-400">How long should it run?</p>
          <div className="grid grid-cols-3 gap-3">
            {DURATIONS.map((d) => (
              <button
                key={d.hours}
                type="button"
                onClick={() => setDuration(d)}
                className={`flex flex-col items-center py-4 rounded-xl border font-semibold transition-all ${
                  duration.hours === d.hours
                    ? 'bg-amber-400 dark:bg-amber-500 border-amber-400 dark:border-amber-500 text-stone-900'
                    : 'bg-white/70 dark:bg-amber-950/40 border-orange-100 dark:border-amber-700/50 text-stone-700 dark:text-amber-100 hover:border-amber-300 dark:hover:border-amber-500'
                }`}
              >
                <span className="text-lg">${d.price}</span>
                <span className="text-xs mt-0.5 opacity-75">{d.label}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="border border-amber-200 dark:border-amber-800/30 rounded-xl overflow-hidden">
        <button
          type="button"
          onClick={() => setGuidelinesOpen(o => !o)}
          className="w-full flex items-center justify-between px-4 py-3 text-sm font-medium text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-900/20 hover:bg-amber-100 dark:hover:bg-amber-900/30 transition-colors"
        >
          <span>Review guidelines</span>
          <span className="text-xs">{guidelinesOpen ? '▲' : '▼'}</span>
        </button>
        {guidelinesOpen && (
          <p className="px-4 py-3 text-sm text-amber-800 dark:text-amber-300 bg-amber-50/60 dark:bg-amber-900/10">
            Inappropriate or offensive content will be rejected with no refund. Brand advertising and self-promotion will be rejected with no refund. We reserve the right to reject any submission. For all other rejections a 5% processing fee is deducted from the refund.
          </p>
        )}
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="space-y-2">
          <label className="text-sm font-medium text-stone-600 dark:text-stone-400">Question <span className="text-rose-400">*</span></label>
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Should billionaires exist?"
            rows={3}
            maxLength={100}
            required
            className={`${inputClass} resize-none`}
          />
          <p className="text-xs text-stone-400 text-right">{text.length}/100</p>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-2">
            <label className="text-sm font-medium text-stone-600 dark:text-stone-400">Option A <span className="text-rose-400">*</span></label>
            <input value={optA} onChange={(e) => setOptA(e.target.value)} required placeholder="Yes" maxLength={100} className={inputClass} />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium text-stone-600 dark:text-stone-400">Option B <span className="text-rose-400">*</span></label>
            <input value={optB} onChange={(e) => setOptB(e.target.value)} required placeholder="No" maxLength={100} className={inputClass} />
          </div>
          {extraOptions >= 1 && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-sm font-medium text-stone-600 dark:text-stone-400">Option C</label>
                {extraOptions === 1 && (
                  <button type="button" onClick={() => { setExtraOptions(0); setOptC('') }} className="text-xs text-stone-400 hover:text-rose-500 transition-colors">Remove</button>
                )}
              </div>
              <input value={optC} onChange={(e) => setOptC(e.target.value)} placeholder="Maybe" maxLength={100} className={inputClass} />
            </div>
          )}
          {extraOptions >= 2 && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-sm font-medium text-stone-600 dark:text-stone-400">Option D</label>
                <button type="button" onClick={() => { setExtraOptions(1); setOptD('') }} className="text-xs text-stone-400 hover:text-rose-500 transition-colors">Remove</button>
              </div>
              <input value={optD} onChange={(e) => setOptD(e.target.value)} placeholder="Neither" maxLength={100} className={inputClass} />
            </div>
          )}
        </div>

        {extraOptions < 2 && (
          <button type="button" onClick={() => setExtraOptions(n => n + 1)} className="text-sm text-amber-600 dark:text-amber-400 hover:underline">
            + Add option {extraOptions === 0 ? 'C' : 'D'}
          </button>
        )}

        <div className="space-y-2">
          <label className="text-sm font-medium text-stone-600 dark:text-stone-400">Category <span className="text-rose-400">*</span></label>
          <select value={category} onChange={(e) => setCategory(e.target.value)} required className={`${inputClass} appearance-none`}>
            <option value="">Select a category</option>
            {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium text-stone-600 dark:text-stone-400">Your name</label>
          <input value={sponsorName} onChange={(e) => setSponsorName(e.target.value)} placeholder="Anonymous" maxLength={50} className={inputClass} />
        </div>

        {status === 'error' && <p className="text-rose-500 text-sm">{error}</p>}

        <button
          type="submit"
          disabled={!canSubmit}
          className="w-full py-4 rounded-xl bg-amber-400 hover:bg-amber-500 text-stone-900 disabled:opacity-50 disabled:cursor-not-allowed font-bold text-lg transition-colors"
        >
          {status === 'loading' ? 'Redirecting to checkout...' : mainSlot ? 'Get the main slot ($100)' : `Sponsor for ${duration.label} ($${duration.price})`}
        </button>
        <p className="text-xs text-stone-400 text-center">Secure payment via Stripe. By submitting you agree to our review guidelines above. Approval timing is entirely at our discretion and no specific timeline is guaranteed.</p>
      </form>

    </div>
  )
}

export default function SubmitPage() {
  return (
    <Suspense>
      <SubmitPageInner />
    </Suspense>
  )
}
