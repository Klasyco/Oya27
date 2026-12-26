import { secondsLeft, target } from '../../../lib/countdown'
import { enforceRateLimit } from '../../../lib/rate-limit'

export function GET(request: Request) {
  const limited = enforceRateLimit(request, 'countdown', 60, 60_000)
  if (limited) return limited

  const now = Date.now()
  return Response.json({ serverTime: new Date(now).toISOString(), target, secondsLeft: secondsLeft(now) }, { headers: { 'Cache-Control': 'no-store', 'Access-Control-Allow-Origin': '*' } })
}
