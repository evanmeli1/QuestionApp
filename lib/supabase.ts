import { createClient, SupabaseClient } from '@supabase/supabase-js'

export type Source = 'daily' | 'category'
export type Choice = 'a' | 'b'

export type WyrQuestion = {
  id: string
  option_a: string
  option_b: string
  category: string | null
  votes_a: number
  votes_b: number
  created_at: string
}

export type DailyQuestion = WyrQuestion & {
  day: string
  position: number
}

export type Counts = {
  a: number
  b: number
  total: number
}

/** A question plus its live counts, optionally with the viewer's prior choice. */
export type QuestionWithCounts = {
  id: string
  option_a: string
  option_b: string
  category: string | null
  source: Source
  counts: Counts
  yourChoice: Choice | null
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
