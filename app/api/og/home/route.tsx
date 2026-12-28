import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { png, Watermark } from '../../../../lib/og'

export const dynamic = 'force-static'

export async function GET() {
  const background = await readFile(join(process.cwd(), 'public/cards/bg1-gold-fireworks.jpg'), 'base64')
  return png(
    <div style={{
      display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
      width: 1200, height: 630, overflow: 'hidden', backgroundColor: '#070510', color: '#fffaf0',
    }}>
      <img alt="" src={`data:image/jpeg;base64,${background}`} width={1200} height={1500}
        style={{ position: 'absolute', top: 0, left: 0 }} />
      <div style={{ position: 'absolute', inset: 0, width: 1200, height: 630,
        backgroundImage: 'linear-gradient(180deg, rgba(7,5,16,0.05), rgba(7,5,16,0.82) 50%, #070510)' }} />
      <div style={{ display: 'flex', marginTop: 64, fontFamily: 'Space Grotesk', fontWeight: 700, fontSize: 84, letterSpacing: -4 }}>
        Oya<span style={{ color: '#f5c542' }}>27</span><span style={{ margin: '0 22px', color: '#f5c542' }}>·</span>Count down to 2027
      </div>
      <div style={{ fontFamily: 'Inter', fontWeight: 400, fontSize: 34, marginTop: 16, color: '#ffe8b5' }}>
        Create a wish · Map the night · Leave it in 2026
      </div>
      <Watermark />
    </div>,
    630,
  )
}
