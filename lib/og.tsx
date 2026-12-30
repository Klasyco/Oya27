import { ImageResponse } from '@vercel/og'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import type { ReactElement } from 'react'
import { sanitizeText } from './sanitize'
import { enforceRateLimit } from './rate-limit'
import { deployVersion } from './deployment'

export async function serveCard(request: Request, kind: 'wish' | 'wrapped', render: (request: Request) => Promise<Response>) {
  const limited = enforceRateLimit(request, 'og:' + kind, 30, 60_000)
  if (limited) {
    console.warn(`event=og_rate_limit route=${kind} status=429 retry_after=${limited.headers.get('Retry-After')}`)
    return limited
  }

  const failure = (status: number) => {
    console.error(`event=og_render route=${kind} status=${status}`)
    return Response.json({ error: 'Could not prepare the PNG. Please retry.' }, {
      status, headers: { 'Cache-Control': 'no-store' },
    })
  }
  let timer: ReturnType<typeof setTimeout> | undefined
  try {
    const deadline = new Promise<Response>(resolve => {
      timer = setTimeout(() => resolve(failure(504)), 10_000)
    })
    const result = render(request).then(async response => {
      if (!response.ok) return response
      // Satori renders asynchronously. Finish reading before committing a 200 status.
      const bytes = await response.arrayBuffer()
      if (!bytes.byteLength) return failure(500)
      const headers = new Headers(response.headers)
      const current = new URL(request.url).searchParams.get('v') === deployVersion
      headers.set('Cache-Control', 'public, max-age=0, must-revalidate, no-transform')
      headers.set('Vercel-CDN-Cache-Control', current ? 'public, s-maxage=3600' : 'no-store')
      return new Response(bytes, { headers })
    })
    return await Promise.race([result, deadline])
  } catch {
    return failure(500)
  } finally {
    clearTimeout(timer)
  }
}

// Callers select a filename from their fixed template maps, never from raw query text.
export async function loadBackground(filename: string) {
  try {
    const bytes = await readFile(join(process.cwd(), 'public', 'cards', filename))
    if (bytes[0] !== 0xff || bytes[1] !== 0xd8 || bytes.at(-2) !== 0xff || bytes.at(-1) !== 0xd9) {
      throw new Error('Invalid or incomplete JPEG')
    }
    return 'data:image/jpeg;base64,' + bytes.toString('base64')
  } catch (error) {
    console.error('[og] Background read failed', {
      filename, error: error instanceof Error ? error.message : String(error),
    })
    return null
  }
}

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
