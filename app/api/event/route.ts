import { createClient } from '@supabase/supabase-js'
import { createLimiter } from '../../../lib/abuse'
import { databaseCode } from '../../../lib/api-log'
import { actions, pages, sources } from '../../../lib/metrics'

const reserve = createLimiter('event', 60, 60_000)
const ignored = () => new Response(null, { status: 204 })

export async function POST(request: Request) {
  const agent = request.headers.get('user-agent') || ''
  if (!agent || /bot|crawler|spider|headless|preview|slurp|facebookexternalhit/i.test(agent)
    || request.headers.get('sec-fetch-site') === 'cross-site') return ignored()
  if (!await reserve(request)) return new Response(null, { status: 429 })
  if (!request.headers.get('content-type')?.startsWith('application/json')
    || Number(request.headers.get('content-length')) > 512) return new Response(null, { status: 400 })

  const body = await request.json().catch(() => null)
  if (body?.website) return ignored()
  const { type, route, source = '' } = body ?? {}
  if (typeof type !== 'string' || !pages.has(route)
    || (type !== 'page_view' && (!Object.hasOwn(actions, type) || actions[type as keyof typeof actions] !== route))
    || (source !== '' && (type !== 'wish_generated' || !sources.includes(source)))
    || Object.keys(body).some(key => !['type', 'route', 'source', 'website'].includes(key))) {
    return new Response(null, { status: 400 })
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.SUPABASE_SECRET_KEY
  if (!url || !key) return new Response(null, { status: 503 })
  try {
    const db = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } })
    const { error } = await db.rpc('increment_metric', {
      p_type: type, p_route: route, p_source: source,
    }).abortSignal(AbortSignal.timeout(3000))
    if (!error) return ignored()
    console.error('event=metric_write code=' + databaseCode(error.code))
  } catch {
    console.error('event=metric_write result=unavailable')
  }
  return new Response(null, { status: 503 })
}
