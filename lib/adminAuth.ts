import { timingSafeEqual, createHash } from 'crypto'
import { rateLimit } from './rateLimit'
import { NextRequest } from 'next/server'

/** Hash both strings to normalize length before constant-time compare, preventing length-oracle attacks. */
function constantTimeEqual(a: string, b: string): boolean {
  const ha = createHash('sha256').update(a).digest()
  const hb = createHash('sha256').update(b).digest()
  return timingSafeEqual(ha, hb)
}

type AuthResult =
  | { ok: true }
  | { ok: false; reason: 'unauthorized' | 'rate_limited'; retryAfter?: number }

export async function checkAdminAuth(req: NextRequest, ip: string): Promise<AuthResult> {
  const provided = req.headers.get('x-admin-password') ?? ''
  const expected = process.env.ADMIN_PASSWORD ?? ''

  // Always do the comparison (even if provided is empty) to prevent timing oracle on whether
  // we even check the password based on other conditions.
  const valid = expected.length > 0 && constantTimeEqual(provided, expected)

  if (!valid) {
    // Rate-limit by IP: 5 failed attempts per 15 minutes
    const limit = await rateLimit(`admin:fail:${ip}`, 5, 60 * 15)
    if (!limit.allowed) {
      return { ok: false, reason: 'rate_limited', retryAfter: limit.retryAfterSeconds }
    }
    return { ok: false, reason: 'unauthorized' }
  }

  return { ok: true }
}
