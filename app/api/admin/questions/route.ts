import { NextRequest, NextResponse } from 'next/server'
import { getServiceClient } from '@/lib/supabase'
import { checkAdminAuth } from '@/lib/adminAuth'
import { isValidCategory, sanitizeText, assertContentTypeJson } from '@/lib/validate'

const FIELD_LIMITS = {
  text: 500,
  option_a: 100,
  option_b: 100,
  option_c: 100,
  option_d: 100,
}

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
  if (!auth.ok) {
    if (auth.reason === 'rate_limited') {
      return NextResponse.json(
        { error: 'Too many failed attempts.' },
        { status: 429, headers: { 'Retry-After': String(auth.retryAfter) } }
      )
    }
    return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 })
  }

  try {
    const db = getServiceClient()
    const { data, error } = await db
      .from('questions')
      .select('id, text, option_a, option_b, option_c, option_d, category, status, goes_live_at, created_at')
      .eq('is_sponsored', false)
      .order('created_at', { ascending: false })
      .limit(200)

    if (error) throw error
    return NextResponse.json(data ?? [])
  } catch {
    return NextResponse.json({ error: 'Server error.' }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  if (!assertContentTypeJson(req.headers.get('content-type'))) {
    return NextResponse.json({ error: 'Invalid content type.' }, { status: 415 })
  }

  const auth = await checkAdminAuth(req, getClientIP(req))
  if (!auth.ok) {
    if (auth.reason === 'rate_limited') {
      return NextResponse.json(
        { error: 'Too many failed attempts.' },
        { status: 429, headers: { 'Retry-After': String(auth.retryAfter) } }
      )
    }
    return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 })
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

  const { text, category, option_a, option_b, option_c, option_d } = body as Record<string, unknown>

  if (typeof text !== 'string' || typeof option_a !== 'string' || typeof option_b !== 'string') {
    return NextResponse.json({ error: 'text, option_a, and option_b are required strings.' }, { status: 400 })
  }

  const cleanText = sanitizeText(text)
  const cleanA = sanitizeText(option_a)
  const cleanB = sanitizeText(option_b)
  const cleanC = typeof option_c === 'string' && option_c.trim() ? sanitizeText(option_c) : null
  const cleanD = typeof option_d === 'string' && option_d.trim() ? sanitizeText(option_d) : null

  if (cleanText.length < 5 || cleanText.length > FIELD_LIMITS.text) {
    return NextResponse.json({ error: `Question must be 5–${FIELD_LIMITS.text} characters.` }, { status: 400 })
  }

  if (cleanA.length < 1 || cleanA.length > FIELD_LIMITS.option_a) {
    return NextResponse.json({ error: `Option A must be 1–${FIELD_LIMITS.option_a} characters.` }, { status: 400 })
  }

  if (cleanB.length < 1 || cleanB.length > FIELD_LIMITS.option_b) {
    return NextResponse.json({ error: `Option B must be 1–${FIELD_LIMITS.option_b} characters.` }, { status: 400 })
  }

  if (cleanC && cleanC.length > FIELD_LIMITS.option_c) {
    return NextResponse.json({ error: `Option C must be under ${FIELD_LIMITS.option_c} characters.` }, { status: 400 })
  }

  if (cleanD && cleanD.length > FIELD_LIMITS.option_d) {
    return NextResponse.json({ error: `Option D must be under ${FIELD_LIMITS.option_d} characters.` }, { status: 400 })
  }

  if (!isValidCategory(category)) {
    return NextResponse.json({ error: 'Invalid category.' }, { status: 400 })
  }

  try {
    const db = getServiceClient()
    const { data, error } = await db
      .from('questions')
      .insert({
        text: cleanText,
        category: (category as string) || null,
        option_a: cleanA,
        option_b: cleanB,
        option_c: cleanC,
        option_d: cleanD,
        status: 'pending',
      })
      .select('id, text, option_a, option_b, option_c, option_d, category, status, created_at')
      .single()

    if (error) {
      if (error.code === '23505') {
        return NextResponse.json({ error: 'A question with this text already exists.' }, { status: 409 })
      }
      throw error
    }

    return NextResponse.json(data, { status: 201 })
  } catch {
    return NextResponse.json({ error: 'Server error.' }, { status: 500 })
  }
}
