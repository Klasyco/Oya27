'use server'

type Place = { label: string; lat: number; lng: number }
const cache = new Map<string, { expires: number; places: Place[] }>()
let nextSearch = 0

function searchQueries(query: string, area: string) {
  const clean = (value: string) => value.replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ').trim()
  const address = query.replace(/\([^)]*\)/g, ' ')
  const simplified = clean(address)
  const numbered = /^\s*(?:(?:no\.?|number|house|plot|block|building|flat)\s*)?#?\s*\d+[a-z]?(?:\s*[-/]\s*\d+[a-z]?)?\b[\s,.:;-]*/i
  const withoutNumber = address.replace(numbered, '')
  const street = clean(withoutNumber)
  const parts = withoutNumber.split(/[,;]/).map(clean).filter(Boolean)
  const city = clean(area)
  const landmark = (parts[0] || street).replace(/\b(?:road|rd|street|st|avenue|ave|junction|bus stop)$/i, '').trim()
  const candidates = [query.trim(), simplified, street]
  if (city && landmark) {
    const words = new Set(landmark.toLowerCase().split(' '))
    candidates.push([landmark, ...city.split(' ').filter(word => !words.has(word.toLowerCase()))].join(' '))
  }
  candidates.push(parts[1] || city || landmark)
  const seen = new Set<string>()
  return candidates.filter(value => {
    const key = value.toLowerCase()
    if (key.length < 3 || seen.has(key)) return false
    seen.add(key)
    return true
  })
}

// Public Nominatim permits explicit searches only. Share the throttle and cache
// across callers on this server instance, never query on keystrokes.
export async function searchMapPlaces(query: string, area = ''): Promise<{ places: Place[]; error?: string }> {
  if (typeof query !== 'string' || query.trim().length < 3 || query.length > 160 || typeof area !== 'string' || area.length > 50) {
    return { places: [], error: 'Enter a place or address with at least 3 characters.' }
  }
  try {
    for (const candidate of searchQueries(query, area)) {
      const places = await lookup(candidate)
      if (places.length) return { places }
    }
    return { places: [] }
  } catch {
    return { places: [], error: 'Address search is unavailable. Tap the map or use your current location.' }
  }
}

async function lookup(candidate: string): Promise<Place[]> {
  const key = candidate.toLowerCase()
  const hit = cache.get(key)
  if (hit && hit.expires > Date.now()) return hit.places
  const wait = nextSearch - Date.now()
  if (wait > 1100) throw new Error('Search throttled')
  if (wait > 0) await new Promise(resolve => setTimeout(resolve, wait + 10))
  // A concurrent search may have taken the slot while this one waited.
  if (Date.now() < nextSearch) throw new Error('Search busy')
  nextSearch = Date.now() + 1100
  const url = new URL(process.env.NOMINATIM_SEARCH_URL || 'https://nominatim.openstreetmap.org/search')
  url.search = new URLSearchParams({ q: candidate, format: 'jsonv2', limit: '3' }).toString()
  const response = await fetch(url, {
    headers: { 'User-Agent': 'Oya27-CrossoverMap/1.0 (https://oya27.vercel.app/map)' },
    cache: 'no-store', signal: AbortSignal.timeout(8000),
  })
  if (response.status === 429) nextSearch = Date.now() + 60000
  if (!response.ok) throw new Error('Search unavailable')
  const rows = await response.json()
  if (!Array.isArray(rows)) throw new Error('Invalid results')
  const places: Place[] = []
  for (const row of rows.slice(0, 3)) {
    const lat = Number(row.lat), lng = Number(row.lon)
    if (row.display_name && row.lat != null && row.lon != null && Math.abs(lat) <= 90 && Math.abs(lng) <= 180) {
      places.push({ label: String(row.display_name), lat, lng })
    }
  }
  if (cache.size >= 200) cache.delete(cache.keys().next().value!)
  cache.set(key, { places, expires: Date.now() + 3600000 })
  return places
}
