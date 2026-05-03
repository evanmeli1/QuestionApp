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

export async function POST(req: NextRequest) {
  if (!assertContentTypeJson(req.headers.get('content-type'))) {
    return NextResponse.json({ error: 'Invalid content type.' }, { status: 415 })
  }

  const auth = await checkAdminAuth(req, getClientIP(req))
  if (!auth.ok) return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 })

  let body: unknown
  try { body = await req.json() } catch {
    return NextResponse.json({ error: 'Invalid JSON.' }, { status: 400 })
  }

  const { id } = body as Record<string, unknown>
  if (typeof id !== 'string') {
    return NextResponse.json({ error: 'id is required.' }, { status: 400 })
  }

  const db = getServiceClient()
  const { data: sub, error } = await db
    .from('sponsored_submissions')
    .select('stripe_payment_intent, amount_paid')
    .eq('id', id)
    .single()

  if (error || !sub) {
    return NextResponse.json({ error: 'Submission not found.' }, { status: 404 })
  }

  if (!sub.stripe_payment_intent) {
    return NextResponse.json({ error: 'No payment to refund.' }, { status: 400 })
  }

  try {
    const refundAmount = Math.floor(sub.amount_paid * 0.95)
    await stripe.refunds.create({
      payment_intent: sub.stripe_payment_intent,
      amount: refundAmount,
    })
    return NextResponse.json({ ok: true })
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Refund failed.'
    console.error('Refund error:', err)
    return NextResponse.json({ error: msg }, { status: 500 })
  }
}
