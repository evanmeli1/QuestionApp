import { ImageResponse } from 'next/og'
import { getServiceClient } from '@/lib/supabase'
import { isValidSource, isValidUUID } from '@/lib/validate'

export const runtime = 'edge'
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'
export const alt = 'Would You Rather'

const TABLE: Record<string, string> = { daily: 'daily_questions', category: 'category_questions' }

const PAPER = '#F4ECDB'
const INK = '#1E1A15'
const CREAM = '#FBF3E3'
const CORAL = '#EF5B47'
const TEAL = '#1B9C8F'

async function getOptions(source: string, id: string) {
  if (!isValidSource(source) || !isValidUUID(id)) return null
  try {
    const db = getServiceClient()
    const { data } = await db.from(TABLE[source]).select('option_a, option_b').eq('id', id).maybeSingle()
    return data ?? null
  } catch {
    return null
  }
}

function Half({ text, bg }: { text: string; bg: string }) {
  return (
    <div
      style={{
        flex: 1,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        textAlign: 'center',
        backgroundColor: bg,
        color: CREAM,
        border: `5px solid ${INK}`,
        borderRadius: 36,
        padding: '40px 36px',
        fontSize: 52,
        fontWeight: 800,
        lineHeight: 1.1,
      }}
    >
      {text}
    </div>
  )
}

export default async function Image({ params }: { params: { source: string; id: string } }) {
  const opts = await getOptions(params.source, params.id)
  const a = opts?.option_a ?? 'This'
  const b = opts?.option_b ?? 'That'

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          backgroundColor: PAPER,
          padding: 56,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 32 }}>
          <div style={{ width: 44, height: 44, borderRadius: 12, backgroundColor: '#FFC53D', border: `3px solid ${INK}`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 28, fontWeight: 800, color: INK }}>?</div>
          <div style={{ fontSize: 30, fontWeight: 800, color: INK, letterSpacing: 1 }}>WOULD YOU RATHER</div>
        </div>

        <div style={{ position: 'relative', flex: 1, display: 'flex', gap: 28 }}>
          <Half text={a} bg={CORAL} />
          <Half text={b} bg={TEAL} />
          <div
            style={{
              position: 'absolute',
              left: '50%',
              top: '50%',
              transform: 'translate(-50%, -50%)',
              width: 86,
              height: 86,
              borderRadius: 999,
              backgroundColor: PAPER,
              border: `5px solid ${INK}`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 30,
              fontWeight: 800,
              color: INK,
            }}
          >
            OR
          </div>
        </div>
      </div>
    ),
    size
  )
}
