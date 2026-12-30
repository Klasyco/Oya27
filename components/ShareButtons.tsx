import { useEffect, useRef, useState } from 'react'
import { versionImage } from '../lib/deployment'
import { Download, Link2, MessageCircle, Share2 } from 'lucide-react'
import { cardHeight, cardLabel, cardLink, cardQuery, palettes, type Card } from '../lib/cards'

const button = 'inline-flex min-h-11 min-w-0 items-center justify-center gap-1 rounded-lg border border-share-edge bg-share px-1 sm:gap-2 sm:px-3 py-2 text-sm font-semibold text-strong hover:bg-button-hover disabled:opacity-70'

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
  ctx.fillText('OYA27', 540, 162)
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
  return <div className={`relative mx-auto grid w-full max-w-[340px] grid-cols-1 place-items-center rounded-2xl border p-2 shadow-xl sm:p-3 ${card.kind === 'wish' ? 'min-h-[280px] lg:min-h-[370px]' : 'min-h-[340px] lg:min-h-[460px]'}`} style={{ background: palette.paper, borderColor: `${palette.accent}66`, color: palette.accent }}>
    <div className="flex h-full w-full min-w-0 flex-col items-center justify-center rounded-xl border px-3 py-3 sm:px-4 sm:py-5 text-center" style={{ borderColor: `${palette.accent}50` }}>
      <p className="mt-2 text-[12px] font-bold tracking-[0.17em]">OYA27 · {cardLabel(card.kind)}</p>
      <h2 className="mt-3 max-w-full font-display text-2xl sm:text-3xl leading-tight font-bold wrap-anywhere">{card.title}</h2>
      <p className="mt-3 text-sm leading-relaxed whitespace-pre-line text-[#fff5ff] [overflow-wrap:anywhere]">{card.text}</p>
      {card.from && <p className="mt-4 text-sm font-bold [overflow-wrap:anywhere]">From {card.from}</p>}
    </div>
  </div>
}

const shareMessages = {
  wish: {
    title: 'Oya27 New Year Wish',
    text: 'Happy New Year! Make your own wish card at https://oya27.vercel.app/wish',
  },
  wrapped: {
    title: 'Oya27 2026 Wrapped',
    text: 'Here’s my year! Make your own 2026 Wrapped at https://oya27.vercel.app/wrapped',
  },
}

function canShareFile(file: File) {
  try {
    return typeof navigator.share === 'function' && navigator.canShare?.({ files: [file] }) === true
  } catch {
    return false
  }
}

