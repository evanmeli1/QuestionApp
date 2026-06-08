import { Redis } from '@upstash/redis'
import type { Source } from './supabase'

let _redis: Redis | null = null

export function getRedis(): Redis {
  if (!_redis) {
    _redis = new Redis({
      url: process.env.UPSTASH_REDIS_REST_URL!,
      token: process.env.UPSTASH_REDIS_REST_TOKEN!,
    })
  }
  return _redis
}

/** Per-question live tally hash: fields `a` and `b`. */
export function counterKey(source: Source, questionId: string) {
  return `cnt:${source}:${questionId}`
}

/** One-vote-per-voter guard key. */
export function voteKey(voterId: string, source: Source, questionId: string) {
  return `vh:${voterId}:${source}:${questionId}`
}

/** Set of counter keys that have changed since the last DB flush. */
export const DIRTY_SET = 'dirty:counters'
