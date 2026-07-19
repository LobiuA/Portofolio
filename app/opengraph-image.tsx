import { ImageResponse } from 'next/og'

export const runtime = 'edge'
export const alt = 'JIDAN — Broadcast Engineer'
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'

export default function OG() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          background: '#0A0A0A',
          color: '#F2F0EB',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '72px 80px',
          fontFamily: 'sans-serif',
          position: 'relative',
        }}
      >
        {/* top row */}
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 18, letterSpacing: 6, color: '#999992', textTransform: 'uppercase' }}>
          <span>Broadcast Engineer</span>
          <span>● REC · 00:00:00:00</span>
        </div>

        {/* wordmark */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ fontSize: 220, fontWeight: 700, letterSpacing: -8, lineHeight: 0.9 }}>JIDAN</div>
          <div style={{ fontSize: 22, letterSpacing: 4, color: '#999992' }}>
            Switching · Graphics · Audio · Encoding — live esports production
          </div>
        </div>

        {/* bottom row */}
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 16, letterSpacing: 4, color: '#666660', textTransform: 'uppercase' }}>
          <span>CAM 01 · PGM / PVW</span>
          <span>Designed for the control room</span>
        </div>
      </div>
    ),
    size
  )
}
