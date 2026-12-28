import { observe, databaseCode } from '../../../lib/api-log'
import { isCommunityId, spotTypes } from '../../../lib/community'
import { failure, withDatabase } from './responses'
import { createLimiter, honeypotFilled } from '../../../lib/abuse'

const reserve = createLimiter('spots', 5, 10 * 60_000)

export async function GET() {
  return withDatabase('list', async client => {
    const { data, error, status } = await client.from('spots')
      .select('id,name,type,area,lat,lng,start_time,rsvp_count')
      .eq('approved', true)
      .order('created_at', { ascending: false })
    if (error) {
      const code = databaseCode(error.code)
      console.error(`event=spots_list result=error upstream_status=${status} code=${code}`)
      if (process.env.NODE_ENV === 'development') {
        return Response.json({
          ok: false,
          error: 'Supabase query failed.',
          code,
          supabaseStatus: status,
        }, { status: 500 })
      }
      return failure(500, 'The spots service is unavailable. Please try again later.')
    }
    return Response.json(data ?? [], { headers: { 'Cache-Control': 'no-store' } })
  })
}

export const POST = observe('spot_submit', submit)

async function submit(request: Request) {
  const body = await request.json().catch(() => null)
  if (!body || typeof body !== 'object' || Array.isArray(body)) return failure(400, 'Send a JSON object.')
  if (honeypotFilled('spots', body.website)) return failure(400, 'Please refresh the page and try again.')
  const { name, type, area, lat, lng, start_time } = body
  if (typeof name !== 'string' || !name.trim()) return failure(400, 'Enter a spot name.')
  if (typeof type !== 'string' || !Object.hasOwn(spotTypes, type)) return failure(400, 'Choose a valid place type.')
  if (!Number.isFinite(lat) || Math.abs(lat) > 90 || !Number.isFinite(lng) || Math.abs(lng) > 180) {
    return failure(400, 'Enter a latitude from -90 to 90 and a longitude from -180 to 180.')
  }
  if (area != null && typeof area !== 'string') return failure(400, 'Enter an area as text.')
  if (start_time != null && typeof start_time !== 'string') return failure(400, 'Enter a start time as text.')

  if (!await reserve(request)) return failure(429, 'Too many place submissions. Please try again in 10 minutes.')
  return withDatabase('submit', async client => {
    // The RPC can return the submitted row without granting read access to the moderation queue.
    const { data: spot, error } = await client.rpc('submit_crossover_spot', {
      submission: { name: name.trim(), type, area: area?.trim() || null, lat, lng, start_time: start_time?.trim() || null, approved: false },
    })
    if (error) throw error
    if (!spot?.id && spot?.id !== 0) return failure(500, 'Could not confirm the submission.')
    if (isCommunityId(body.editOf)) console.log('[spot-edit]', { originalId: body.editOf, pendingId: spot.id })
    return Response.json({ ok: true, spot }, { status: 201 })
  })
}
