import { failure, withDatabase } from '../responses'

export async function POST(request: Request) {
  const body = await request.json().catch(() => null)
  const id = typeof body?.id === 'string' ? body.id.trim() : body?.id
  if (typeof id === 'string' ? !id || id.length > 128 : !Number.isSafeInteger(id)) {
    return failure(400, 'Enter a valid spot ID.')
  }

  return withDatabase('rsvp', async client => {
    const { data: count, error } = await client.rpc('rsvp_crossover_spot', { spot_id: String(id) })
    if (error) throw error
    if (count == null) return failure(404, 'That spot is not available.')
    return Response.json({ ok: true, rsvp_count: count })
  })
}
