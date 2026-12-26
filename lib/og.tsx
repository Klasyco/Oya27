import { ImageResponse } from '@vercel/og'
import { cardHeight, cardLabel, palettes, parseCard, type Card } from './cards'
import { enforceRateLimit } from './rate-limit'

function Sparkle({ color }: { color: string }) {
  return <svg width="38" height="38" viewBox="0 0 40 40"><path fill={color} d="M20 0Q22 18 40 20Q22 22 20 40Q18 22 0 20Q18 18 20 0Z" /></svg>
}

export function renderCard(request: Request, kind: Card['kind']) {
  const limited = enforceRateLimit(request, `og:${kind}`, 10, 60_000)
  if (limited) return limited
  if (request.url.length > 2048) return Response.json({ error: 'Request URL is too long.' }, { status: 414 })

  const card = parseCard(kind, new URL(request.url).searchParams)
  if (!card) return Response.json({ error: 'Provide a card title and message.' }, { status: 400 })
  const palette = palettes[card.theme]
  return new ImageResponse(
    <div style={{ width: '100%', height: '100%', display: 'flex', padding: 44, backgroundImage: `linear-gradient(150deg, ${palette.ink}, ${palette.paper})`, color: palette.accent, fontFamily: 'sans-serif' }}>
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'space-between', width: '100%', height: '100%', border: `2px solid ${palette.accent}`, padding: '65px 74px', textAlign: 'center' }}>
        <div style={{ display: 'flex', fontSize: 43, fontWeight: 700, letterSpacing: 6, alignItems: 'center', gap: 18 }}><Sparkle color={palette.accent} />OYA27<Sparkle color={palette.accent} /></div>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', width: '100%' }}>
          <div style={{ display: 'flex', fontSize: 30, fontWeight: 700, letterSpacing: 5 }}>{cardLabel(kind)}</div>
          <div style={{ display: 'block', marginTop: 22, width: '100%', fontSize: card.title.length > 36 ? 63 : 84, lineHeight: 1.07, fontWeight: 700, overflowWrap: 'break-word' }}>{card.title}</div>
          <div style={{ display: 'block', marginTop: 35, width: '100%', fontSize: card.text.length > 220 ? 34 : 42, lineHeight: 1.35, whiteSpace: 'pre-wrap', overflowWrap: 'break-word', color: '#fff5ff' }}>{card.text.replace(/\n{2,}/g, '\n').split('\n').slice(0, 6).join('\n')}</div>
          {card.from && <div style={{ display: 'block', marginTop: 42, width: '100%', fontSize: 35, overflowWrap: 'break-word' }}>{'From ' + card.from}</div>}
        </div>
      </div>
    </div>,
    { width: 1080, height: cardHeight(kind), headers: { 'Cache-Control': 'no-store' } },
  )
}
