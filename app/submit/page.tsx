'use client'

import { useState, useEffect } from 'react'
import { useSearchParams } from 'next/navigation'
import { Suspense } from 'react'

const CATEGORIES = ['Politics', 'Ethics', 'Tech', 'Society', 'Money', 'Relationships', 'Sports', 'Pop Culture', 'Other']

const inputClass = 'w-full bg-white dark:bg-[#1e1006] border border-orange-200 dark:border-amber-800/40 rounded-xl px-4 py-3 text-stone-900 dark:text-amber-50 placeholder-stone-400 dark:placeholder-stone-600 focus:outline-none focus:border-amber-400 dark:focus:border-amber-500 transition-colors'

function SubmitPageInner() {
  const searchParams = useSearchParams()
  const [tab, setTab] = useState<'free' | 'sponsor'>(
    searchParams.get('tab') === 'sponsor' ? 'sponsor' : 'free'
  )

  // Free submission state
  const [text, setText] = useState('')
  const [category, setCategory] = useState('')
  const [status, setStatus] = useState<'idle' | 'loading' | 'done' | 'error'>('idle')
  const [errorMsg, setErrorMsg] = useState('')

  // Sponsor state
  const [sText, setSText] = useState('')
  const [sOptA, setSOptA] = useState('')
  const [sOptB, setSOptB] = useState('')
  const [sOptC, setSOptC] = useState('')
  const [sOptD, setSOptD] = useState('')
  const [sCategory, setSCategory] = useState('')
  const [sSponsorName, setSSponsorName] = useState('')
  const [sExtraOptions, setSExtraOptions] = useState(0)
  const [sStatus, setSStatus] = useState<'idle' | 'loading' | 'error'>('idle')
  const [sError, setSError] = useState('')

  // Show success state if redirected back from Stripe
  const [sponsoredSuccess, setSponsoredSuccess] = useState(false)
  useEffect(() => {
    if (searchParams.get('sponsored') === 'success') {
      setSponsoredSuccess(true)
    }
  }, [searchParams])

  async function handleFreeSubmit(e: React.FormEvent) {
    e.preventDefault()
    setStatus('loading')
    setErrorMsg('')

    const res = await fetch('/api/submit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, category }),
    })

    const data = await res.json()
    if (!res.ok) {
      setStatus('error')
      setErrorMsg(data.error || 'Something went wrong.')
      return
    }

    setStatus('done')
    setText('')
    setCategory('')
  }

  async function handleSponsorSubmit(e: React.FormEvent) {
    e.preventDefault()
    setSStatus('loading')
    setSError('')

    const res = await fetch('/api/sponsor/checkout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        text: sText,
        option_a: sOptA,
        option_b: sOptB,
        option_c: sOptC,
        option_d: sOptD,
        category: sCategory,
        sponsor_name: sSponsorName,
      }),
    })

    const data = await res.json()
    if (!res.ok) {
      setSStatus('error')
      setSError(data.error || 'Something went wrong.')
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
          <p className="text-stone-500 text-sm">We&apos;ll review your question and schedule it. You&apos;ll see it go live on its assigned day with a Sponsored badge.</p>
          <button
            onClick={() => setSponsoredSuccess(false)}
            className="mt-4 text-sm text-amber-600 dark:text-amber-400 hover:underline"
          >
            Submit another
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-xl mx-auto space-y-8">
      <div className="space-y-2">
        <h1 className="text-3xl font-extrabold text-stone-900 dark:text-amber-50">Drop a question</h1>
        <p className="text-stone-500">Got a burning question for the world? Send it.</p>
      </div>

      {/* Tab toggle */}
      <div className="flex gap-2 p-1 bg-orange-100/60 dark:bg-amber-950/40 rounded-xl">
        <button
          onClick={() => setTab('free')}
          className={`flex-1 py-2.5 rounded-lg text-sm font-semibold transition-colors ${
            tab === 'free'
              ? 'bg-white dark:bg-amber-900/60 text-stone-900 dark:text-amber-50 shadow-sm'
              : 'text-stone-500 dark:text-stone-400 hover:text-stone-700 dark:hover:text-stone-300'
          }`}
        >
          Free submission
        </button>
        <button
          onClick={() => setTab('sponsor')}
          className={`flex-1 py-2.5 rounded-lg text-sm font-semibold transition-colors ${
            tab === 'sponsor'
              ? 'bg-amber-400 dark:bg-amber-500 text-stone-900 shadow-sm'
              : 'text-stone-500 dark:text-stone-400 hover:text-stone-700 dark:hover:text-stone-300'
          }`}
        >
          Sponsor a question — $1
        </button>
      </div>

      {tab === 'free' && (
        status === 'done' ? (
          <div className="bg-[#fef3d8]/80 dark:bg-amber-950/40 backdrop-blur-sm border border-amber-200/60 dark:border-amber-800/25 rounded-2xl p-8 text-center space-y-3">
            <p className="text-2xl font-bold text-stone-900 dark:text-amber-50">Submitted.</p>
            <p className="text-stone-500 text-sm">We&apos;ll review it and add it to the queue if it&apos;s a banger.</p>
            <button
              onClick={() => setStatus('idle')}
              className="mt-4 text-sm text-amber-600 dark:text-amber-400 hover:underline"
            >
              Submit another
            </button>
          </div>
        ) : (
          <form onSubmit={handleFreeSubmit} className="space-y-5">
            <div className="space-y-2">
              <label className="text-sm font-medium text-stone-600 dark:text-stone-400">Your question</label>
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
            <div className="space-y-2">
              <label className="text-sm font-medium text-stone-600 dark:text-stone-400">Category (optional)</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className={`${inputClass} appearance-none`}
              >
                <option value="">No category</option>
                {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            {status === 'error' && <p className="text-rose-500 text-sm">{errorMsg}</p>}
            <button
              type="submit"
              disabled={status === 'loading' || text.trim().length < 10}
              className="w-full py-4 rounded-xl bg-amber-400 hover:bg-amber-500 text-stone-900 disabled:opacity-50 disabled:cursor-not-allowed font-bold text-lg transition-colors"
            >
              {status === 'loading' ? 'Submitting...' : 'Submit question'}
            </button>
            <p className="text-xs text-stone-400 text-center">Anonymous. No account needed. Goes into review queue — no guarantee of being picked.</p>
          </form>
        )
      )}

      {tab === 'sponsor' && (
        <form onSubmit={handleSponsorSubmit} className="space-y-5">
          <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800/30 rounded-xl px-4 py-3 text-sm text-amber-800 dark:text-amber-300">
            <p>Pay $1 and your question gets a guaranteed day on the site with a Sponsored tag. We review within 24 hours — full refund if we pass on it.</p>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-stone-600 dark:text-stone-400">Question</label>
            <textarea
              value={sText}
              onChange={(e) => setSText(e.target.value)}
              placeholder="Should billionaires exist?"
              rows={3}
              maxLength={100}
              required
              className={`${inputClass} resize-none`}
            />
            <p className="text-xs text-stone-400 text-right">{sText.length}/100</p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <label className="text-sm font-medium text-stone-600 dark:text-stone-400">Option A</label>
              <input value={sOptA} onChange={(e) => setSOptA(e.target.value)} required placeholder="Yes" maxLength={100} className={inputClass} />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-stone-600 dark:text-stone-400">Option B</label>
              <input value={sOptB} onChange={(e) => setSOptB(e.target.value)} required placeholder="No" maxLength={100} className={inputClass} />
            </div>
            {sExtraOptions >= 1 && (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-sm font-medium text-stone-600 dark:text-stone-400">Option C</label>
                  {sExtraOptions === 1 && (
                    <button type="button" onClick={() => { setSExtraOptions(0); setSOptC('') }} className="text-xs text-stone-400 hover:text-rose-500 transition-colors">Remove</button>
                  )}
                </div>
                <input value={sOptC} onChange={(e) => setSOptC(e.target.value)} placeholder="Maybe" maxLength={100} className={inputClass} />
              </div>
            )}
            {sExtraOptions >= 2 && (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-sm font-medium text-stone-600 dark:text-stone-400">Option D</label>
                  <button type="button" onClick={() => { setSExtraOptions(1); setSOptD('') }} className="text-xs text-stone-400 hover:text-rose-500 transition-colors">Remove</button>
                </div>
                <input value={sOptD} onChange={(e) => setSOptD(e.target.value)} placeholder="Neither" maxLength={100} className={inputClass} />
              </div>
            )}
          </div>

          {sExtraOptions < 2 && (
            <button type="button" onClick={() => setSExtraOptions(n => n + 1)} className="text-sm text-amber-600 dark:text-amber-400 hover:underline">
              + Add option {sExtraOptions === 0 ? 'C' : 'D'}
            </button>
          )}

          <div className="space-y-2">
            <label className="text-sm font-medium text-stone-600 dark:text-stone-400">Category <span className="text-rose-400">*</span></label>
            <select value={sCategory} onChange={(e) => setSCategory(e.target.value)} required className={`${inputClass} appearance-none`}>
              <option value="">Select a category</option>
              {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-stone-600 dark:text-stone-400">Your name <span className="text-stone-400 font-normal">(optional — shown as "Sponsored by X")</span></label>
            <input value={sSponsorName} onChange={(e) => setSSponsorName(e.target.value)} placeholder="Anonymous" maxLength={50} className={inputClass} />
          </div>

          {sStatus === 'error' && <p className="text-rose-500 text-sm">{sError}</p>}

          <button
            type="submit"
            disabled={sStatus === 'loading' || sText.trim().length < 5 || !sOptA.trim() || !sOptB.trim() || !sCategory}
            className="w-full py-4 rounded-xl bg-amber-400 hover:bg-amber-500 text-stone-900 disabled:opacity-50 disabled:cursor-not-allowed font-bold text-lg transition-colors"
          >
            {sStatus === 'loading' ? 'Redirecting to checkout...' : 'Sponsor this question — $1'}
          </button>
          <p className="text-xs text-stone-400 text-center">Secure payment via Stripe. Full refund if we can&apos;t run your question.</p>
        </form>
      )}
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
