import { NextRequest, NextResponse } from 'next/server'
import { getSupabaseServer } from '@/lib/supabaseServer'
import { getServiceClient } from '@/lib/supabase'
import { rateLimit } from '@/lib/rateLimit'
import { hashIP } from '@/lib/hashIP'
import { getClientIP } from '@/lib/ip'
import { assertContentTypeJson } from '@/lib/validate'

export const dynamic = 'force-dynamic'

const DEVICE_RE = /^[A-Za-z0-9-]{8,64}$/

/**
 * Fold an anonymous device's vote history into the logged-in account.
 * The account is taken from the verified session cookie — the client only
 * supplies the device id to merge from, so it can never write to another user.
 */
export async function POST(req: NextRequest) {
  if (!assertContentTypeJson(req.headers.get('content-type'))) {
    return NextResponse.json({ error: 'Invalid content type.' }, { status: 415 })
  }

  const limit = await rateLimit(`merge:${hashIP(getClientIP(req))}`, 20, 60)
  if (!limit.allowed) {
    return NextResponse.json(
      { error: 'Too many requests. Slow down.' },
      { status: 429, headers: { 'Retry-After': String(limit.retryAfterSeconds) } }
    )
  }

  const supabase = getSupabaseServer()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Not signed in.' }, { status: 401 })

  let body: unknown
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON.' }, { status: 400 })
  }
  const deviceId = (body as Record<string, unknown>)?.deviceId
  if (typeof deviceId !== 'string' || !DEVICE_RE.test(deviceId)) {
    return NextResponse.json({ error: 'Invalid device id.' }, { status: 400 })
  }

  const voterId = `user:${user.id}`
  if (deviceId === voterId) return NextResponse.json({ merged: 0 })

  const db = getServiceClient()

  // Make sure a profile row exists for this account.
  await db.from('profiles').upsert({ user_id: user.id }, { onConflict: 'user_id', ignoreDuplicates: true })

  // Pull the device's history and re-key it to the account; the account's own
  // prior votes win on conflict (ignoreDuplicates), then drop the device rows.
  const { data: rows } = await db
    .from('vote_history')
    .select('source, question_id, choice, last_seen_at')
    .eq('voter_id', deviceId)

  if (!rows || rows.length === 0) return NextResponse.json({ merged: 0 })

  const reKeyed = rows.map((r) => ({ ...r, voter_id: voterId }))
  const { error: upsertErr } = await db
    .from('vote_history')
    .upsert(reKeyed, { onConflict: 'voter_id,source,question_id', ignoreDuplicates: true })
  if (upsertErr) {
    console.error('Merge upsert error:', upsertErr)
    return NextResponse.json({ error: 'Merge failed.' }, { status: 500 })
  }

  await db.from('vote_history').delete().eq('voter_id', deviceId)

  return NextResponse.json({ merged: rows.length })
}
