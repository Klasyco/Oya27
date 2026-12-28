import { clean, Lines, png, Watermark } from '../../../../lib/og'
import { enforceRateLimit } from '../../../../lib/rate-limit'
import { palettes, wishTemplate, type WishTemplate } from '../../../../lib/wish-templates'

export const runtime = 'edge'

const themes = {
  gold: { base: '#100b08', glow: '#503016', accent: '#ffda88', rule: '#966835' },
  purple: { base: '#10081e', glow: '#46266b', accent: '#e0c2ff', rule: '#8962b5' },
  'green-naija': { base: '#041713', glow: '#07543b', accent: '#ffda88', rule: '#48bb88' },
}

const backgrounds: Record<WishTemplate, string> = {
  gold: 'bg1-gold-fireworks.jpg',
  purple: 'bg2-purple-skyline.jpg',
  church: 'bg3-church-crossover.jpg',
  owambe: 'bg4-owambe-gold.jpg',
  'green-naija': 'bg5-green-naija.jpg',
  'purple-neon': 'bg6-purple-neon.jpg',
  sunset: 'bg10-sunset.jpg',
  emerald: 'bg11-emerald.jpg',
  'midnight-blue': 'bg12-midnight-blue.jpg',
  'rose-gold': 'bg13-rose-gold.jpg',
  'royal-purple': 'bg14-royal-purple.jpg',
  beach: 'bg15-beach-fireworks.jpg',
  rooftop: 'bg16-rooftop-lights.jpg',
  concert: 'bg17-concert-stage.jpg',
  vigil: 'bg18-vigil-candlelight.jpg',
  'afro-luxury': 'bg19-afro-luxury.jpg',
}

async function loadBackground(file: string) {
  try {
    const url = new URL('/cards/' + file, process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000')
    const response = await fetch(url, { signal: AbortSignal.timeout(3000) })
    if (!response.ok) return null
    const bytes = new Uint8Array(await response.arrayBuffer())
    // Reject HTML error pages, Git LFS pointers and incomplete JPEGs.
    if (bytes[0] !== 0xff || bytes[1] !== 0xd8 || bytes.at(-2) !== 0xff || bytes.at(-1) !== 0xd9) return null
    let binary = ''
    for (let i = 0; i < bytes.length; i += 8192) {
      binary += String.fromCharCode(...bytes.subarray(i, i + 8192))
    }
    return 'data:image/jpeg;base64,' + btoa(binary)
  } catch {
    return null
  }
}

export async function GET(request: Request) {
  const limited = enforceRateLimit(request, 'og:wish', 10, 60_000)
  if (limited) return limited
  const params = new URL(request.url).searchParams
  const from = clean(params.get('from'), 48)
  // Older share links include the prefix in the receiver field.
  const to = clean(params.get('to')?.replace(/^to\s+/i, '') ?? null, 48)
  const text = clean(params.get('text'), 240)
  if (!from || !to || !text) return Response.json({ error: 'Provide from, to and text.' }, { status: 400 })

  const template = wishTemplate(params.get('template'))
  const background = await loadBackground(backgrounds[template])
  const palette = palettes[template]
  const theme = template === 'gold' || template === 'purple' || template === 'green-naija'
    ? themes[template]
    : { base: palette.paper, glow: palette.ink, accent: palette.accent, rule: palette.accent + '80' }
  const size = text.length <= 80 ? 64 : text.length <= 140 ? 52 : text.length <= 200 ? 42 : 34

  return png(
    <div style={{
      display: 'flex', width: 1080, height: 1350, overflow: 'hidden', alignItems: 'center', justifyContent: 'center',
      backgroundColor: theme.base, backgroundImage: `radial-gradient(ellipse at 50% 0%, ${theme.glow}, ${theme.base} 72%)`,
    }}>
      {background && <img alt="" src={background} width={1080} height={1350} style={{ position: 'absolute', top: 0, left: 0, objectFit: 'cover' }} />}
      {background && <div style={{ position: 'absolute', top: 0, left: 0, width: 1080, height: 1350, backgroundColor: 'rgba(5, 3, 12, 0.28)' }} />}
      <div style={{ display: 'flex', position: 'absolute', top: 38, left: 38, width: 1004, height: 1274, border: '2px solid ' + theme.rule, borderRadius: 38 }} />
      <div style={{ display: 'flex', position: 'absolute', top: 122, width: 872, flexDirection: 'column', alignItems: 'center' }}>
        <Lines text={('From ' + from).toUpperCase()} size={28} lines={2} color={theme.accent} center label />
        <div style={{ width: 304, height: 2, marginTop: 57, backgroundColor: theme.rule }} />
      </div>
      <div style={{ display: 'flex', width: 872, height: 774, alignItems: 'center', overflow: 'hidden' }}>
        <Lines text={text} size={size} lines={Math.floor(774 / (size * 1.24))} color="#fff9ef" center />
      </div>
      <div style={{ position: 'absolute', bottom: 168, display: 'flex', width: 872 }}>
        <Lines text={'To ' + to} size={to.length > 30 ? 36 : 44} lines={2} color={theme.accent} center />
      </div>
      <Watermark />
    </div>, 1350,
  )
}
