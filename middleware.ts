import { NextRequest, NextResponse } from 'next/server'

const SECURITY_HEADERS: Record<string, string> = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'X-XSS-Protection': '1; mode=block',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
  // HSTS: 1 year, include subdomains. Only effective over HTTPS.
  'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
}

// Mutating methods that should only come from our own origin
const MUTATING_METHODS = new Set(['POST', 'PATCH', 'PUT', 'DELETE'])

export function middleware(req: NextRequest) {
  const { pathname, origin: siteOrigin } = req.nextUrl

  // Block the old admin URL entirely — return a plain 404 to avoid revealing the real path
  if (pathname === '/admin' || pathname.startsWith('/admin/')) {
    return new NextResponse(null, { status: 404 })
  }

  // Stripe webhook must receive the raw body — skip CSRF and pass straight through
  if (pathname === '/api/sponsor/webhook') {
    const res = NextResponse.next()
    for (const [key, value] of Object.entries(SECURITY_HEADERS)) {
      res.headers.set(key, value)
    }
    return res
  }

  const isApiRoute = pathname.startsWith('/api/')

  // CSRF-like origin check for mutating API calls.
  // Browsers always send Origin for cross-origin requests and for same-site POSTs from forms.
  // If Origin is present and doesn't match our host, block it.
  if (isApiRoute && MUTATING_METHODS.has(req.method)) {
    const origin = req.headers.get('origin')
    if (origin && origin !== siteOrigin) {
      return NextResponse.json({ error: 'Forbidden.' }, { status: 403 })
    }
  }

  const res = NextResponse.next()

  for (const [key, value] of Object.entries(SECURITY_HEADERS)) {
    res.headers.set(key, value)
  }

  return res
}

export const config = {
  // Run on all routes except Next.js internals and static files
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
}
