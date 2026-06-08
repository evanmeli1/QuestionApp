'use client'

import { useEffect, useRef } from 'react'
import { getSupabaseBrowser } from '@/lib/supabaseBrowser'
import { getDeviceId, setVoterOverride, clearVoterOverride } from '@/lib/voter'

/**
 * Bridges Supabase auth state to the voter id. On sign-in it switches the active
 * voter to the account and folds the anonymous device history in (once). On
 * sign-out it reverts to the device id. Renders nothing.
 */
export default function AuthProvider() {
  const mergedFor = useRef<string | null>(null)

  useEffect(() => {
    const supabase = getSupabaseBrowser()

    async function handleSignedIn(userId: string) {
      setVoterOverride(userId)
      if (mergedFor.current === userId) return
      mergedFor.current = userId
      try {
        await fetch('/api/merge', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ deviceId: getDeviceId() }),
        })
      } catch {
        // Non-fatal — the account still works, history just isn't merged yet.
      }
    }

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user) handleSignedIn(session.user.id)
      else {
        mergedFor.current = null
        clearVoterOverride()
      }
    })

    return () => subscription.unsubscribe()
  }, [])

  return null
}
