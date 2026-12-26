import { useEffect, useState } from 'react'
import { Download, Link2, MessageCircle, Share2, Sparkles } from 'lucide-react'
import { cardHeight, cardLabel, cardLink, cardQuery, palettes, type Card } from '../lib/cards'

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
  return <div className={`relative mx-auto grid w-full max-w-[340px] place-items-center rounded-2xl border p-3 shadow-xl ${card.kind === 'wish' ? 'min-h-[370px]' : 'min-h-[460px]'}`} style={{ background: palette.paper, borderColor: `${palette.accent}66`, color: palette.accent }}>
    <div className="flex h-full w-full flex-col items-center justify-center rounded-xl border px-4 py-5 text-center" style={{ borderColor: `${palette.accent}50` }}>
      <Sparkles aria-hidden="true" size={24} />
      <p className="mt-2 text-[12px] font-bold tracking-[0.17em]">OYA27 · {cardLabel(card.kind)}</p>
      <h2 className="mt-5 font-display text-3xl leading-tight font-bold break-words [overflow-wrap:anywhere]">{card.title}</h2>
      <p className="mt-3 text-sm leading-relaxed whitespace-pre-line text-[#fff5ff] [overflow-wrap:anywhere]">{card.text}</p>
      {card.from && <p className="mt-4 text-sm font-bold [overflow-wrap:anywhere]">From {card.from}</p>}
    </div>
  </div>
}

function canShareFile(file: File) {
  try {
    return typeof navigator.share === 'function' && navigator.canShare?.({ files: [file] }) === true
  } catch {
    return false
  }
}

async function fetchImage(card: Card, signal: AbortSignal) {
  const url = `/api/og/${card.kind}?${cardQuery(card)}`
  const response = await fetch(url, { signal })
  if (!response.ok || !response.headers.get('content-type')?.includes('image/png')) throw Error('PNG unavailable')
  const blob = await response.blob()
  if (!blob.size) throw Error('Empty PNG')
  return blob
}

function download(file: File) {
  const url = URL.createObjectURL(file)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = file.name
  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 30000)
}

export default function ShareButtons({ card }: { card: Card }) {
  const [status, setStatus] = useState('')
  const [busy, setBusy] = useState(false)
  const [link, setLink] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [failed, setFailed] = useState(false)
  const [retry, setRetry] = useState(0)
  const [whatsapp, setWhatsapp] = useState('')
  const makeLink = () => cardLink(card, window.location.origin)
  const native = !!file && canShareFile(file)

  // Fetch before the tap so the native share sheet still has user activation.
  useEffect(() => {
    let active = true
    const controller = new AbortController()
    const timeout = window.setTimeout(() => controller.abort(), 10000)
    setFile(null)
    setFailed(false)
    fetchImage(card, controller.signal)
      .catch(error => {
        if (!active) throw error
        return canvasImage(card)
      })
      .then(blob => {
        if (active) setFile(new File([blob], `oya27-${card.kind}.png`, { type: 'image/png' }))
      })
      .catch(() => { if (active) setFailed(true) })
      .finally(() => window.clearTimeout(timeout))
    return () => {
      active = false
      controller.abort()
      window.clearTimeout(timeout)
    }
  }, [card, retry])

  async function save(action: 'download' | 'share' | 'whatsapp') {
    if (!file || busy) return
    setBusy(true)
    setStatus('')
    setWhatsapp('')
    try {
      if (action !== 'download' && canShareFile(file)) {
        const text = card.kind === 'wish' ? `Happy New Year! From ${card.from}` : `My 2026 Wrapped: ${card.title}`
        if (action === 'whatsapp') setStatus('Choose WhatsApp in the share sheet.')
        await navigator.share({ files: [file], text })
        setStatus('Your card was shared.')
      } else if (action === 'whatsapp') {
        download(file)
        const instruction = 'Your card was downloaded. Attach the PNG from Downloads in WhatsApp.'
        const url = 'https://wa.me/?text=' + encodeURIComponent(instruction + '\n' + makeLink())
        setStatus(instruction)
        setWhatsapp(url)
        window.open(url, '_blank', 'noopener,noreferrer')
      } else if (action === 'download') {
        download(file)
        setStatus('PNG download started.')
      } else {
        setStatus('File sharing isn’t available. Download the PNG instead.')
      }
    } catch (error) {
      setStatus(error instanceof Error && error.name === 'AbortError' ? 'Sharing cancelled.' : 'Couldn’t share your card. Try downloading the PNG.')
    } finally { setBusy(false) }
  }

  return <div className="mt-4">
    <div className="flex flex-wrap justify-center gap-2">
      <button type="button" className={button} disabled={busy || !file} onClick={() => void save('download')}><Download size={16} /> Download</button>
      <button type="button" className={button} disabled={busy || !native} onClick={() => void save('share')}><Share2 size={16} /> Share image</button>
      <button type="button" className={button} onClick={async () => {
        const url = makeLink()
        setWhatsapp('')
        try { await navigator.clipboard.writeText(url); setLink(''); setStatus('Card link copied.') }
        catch { setLink(url); setStatus('Copy the link manually below.') }
      }}><Link2 size={16} /> Copy link</button>
      <button type="button" className={button} disabled={busy || !file} onClick={() => void save('whatsapp')}><MessageCircle size={16} /> WhatsApp</button>
    </div>
    <p className="mt-3 text-center text-sm text-muted">Anyone with the card link can read its contents. {file && (native ? 'Choose WhatsApp in the share sheet to send the PNG.' : 'WhatsApp downloads the PNG first so you can attach it.')}</p>
    {link && <input aria-label="Card link" readOnly value={link} onFocus={event => event.currentTarget.select()} className="mt-2 min-h-11 w-full rounded-lg border border-[#725980] bg-ink px-3 text-sm" />}
    <div role="status" className="mt-2 text-center text-sm text-gold">
      {failed ? <button type="button" className="underline" onClick={() => setRetry(n => n + 1)}>Couldn’t prepare PNG. Try again</button> : !file && !status ? 'Preparing PNG…' : status}
      {whatsapp && <> <a className="underline" href={whatsapp} target="_blank" rel="noopener noreferrer">Open WhatsApp</a></>}
    </div>
  </div>
}
