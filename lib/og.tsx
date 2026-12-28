import { ImageResponse } from '@vercel/og'
import type { ReactElement } from 'react'
import { sanitizeText } from './sanitize'

// Static TTF versions from Google Fonts. Satori cannot use the browser's WOFF2 stylesheet.
const faces = [
  ['Space Grotesk', 700, 'spacegrotesk/v22/V8mQoQDjQSkFtoMM3T6r8E7mF71Q-gOoraIAEj4PVksj.ttf'],
  ['Inter', 400, 'inter/v21/UcCO3FwrK3iLTeHuS_nVMrMxCp50SjIw2boKoduKmMEVuLyfMZg.ttf'],
  ['Inter', 600, 'inter/v21/UcCO3FwrK3iLTeHuS_nVMrMxCp50SjIw2boKoduKmMEVuGKYMZg.ttf'],
] as const

async function loadFonts() {
  return Promise.all(faces.map(async ([name, weight, path]) => {
    const res = await fetch('https://fonts.gstatic.com/s/' + path, { signal: AbortSignal.timeout(8000) })
    if (!res.ok) throw new Error(`Could not load ${name} ${weight} (${res.status})`)
    return { name, weight, data: await res.arrayBuffer() }
  }))
}

let fontRequest: ReturnType<typeof loadFonts> | undefined

export async function png(content: ReactElement, height: 630 | 1350 | 1920) {
  // Share downloads across requests in a warm worker, and retry failed loads.
  fontRequest ??= loadFonts().catch(error => {
    fontRequest = undefined
    throw error
  })
  const fonts = await fontRequest
  return new ImageResponse(content, {
    width: height === 630 ? 1200 : 1080, height, fonts,
    headers: {
      'Content-Type': 'image/png',
      'Cache-Control': 'public, max-age=3600, s-maxage=3600, no-transform',
    },
  })
}

export function clean(value: string | null, limit: number) {
  const text = sanitizeText(value ?? '', 8192).replace(/\s+/g, ' ')
  const chars = Array.from(text)
  return chars.length > limit ? chars.slice(0, limit - 1).join('').trimEnd() + '…' : text
}

export function Lines({ text, size, lines, color, center = false, label = false }: {
  text: string
  size: number
  lines: number
  color: string
  center?: boolean
  label?: boolean
}) {
  return <div style={{
    display: 'flex', justifyContent: center ? 'center' : 'flex-start',
    width: '100%', maxHeight: Math.ceil(size * 1.24 * lines), overflow: 'hidden',
    fontFamily: label ? 'Inter' : 'Space Grotesk', fontWeight: label ? 600 : 700,
    fontSize: size, color, lineHeight: 1.24, letterSpacing: label ? 4 : 0,
    textAlign: center ? 'center' : 'left', lineClamp: lines, textOverflow: 'ellipsis',
    wordBreak: 'break-word',
  }}>{text}</div>
}

export function Watermark() {
  return <div style={{ display: 'flex', position: 'absolute', bottom: 68, width: '100%', justifyContent: 'center', fontFamily: 'Inter', fontWeight: 400, fontSize: 26, letterSpacing: 2, color: '#b6aeba' }}>oya27.vercel.app</div>
}
