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
    .select('id, text, sponsor_name, slot, duration_hours, sort_order')
    .eq('is_sponsored', true)
    .eq('status', 'pending')
    .order('sort_order', { ascending: true })

  if (error) return NextResponse.json({ error: 'Server error.' }, { status: 500 })
  return NextResponse.json(data ?? [])
}
