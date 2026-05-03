import { NextRequest, NextResponse } from 'next/server'
import Stripe from 'stripe'
import { getServiceClient } from '@/lib/supabase'
import { checkAdminAuth } from '@/lib/adminAuth'
import { assertContentTypeJson } from '@/lib/validate'

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!)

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

  const { id, action, go_live_date, text, option_a, option_b, option_c, option_d, category, sponsor_name } = body as Record<string, unknown>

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
      text: typeof text === 'string' ? text.trim() : sub.text,
      option_a: typeof option_a === 'string' ? option_a.trim() : sub.option_a,
      option_b: typeof option_b === 'string' ? option_b.trim() : sub.option_b,
      option_c: typeof option_c === 'string' && option_c.trim() ? option_c.trim() : null,
      option_d: typeof option_d === 'string' && option_d.trim() ? option_d.trim() : null,
      category: typeof category === 'string' ? category : sub.category,
      sponsor_name: typeof sponsor_name === 'string' ? sponsor_name.trim() || null : sub.sponsor_name,
    }).eq('id', id)

    if (error) return NextResponse.json({ error: 'Failed to update submission.' }, { status: 500 })
    return NextResponse.json({ ok: true })
  }

  if (action === 'approve') {
    const isBonus = sub.slot !== 'main'

    if (isBonus) {
      const durationHours = sub.duration_hours ?? 24

      // Find the latest expires_at in the current bonus queue so we can append after it
      const { data: lastInQueue } = await db
        .from('questions')
        .select('expires_at')
        .eq('status', 'bonus')
        .order('expires_at', { ascending: false })
        .limit(1)
        .maybeSingle()

      const now = new Date()
      const activeAt = lastInQueue?.expires_at && new Date(lastInQueue.expires_at) > now
        ? new Date(lastInQueue.expires_at)
        : now
      const expiresAt = new Date(activeAt.getTime() + durationHours * 60 * 60 * 1000)

      const { error: insertError } = await db.from('questions').insert({
        text: sub.text,
        option_a: sub.option_a,
        option_b: sub.option_b,
        option_c: sub.option_c || null,
        option_d: sub.option_d || null,
        category: sub.category,
        is_sponsored: true,
        sponsor_name: sub.sponsor_name,
        status: 'bonus',
        active_at: activeAt.toISOString(),
        expires_at: expiresAt.toISOString(),
      })

      if (insertError) {
        console.error('Bonus approve insert error:', insertError)
        return NextResponse.json({ error: 'Failed to activate bonus question.' }, { status: 500 })
      }

      await db.from('sponsored_submissions').update({ status: 'approved' }).eq('id', id)
      return NextResponse.json({ ok: true })
    }

    // Main slot
    if (!go_live_date || typeof go_live_date !== 'string') {
      return NextResponse.json({ error: 'go_live_date is required to approve a main slot.' }, { status: 400 })
    }

    const { error: insertError } = await db.from('questions').insert({
      text: sub.text,
      option_a: sub.option_a,
      option_b: sub.option_b,
      option_c: sub.option_c || null,
      option_d: sub.option_d || null,
      category: sub.category,
      is_sponsored: true,
      sponsor_name: sub.sponsor_name,
      status: 'pending',
      goes_live_at: new Date(`${go_live_date}T12:00:00-08:00`).toISOString(),
    })

    if (insertError) {
      console.error('Main approve insert error:', insertError)
      return NextResponse.json({ error: 'Failed to schedule question.' }, { status: 500 })
    }

    await db.from('sponsored_submissions').update({ status: 'approved', go_live_date }).eq('id', id)
    return NextResponse.json({ ok: true })
  }

  if (action === 'reject') {
    if (sub.stripe_payment_intent) {
      try {
        const refundAmount = Math.floor(sub.amount_paid * 0.95)
        await stripe.refunds.create({ payment_intent: sub.stripe_payment_intent, amount: refundAmount })
      } catch (err) {
        console.error('Refund error:', err)
        return NextResponse.json({ error: 'Refund failed. Refund manually in Stripe dashboard.' }, { status: 500 })
      }
    }

    await db.from('sponsored_submissions').update({ status: 'rejected' }).eq('id', id)
    return NextResponse.json({ ok: true })
  }

  return NextResponse.json({ error: 'Invalid action.' }, { status: 400 })
}
