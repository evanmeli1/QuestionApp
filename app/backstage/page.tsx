'use client'

import { useState, useCallback, useRef } from 'react'
import { Reorder } from 'framer-motion'

const CATEGORIES = [
  'Politics', 'Sports', 'Tech', 'Money',
  'Society', 'Ethics', 'Relationships', 'Pop Culture', 'Other',
]

type Question = {
  id: string
  text: string
  option_a: string
  option_b: string
  option_c: string | null
  option_d: string | null
  category: string | null
  status: string
  created_at: string
}

type SponsoredSubmission = {
  id: string
  text: string
  option_a: string
  option_b: string
  option_c: string | null
  option_d: string | null
  category: string | null
  sponsor_name: string | null
  slot: 'main' | 'bonus'
  duration_hours: number | null
  amount_paid: number
  status: string
  created_at: string
}

type QueueItem = {
  id: string
  text: string
  sponsor_name: string | null
  slot: 'main' | 'bonus'
  duration_hours: number | null
  sort_order: number | null
}

type LiveQuestion = {
  id: string
  text: string
  sponsor_name: string | null
  slot: 'main' | 'bonus' | null
  status: string
  active_at: string | null
  expires_at: string | null
  goes_live_at: string | null
}

export default function AdminPage() {
  const [password, setPassword] = useState('')
  const [authed, setAuthed] = useState(false)
  const [authError, setAuthError] = useState(false)

  const [questions, setQuestions] = useState<Question[]>([])
  const [sponsored, setSponsored] = useState<SponsoredSubmission[]>([])
  const [queue, setQueue] = useState<QueueItem[]>([])
  const [liveSponsored, setLiveSponsored] = useState<LiveQuestion[]>([])
  const [tab, setTab] = useState<'questions' | 'add' | 'sponsored'>('add')
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editDraft, setEditDraft] = useState<Partial<SponsoredSubmission>>({})

  const [newQ, setNewQ] = useState({ text: '', option_a: '', option_b: '', option_c: '', option_d: '', category: '' })
  const [extraOptions, setExtraOptions] = useState(0)
  const [addStatus, setAddStatus] = useState<'idle' | 'loading' | 'done' | 'error'>('idle')
  const [addError, setAddError] = useState('')
  const [actionError, setActionError] = useState('')
  const [refundingId, setRefundingId] = useState<string | null>(null)
  const [showArchived, setShowArchived] = useState(false)

  const reorderTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const headers = { 'Content-Type': 'application/json', 'x-admin-password': password }

  const fetchData = useCallback(async () => {
    const [q, sp, bq, ls] = await Promise.all([
      fetch('/api/admin/questions', { headers }).then((r) => r.json()),
      fetch('/api/admin/sponsored', { headers }).then((r) => r.json()),
      fetch('/api/admin/bonus-queue', { headers }).then((r) => r.json()),
      fetch('/api/admin/live-sponsored', { headers }).then((r) => r.json()),
    ])
    if (!Array.isArray(q)) { setAuthError(true); return }
    setQuestions(q)
    setSponsored(Array.isArray(sp) ? sp : [])
    setQueue(Array.isArray(bq) ? bq : [])
    setLiveSponsored(Array.isArray(ls) ? ls : [])
    setAuthed(true)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [password])

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault()
    setAuthError(false)
    await fetchData()
  }

  async function handleSponsoredAction(id: string, action: 'approve' | 'reject') {
    setActionError('')
    const res = await fetch('/api/admin/sponsored', {
      method: 'PATCH',
      headers,
      body: JSON.stringify({ id, action }),
    })
    if (!res.ok) {
      const d = await res.json().catch(() => ({}))
      setActionError(d.error || 'Action failed.')
      return
    }
    setSponsored((prev) => prev.map((s) => s.id === id ? { ...s, status: action === 'approve' ? 'approved' : 'rejected' } : s))
    if (action === 'approve') {
      const [bq, ls] = await Promise.all([
        fetch('/api/admin/bonus-queue', { headers }).then((r) => r.json()),
        fetch('/api/admin/live-sponsored', { headers }).then((r) => r.json()),
      ])
      if (Array.isArray(bq)) setQueue(bq)
      if (Array.isArray(ls)) setLiveSponsored(ls)
    }
  }

  async function handleRefund(id: string) {
    setRefundingId(id)
    setActionError('')
    const res = await fetch('/api/admin/refund', {
      method: 'POST',
      headers,
      body: JSON.stringify({ id }),
    })
    setRefundingId(null)
    if (!res.ok) {
      const d = await res.json().catch(() => ({}))
      setActionError(d.error || 'Refund failed.')
    }
  }

  async function handleEditSave(id: string) {
    setActionError('')
    const sub = sponsored.find((s) => s.id === id)
    if (!sub) return
    const res = await fetch('/api/admin/sponsored', {
      method: 'PATCH',
      headers,
      body: JSON.stringify({ id, action: 'edit', ...editDraft }),
    })
    if (!res.ok) {
      const d = await res.json().catch(() => ({}))
      setActionError(d.error || 'Save failed.')
      return
    }
    setSponsored((prev) => prev.map((s) => s.id === id ? { ...s, ...editDraft } : s))
    setEditingId(null)
    setEditDraft({})
  }

  function handleReorder(newQueue: QueueItem[]) {
    setQueue(newQueue)
    if (reorderTimeoutRef.current) clearTimeout(reorderTimeoutRef.current)
    reorderTimeoutRef.current = setTimeout(() => {
      fetch('/api/admin/reorder', {
        method: 'POST',
        headers,
        body: JSON.stringify({ ids: newQueue.map((q) => q.id) }),
      })
    }, 600)
  }

  async function handleAddQuestion(e: React.FormEvent) {
    e.preventDefault()
    setAddStatus('loading')
    const res = await fetch('/api/admin/questions', {
      method: 'POST',
      headers,
      body: JSON.stringify(newQ),
    })
    if (res.ok) {
      const q = await res.json()
      setQuestions((prev) => [q, ...prev])
      setNewQ({ text: '', option_a: '', option_b: '', option_c: '', option_d: '', category: '' })
      setExtraOptions(0)
      setAddStatus('done')
      setTimeout(() => setAddStatus('idle'), 2000)
    } else {
      const errData = await res.json()
      setAddError(errData.error || 'Something went wrong. Try again.')
      setAddStatus('error')
    }
  }

  const inputClass = 'w-full bg-white dark:bg-[#1e1006] border border-orange-200 dark:border-amber-800/40 rounded-xl px-4 py-3 text-stone-900 dark:text-amber-50 placeholder-stone-400 dark:placeholder-stone-600 focus:outline-none focus:border-amber-400 dark:focus:border-amber-500 transition-colors'

  const pendingSubmissions = sponsored.filter((s) => s.status === 'pending')
  const rejectedSubmissions = sponsored.filter((s) => s.status === 'rejected')

  const now = Date.now()
  const liveNow = liveSponsored.filter((q) =>
    q.status === 'active' || (q.status === 'bonus' && q.expires_at != null && new Date(q.expires_at).getTime() > now)
  )
  const pastSponsored = liveSponsored.filter((q) =>
    q.status === 'archived' || (q.status === 'bonus' && (q.expires_at == null || new Date(q.expires_at).getTime() <= now))
  )

  if (!authed) {
    return (
      <div className="max-w-sm mx-auto mt-20 space-y-6">
        <h1 className="text-2xl font-extrabold text-center text-stone-900 dark:text-amber-50">Admin</h1>
        <form onSubmit={handleLogin} className="space-y-4">
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Password"
            className={inputClass}
          />
          {authError && <p className="text-rose-500 text-sm">Wrong password.</p>}
          <button
            type="submit"
            className="w-full py-3 rounded-xl bg-amber-400 hover:bg-amber-500 text-stone-900 font-bold transition-colors"
          >
            Enter
          </button>
        </form>
      </div>
    )
  }

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <h1 className="text-2xl font-extrabold text-stone-900 dark:text-amber-50">Admin</h1>
        <div className="flex gap-2">
          {(['add', 'questions', 'sponsored'] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`px-4 py-2 rounded-xl text-sm font-medium transition-colors ${
                tab === t
                  ? 'bg-amber-400 dark:bg-amber-500 text-stone-900'
                  : 'bg-white/60 dark:bg-amber-950/40 border border-orange-100 dark:border-amber-800/25 text-stone-500 dark:text-stone-400 hover:text-stone-800 dark:hover:text-amber-200'
              }`}
            >
              {t === 'add' ? 'Add question' : t === 'questions' ? 'Daily questions' : 'Sponsored'}
              {t === 'sponsored' && pendingSubmissions.length > 0 && (
                <span className="ml-2 bg-amber-500 text-white text-xs px-1.5 py-0.5 rounded-full">{pendingSubmissions.length}</span>
              )}
            </button>
          ))}
        </div>
      </div>

      {actionError && (
        <p className="text-rose-500 text-sm bg-rose-50 dark:bg-rose-900/20 border border-rose-200 dark:border-rose-800/30 rounded-xl px-4 py-3">{actionError}</p>
      )}

      {tab === 'add' && (
        <form onSubmit={handleAddQuestion} className="max-w-xl space-y-4">
          <div>
            <label className="text-sm font-medium text-stone-600 dark:text-stone-400 block mb-1">Question</label>
            <textarea
              value={newQ.text}
              onChange={(e) => setNewQ((p) => ({ ...p, text: e.target.value }))}
              rows={3}
              required
              placeholder="Should billionaires exist?"
              className={`${inputClass} resize-none`}
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium text-stone-600 dark:text-stone-400 block mb-1">Option A</label>
              <input value={newQ.option_a} onChange={(e) => setNewQ((p) => ({ ...p, option_a: e.target.value }))} required placeholder="Yes" className={inputClass} />
            </div>
            <div>
              <label className="text-sm font-medium text-stone-600 dark:text-stone-400 block mb-1">Option B</label>
              <input value={newQ.option_b} onChange={(e) => setNewQ((p) => ({ ...p, option_b: e.target.value }))} required placeholder="No" className={inputClass} />
            </div>
            {extraOptions >= 1 && (
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-sm font-medium text-stone-600 dark:text-stone-400">Option C</label>
                  {extraOptions === 1 && (
                    <button type="button" onClick={() => { setExtraOptions(0); setNewQ((p) => ({ ...p, option_c: '' })) }} className="text-xs text-stone-400 hover:text-rose-500 transition-colors">Remove</button>
                  )}
                </div>
                <input value={newQ.option_c} onChange={(e) => setNewQ((p) => ({ ...p, option_c: e.target.value }))} placeholder="Maybe" className={inputClass} />
              </div>
            )}
            {extraOptions >= 2 && (
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-sm font-medium text-stone-600 dark:text-stone-400">Option D</label>
                  <button type="button" onClick={() => { setExtraOptions(1); setNewQ((p) => ({ ...p, option_d: '' })) }} className="text-xs text-stone-400 hover:text-rose-500 transition-colors">Remove</button>
                </div>
                <input value={newQ.option_d} onChange={(e) => setNewQ((p) => ({ ...p, option_d: e.target.value }))} placeholder="Neither" className={inputClass} />
              </div>
            )}
          </div>
          {extraOptions < 2 && (
            <button type="button" onClick={() => setExtraOptions((n) => n + 1)} className="text-sm text-amber-600 dark:text-amber-400 hover:underline">
              + Add option {extraOptions === 0 ? 'C' : 'D'}
            </button>
          )}
          <div>
            <label className="text-sm font-medium text-stone-600 dark:text-stone-400 block mb-1">Category <span className="text-rose-400">*</span></label>
            <select value={newQ.category} onChange={(e) => setNewQ((p) => ({ ...p, category: e.target.value }))} required className={`${inputClass} appearance-none`}>
              <option value="">Select a category</option>
              {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          {addStatus === 'error' && <p className="text-rose-500 text-sm">{addError}</p>}
          <button
            type="submit"
            disabled={addStatus === 'loading'}
            className="w-full py-3 rounded-xl bg-amber-400 hover:bg-amber-500 text-stone-900 font-bold transition-colors disabled:opacity-50"
          >
            {addStatus === 'loading' ? 'Adding...' : addStatus === 'done' ? 'Added!' : 'Add question'}
          </button>
        </form>
      )}

      {tab === 'questions' && (() => {
        const active    = questions.filter((q) => q.status === 'active')
        const pending   = questions.filter((q) => q.status === 'pending' || q.status === 'candidate')
        const archived  = questions.filter((q) => q.status === 'archived')

        const QuestionRow = ({ q, dim = false }: { q: Question; dim?: boolean }) => (
          <div className={`rounded-xl border px-4 py-3 flex items-start gap-4 ${
            dim
              ? 'bg-white/40 dark:bg-white/5 border-stone-100 dark:border-white/10'
              : 'bg-[#fef3d8]/80 dark:bg-amber-950/40 border-amber-200/60 dark:border-amber-800/25'
          }`}>
            <div className="flex-1 min-w-0 space-y-0.5">
              {q.category && <p className="text-xs font-semibold text-amber-600 dark:text-amber-400 uppercase tracking-widest">{q.category}</p>}
              <p className={`text-sm font-medium truncate ${dim ? 'text-stone-500 dark:text-stone-400' : 'text-stone-800 dark:text-stone-100'}`}>{q.text}</p>
              <p className="text-xs text-stone-400">{[q.option_a, q.option_b, q.option_c, q.option_d].filter(Boolean).join(' · ')}</p>
            </div>
            <p className="text-xs text-stone-400 dark:text-stone-600 shrink-0 pt-0.5">{new Date(q.created_at).toLocaleDateString()}</p>
          </div>
        )

        return (
          <div className="space-y-8">
            {questions.length === 0 && <p className="text-stone-400 text-center py-12">No questions yet.</p>}

            {active.length > 0 && (
              <section className="space-y-2">
                <h2 className="text-sm font-semibold uppercase tracking-widest text-stone-400 dark:text-stone-500">Live now</h2>
                {active.map((q) => (
                  <div key={q.id} className="rounded-xl border border-emerald-200 dark:border-emerald-700/30 bg-emerald-50 dark:bg-emerald-900/10 px-4 py-3 flex items-start gap-3">
                    <span className="mt-1.5 w-2 h-2 rounded-full bg-emerald-400 shrink-0 animate-pulse" />
                    <div className="flex-1 min-w-0 space-y-0.5">
                      {q.category && <p className="text-xs font-semibold text-amber-600 dark:text-amber-400 uppercase tracking-widest">{q.category}</p>}
                      <p className="text-sm font-medium text-stone-800 dark:text-stone-100 truncate">{q.text}</p>
                      <p className="text-xs text-stone-400">{[q.option_a, q.option_b, q.option_c, q.option_d].filter(Boolean).join(' · ')}</p>
                    </div>
                  </div>
                ))}
              </section>
            )}

            {pending.length > 0 && (
              <section className="space-y-2">
                <h2 className="text-sm font-semibold uppercase tracking-widest text-stone-400 dark:text-stone-500">
                  Queue <span className="text-stone-300 dark:text-stone-600 font-normal normal-case tracking-normal">({pending.length})</span>
                </h2>
                {pending.map((q, i) => (
                  <div key={q.id} className="flex items-start gap-3">
                    <span className="mt-3 text-xs font-bold text-stone-300 dark:text-stone-600 w-5 text-right shrink-0">{i + 1}</span>
                    <div className="flex-1"><QuestionRow q={q} /></div>
                  </div>
                ))}
              </section>
            )}

            {archived.length > 0 && (
              <section className="space-y-2">
                <button
                  onClick={() => setShowArchived((v) => !v)}
                  className="flex items-center gap-2 text-sm font-semibold uppercase tracking-widest text-stone-400 dark:text-stone-500 hover:text-stone-600 dark:hover:text-stone-300 transition-colors"
                >
                  Archived <span className="text-stone-300 dark:text-stone-600 font-normal normal-case tracking-normal">({archived.length})</span>
                  <span className="text-xs">{showArchived ? '▲' : '▼'}</span>
                </button>
                {showArchived && archived.map((q) => (
                  <QuestionRow key={q.id} q={q} dim />
                ))}
              </section>
            )}
          </div>
        )
      })()}

      {tab === 'sponsored' && (
        <div className="space-y-8">

          {/* Live now */}
          <section className="space-y-2">
            <h2 className="text-sm font-semibold uppercase tracking-widest text-stone-400 dark:text-stone-500">Live now</h2>
            {liveNow.length === 0 && <p className="text-stone-400 dark:text-stone-600 text-sm py-1">Nothing live.</p>}
            {liveNow.map((q) => {
                const isBonus = q.slot === 'bonus'
                const expiresMs = q.expires_at ? new Date(q.expires_at).getTime() - Date.now() : null
                const minsLeft = expiresMs != null ? Math.max(0, Math.round(expiresMs / 60000)) : null
                const timeLabel = minsLeft != null
                  ? minsLeft > 60 ? `${Math.round(minsLeft / 60)}h left` : `${minsLeft}m left`
                  : null
                return (
                  <div key={q.id} className="rounded-xl border border-emerald-200 dark:border-emerald-700/30 bg-emerald-50 dark:bg-emerald-900/10 px-4 py-3 flex items-center gap-3">
                    <span className="w-2 h-2 rounded-full bg-emerald-400 shrink-0 animate-pulse" />
                    <span className={`text-xs font-semibold px-2 py-0.5 rounded-full shrink-0 ${
                      isBonus ? 'bg-orange-100 dark:bg-orange-500/20 text-orange-700 dark:text-orange-400'
                              : 'bg-stone-900 dark:bg-amber-50/20 text-amber-400 dark:text-amber-300'
                    }`}>
                      {isBonus ? 'Bonus' : 'Main'}
                    </span>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-stone-800 dark:text-stone-100 truncate">{q.text}</p>
                      {q.sponsor_name && <p className="text-xs text-stone-400">by {q.sponsor_name}</p>}
                    </div>
                    {timeLabel && <span className="text-xs text-emerald-600 dark:text-emerald-400 font-medium shrink-0">{timeLabel}</span>}
                  </div>
                )
              })}
          </section>

          {/* Pending review */}
          <section className="space-y-2">
            <h2 className="text-sm font-semibold uppercase tracking-widest text-stone-400 dark:text-stone-500">
              Pending review
              {pendingSubmissions.length > 0 && <span className="text-stone-300 dark:text-stone-600 font-normal normal-case tracking-normal ml-1">({pendingSubmissions.length})</span>}
            </h2>
            {pendingSubmissions.length === 0 && (
              <p className="text-stone-400 text-sm py-2">No pending submissions.</p>
            )}
            {pendingSubmissions.map((s) => (
              <div key={s.id} className="rounded-xl border border-amber-200/60 dark:border-amber-800/25 bg-[#fef3d8]/80 dark:bg-amber-950/40 px-4 py-3 space-y-2">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${
                    s.slot === 'main' ? 'bg-stone-900 dark:bg-amber-50/20 text-amber-400 dark:text-amber-300'
                                     : 'bg-orange-100 dark:bg-orange-500/20 text-orange-700 dark:text-orange-400'
                  }`}>
                    {s.slot === 'main' ? 'Main ($100)' : `Bonus (${s.duration_hours ?? 24}hr)`}
                  </span>
                  <span className="text-xs text-stone-400">${(s.amount_paid / 100).toFixed(2)}</span>
                  {s.sponsor_name && <span className="text-xs text-stone-400">by {s.sponsor_name}</span>}
                  <span className="text-xs text-stone-300 dark:text-stone-600 ml-auto">{new Date(s.created_at).toLocaleDateString()}</span>
                </div>

                {editingId === s.id ? (
                  <div className="space-y-2 pt-1">
                    <textarea
                      value={editDraft.text ?? s.text}
                      onChange={(e) => setEditDraft((p) => ({ ...p, text: e.target.value }))}
                      rows={2}
                      className={`${inputClass} resize-none text-sm`}
                    />
                    <div className="grid grid-cols-2 gap-2">
                      {(['option_a', 'option_b', 'option_c', 'option_d'] as const).map((k, i) => (
                        <input
                          key={k}
                          value={editDraft[k] ?? s[k] ?? ''}
                          onChange={(e) => setEditDraft((p) => ({ ...p, [k]: e.target.value }))}
                          placeholder={`Option ${['A', 'B', 'C', 'D'][i]}${i > 1 ? ' (opt)' : ''}`}
                          className={`${inputClass} text-sm`}
                        />
                      ))}
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <input value={editDraft.category ?? s.category ?? ''} onChange={(e) => setEditDraft((p) => ({ ...p, category: e.target.value }))} placeholder="Category" className={`${inputClass} text-sm`} />
                      <input value={editDraft.sponsor_name ?? s.sponsor_name ?? ''} onChange={(e) => setEditDraft((p) => ({ ...p, sponsor_name: e.target.value }))} placeholder="Sponsor name" className={`${inputClass} text-sm`} />
                    </div>
                    <div className="flex gap-2">
                      <button onClick={() => handleEditSave(s.id)} className="px-3 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-500 text-stone-900 text-sm font-semibold transition-colors">Save</button>
                      <button onClick={() => { setEditingId(null); setEditDraft({}) }} className="px-3 py-1.5 rounded-lg bg-stone-100 dark:bg-white/10 text-stone-600 dark:text-stone-400 text-sm font-semibold transition-colors">Cancel</button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-0.5">
                    <p className="text-sm font-medium text-stone-800 dark:text-stone-100">{s.text}</p>
                    <p className="text-xs text-stone-400">{[s.option_a, s.option_b, s.option_c, s.option_d].filter(Boolean).join(' · ')}</p>
                    {s.category && <p className="text-xs font-semibold text-amber-600 dark:text-amber-400 uppercase tracking-widest">{s.category}</p>}
                  </div>
                )}

                {editingId !== s.id && (
                  <div className="flex items-center gap-2 pt-1">
                    <button onClick={() => { setEditingId(s.id); setEditDraft({}) }} className="px-3 py-1.5 rounded-lg bg-stone-100 dark:bg-white/10 hover:bg-stone-200 dark:hover:bg-white/20 text-stone-600 dark:text-stone-400 text-xs font-semibold transition-colors">Edit</button>
                    <button onClick={() => handleSponsoredAction(s.id, 'approve')} className="px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-white text-xs font-semibold transition-colors">Approve</button>
                    <button onClick={() => handleSponsoredAction(s.id, 'reject')} className="px-3 py-1.5 rounded-lg bg-stone-100 dark:bg-white/10 hover:bg-stone-200 dark:hover:bg-white/20 text-stone-500 dark:text-stone-400 text-xs font-semibold transition-colors">Reject</button>
                  </div>
                )}
              </div>
            ))}
          </section>

          {/* Queue */}
          <section className="space-y-2">
            <h2 className="text-sm font-semibold uppercase tracking-widest text-stone-400 dark:text-stone-500">
              Queue {queue.length > 0 && <span className="text-stone-300 dark:text-stone-600 font-normal normal-case tracking-normal">({queue.length}) · drag to reorder</span>}
            </h2>
            {queue.length === 0 && <p className="text-stone-400 dark:text-stone-600 text-sm py-1">Nothing queued.</p>}
            <Reorder.Group axis="y" values={queue} onReorder={handleReorder} className="space-y-2">
              {queue.map((item) => (
                <Reorder.Item
                  key={item.id}
                  value={item}
                  className="rounded-xl border border-amber-200/60 dark:border-amber-800/25 bg-[#fef3d8]/80 dark:bg-amber-950/40 px-4 py-3 flex items-center gap-3 cursor-grab active:cursor-grabbing select-none"
                >
                  <svg className="w-4 h-4 shrink-0 text-stone-300 dark:text-stone-600" fill="currentColor" viewBox="0 0 16 16">
                    <path d="M2 4a1 1 0 1 1 0-2 1 1 0 0 1 0 2zm4 0a1 1 0 1 1 0-2 1 1 0 0 1 0 2zm4 0a1 1 0 1 1 0-2 1 1 0 0 1 0 2zM2 8a1 1 0 1 1 0-2 1 1 0 0 1 0 2zm4 0a1 1 0 1 1 0-2 1 1 0 0 1 0 2zm4 0a1 1 0 1 1 0-2 1 1 0 0 1 0 2zM2 12a1 1 0 1 1 0-2 1 1 0 0 1 0 2zm4 0a1 1 0 1 1 0-2 1 1 0 0 1 0 2zm4 0a1 1 0 1 1 0-2 1 1 0 0 1 0 2z"/>
                  </svg>
                  <span className={`text-xs font-semibold px-2 py-0.5 rounded-full shrink-0 ${
                    item.slot === 'main' ? 'bg-stone-900 dark:bg-amber-50/20 text-amber-400 dark:text-amber-300'
                                        : 'bg-orange-100 dark:bg-orange-500/20 text-orange-700 dark:text-orange-400'
                  }`}>
                    {item.slot === 'main' ? 'Main' : `${item.duration_hours ?? 24}hr`}
                  </span>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-stone-800 dark:text-stone-100 truncate">{item.text}</p>
                    {item.sponsor_name && <p className="text-xs text-stone-400">by {item.sponsor_name}</p>}
                  </div>
                </Reorder.Item>
              ))}
            </Reorder.Group>
          </section>

          {/* Past */}
          <section className="space-y-2">
            <h2 className="text-sm font-semibold uppercase tracking-widest text-stone-400 dark:text-stone-500">
              Past {pastSponsored.length > 0 && <span className="text-stone-300 dark:text-stone-600 font-normal normal-case tracking-normal">({pastSponsored.length})</span>}
            </h2>
            {pastSponsored.length === 0 && <p className="text-stone-400 dark:text-stone-600 text-sm py-1">No past questions.</p>}
            {pastSponsored.map((q) => {
              const isBonus = q.slot === 'bonus'
              const ranOn = q.expires_at ?? q.goes_live_at ?? q.active_at
              return (
                <div key={q.id} className="rounded-xl border border-stone-100 dark:border-white/10 bg-white/40 dark:bg-white/5 px-4 py-3 flex items-center gap-3">
                  <span className={`text-xs font-semibold px-2 py-0.5 rounded-full shrink-0 ${
                    isBonus ? 'bg-orange-100 dark:bg-orange-500/20 text-orange-700 dark:text-orange-400'
                            : 'bg-stone-900 dark:bg-amber-50/20 text-amber-400 dark:text-amber-300'
                  }`}>
                    {isBonus ? 'Bonus' : 'Main'}
                  </span>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-stone-500 dark:text-stone-400 truncate">{q.text}</p>
                    {q.sponsor_name && <p className="text-xs text-stone-400">by {q.sponsor_name}</p>}
                  </div>
                  {ranOn && <span className="text-xs text-stone-300 dark:text-stone-600 shrink-0">{new Date(ranOn).toLocaleDateString()}</span>}
                </div>
              )
            })}
          </section>

          {/* Rejected */}
          <section className="space-y-2">
            <h2 className="text-sm font-semibold uppercase tracking-widest text-stone-400 dark:text-stone-500">
              Rejected {rejectedSubmissions.length > 0 && <span className="text-stone-300 dark:text-stone-600 font-normal normal-case tracking-normal">({rejectedSubmissions.length})</span>}
            </h2>
            {rejectedSubmissions.length === 0 && <p className="text-stone-400 dark:text-stone-600 text-sm py-1">No rejected submissions.</p>}
            {rejectedSubmissions.map((s) => (
              <div key={s.id} className="rounded-xl border border-stone-100 dark:border-white/10 bg-white/40 dark:bg-white/5 px-4 py-3 flex items-center gap-3">
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-stone-500 dark:text-stone-400 truncate">{s.text}</p>
                  <p className="text-xs text-stone-400">${(s.amount_paid / 100).toFixed(2)} · {s.sponsor_name ?? 'Anonymous'} · {new Date(s.created_at).toLocaleDateString()}</p>
                </div>
                {s.amount_paid > 0 && (
                  <button
                    onClick={() => handleRefund(s.id)}
                    disabled={refundingId === s.id}
                    className="shrink-0 px-3 py-1.5 rounded-lg bg-stone-100 dark:bg-white/10 hover:bg-rose-50 dark:hover:bg-rose-500/10 text-stone-500 dark:text-stone-400 hover:text-rose-600 dark:hover:text-rose-400 text-xs font-semibold transition-colors disabled:opacity-50"
                  >
                    {refundingId === s.id ? 'Refunding...' : 'Refund'}
                  </button>
                )}
              </div>
            ))}
          </section>

        </div>
      )}
    </div>
  )
}