async function fetchImage(card: Card, signal: AbortSignal) {
  const url = versionImage(`/api/og/${card.kind}?${cardQuery(card)}`)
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
  const [action, setAction] = useState<'download' | 'share' | 'whatsapp' | null>(null)
  const busy = action !== null
  const [link, setLink] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const pending = useRef<Promise<File> | null>(null)
  const [failed, setFailed] = useState(false)
  const [retry, setRetry] = useState(0)
  const [whatsapp, setWhatsapp] = useState('')
  const makeLink = () => cardLink(card, window.location.origin)
  const unsupported = file ? !canShareFile(file) : typeof navigator === 'undefined'
    || typeof navigator.share !== 'function' || typeof navigator.canShare !== 'function'

  // Fetch before the tap so the native share sheet still has user activation.
  useEffect(() => {
    let active = true
    const controller = new AbortController()
    const timeout = window.setTimeout(() => controller.abort(), 10000)
    setFile(null)
    setFailed(false)
    setStatus('')
    const request = fetchImage(card, controller.signal)
      .catch(error => {
        if (!active || card.kind === 'wrapped') throw error
        return canvasImage(card)
      })
      .then(blob => new File([blob], `oya27-${card.kind}.png`, { type: 'image/png' }))
    pending.current = request
    request.then(image => { if (active) setFile(image) })
      .catch(() => { if (active) setFailed(true) })
      .finally(() => window.clearTimeout(timeout))
    return () => {
      active = false
      pending.current = null
      controller.abort()
      window.clearTimeout(timeout)
    }
  }, [card, retry])

  async function save(intent: NonNullable<typeof action>) {
    const request = pending.current
    if (!request || busy) return
    setAction(intent)
    setStatus('')
    setWhatsapp('')
    try {
      // Avoid yielding the tap when the file is ready. Otherwise await the same in-flight fetch.
      const image = file ?? await request
      if (request !== pending.current) return
      const { title, text } = shareMessages[card.kind]
      let openWhatsApp = intent === 'whatsapp'
      if (intent !== 'download' && canShareFile(image)) {
        try {
          await navigator.share({ files: [image], text, title })
          setStatus('Your card was shared.')
          return
        } catch (error) {
          if (error && typeof error === 'object' && 'name' in error && error.name === 'AbortError') return
          // Chrome can reject a supported file if the tap expired while loading.
          openWhatsApp = true
        }
      }

      download(image)
      setStatus('PNG download started.')
      if (openWhatsApp) {
        const instruction = 'Your card was downloaded. Attach the PNG from Downloads in WhatsApp.'
        const url = 'https://wa.me/?text=' + encodeURIComponent(text)
        setStatus(instruction)
        setWhatsapp(url)
        window.open(url, '_blank', 'noopener,noreferrer')
      }
    } catch {
      setStatus('Use Copy link to share your card or try again.')
    } finally { setAction(null) }
  }

  return <div className="mt-3">
    <div className="mx-auto grid max-w-[340px] grid-cols-2 gap-2 sm:flex sm:max-w-none sm:flex-wrap sm:justify-center">
      <button type="button" className={button} disabled={busy || failed} onClick={() => void save('download')}><Download size={16} /> {action === 'download' ? 'Loading…' : 'Download'}</button>
      <button type="button" className={button} disabled={busy || failed || unsupported}
        title={unsupported ? 'Download instead' : undefined} aria-busy={action === 'share'}
        onClick={() => void save('share')}>
        <Share2 size={16} /> {action === 'share' ? (file ? 'Sharing…' : 'Loading…') : 'Share image'}
      </button>
      <button type="button" className={button} onClick={async () => {
        const url = makeLink()
        setWhatsapp('')
        try { await navigator.clipboard.writeText(url); setLink(''); setStatus('Card link copied.') }
        catch { setLink(url); setStatus('Copy the link manually below.') }
      }}><Link2 size={16} /> Copy link</button>
      <button type="button" className={button} disabled={busy || failed} aria-busy={action === 'whatsapp'} onClick={() => void save('whatsapp')}>
        <MessageCircle size={16} /> {action === 'whatsapp' ? (file ? 'Sharing…' : 'Loading…') : 'WhatsApp'}
      </button>
    </div>
    <p className="mt-3 text-center text-sm text-muted">Anyone with the card link can read its contents. {file && (unsupported ? 'WhatsApp downloads the PNG first so you can attach it.' : 'Choose WhatsApp in the share sheet to send the PNG.')}</p>
    {link && <input aria-label="Card link" readOnly value={link} onFocus={event => event.currentTarget.select()} className="mt-2 min-h-11 w-full min-w-0 rounded-lg border border-share-edge bg-ink px-3 text-base sm:text-sm" />}
    <div role="status" className="mt-2 text-center text-sm text-gold">
      {failed && <>
        Couldn’t prepare the PNG. You can still copy the card link.{' '}
        <button type="button" className="min-h-11 px-2 underline" onClick={() => setRetry(n => n + 1)}>Retry</button>
      </>}
      {status || (!file && !failed ? 'Preparing PNG…' : '')}
      {whatsapp && <> <a className="inline-flex min-h-11 items-center underline" href={whatsapp} target="_blank" rel="noopener noreferrer">Open WhatsApp</a></>}
    </div>
  </div>
}
