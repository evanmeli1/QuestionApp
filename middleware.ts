import { NextRequest, NextResponse } from 'next/server'
import { createServerClient } from '@supabase/ssr'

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

export async function middleware(req: NextRequest) {
  const { pathname, origin: siteOrigin } = req.nextUrl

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

  const res = NextResponse.next({ request: req })

  // Refresh the Supabase auth session on page navigations only — never on the API
  // hot paths (vote/next/daily), which carry no auth and must stay flood-fast.
  // Skip entirely when there's no auth cookie, so anonymous visitors (the majority)
  // never trigger an auth round-trip.
  const hasAuthCookie = req.cookies.getAll().some((c) => c.name.startsWith('sb-'))
  if (!isApiRoute && hasAuthCookie && process.env.NEXT_PUBLIC_SUPABASE_URL) {
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          getAll() {
            return req.cookies.getAll()
          },
          setAll(cookiesToSet) {
            cookiesToSet.forEach(({ name, value, options }) => res.cookies.set(name, value, options))
          },
        },
      }
    )
    await supabase.auth.getUser()
  }

  for (const [key, value] of Object.entries(SECURITY_HEADERS)) {
    res.headers.set(key, value)
  }

  return res
}

export const config = {
  // Run on all routes except Next.js internals and static files
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
}
