'use server'

type Place = { label: string; lat: number; lng: number }
const cache = new Map<string, { expires: number; places: Place[] }>()
let nextSearch = 0

// Public Nominatim permits explicit searches only. Share the throttle and cache
// across callers on this server instance, never query on keystrokes.
export async function searchMapPlaces(query: string): Promise<{ places: Place[]; error?: string }> {
  if (typeof query !== 'string' || query.trim().length < 3 || query.length > 160) {
    return { places: [], error: 'Enter a place or address with at least 3 characters.' }
  }
  const key = query.trim().replace(/\s+/g, ' ').toLowerCase()
  const hit = cache.get(key)
  if (hit && hit.expires > Date.now()) return { places: hit.places }
  if (Date.now() < nextSearch) return { places: [], error: 'Please wait a moment, then search again.' }
  nextSearch = Date.now() + 1100
  try {
    const url = new URL(process.env.NOMINATIM_SEARCH_URL || 'https://nominatim.openstreetmap.org/search')
    url.search = new URLSearchParams({ q: key, format: 'jsonv2', limit: '5' }).toString()
    const response = await fetch(url, {
      headers: { 'User-Agent': 'Oya27-CrossoverMap/1.0 (https://oya27.vercel.app/map)' },
      cache: 'no-store', signal: AbortSignal.timeout(8000),
    })
    if (response.status === 429) nextSearch = Date.now() + 60000
    if (!response.ok) throw new Error('Search unavailable')
    const rows = await response.json()
    if (!Array.isArray(rows)) throw new Error('Invalid results')
    const places: Place[] = []
    for (const row of rows) {
      const lat = Number(row.lat), lng = Number(row.lon)
      if (row.display_name && row.lat != null && row.lon != null && Math.abs(lat) <= 90 && Math.abs(lng) <= 180) {
        places.push({ label: String(row.display_name), lat, lng })
      }
    }
    if (cache.size >= 200) cache.delete(cache.keys().next().value!)
    cache.set(key, { places, expires: Date.now() + 3600000 })
    return { places }
  } catch {
    return { places: [], error: 'Address search is unavailable. Tap the map or use your current location.' }
  }
}
