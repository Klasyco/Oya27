import { wrappedTitle } from '../../../lib/cards'
import { generateText } from '../../../lib/gemini'
import { enforceRateLimit } from '../../../lib/rate-limit'

export async function POST(request: Request) {
  const limited = enforceRateLimit(request, 'wrapped-title', 10, 60_000)
  if (limited) return limited
  const input = await request.json().catch(() => null)
  const { survived, energy } = input ?? {}
  if (!['A setback', 'A big change', 'Heartbreak', 'School', 'Work', 'All of the above', 'Sapa', 'NEPA'].includes(survived)
    || !['Rest', 'Focus', 'Money', 'Peace', 'Confidence', 'No Gree', 'Soft Life'].includes(energy)) {
    return Response.json({ error: 'Choose valid Wrapped answers.' }, { status: 400 })
  }
  const generated = await generateText(
    `Give my 2026 recap one playful, kind title in natural Nigerian English. I made it through "${survived}" and my 2027 energy is "${energy}". Return only a 2–6 word title under 48 characters. No quotes, markdown or emoji.`,
    48,
  )
  const source = generated ? 'gemini' : 'fallback'
  console.log(`WRAPPED_TITLE_SOURCE=${source}`)
  return Response.json({ title: generated ?? wrappedTitle(survived), source }, { headers: { 'Cache-Control': 'no-store' } })
}
