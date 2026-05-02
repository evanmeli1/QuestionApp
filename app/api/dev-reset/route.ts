import { NextResponse } from 'next/server'
import { getRedis } from '@/lib/redis'

export async function POST() {
  if (process.env.NODE_ENV !== 'development') {
    return NextResponse.json({ error: 'Not found.' }, { status: 404 })
  }

  const redis = getRedis()
  await redis.flushall()

  return NextResponse.json({ ok: true })
}
