import { closings, localWish, wishes } from '../../../lib/demo'
import { generateText } from '../../../lib/gemini'
import { enforceRateLimit } from '../../../lib/rate-limit'

// Only known tone/relationship combinations enter this per-instance cache.
const cache = new Map<string, { text: string; created: number }>()
const pending = new Map<string, Promise<string | null>>()
const hour = 60 * 60 * 1000

function result(text: string, source: 'cache' | 'gemini' | 'fallback') {
  console.log(`WISH_SOURCE=${source}`)
  return Response.json({ text, source }, { headers: { 'Cache-Control': 'no-store' } })
}

export async function POST(request: Request) {
  const limited = enforceRateLimit(request, 'wish-text', 10, 60_000)
  if (limited) return limited
  const input = await request.json().catch(() => null)
  const { tone, relationship, previous } = input ?? {}
  if (typeof tone !== 'string' || !Object.hasOwn(wishes, tone)
    || typeof relationship !== 'string' || !Object.hasOwn(closings, relationship)) {
    return Response.json({ error: 'Choose a valid tone and relationship.' }, { status: 400 })
  }

  const key = JSON.stringify([tone, relationship])
  const cached = cache.get(key)
  const age = cached ? Date.now() - cached.created : Infinity
  if (cached && age < hour && cached.text !== previous) return result(cached.text, 'cache')

  let generation = pending.get(key)
  if (!generation) {
    generation = generateText(
      `Write one ${tone.toLowerCase()} New Year 2027 wish to my ${relationship}. Use warm, natural Nigerian English. Write directly to them without names. Return only the message, under 180 characters, no quotes, emoji or hashtags.`,
      240,
    ).finally(() => pending.delete(key))
    pending.set(key, generation)
  }
  const text = await generation
  if (text) {
    cache.set(key, { text, created: Date.now() })
    return result(text, 'gemini')
  }
  if (cached && age < 24 * hour) return result(cached.text, 'cache')

  return result(localWish(tone, relationship, previous), 'fallback')
}
