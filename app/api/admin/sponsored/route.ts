import { NextRequest, NextResponse } from 'next/server'
import { getServiceClient } from '@/lib/supabase'
import { checkAdminAuth } from '@/lib/adminAuth'
import { assertContentTypeJson, sanitizeText } from '@/lib/validate'

function getClientIP(req: NextRequest): string {
  return (
    req.ip ||
    req.headers.get('x-real-ip') ||
    req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    '0.0.0.0'
  )
}

export async function GET(req: NextRequest) {
  const auth = await checkAdminAuth(req, getClientIP(req))
  if (!auth.ok) return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 })

  const db = getServiceClient()
  const { data, error } = await db
    .from('sponsored_submissions')
    .select('*')
    .order('created_at', { ascending: false })

  if (error) return NextResponse.json({ error: 'Server error.' }, { status: 500 })
  return NextResponse.json(data ?? [])
}

export async function PATCH(req: NextRequest) {
  if (!assertContentTypeJson(req.headers.get('content-type'))) {
    return NextResponse.json({ error: 'Invalid content type.' }, { status: 415 })
  }

  const auth = await checkAdminAuth(req, getClientIP(req))
  if (!auth.ok) return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 })

  let body: unknown
  try { body = await req.json() } catch {
    return NextResponse.json({ error: 'Invalid JSON.' }, { status: 400 })
  }

  const { id, action, text, option_a, option_b, option_c, option_d, category, sponsor_name } = body as Record<string, unknown>

  if (typeof id !== 'string') {
    return NextResponse.json({ error: 'Invalid request.' }, { status: 400 })
  }

  const db = getServiceClient()
  const { data: sub, error: fetchError } = await db
    .from('sponsored_submissions')
    .select('*')
    .eq('id', id)
    .single()

  if (fetchError || !sub) {
    return NextResponse.json({ error: 'Submission not found.' }, { status: 404 })
  }

  if (action === 'edit') {
    const { error } = await db.from('sponsored_submissions').update({
      text: typeof text === 'string' ? sanitizeText(text) : sub.text,
      option_a: typeof option_a === 'string' ? sanitizeText(option_a) : sub.option_a,
      option_b: typeof option_b === 'string' ? sanitizeText(option_b) : sub.option_b,
      option_c: typeof option_c === 'string' && option_c.trim() ? sanitizeText(option_c) : null,
      option_d: typeof option_d === 'string' && option_d.trim() ? sanitizeText(option_d) : null,
      category: typeof category === 'string' ? category : sub.category,
      sponsor_name: typeof sponsor_name === 'string' ? sanitizeText(sponsor_name) || null : sub.sponsor_name,
    }).eq('id', id)

    if (error) return NextResponse.json({ error: 'Failed to update submission.' }, { status: 500 })
    return NextResponse.json({ ok: true })
  }

  if (action === 'approve') {
    const isBonus = sub.slot !== 'main'
    const now = new Date()

    if (isBonus) {
      const durationHours = sub.duration_hours ?? 24

      // Check if a bonus question is currently live
      const { data: liveBonus } = await db
        .from('questions')
        .select('id')
        .eq('is_sponsored', true)
        .eq('status', 'bonus')
        .gt('expires_at', now.toISOString())
        .maybeSingle()

      const goLive = !liveBonus

      // Next sort_order for the queue
      const { data: lastInQueue } = await db
        .from('questions')
        .select('sort_order')
        .eq('is_sponsored', true)
        .eq('slot', 'bonus')
        .eq('status', 'pending')
        .order('sort_order', { ascending: false })
        .limit(1)
        .maybeSingle()

      const nextOrder = ((lastInQueue?.sort_order) ?? -1) + 1
      const expiresAt = goLive
        ? new Date(now.getTime() + durationHours * 3600 * 1000).toISOString()
        : null

      const { error: insertError } = await db.from('questions').insert({
        text: sub.text,
        option_a: sub.option_a,
        option_b: sub.option_b,
        option_c: sub.option_c || null,
        option_d: sub.option_d || null,
        category: sub.category,
        is_sponsored: true,
        sponsor_name: sub.sponsor_name,
        slot: 'bonus',
        duration_hours: durationHours,
        status: goLive ? 'bonus' : 'pending',
        sort_order: goLive ? null : nextOrder,
        active_at: goLive ? now.toISOString() : null,
        expires_at: expiresAt,
      })

      if (insertError) {
        console.error('Bonus approve insert error:', insertError)
        return NextResponse.json({ error: 'Failed to activate bonus question.' }, { status: 500 })
      }
    } else {
      // Main slot — check if a sponsored main question is currently live
      const { data: liveMain } = await db
        .from('questions')
        .select('id')
        .eq('is_sponsored', true)
        .eq('slot', 'main')
        .eq('status', 'active')
        .maybeSingle()

      const goLive = !liveMain

      const { data: lastInQueue } = await db
        .from('questions')
        .select('sort_order')
        .eq('is_sponsored', true)
        .eq('slot', 'main')
        .eq('status', 'pending')
        .order('sort_order', { ascending: false })
        .limit(1)
        .maybeSingle()

      const nextOrder = ((lastInQueue?.sort_order) ?? -1) + 1

      const { error: insertError } = await db.from('questions').insert({
        text: sub.text,
        option_a: sub.option_a,
        option_b: sub.option_b,
        option_c: sub.option_c || null,
        option_d: sub.option_d || null,
        category: sub.category,
        is_sponsored: true,
        sponsor_name: sub.sponsor_name,
        slot: 'main',
        duration_hours: 24,
        status: goLive ? 'active' : 'pending',
        sort_order: goLive ? null : nextOrder,
        goes_live_at: goLive ? now.toISOString() : null,
      })

      if (insertError) {
        console.error('Main approve insert error:', insertError)
        return NextResponse.json({ error: 'Failed to activate question.' }, { status: 500 })
      }
    }

    await db.from('sponsored_submissions').update({ status: 'approved' }).eq('id', id)
    return NextResponse.json({ ok: true })
  }

  if (action === 'reject') {
    await db.from('sponsored_submissions').update({ status: 'rejected' }).eq('id', id)
    return NextResponse.json({ ok: true })
  }

  return NextResponse.json({ error: 'Invalid action.' }, { status: 400 })
}
