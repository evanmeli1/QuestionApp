'use client'

import { useState, useCallback } from 'react'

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
  go_live_date: string | null
  created_at: string
}

export default function AdminPage() {
  const [password, setPassword] = useState('')
  const [authed, setAuthed] = useState(false)
  const [authError, setAuthError] = useState(false)

  const [questions, setQuestions] = useState<Question[]>([])
  const [sponsored, setSponsored] = useState<SponsoredSubmission[]>([])
  const [categoryVotes, setCategoryVotes] = useState<Record<string, number>>({})
  const [bonusQueue, setBonusQueue] = useState<Array<{ id: string; text: string; active_at: string; expires_at: string; sponsor_name: string | null }>>([])
  const [tab, setTab] = useState<'questions' | 'add' | 'sponsored' | 'category'>('add')
  const [goLiveDates, setGoLiveDates] = useState<Record<string, string>>({})
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editDraft, setEditDraft] = useState<Partial<SponsoredSubmission>>({})

  const [newQ, setNewQ] = useState({ text: '', option_a: '', option_b: '', option_c: '', option_d: '', category: '' })
  const [extraOptions, setExtraOptions] = useState(0)
  const [addStatus, setAddStatus] = useState<'idle' | 'loading' | 'done' | 'error'>('idle')
  const [addError, setAddError] = useState('')
  const [actionError, setActionError] = useState('')

  const headers = { 'Content-Type': 'application/json', 'x-admin-password': password }

  const fetchData = useCallback(async () => {
    const [q, sp, cv, bq] = await Promise.all([
      fetch('/api/admin/questions', { headers }).then((r) => r.json()),
      fetch('/api/admin/sponsored', { headers }).then((r) => r.json()),
      fetch('/api/category-vote').then((r) => r.json()),
      fetch('/api/admin/bonus-queue', { headers }).then((r) => r.json()),
    ])
    if (!Array.isArray(q)) { setAuthError(true); return }
    setQuestions(q)
    setSponsored(Array.isArray(sp) ? sp : [])
    setCategoryVotes(cv && typeof cv === 'object' ? cv : {})
    setBonusQueue(Array.isArray(bq) ? bq : [])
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
    const go_live_date = goLiveDates[id]
    const sub = sponsored.find(s => s.id === id)
    if (action === 'approve' && sub?.slot === 'main' && !go_live_date) {
      alert('Set a go-live date first.')
      return
    }
    const res = await fetch('/api/admin/sponsored', {
      method: 'PATCH',
      headers,
      body: JSON.stringify({ id, action, go_live_date }),
    })
    if (!res.ok) {
      const d = await res.json().catch(() => ({}))
      setActionError(d.error || 'Action failed.')
      return
    }
    setSponsored((prev) => prev.filter((s) => s.id !== id))
  }

  async function handleEditSave(id: string) {
    setActionError('')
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
          {(['add', 'questions', 'sponsored', 'category'] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`px-4 py-2 rounded-xl text-sm font-medium transition-colors ${
                tab === t
                  ? 'bg-amber-400 dark:bg-amber-500 text-stone-900'
                  : 'bg-white/60 dark:bg-amber-950/40 border border-orange-100 dark:border-amber-800/25 text-stone-500 dark:text-stone-400 hover:text-stone-800 dark:hover:text-amber-200'
              }`}
            >
              {t === 'add' ? 'Add question' : t === 'category' ? 'Category votes' : t.charAt(0).toUpperCase() + t.slice(1)}
              {t === 'sponsored' && sponsored.filter(s => s.status === 'pending').length > 0 && (
                <span className="ml-2 bg-amber-500 text-white text-xs px-1.5 py-0.5 rounded-full">{sponsored.filter(s => s.status === 'pending').length}</span>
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
              <input
                value={newQ.option_a}
                onChange={(e) => setNewQ((p) => ({ ...p, option_a: e.target.value }))}
                required
                placeholder="Yes"
                className={inputClass}
              />
            </div>
            <div>
              <label className="text-sm font-medium text-stone-600 dark:text-stone-400 block mb-1">Option B</label>
              <input
                value={newQ.option_b}
                onChange={(e) => setNewQ((p) => ({ ...p, option_b: e.target.value }))}
                required
                placeholder="No"
                className={inputClass}
              />
            </div>
            {extraOptions >= 1 && (
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-sm font-medium text-stone-600 dark:text-stone-400">Option C</label>
                  {extraOptions === 1 && (
                    <button type="button" onClick={() => { setExtraOptions(0); setNewQ(p => ({ ...p, option_c: '' })) }} className="text-xs text-stone-400 hover:text-rose-500 transition-colors">Remove</button>
                  )}
                </div>
                <input
                  value={newQ.option_c}
                  onChange={(e) => setNewQ((p) => ({ ...p, option_c: e.target.value }))}
                  placeholder="Maybe"
                  className={inputClass}
                />
              </div>
            )}
            {extraOptions >= 2 && (
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-sm font-medium text-stone-600 dark:text-stone-400">Option D</label>
                  <button type="button" onClick={() => { setExtraOptions(1); setNewQ(p => ({ ...p, option_d: '' })) }} className="text-xs text-stone-400 hover:text-rose-500 transition-colors">Remove</button>
                </div>
                <input
                  value={newQ.option_d}
                  onChange={(e) => setNewQ((p) => ({ ...p, option_d: e.target.value }))}
                  placeholder="Neither"
                  className={inputClass}
                />
              </div>
            )}
          </div>
          {extraOptions < 2 && (
            <button
              type="button"
              onClick={() => setExtraOptions((n) => n + 1)}
              className="text-sm text-amber-600 dark:text-amber-400 hover:underline"
            >
              + Add option {extraOptions === 0 ? 'C' : 'D'}
            </button>
          )}
          <div>
            <label className="text-sm font-medium text-stone-600 dark:text-stone-400 block mb-1">
              Category <span className="text-rose-400">*</span>
              <span className="ml-1 text-stone-400 dark:text-stone-500 font-normal">(required, used for community picks)</span>
            </label>
            <select
              value={newQ.category}
              onChange={(e) => setNewQ((p) => ({ ...p, category: e.target.value }))}
              required
              className={`${inputClass} appearance-none`}
            >
              <option value="">Select a category</option>
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
          {addStatus === 'error' && (
            <p className="text-rose-500 text-sm">{addError}</p>
          )}
          <button
            type="submit"
            disabled={addStatus === 'loading'}
            className="w-full py-3 rounded-xl bg-amber-400 hover:bg-amber-500 text-stone-900 font-bold transition-colors disabled:opacity-50"
          >
            {addStatus === 'loading' ? 'Adding...' : addStatus === 'done' ? 'Added!' : 'Add question'}
          </button>
        </form>
      )}

      {tab === 'questions' && (
        <div className="space-y-3">
          {questions.length === 0 && (
            <p className="text-stone-400 text-center py-12">No questions yet.</p>
          )}
          {questions.map((q) => (
            <div key={q.id} className="bg-[#fef3d8]/80 dark:bg-amber-950/40 backdrop-blur-sm border border-amber-200/60 dark:border-amber-800/25 rounded-2xl p-4 flex items-start justify-between gap-4">
              <div className="space-y-1 flex-1 min-w-0">
                {q.category && (
                  <p className="text-xs font-semibold text-amber-600 dark:text-amber-400 uppercase tracking-wider">{q.category}</p>
                )}
                <p className="font-medium text-stone-800 dark:text-stone-100 truncate">{q.text}</p>
                <p className="text-xs text-stone-400">
                  {[q.option_a, q.option_b, q.option_c, q.option_d].filter(Boolean).join(' · ')}
                </p>
              </div>
              <span className={`shrink-0 text-xs px-2.5 py-1 rounded-full font-semibold ${
                q.status === 'active'   ? 'bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-400' :
                q.status === 'archived' ? 'bg-stone-100 dark:bg-white/10 text-stone-500 dark:text-stone-500' :
                                          'bg-amber-100 dark:bg-amber-500/20 text-amber-700 dark:text-amber-400'
              }`}>
                {q.status}
              </span>
            </div>
          ))}
        </div>
      )}

      {tab === 'sponsored' && (
        <div className="space-y-4">
          {bonusQueue.length > 0 && (
            <div className="bg-white/60 dark:bg-amber-950/30 border border-orange-100 dark:border-amber-800/25 rounded-2xl p-4 space-y-2">
              <p className="text-xs font-semibold uppercase tracking-widest text-stone-400 dark:text-stone-400">Bonus queue</p>
              {bonusQueue.map((b, i) => {
                const now = Date.now()
                const activeMs = new Date(b.active_at).getTime()
                const expiresMs = new Date(b.expires_at).getTime()
                const isLive = activeMs <= now && expiresMs > now
                return (
                  <div key={b.id} className="flex items-center gap-3 text-sm">
                    <span className={`w-2 h-2 rounded-full shrink-0 ${isLive ? 'bg-emerald-400' : 'bg-stone-300 dark:bg-stone-600'}`} />
                    <span className="text-stone-700 dark:text-stone-200 truncate flex-1">{i + 1}. {b.text}{b.sponsor_name ? ` (by ${b.sponsor_name})` : ''}</span>
                    <span className="text-xs text-stone-400 shrink-0 whitespace-nowrap">
                      {isLive ? 'Live' : `Starts ${new Date(b.active_at).toLocaleString()}`}, ends {new Date(b.expires_at).toLocaleString()}
                    </span>
                  </div>
                )
              })}
            </div>
          )}
          {sponsored.length === 0 && (
            <p className="text-stone-400 text-center py-12">No sponsored submissions.</p>
          )}
          {sponsored.map((s) => (
            <div key={s.id} className="bg-[#fef3d8]/80 dark:bg-amber-950/40 backdrop-blur-sm border border-amber-200/60 dark:border-amber-800/25 rounded-2xl p-5 space-y-3">
              <div className="flex items-center gap-2 flex-wrap">
                <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${
                  s.status === 'pending' ? 'bg-amber-100 dark:bg-amber-500/20 text-amber-700 dark:text-amber-400' :
                  s.status === 'approved' ? 'bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-400' :
                  s.status === 'rejected' ? 'bg-rose-100 dark:bg-rose-500/20 text-rose-700 dark:text-rose-400' :
                  'bg-stone-100 dark:bg-white/10 text-stone-500'
                }`}>{s.status}</span>
                <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${
                  s.slot === 'main'
                    ? 'bg-stone-900 dark:bg-amber-50/20 text-amber-400 dark:text-amber-300'
                    : 'bg-orange-100 dark:bg-orange-500/20 text-orange-700 dark:text-orange-400'
                }`}>{s.slot === 'main' ? 'Main ($100)' : `Bonus (${s.duration_hours ?? 24}hr)`}</span>
                <span className="text-xs text-stone-400">${(s.amount_paid / 100).toFixed(2)} paid</span>
                {s.sponsor_name && <span className="text-xs text-stone-400">by {s.sponsor_name}</span>}
              </div>
              {editingId === s.id ? (
                <div className="space-y-2">
                  <textarea
                    value={editDraft.text ?? s.text}
                    onChange={(e) => setEditDraft(p => ({ ...p, text: e.target.value }))}
                    rows={2}
                    className={`${inputClass} resize-none text-sm`}
                  />
                  <div className="grid grid-cols-2 gap-2">
                    {(['option_a', 'option_b', 'option_c', 'option_d'] as const).map((k, i) => (
                      <input
                        key={k}
                        value={editDraft[k] ?? s[k] ?? ''}
                        onChange={(e) => setEditDraft(p => ({ ...p, [k]: e.target.value }))}
                        placeholder={`Option ${['A','B','C','D'][i]}${i > 1 ? ' (optional)' : ''}`}
                        className={`${inputClass} text-sm`}
                      />
                    ))}
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      value={editDraft.category ?? s.category ?? ''}
                      onChange={(e) => setEditDraft(p => ({ ...p, category: e.target.value }))}
                      placeholder="Category"
                      className={`${inputClass} text-sm`}
                    />
                    <input
                      value={editDraft.sponsor_name ?? s.sponsor_name ?? ''}
                      onChange={(e) => setEditDraft(p => ({ ...p, sponsor_name: e.target.value }))}
                      placeholder="Sponsor name"
                      className={`${inputClass} text-sm`}
                    />
                  </div>
                  <div className="flex gap-2">
                    <button onClick={() => handleEditSave(s.id)} className="px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-500 text-stone-900 text-sm font-semibold transition-colors">Save</button>
                    <button onClick={() => { setEditingId(null); setEditDraft({}) }} className="px-4 py-2 rounded-xl bg-stone-100 dark:bg-white/10 text-stone-600 dark:text-stone-400 text-sm font-semibold transition-colors">Cancel</button>
                  </div>
                </div>
              ) : (
                <>
                  <p className="font-medium text-stone-800 dark:text-stone-100">{s.text}</p>
                  <p className="text-xs text-stone-400">{[s.option_a, s.option_b, s.option_c, s.option_d].filter(Boolean).join(', ')}</p>
                  {s.category && <p className="text-xs font-semibold text-amber-600 dark:text-amber-400 uppercase tracking-wider">{s.category}</p>}
                </>
              )}
              <p className="text-xs text-stone-400">{new Date(s.created_at).toLocaleString()}</p>
              {s.status === 'pending' && (
                <div className="flex items-center gap-3 flex-wrap">
                  <button
                    onClick={() => { setEditingId(s.id); setEditDraft({}) }}
                    className="px-4 py-2 rounded-xl bg-stone-100 dark:bg-white/10 hover:bg-stone-200 dark:hover:bg-white/20 text-stone-600 dark:text-stone-400 text-sm font-semibold transition-colors"
                  >
                    Edit
                  </button>
                  {s.slot === 'main' && (
                    <input
                      type="date"
                      value={goLiveDates[s.id] ?? ''}
                      onChange={(e) => setGoLiveDates(prev => ({ ...prev, [s.id]: e.target.value }))}
                      className="bg-white dark:bg-[#1e1006] border border-orange-200 dark:border-amber-800/40 rounded-xl px-3 py-2 text-stone-900 dark:text-amber-50 text-sm focus:outline-none focus:border-amber-400 transition-colors"
                    />
                  )}
                  <button
                    onClick={() => handleSponsoredAction(s.id, 'approve')}
                    className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-white text-sm font-semibold transition-colors"
                  >
                    {s.slot === 'bonus' ? 'Approve (queued)' : 'Approve'}
                  </button>
                  <button
                    onClick={() => handleSponsoredAction(s.id, 'reject')}
                    className="px-4 py-2 rounded-xl bg-stone-100 dark:bg-white/10 hover:bg-stone-200 dark:hover:bg-white/20 text-stone-600 dark:text-stone-400 text-sm font-semibold transition-colors"
                  >
                    Reject & Refund
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {tab === 'category' && (
        <div className="space-y-3 max-w-xl">
          {Object.keys(categoryVotes).length === 0 && (
            <p className="text-stone-400 text-center py-12">No votes yet today.</p>
          )}
          {(() => {
            const total = Object.values(categoryVotes).reduce((s, n) => s + n, 0)
            return CATEGORIES.map((cat) => {
              const count = categoryVotes[cat] ?? 0
              const pct = total === 0 ? 0 : Math.round((count / total) * 100)
              return (
                <div key={cat} className="bg-[#fef3d8]/80 dark:bg-amber-950/40 backdrop-blur-sm border border-amber-200/60 dark:border-amber-800/25 rounded-xl px-4 py-3 flex items-center gap-4">
                  <span className="text-sm font-semibold text-stone-700 dark:text-stone-200 w-28 shrink-0">{cat}</span>
                  <div className="flex-1 bg-stone-100 dark:bg-white/10 rounded-full h-2 overflow-hidden">
                    <div className="bg-amber-400 h-2 rounded-full transition-all" style={{ width: `${pct}%` }} />
                  </div>
                  <span className="text-sm text-stone-500 dark:text-stone-400 w-16 text-right shrink-0">{count} ({pct}%)</span>
                </div>
              )
            })
          })()}
          <p className="text-xs text-stone-400 text-center pt-2">
            Total votes today: {Object.values(categoryVotes).reduce((s, n) => s + n, 0).toLocaleString()}
          </p>
        </div>
      )}
    </div>
  )
}
