import { NextRequest, NextResponse } from 'next/server'
import { getServiceClient } from '@/lib/supabase'
import { checkAdminAuth } from '@/lib/adminAuth'
import { isValidUUID, assertContentTypeJson } from '@/lib/validate'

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
      .from('submissions')
      .select('id, text, category, submitted_at, status')
      .eq('status', 'pending')
      .order('submitted_at', { ascending: false })
      .limit(100)

    if (error) throw error
    return NextResponse.json(data ?? [])
  } catch {
    return NextResponse.json({ error: 'Server error.' }, { status: 500 })
  }
}

export async function PATCH(req: NextRequest) {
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

  const { id, status } = body as Record<string, unknown>

  if (!isValidUUID(id)) {
    return NextResponse.json({ error: 'Invalid id.' }, { status: 400 })
  }

  if (status !== 'approved' && status !== 'rejected') {
    return NextResponse.json({ error: 'Invalid status.' }, { status: 400 })
  }

  try {
    const db = getServiceClient()
    const { error } = await db.from('submissions').update({ status }).eq('id', id)
    if (error) throw error
    return NextResponse.json({ success: true })
  } catch {
    return NextResponse.json({ error: 'Server error.' }, { status: 500 })
  }
}
