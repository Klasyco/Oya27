import { observe, databaseCode } from '../../../lib/api-log'
import { isCommunityId, spotTypes } from '../../../lib/community'
import { failure, withDatabase } from './responses'
import { createLimiter, honeypotFilled } from '../../../lib/abuse'
import { formatAddress, parseAddress } from '../../../lib/spot-address'

const reserve = createLimiter('spots', 5, 10 * 60_000)

export async function GET() {
  return withDatabase('list', async client => {
    const fields = 'id,name,type,area,lat,lng,start_time,rsvp_count'
    const list = (columns: string) => client.from('spots')
      .select(columns)
      .eq('approved', true)
      .order('created_at', { ascending: false })
    let response = await list(fields + ',address_text,street,city,state,country,postal_code,bus_stop')
    // During rollout the previous schema may lack the column or its column-level grant.
    if (response.error && ['42703', '42501', 'PGRST204'].includes(response.error.code)) {
      console.warn('event=spots_list address_column=unavailable')
      response = await list(fields)
    }
    const { data, error, status } = response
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
  const address = parseAddress(body.address)
  if (body.address != null && !address) return failure(400, 'Enter a street, city, state and country.')
  const address_text = address ? formatAddress(address) : body.address_text
  if (!address && address_text != null && (typeof address_text !== 'string' || address_text.trim().length > 160)) {
    return failure(400, 'Enter an address of up to 160 characters.')
  }
  if (typeof name !== 'string' || !name.trim()) return failure(400, 'Enter a spot name.')
  if (typeof type !== 'string' || !Object.hasOwn(spotTypes, type)) return failure(400, 'Choose a valid place type.')
  if ((!address || lat != null || lng != null) &&
      (!Number.isFinite(lat) || Math.abs(lat) > 90 || !Number.isFinite(lng) || Math.abs(lng) > 180)) {
    return failure(400, 'Select a valid location or enter a complete address.')
  }
  if (area != null && typeof area !== 'string') return failure(400, 'Enter an area as text.')
  if (start_time != null && typeof start_time !== 'string') return failure(400, 'Enter a start time as text.')

  if (!await reserve(request)) return failure(429, 'Too many place submissions. Please try again in 10 minutes.')
  return withDatabase('submit', async client => {
    // The previous JSON RPC ignores extra keys. Avoid writing an incomplete submission.
    if (address_text?.trim()) {
      const { error } = await client.from('spots').select('address_text,street').limit(0)
      if (error) {
        console.error(`event=spot_submit address_column=unavailable code=${databaseCode(error.code)}`)
        return failure(503, 'Manual addresses are temporarily unavailable. Please try again later.')
      }
    }
    // The RPC can return the submitted row without granting read access to the moderation queue.
    const { data: spot, error } = await client.rpc('submit_crossover_spot', {
      submission: {
        name: name.trim(), type, area: area?.trim() || address?.city || null, address, address_text: address_text?.trim() || null,
        lat, lng, start_time: start_time?.trim() || null, approved: false,
      },
    })
    if (error) throw error
    if (address_text?.trim() && spot?.address_text !== address_text.trim()) {
      return failure(500, 'We could not confirm the address. Please contact the site administrator.')
    }
    if (!spot?.id && spot?.id !== 0) return failure(500, 'Could not confirm the submission.')
    if (isCommunityId(body.editOf)) console.log('[spot-edit]', { originalId: body.editOf, pendingId: spot.id })
    return Response.json({ ok: true, spot }, { status: 201 })
  })
}
