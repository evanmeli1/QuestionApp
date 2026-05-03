import { NextRequest, NextResponse } from 'next/server'
import Stripe from 'stripe'
import { getServiceClient } from '@/lib/supabase'

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!)

export async function POST(req: NextRequest) {
  const body = await req.text()
  const sig = req.headers.get('stripe-signature')

  if (!sig) {
    return NextResponse.json({ error: 'Missing signature.' }, { status: 400 })
  }

  let event: Stripe.Event
  try {
    event = stripe.webhooks.constructEvent(body, sig, process.env.STRIPE_WEBHOOK_SECRET!)
  } catch (err) {
    console.error('Webhook signature error:', err)
    return NextResponse.json({ error: 'Invalid signature.' }, { status: 400 })
  }

  if (event.type === 'checkout.session.completed') {
    const session = event.data.object as Stripe.Checkout.Session
    const m = session.metadata!

    const db = getServiceClient()

    // Idempotency: Stripe retries webhooks on failure — skip if already recorded
    const { data: existing } = await db
      .from('sponsored_submissions')
      .select('id')
      .eq('stripe_session_id', session.id)
      .maybeSingle()

    if (existing) {
      return NextResponse.json({ received: true })
    }

    const { error } = await db.from('sponsored_submissions').insert({
      text: m.text,
      option_a: m.option_a,
      option_b: m.option_b,
      option_c: m.option_c || null,
      option_d: m.option_d || null,
      category: m.category || null,
      sponsor_name: m.sponsor_name || null,
      slot: m.slot === 'main' ? 'main' : 'bonus',
      duration_hours: m.duration_hours ? parseInt(m.duration_hours) : 24,
      stripe_session_id: session.id,
      stripe_payment_intent: session.payment_intent as string,
      amount_paid: session.amount_total ?? 0,
      status: 'pending',
    })

    if (error) {
      console.error('Webhook DB insert error:', error)
      return NextResponse.json({ error: 'DB error.' }, { status: 500 })
    }
  }

  return NextResponse.json({ received: true })
}
