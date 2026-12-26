import { useState } from 'react'
import { Download, Link2, MessageCircle, Share2, Sparkles } from 'lucide-react'
import { cardHeight, cardLabel, cardQuery, palettes, type Card } from '../lib/cards'

const button = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-[#725980] bg-[#251a31] px-3 py-2 text-sm font-semibold text-white hover:bg-[#392647] disabled:opacity-70'

async function canvasImage(card: Card) {
  await document.fonts.ready
  const canvas = document.createElement('canvas')
  canvas.width = 1080
  canvas.height = cardHeight(card.kind)
  const ctx = canvas.getContext('2d')
  if (!ctx) throw Error('Cannot create an image in this browser.')
  const palette = palettes[card.theme]
  const gradient = ctx.createLinearGradient(100, 0, 950, canvas.height)
  gradient.addColorStop(0, palette.ink)
  gradient.addColorStop(1, palette.paper)
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, 1080, canvas.height)
  ctx.strokeStyle = palette.accent
  ctx.lineWidth = 2
  ctx.strokeRect(44, 44, 992, canvas.height - 88)
  ctx.textAlign = 'center'
  ctx.fillStyle = palette.accent
  ctx.font = '700 44px "Space Grotesk", sans-serif'
  ctx.fillText('✦   OYA27   ✦', 540, 162)
  ctx.font = '600 32px Inter, sans-serif'
  ctx.fillText(cardLabel(card.kind), 540, 276)
  const wrap = (value: string, y: number, lineHeight: number) => {
    for (const paragraph of value.split('\n')) {
      let line = ''
      for (const word of paragraph.split(/\s+/)) {
        const candidate = line ? `${line} ${word}` : word
        if (ctx.measureText(candidate).width > 830 && line) { ctx.fillText(line, 540, y, 830); y += lineHeight; line = word }
        else line = candidate
      }
      ctx.fillText(line, 540, y, 830)
      y += lineHeight
    }
    return y
  }
  ctx.font = '700 78px "Space Grotesk", sans-serif'
  let y = wrap(card.title, card.kind === 'wish' ? 430 : 540, 88)
  ctx.font = '500 40px Inter, sans-serif'
  ctx.fillStyle = '#fff5ff'
  y = wrap(card.text, y + 42, 56)
  ctx.fillStyle = palette.accent
  if (card.from) ctx.fillText(`From ${card.from}`, 540, Math.min(y + 25, canvas.height - 190), 830)
  return await new Promise<Blob>((resolve, reject) => canvas.toBlob(blob => blob ? resolve(blob) : reject(Error('Could not export the PNG.')), 'image/png'))
}

export function CardPreview({ card }: { card: Card }) {
  const palette = palettes[card.theme]
  return <div className={`relative mx-auto grid w-full max-w-[340px] place-items-center rounded-2xl border p-3 shadow-xl ${card.kind === 'wish' ? 'min-h-[370px]' : 'min-h-[460px]'}`} style={{ background: `radial-gradient(ellipse at top, ${palette.ink}, ${palette.paper} 75%)`, borderColor: `${palette.accent}66`, color: palette.accent }}>
    <div className="flex h-full w-full flex-col items-center justify-center rounded-xl border px-4 py-5 text-center" style={{ borderColor: `${palette.accent}50` }}>
      <Sparkles aria-hidden="true" size={24} />
      <p className="mt-2 text-[12px] font-bold tracking-[0.17em]">OYA27 · {cardLabel(card.kind)}</p>
      <h2 className="mt-5 font-display text-3xl leading-tight font-bold break-words [overflow-wrap:anywhere]">{card.title}</h2>
      <p className="mt-3 text-sm leading-relaxed whitespace-pre-line text-[#fff5ff] [overflow-wrap:anywhere]">{card.text}</p>
      {card.from && <p className="mt-4 text-sm font-bold [overflow-wrap:anywhere]">From {card.from}</p>}
    </div>
  </div>
}

export default function ShareButtons({ card, live }: { card: Card; live: boolean }) {
  const [status, setStatus] = useState('')
  const [busy, setBusy] = useState(false)
  const [link, setLink] = useState('')
  const query = cardQuery(card).toString()
  const makeLink = () => new URL(`/${card.kind}?${query}`, window.location.origin).href
  async function getImage() {
    if (live) {
      const res = await fetch(`/api/og/${card.kind}?${query}`, { signal: AbortSignal.timeout(10000) }).catch(() => null)
      if (res?.ok && res.headers.get('content-type')?.includes('image/png')) return res.blob()
    }
    return canvasImage(card)
  }
  async function save(share: boolean) {
    setBusy(true)
    setStatus(share ? 'Preparing to share…' : 'Preparing PNG…')
    try {
      const blob = await getImage()
      const file = new File([blob], `oya27-${card.kind}.png`, { type: 'image/png' })
      if (share && navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: card.title })
        setStatus('Your card is ready to share.')
      } else {
        const url = URL.createObjectURL(blob)
        const anchor = document.createElement('a')
        anchor.href = url
        anchor.download = file.name
        anchor.click()
        window.setTimeout(() => URL.revokeObjectURL(url), 1000)
        setStatus(share ? 'File sharing isn’t available here. Your PNG was downloaded instead.' : 'PNG download started.')
      }
    } catch (error) {
      setStatus(error instanceof Error && error.name === 'AbortError' ? 'Sharing cancelled.' : 'Couldn’t export your card. Try again.')
    } finally { setBusy(false) }
  }

  return <div className="mt-4">
    <div className="flex flex-wrap justify-center gap-2">
      <button className={button} disabled={busy} onClick={() => void save(false)}><Download size={16} /> Download</button>
      <button className={button} disabled={busy} onClick={() => void save(true)}><Share2 size={16} /> Share image</button>
      <button className={button} onClick={async () => {
        try { await navigator.clipboard.writeText(makeLink()); setLink(''); setStatus('Card link copied.') }
        catch { setLink(makeLink()); setStatus('Copy the link manually below.') }
      }}><Link2 size={16} /> Copy link</button>
      <button className={button} onClick={() => window.open(`https://wa.me/?text=${encodeURIComponent(makeLink())}`, '_blank', 'noopener,noreferrer')}><MessageCircle size={16} /> WhatsApp</button>
    </div>
    <p className="mt-3 text-center text-sm text-muted">Anyone with the card link can read its contents. To attach the PNG in WhatsApp, download it first.</p>
    {link && <input aria-label="Card link" readOnly value={link} onFocus={event => event.target.select()} className="mt-2 min-h-11 w-full rounded-lg border border-[#725980] bg-ink px-3 text-sm" />}
    {status && <p role="status" className="mt-2 text-center text-sm text-gold">{status}</p>}
  </div>
}
