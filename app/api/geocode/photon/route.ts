import { createLimiter } from '../../../../lib/abuse'
import { observe } from '../../../../lib/api-log'

type Place = { lat: number; lng: number; label: string; city: string }
type Feature = {
  geometry?: { type?: string; coordinates?: number[] }
  properties?: Record<string, string>
}

// Separate quota so typing cannot exhaust the manual Nominatim search budget.
const reserve = createLimiter('geocode', 15, 10_000)
const cache = new Map<string, { expires: number; results: Place[] }>()
const pending = new Map<string, Promise<Place[]>>()
let retryAfter = 0

function parsePlace(feature: Feature): Place[] {
  const p = feature?.properties
  const geometry = feature?.geometry
  if (!p || geometry?.type !== 'Point' || !Array.isArray(geometry.coordinates)) return []
  const [lng, lat] = geometry.coordinates
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || lng < 2.6 || lng > 14.7 || lat < 4.2 || lat > 13.9) return []
  if (p.countrycode && p.countrycode.toUpperCase() !== 'NG') return []
  const street = [p.housenumber, p.street].filter(Boolean).join(' ')
  const label = [...new Set([p.name, street, p.district, p.city, p.county, p.state].filter(Boolean))].join(', ')
  const city = p.city || p.district || p.name || p.county || p.state || street
  return label ? [{ lat, lng, label, city }] : []
}

async function lookup(q: string, key: string) {
  const url = new URL('https://photon.komoot.io/api/')
  url.searchParams.set('q', q)
  url.searchParams.set('bbox', '2.6,4.2,14.7,13.9')
  url.searchParams.set('limit', '5')
  const response = await fetch(url, {
    headers: { 'User-Agent': 'Oya27-CrossoverMap/1.0 (https://oya27.vercel.app/map)' },
    signal: AbortSignal.timeout(4500), cache: 'no-store', redirect: 'error',
  })
  if (response.status === 429) retryAfter = Date.now() + 60_000
  if (!response.ok) throw new Error('Photon unavailable')
  const { features }: { features: Feature[] } = await response.json()
  const results = features.slice(0, 5).flatMap(parsePlace)
  if (cache.size >= 300) cache.delete(cache.keys().next().value!)
  cache.set(key, { results, expires: Date.now() + (results.length ? 300_000 : 60_000) })
  return results
}

export const GET = observe('geocode', async request => {
  const q = new URL(request.url).searchParams.get('q')?.trim().replace(/\s+/g, ' ') ?? ''
  if (q.length < 3 || q.length > 160) return Response.json({ results: [] }, { status: 400 })
  if (!await reserve(request)) {
    return Response.json({ results: [] }, { status: 429, headers: { 'Retry-After': '10' } })
  }
  const key = q.toLowerCase()
  const hit = cache.get(key)
  if (hit && hit.expires > Date.now()) return Response.json({ results: hit.results })
  if (hit) cache.delete(key)
  if (Date.now() < retryAfter || (!pending.has(key) && pending.size >= 5)) {
    return Response.json({ results: [] }, { status: 503 })
  }
  try {
    const task = pending.get(key) ?? lookup(q, key).finally(() => pending.delete(key))
    pending.set(key, task)
    return Response.json({ results: await task })
  } catch {
    return Response.json({ results: [] }, { status: 502 })
  }
})
