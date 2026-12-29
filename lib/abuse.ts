import 'server-only'
import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto'
import { cookies } from 'next/headers'

type Scope = 'wall' | 'geocode' | 'spots' | 'report'
const signingKey = process.env.ABUSE_COOKIE_SECRET || randomBytes(32)
const addressKey = randomBytes(32)

// Each route has its own short-lived identifier. Never put an address in a cookie or log.
export async function browserToken(scope: Scope) {
  const jar = await cookies()
  const name = 'oya27_' + scope
  const value = jar.get(name)?.value ?? ''
  const sign = (id: string) => createHmac('sha256', signingKey).update(scope + ':' + id).digest('hex')
  if (/^[a-f0-9]{32}\.[a-f0-9]{64}$/.test(value)) {
    const [id, signature] = value.split('.')
    if (timingSafeEqual(Buffer.from(signature), Buffer.from(sign(id)))) return id
  }
  const id = randomBytes(16).toString('hex')
  jar.set(name, id + '.' + sign(id), {
    httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production',
    path: '/api/' + scope, maxAge: 3600,
  })
  return id
}

export function honeypotFilled(scope: 'wall' | 'spots' | 'report', value: unknown) {
  if (value == null || value === '') return false
  console.warn('[abuse]', scope, 'reason=honeypot')
  return true
}

// Reserve both quotas together before any upstream calls. A failed Wall write can release both.
export function createLimiter(scope: Scope | 'event', limit: number, windowMs: number) {
  const requests = new Map<string, number[]>()
  return async (request: Request) => {
    const ip = request.headers.get('x-forwarded-for')?.split(',')[0].trim() || request.headers.get('x-real-ip') || 'unknown'
    const address = createHmac('sha256', addressKey).update(ip).digest('hex')
    const keys = scope === 'event' ? [address] : [address, await browserToken(scope)]
    const now = Date.now()
    const cutoff = now - windowMs
    const buckets = keys.map(key => (requests.get(key) ?? []).filter(time => time > cutoff))
    const full = buckets.findIndex(times => times.length >= limit)
    if (full !== -1) {
      console.warn('[abuse]', scope, full === 0 ? 'reason=ip_limit' : 'reason=browser_limit')
      return null
    }
    for (const [key, times] of requests) {
      if (times[times.length - 1] > cutoff) break
      requests.delete(key)
    }
    keys.forEach((key, i) => {
      requests.delete(key)
      if (requests.size >= 10000) requests.delete(requests.keys().next().value!)
      requests.set(key, [...buckets[i], now])
    })
    return () => {
      for (const key of keys) {
        const times = requests.get(key)
        if (!times) continue
        const index = times.indexOf(now)
        if (index !== -1) times.splice(index, 1)
        if (!times.length) requests.delete(key)
      }
    }
  }
}
