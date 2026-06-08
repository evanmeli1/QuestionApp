import { getRedis, counterKey, DIRTY_SET } from './redis'
import { getServiceClient } from './supabase'
import type { Source, Choice, Counts } from './supabase'

/**
 * Live vote counters live in Redis (atomic, flood-proof). Postgres `votes_a/votes_b`
 * is a durable mirror that we seed cold keys from and periodically flush back to.
 */

const TABLE: Record<Source, string> = {
  daily: 'daily_questions',
  category: 'category_questions',
}

function toCounts(a: unknown, b: unknown): Counts {
  const na = Number(a) || 0
  const nb = Number(b) || 0
  return { a: na, b: nb, total: na + nb }
}

/**
 * Ensure the Redis counter hash exists, seeding it from Postgres on a cold miss.
 * Uses HSETNX so we never clobber live counts that are ahead of the DB mirror.
 */
async function ensureSeeded(source: Source, questionId: string): Promise<void> {
  const redis = getRedis()
  const key = counterKey(source, questionId)
  const exists = await redis.exists(key)
  if (exists) return

  const db = getServiceClient()
  const { data } = await db
    .from(TABLE[source])
    .select('votes_a, votes_b')
    .eq('id', questionId)
    .maybeSingle()

  // HSETNX is per-field atomic; if a concurrent vote already created the field, it wins.
  await redis.hsetnx(key, 'a', data?.votes_a ?? 0)
  await redis.hsetnx(key, 'b', data?.votes_b ?? 0)
}

/** Read current counts for a question (seeds from DB if the key is cold). */
export async function readCounts(source: Source, questionId: string): Promise<Counts> {
  await ensureSeeded(source, questionId)
  const redis = getRedis()
  const h = await redis.hgetall<{ a: string; b: string }>(counterKey(source, questionId))
  return toCounts(h?.a, h?.b)
}

/** Atomically increment one side and return the fresh counts. */
export async function incrementCount(source: Source, questionId: string, choice: Choice): Promise<Counts> {
  await ensureSeeded(source, questionId)
  const redis = getRedis()
  const key = counterKey(source, questionId)

  const updated = await redis.hincrby(key, choice, 1)
  await redis.sadd(DIRTY_SET, key)

  const other = choice === 'a' ? 'b' : 'a'
  const otherVal = await redis.hget<number>(key, other)
  const a = choice === 'a' ? updated : Number(otherVal) || 0
  const b = choice === 'b' ? updated : Number(otherVal) || 0
  return { a, b, total: a + b }
}

/** Read counts for many questions at once (for daily-set and prefetch). */
export async function readCountsBatch(
  source: Source,
  questionIds: string[]
): Promise<Record<string, Counts>> {
  const out: Record<string, Counts> = {}
  await Promise.all(
    questionIds.map(async (id) => {
      out[id] = await readCounts(source, id)
    })
  )
  return out
}

/** A choice is a "hot take" when its side is the minority of a non-trivial crowd. */
export function isHotTake(counts: Counts, choice: Choice): boolean {
  if (counts.total < 5) return false
  const mine = choice === 'a' ? counts.a : counts.b
  return mine / counts.total < 0.5
}
