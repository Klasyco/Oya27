import { observe } from '../../../lib/api-log'
import { createLimiter } from '../../../lib/abuse'

type Result = { lat: number; lng: number; displayName: string }

const reserve = createLimiter('geocode', 5, 10_000)
const cache = new Map<string, { expires: number; results: Result[] }>()
let nextSearch = 0
const unavailable = 'Search is busy — tap the map or enter the address manually.'
const pending = new Map<string, Promise<Response>>()

export const GET = observe('geocode', searchPlaces)

async function searchPlaces(request: Request) {
  const params = new URL(request.url).searchParams
  const q = params.get('q')?.trim() ?? ''
  const city = params.get('city')?.trim() ?? ''
  if (q.length < 2 || q.length > 160 || city.length > 50) {
    return Response.json({ error: 'Enter a place with 2–160 characters and a city of up to 50 characters.' }, { status: 400 })
  }
  if (!await reserve(request)) {
    return Response.json({ error: unavailable }, {
      status: 429, headers: { 'Retry-After': '10' },
    })
  }

  const query = [q, city].filter(Boolean).join(' ').replace(/\s+/g, ' ')
  const key = query.toLowerCase()
  for (const [entry, value] of cache) {
    if (value.expires <= Date.now()) cache.delete(entry)
  }
  const hit = cache.get(key)
  if (hit) return Response.json({ results: hit.results })

  // Let overlapping searches share a single upstream request, including its cooldown.
  let search = pending.get(key)
  if (!search) {
    search = lookup(query, key).finally(() => pending.delete(key))
    pending.set(key, search)
  }
  return (await search).clone()
}

async function lookup(query: string, key: string) {
  // Space upstream requests across all IPs on this instance, including fallback searches.
  const wait = nextSearch - Date.now()
  if (wait > 0 && wait <= 1100) await new Promise(resolve => setTimeout(resolve, wait + 10))
  if (Date.now() < nextSearch) return Response.json({ error: unavailable }, { status: 503 })
  nextSearch = Date.now() + 1100
  try {
    const url = new URL(process.env.NOMINATIM_SEARCH_URL || 'https://nominatim.openstreetmap.org/search')
    url.search = new URLSearchParams({ q: query, limit: '5', format: 'jsonv2', addressdetails: '1' }).toString()
    const response = await fetch(url, {
      headers: {
        'User-Agent': 'Oya27-CrossoverMap/1.0 (https://oya27.vercel.app/map)',
        'Accept-Language': 'en',
      },
      cache: 'no-store', redirect: 'error', signal: AbortSignal.timeout(8000),
    })
    if (response.status === 429 || response.status === 403) {
      nextSearch = Date.now() + 60000
      return Response.json({ error: unavailable }, { status: 503 })
    }
    if (!response.ok) return Response.json({ error: unavailable }, { status: 502 })
    const rows = await response.json()
    if (!Array.isArray(rows)) return Response.json({ error: unavailable }, { status: 502 })
    const results: Result[] = []
    for (const row of rows.slice(0, 5)) {
      const lat = Number(row?.lat), lng = Number(row?.lon)
      if (typeof row?.display_name !== 'string' || !row.display_name.trim() ||
          !String(row.lat ?? '').trim() || !String(row.lon ?? '').trim() ||
          !(Math.abs(lat) <= 90 && Math.abs(lng) <= 180)) continue
      results.push({ lat, lng, displayName: row.display_name })
    }
    if (rows.length && !results.length) return Response.json({ error: unavailable }, { status: 502 })
    if (cache.size >= 200) cache.delete(cache.keys().next().value!)
    cache.set(key, { results, expires: Date.now() + (results.length ? 5 : 1) * 60_000 })
    return Response.json({ results })
  } catch {
    return Response.json({ error: unavailable }, { status: 502 })
  }
}
