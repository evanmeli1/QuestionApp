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

  const { id, action, go_live_date } = body as Record<string, unknown>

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

  if (action === 'approve') {
    if (!go_live_date || typeof go_live_date !== 'string') {
      return NextResponse.json({ error: 'go_live_date is required to approve.' }, { status: 400 })
    }

    const { error: insertError } = await db.from('questions').insert({
      text: sub.text,
      option_a: sub.option_a,
      option_b: sub.option_b,
      option_c: sub.option_c,
      option_d: sub.option_d,
      category: sub.category,
      is_sponsored: true,
      sponsor_name: sub.sponsor_name,
      status: 'pending',
      // Parse as noon PST (-08:00) so the timestamp is guaranteed to fall
      // within the intended PT calendar day regardless of DST.
      goes_live_at: new Date(`${go_live_date}T12:00:00-08:00`).toISOString(),
    })

    if (insertError) {
      console.error('Approve insert error:', insertError)
      return NextResponse.json({ error: 'Failed to schedule question.' }, { status: 500 })
    }

    await db.from('sponsored_submissions').update({ status: 'approved', go_live_date }).eq('id', id)
    return NextResponse.json({ ok: true })
  }

  if (action === 'reject') {
    if (sub.stripe_payment_intent) {
      try {
        await stripe.refunds.create({ payment_intent: sub.stripe_payment_intent })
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
