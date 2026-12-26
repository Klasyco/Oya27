import { getSupabase } from '../../../lib/supabase'

export function failure(status: number, message: string) {
  console.log('[spots]', status, message)
  return Response.json({ ok: false, error: message }, { status })
}

export async function withDatabase(operation: string, run: (client: NonNullable<ReturnType<typeof getSupabase>>) => Promise<Response>) {
  try {
    const client = getSupabase()
    if (!client) return failure(500, 'The spots service is not configured.')
    return await run(client)
  } catch (error) {
    // Only log database error codes. Raw exceptions can include request URLs or submitted data.
    const code = error && typeof error === 'object' && 'code' in error ? error.code : null
    console.log('[spots]', operation, typeof code === 'string' && /^(?:[A-Z0-9]{5}|PGRST\d{3})$/.test(code) ? code : 'request failed')
    if (code === '22007' || code === '22008') return failure(400, 'Enter a valid start time.')
    if (code === '23502' || code === '23514' || code === '22P02' || code === '22001' || code === '22003') {
      return failure(400, 'Check the submitted values and try again.')
    }
    return failure(500, 'The spots service is unavailable. Please try again later.')
  }
}
