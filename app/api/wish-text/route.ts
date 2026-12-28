import { localWish, relationships, wishOptions } from '../../../lib/wishes-cache'
import { generateText } from '../../../lib/gemini'
import { enforceRateLimit } from '../../../lib/rate-limit'

// Only known tone/relationship combinations enter this per-instance cache.
const cache = new Map<string, { text: string; created: number }>()
const pending = new Map<string, Promise<string | null>>()
const hour = 60 * 60 * 1000

function result(text: string, source: 'cache' | 'gemini' | 'fallback') {
  console.log(`event=wish_generation WISH_SOURCE=${source}`)
  return Response.json({ text, source }, { headers: { 'Cache-Control': 'no-store' } })
}

export async function POST(request: Request) {
  const limited = enforceRateLimit(request, 'wish-text', 10, 60_000)
  if (limited) return limited
  const input = await request.json().catch(() => null)
  const options = typeof input?.tone === 'string' && typeof input.relationship === 'string'
    ? wishOptions(input.tone, input.relationship) : null
  if (!options) {
    return Response.json({ error: 'Choose a valid tone and relationship.' }, { status: 400 })
  }

  const { tone, relationship } = options
  const previous = typeof input.previous === 'string' ? input.previous : ''
  const key = JSON.stringify([tone, relationship])
  const cached = cache.get(key)
  const age = cached ? Date.now() - cached.created : Infinity
  if (cached && age < hour && cached.text !== previous) return result(cached.text, 'cache')
  if (!previous) return result(localWish(tone, relationship, previous), 'cache')

  let generation = pending.get(key)
  if (!generation) {
    const recipient = relationship === 'Self' ? 'myself, in the first person' : 'my ' + relationship
    generation = generateText(
      `Write one New Year 2027 wish to ${recipient}. Tone: ${tone}. Keep it appropriate for this ${relationships[relationship]} relationship. Use natural Nigerian English. Only use romantic intimacy for a romantic partner. Return only the message, at most 200 characters, without names, quotes, emoji or hashtags.`,
      200,
    ).finally(() => pending.delete(key))
    pending.set(key, generation)
  }
  const text = await generation
  if (text && text !== previous) {
    cache.set(key, { text, created: Date.now() })
    return result(text, 'gemini')
  }
  if (cached && age < 24 * hour && cached.text !== previous) return result(cached.text, 'cache')

  return result(localWish(tone, relationship, previous), 'fallback')
}
