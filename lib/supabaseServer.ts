import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import type { SupabaseClient } from '@supabase/supabase-js'

/**
 * Server Supabase client bound to the request cookies — for route handlers that
 * need the authenticated user (auth callback, /api/merge). Uses the anon key;
 * the session comes from the cookie, so this respects who the caller actually is.
 */
export function getSupabaseServer(): SupabaseClient {
  const cookieStore = cookies()
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll()
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options))
          } catch {
            // Called from a context where cookies can't be set — safe to ignore.
          }
        },
      },
    }
  )
}
