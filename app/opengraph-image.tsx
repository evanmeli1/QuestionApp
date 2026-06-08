import { ImageResponse } from 'next/og'

export const runtime = 'edge'
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'
export const alt = 'Would You Rather'

const PAPER = '#F4ECDB'
const INK = '#1E1A15'
const CREAM = '#FBF3E3'
const CORAL = '#EF5B47'
const TEAL = '#1B9C8F'

export default function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 28,
          backgroundColor: PAPER,
          padding: 56,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
          <div style={{ width: 56, height: 56, borderRadius: 16, backgroundColor: '#FFC53D', border: `4px solid ${INK}`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 36, fontWeight: 800, color: INK }}>?</div>
          <div style={{ fontSize: 76, fontWeight: 800, color: INK }}>Would You Rather</div>
        </div>
        <div style={{ display: 'flex', gap: 20 }}>
          <div style={{ backgroundColor: CORAL, color: CREAM, border: `4px solid ${INK}`, borderRadius: 22, padding: '16px 30px', fontSize: 34, fontWeight: 800 }}>This</div>
          <div style={{ width: 60, height: 60, borderRadius: 999, backgroundColor: PAPER, border: `4px solid ${INK}`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 24, fontWeight: 800, color: INK }}>OR</div>
          <div style={{ backgroundColor: TEAL, color: CREAM, border: `4px solid ${INK}`, borderRadius: 22, padding: '16px 30px', fontSize: 34, fontWeight: 800 }}>That</div>
        </div>
        <div style={{ fontSize: 28, fontWeight: 600, color: '#1E1A15AA' }}>Tap a side. See what % of the crowd agrees.</div>
      </div>
    ),
    size
  )
}
