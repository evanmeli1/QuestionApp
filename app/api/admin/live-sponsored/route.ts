import { NextRequest, NextResponse } from 'next/server'
import { getServiceClient } from '@/lib/supabase'
import { checkAdminAuth } from '@/lib/adminAuth'

function getClientIP(req: NextRequest): string {
  return (
    req.ip ||
    req.headers.get('x-real-ip') ||
    req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    '0.0.0.0'
  )
}

export async function GET(req: NextRequest) {
  const auth = await checkAdminAuth(req, getClientIP(req))
  if (!auth.ok) return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 })

  const db = getServiceClient()

  const { data, error } = await db
    .from('questions')
    .select('id, text, sponsor_name, slot, status, active_at, expires_at, goes_live_at, created_at')
    .eq('is_sponsored', true)
    .in('status', ['active', 'bonus', 'archived'])
    .order('created_at', { ascending: false })
    .limit(100)

  if (error) return NextResponse.json({ error: 'Server error.' }, { status: 500 })
  return NextResponse.json(data ?? [])
}
