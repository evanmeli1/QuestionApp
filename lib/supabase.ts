import { createClient, SupabaseClient } from '@supabase/supabase-js'

export type Question = {
  id: string
  text: string
  category: string | null
  option_a: string
  option_b: string
  option_c: string | null
  option_d: string | null
  is_sponsored: boolean
  sponsor_name: string | null
  slot: 'main' | 'bonus' | null
  duration_hours: number | null
  sort_order: number | null
  status: 'pending' | 'candidate' | 'active' | 'archived' | 'bonus'
  goes_live_at: string | null
  active_at: string | null
  expires_at: string | null
  created_at: string
}

export type VoteCounts = {
  a: number
  b: number
  c: number
  d: number
  total: number
}

export type Submission = {
  id: string
  text: string
  submitted_at: string
  status: 'pending' | 'approved' | 'rejected'
}

export function createBrowserClient(): SupabaseClient {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  )
}

export function getServiceClient(): SupabaseClient {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  )
}
