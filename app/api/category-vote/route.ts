import { NextRequest, NextResponse } from 'next/server'
import { getServiceClient } from '@/lib/supabase'
import { getRedis } from '@/lib/redis'
import { hashIP } from '@/lib/hashIP'
import { assertContentTypeJson } from '@/lib/validate'

const ALLOWED_CATEGORIES = new Set([
  'Politics', 'Sports', 'Tech', 'Money', 'Society',
  'Ethics', 'Relationships', 'Pop Culture', 'Other',
])

function getClientIP(req: NextRequest): string {
  return (
    req.ip ||
    req.headers.get('x-real-ip') ||
    req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    '0.0.0.0'
  )
}

function secondsUntilMidnightPT(): number {
  const now = new Date()
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Los_Angeles',
    hour: 'numeric', minute: 'numeric', second: 'numeric', hour12: false,
  }).formatToParts(now)
  const get = (t: string) => parseInt(parts.find((p) => p.type === t)?.value ?? '0')
  const elapsed = get('hour') * 3600 + get('minute') * 60 + get('second')
  return Math.max(60, 86400 - elapsed)
}

function todayPT(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Los_Angeles' }).format(new Date())
}

export async function GET() {
  const db = getServiceClient()
  const { data } = await db
    .from('category_votes')
    .select('category')
    .eq('voted_on', todayPT())

  const counts: Record<string, number> = {}
  for (const v of data ?? []) {
    counts[v.category] = (counts[v.category] ?? 0) + 1
  }
  return NextResponse.json(counts)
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

  const { category } = body as Record<string, unknown>

  if (typeof category !== 'string' || !ALLOWED_CATEGORIES.has(category)) {
    return NextResponse.json({ error: 'Invalid category.' }, { status: 400 })
  }

  const ip = getClientIP(req)
  const ipHash = hashIP(ip)
  const redis = getRedis()

  const dailyKey = `catv:${ipHash}:${todayPT()}`
  const wasSet = await redis.set(dailyKey, category, { nx: true, ex: secondsUntilMidnightPT() })
  if (wasSet === null) {
    return NextResponse.json({ error: 'You already picked a category today.' }, { status: 409 })
  }

  try {
    const db = getServiceClient()
    const { error: insertError } = await db.from('category_votes').insert({
      category,
      ip_hash: ipHash,
      voted_on: todayPT(),
    })

    if (insertError) {
      if (insertError.code === '23505') {
        return NextResponse.json({ error: 'You already picked a category today.' }, { status: 409 })
      }
      await redis.del(dailyKey)
      throw insertError
    }

    // Return updated counts
    const { data } = await db
      .from('category_votes')
      .select('category')
      .eq('voted_on', todayPT())

    const counts: Record<string, number> = {}
    for (const v of data ?? []) {
      counts[v.category] = (counts[v.category] ?? 0) + 1
    }

    return NextResponse.json({ success: true, counts })
  } catch (err) {
    console.error('Category vote error:', err)
    return NextResponse.json({ error: 'Server error.' }, { status: 500 })
  }
}
