import { createLimiter } from '../../../lib/abuse'
import { isCommunityId, reportReasons } from '../../../lib/community'

const reserve = createLimiter('report', 5, 10 * 60_000)

export async function POST(request: Request) {
  const body = await request.json().catch(() => null)
  const { id, reason, target } = body ?? {}
  if ((target !== 'post' && target !== 'spot') || !isCommunityId(id) || !reportReasons.includes(reason)) {
    return Response.json({ error: 'Choose a valid item and reason.' }, { status: 400 })
  }
  if (!await reserve(request)) {
    return Response.json({ error: 'Too many reports. Please try again in 10 minutes.' }, { status: 429 })
  }
  console.log('[community-report]', { target, id, reason })
  return Response.json({ ok: true })
}
