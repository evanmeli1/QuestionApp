import { NextRequest, NextResponse } from 'next/server'
import { getServiceClient } from '@/lib/supabase'
import { getRedis, DIRTY_SET } from '@/lib/redis'
import type { Source } from '@/lib/supabase'

export const dynamic = 'force-dynamic'

const TABLE: Record<Source, string> = {
  daily: 'daily_questions',
  category: 'category_questions',
}

/**
 * Flush live Redis counters back into Postgres for durability.
 * Triggered by Vercel Cron (Authorization: Bearer CRON_SECRET).
 * Idempotent: each run writes the current Redis value, which is authoritative.
 */
export async function GET(req: NextRequest) {
  const secret = process.env.CRON_SECRET
  if (secret) {
    const auth = req.headers.get('authorization')
    if (auth !== `Bearer ${secret}`) {
      return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 })
    }
  }

  const redis = getRedis()
  const db = getServiceClient()

  const keys = await redis.smembers(DIRTY_SET)
  if (keys.length === 0) return NextResponse.json({ flushed: 0 })

  let flushed = 0
  for (const key of keys) {
    const m = /^cnt:(daily|category):([0-9a-f-]{36})$/i.exec(key)
    if (!m) {
      await redis.srem(DIRTY_SET, key)
      continue
    }
    const source = m[1] as Source
    const id = m[2]

    const h = await redis.hgetall<{ a: string; b: string }>(key)
    const votes_a = Number(h?.a) || 0
    const votes_b = Number(h?.b) || 0

    const { error } = await db.from(TABLE[source]).update({ votes_a, votes_b }).eq('id', id)
    if (!error) {
      await redis.srem(DIRTY_SET, key)
      flushed++
    }
  }

  return NextResponse.json({ flushed })
}
