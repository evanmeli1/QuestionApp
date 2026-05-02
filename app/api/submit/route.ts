import { NextRequest, NextResponse } from 'next/server'
import { getServiceClient } from '@/lib/supabase'
import { rateLimit } from '@/lib/rateLimit'
import { hashIP } from '@/lib/hashIP'
import { isValidCategory, sanitizeText, assertContentTypeJson } from '@/lib/validate'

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

  const ip = getClientIP(req)
  const ipHash = hashIP(ip)

  // 5 submissions per IP per hour
  const limit = await rateLimit(`submit:${ipHash}`, 5, 60 * 60)
  if (!limit.allowed) {
    return NextResponse.json(
      { error: 'Too many submissions. Try again later.' },
      {
        status: 429,
        headers: { 'Retry-After': String(limit.retryAfterSeconds) },
      }
    )
  }

  let body: unknown
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON.' }, { status: 400 })
  }

  if (typeof body !== 'object' || body === null) {
    return NextResponse.json({ error: 'Invalid request.' }, { status: 400 })
  }

  const { text, category } = body as Record<string, unknown>

  if (typeof text !== 'string') {
    return NextResponse.json({ error: 'Invalid request.' }, { status: 400 })
  }

  const cleanText = sanitizeText(text)

  if (cleanText.length < 10) {
    return NextResponse.json({ error: 'Question must be at least 10 characters.' }, { status: 400 })
  }

  if (cleanText.length > 100) {
    return NextResponse.json({ error: 'Question must be under 100 characters.' }, { status: 400 })
  }

  if (!isValidCategory(category)) {
    return NextResponse.json({ error: 'Invalid category.' }, { status: 400 })
  }

  try {
    const db = getServiceClient()
    const { error } = await db.from('submissions').insert({
      text: cleanText,
      category: category || null,
    })

    if (error) throw error

    return NextResponse.json({ success: true })
  } catch (err) {
    console.error('Submit error:', err)
    return NextResponse.json({ error: 'Server error.' }, { status: 500 })
  }
}
