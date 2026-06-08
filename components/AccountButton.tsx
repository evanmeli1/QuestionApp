'use client'

import { useState, useEffect } from 'react'
import { createPortal } from 'react-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { getSupabaseBrowser } from '@/lib/supabaseBrowser'
import { playClick } from '@/lib/sfx'

export default function AccountButton() {
  const [email, setEmail] = useState<string | null>(null)
  const [open, setOpen] = useState(false)

  useEffect(() => {
    const supabase = getSupabaseBrowser()
    supabase.auth.getUser().then(({ data }) => setEmail(data.user?.email ?? null))
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_e, session) =>
      setEmail(session?.user?.email ?? null)
    )
    return () => subscription.unsubscribe()
  }, [])

  async function signOut() {
    await getSupabaseBrowser().auth.signOut()
  }

  if (email) {
    return (
      <button
        onClick={signOut}
        title={email}
        className="px-3 py-1.5 rounded-full border-2 border-ink hover:bg-ink hover:text-paper transition-colors"
      >
        Sign out
      </button>
    )
  }

  return (
    <>
      <button
        onClick={() => { playClick(); setOpen(true) }}
        className="px-3 py-1.5 rounded-full border-2 border-ink hover:bg-ink hover:text-paper transition-colors"
      >
        Sign in
      </button>
      <AnimatePresence>{open && <LoginModal onClose={() => setOpen(false)} />}</AnimatePresence>
    </>
  )
}

function GoogleG() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden>
      <path fill="#4285F4" d="M17.64 9.2c0-.64-.06-1.25-.16-1.84H9v3.48h4.84a4.14 4.14 0 0 1-1.8 2.72v2.26h2.92c1.7-1.57 2.68-3.88 2.68-6.62z" />
      <path fill="#34A853" d="M9 18c2.43 0 4.47-.8 5.96-2.18l-2.92-2.26c-.81.54-1.84.86-3.04.86-2.34 0-4.32-1.58-5.03-3.7H.96v2.33A9 9 0 0 0 9 18z" />
      <path fill="#FBBC05" d="M3.97 10.72a5.4 5.4 0 0 1 0-3.44V4.95H.96a9 9 0 0 0 0 8.1l3.01-2.33z" />
      <path fill="#EA4335" d="M9 3.58c1.32 0 2.5.45 3.44 1.35l2.58-2.58C13.46.9 11.42 0 9 0A9 9 0 0 0 .96 4.95l3.01 2.33C4.68 5.16 6.66 3.58 9 3.58z" />
    </svg>
  )
}

function LoginModal({ onClose }: { onClose: () => void }) {
  const [mounted, setMounted] = useState(false)
  const [value, setValue] = useState('')
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle')
  const [error, setError] = useState('')

  useEffect(() => setMounted(true), [])

  async function withGoogle() {
    playClick()
    const { error } = await getSupabaseBrowser().auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: `${window.location.origin}/auth/callback` },
    })
    if (error) {
      setStatus('error')
      setError(error.message)
    }
    // On success the browser redirects to Google, so nothing more to do here.
  }

  async function sendLink(e: React.FormEvent) {
    e.preventDefault()
    setStatus('sending')
    setError('')
    const { error } = await getSupabaseBrowser().auth.signInWithOtp({
      email: value.trim(),
      options: { emailRedirectTo: `${window.location.origin}/auth/callback` },
    })
    if (error) {
      setStatus('error')
      setError(error.message)
    } else {
      setStatus('sent')
    }
  }

  if (!mounted) return null

  return createPortal(
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 backdrop-blur-sm p-4"
    >
      <motion.div
        initial={{ scale: 0.92, y: 12 }}
        animate={{ scale: 1, y: 0 }}
        exit={{ scale: 0.92, y: 12 }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-sm rounded-4xl bg-paper border-[3px] border-ink shadow-pop-lg p-6 space-y-4"
      >
        <div className="space-y-1">
          <h2 className="font-display text-2xl font-extrabold">Save your progress</h2>
          <p className="text-sm text-ink/60 font-medium">
            Keep your history across devices. No password.
          </p>
        </div>

        {status === 'sent' ? (
          <div className="text-center py-4 space-y-2">
            <div className="text-3xl">📬</div>
            <p className="font-display font-extrabold">Check your email</p>
            <p className="text-sm text-ink/60 font-medium">We sent a sign-in link to {value}.</p>
            <button onClick={onClose} className="mt-2 text-sm text-teal font-extrabold">Done</button>
          </div>
        ) : (
          <div className="space-y-3">
            <button
              onClick={withGoogle}
              className="press w-full flex items-center justify-center gap-2.5 py-3 rounded-2xl bg-cream text-coal font-display font-extrabold border-[3px] border-ink shadow-pop-sm"
            >
              <GoogleG />
              Continue with Google
            </button>

            <div className="flex items-center gap-3 text-xs font-bold text-ink/40">
              <span className="flex-1 h-px bg-ink/15" />
              OR EMAIL
              <span className="flex-1 h-px bg-ink/15" />
            </div>

            <form onSubmit={sendLink} className="space-y-3">
              <input
                type="email"
                required
                value={value}
                onChange={(e) => setValue(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-2xl border-2 border-ink bg-paper px-4 py-3 font-medium placeholder:text-ink/40 focus:outline-none focus:shadow-pop-sm transition-shadow"
              />
              {status === 'error' && <p className="text-coral text-sm font-semibold">{error}</p>}
              <button
                type="submit"
                disabled={status === 'sending'}
                className="press w-full py-3 rounded-2xl bg-ink text-paper font-display font-extrabold border-[3px] border-ink shadow-pop disabled:opacity-60"
              >
                {status === 'sending' ? 'Sending…' : 'Send magic link'}
              </button>
            </form>

            <button type="button" onClick={onClose} className="w-full text-sm text-ink/50 font-semibold">
              Maybe later
            </button>
          </div>
        )}
      </motion.div>
    </motion.div>,
    document.body
  )
}
