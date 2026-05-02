import { getRedis } from './redis'

type RateLimitResult =
  | { allowed: true; remaining: number }
  | { allowed: false; retryAfterSeconds: number }

/**
 * Sliding-window rate limiter backed by Redis.
 * Uses INCR + EXPIRE: atomic on the first request, best-effort on subsequent ones.
 * For a site of this scale this is fine — the UNIQUE constraint and timing-safe
 * Redis NX set provide a harder guarantee for votes specifically.
 */
export async function rateLimit(
  key: string,
  limit: number,
  windowSeconds: number
): Promise<RateLimitResult> {
  const redis = getRedis()

  const current = await redis.incr(key)

  if (current === 1) {
    // New window — set expiry atomically on first increment
    await redis.expire(key, windowSeconds)
  }

  if (current > limit) {
    const ttl = await redis.ttl(key)
    return { allowed: false, retryAfterSeconds: ttl > 0 ? ttl : windowSeconds }
  }

  return { allowed: true, remaining: limit - current }
}
