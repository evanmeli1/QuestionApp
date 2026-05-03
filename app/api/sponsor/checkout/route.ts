import { NextRequest, NextResponse } from 'next/server'
import Stripe from 'stripe'
import { assertContentTypeJson, sanitizeText, isValidCategory } from '@/lib/validate'

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!)

const DURATION_PRICES: Record<number, number> = {
  1:  200,  // $2
  12: 1000, // $10
  24: 2000, // $20
}

function getOrigin(req: NextRequest): string {
  return req.nextUrl.origin
}

export async function POST(req: NextRequest) {
  if (!assertContentTypeJson(req.headers.get('content-type'))) {
    return NextResponse.json({ error: 'Invalid content type.' }, { status: 415 })
  }

  let body: unknown
  try { body = await req.json() } catch {
    return NextResponse.json({ error: 'Invalid JSON.' }, { status: 400 })
  }

  if (typeof body !== 'object' || body === null) {
    return NextResponse.json({ error: 'Invalid request.' }, { status: 400 })
  }

  const { text, option_a, option_b, option_c, option_d, category, sponsor_name, duration_hours, slot } = body as Record<string, unknown>

  if (typeof text !== 'string' || typeof option_a !== 'string' || typeof option_b !== 'string') {
    return NextResponse.json({ error: 'Question and options A & B are required.' }, { status: 400 })
  }

  const isMain = slot === 'main'
  const hours = isMain ? 24 : (typeof duration_hours === 'number' ? duration_hours : 24)
  const unitAmount = isMain ? 10000 : DURATION_PRICES[hours] // $100 or duration price
  if (!unitAmount) {
    return NextResponse.json({ error: 'Invalid duration.' }, { status: 400 })
  }

  const cleanText = sanitizeText(text)
  const cleanA = sanitizeText(option_a)
  const cleanB = sanitizeText(option_b)
  const cleanC = typeof option_c === 'string' && option_c.trim() ? sanitizeText(option_c) : ''
  const cleanD = typeof option_d === 'string' && option_d.trim() ? sanitizeText(option_d) : ''
  const cleanName = typeof sponsor_name === 'string' ? sanitizeText(sponsor_name).slice(0, 50) : ''

  if (cleanText.length < 5 || cleanText.length > 100) {
    return NextResponse.json({ error: 'Question must be 5–100 characters.' }, { status: 400 })
  }

  if (cleanA.length < 1 || cleanA.length > 100) {
    return NextResponse.json({ error: 'Option A is required.' }, { status: 400 })
  }

  if (cleanB.length < 1 || cleanB.length > 100) {
    return NextResponse.json({ error: 'Option B is required.' }, { status: 400 })
  }

  if (!isValidCategory(category) || !category) {
    return NextResponse.json({ error: 'Category is required for sponsored questions.' }, { status: 400 })
  }

  const origin = getOrigin(req)

  try {
    const session = await stripe.checkout.sessions.create({
      payment_method_types: ['card'],
      line_items: [{
        price_data: {
          currency: 'usd',
          product_data: {
            name: isMain ? 'Sponsored Main Question | DailyPolly' : 'Sponsored Bonus Question | DailyPolly',
            description: `"${cleanText}" (${hours}hr slot)`,
          },
          unit_amount: unitAmount,
        },
        quantity: 1,
      }],
      mode: 'payment',
      success_url: `${origin}/submit?sponsored=success`,
      cancel_url: `${origin}/submit`,
      metadata: {
        text: cleanText,
        option_a: cleanA,
        option_b: cleanB,
        option_c: cleanC,
        option_d: cleanD,
        category: category as string,
        sponsor_name: cleanName,
        slot: isMain ? 'main' : 'bonus',
        duration_hours: String(hours),
      },
    })

    return NextResponse.json({ url: session.url })
  } catch (err) {
    console.error('Stripe checkout error:', err)
    return NextResponse.json({ error: 'Failed to create checkout session.' }, { status: 500 })
  }
}
