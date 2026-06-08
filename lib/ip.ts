import type { NextRequest } from 'next/server'

/**
 * Best-effort client IP. `req.ip` is set by Vercel's edge from the real TCP
 * connection (can't be spoofed); the header fallbacks cover other hosts. Locally
 * it resolves to 0.0.0.0, so all local requests share one bucket — fine for dev.
 */
export function getClientIP(req: NextRequest): string {
  return (
    req.ip ||
    req.headers.get('x-real-ip') ||
    req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    '0.0.0.0'
  )
}
