import 'server-only'

type Event = 'spot_submit' | 'spot_rsvp' | 'geocode' | 'wall_post'

// Keep request data, URLs, response bodies and exceptions out of the log.
export function observe(event: Event, handler: (request: Request) => Promise<Response>) {
  return async (request: Request) => {
    const started = Date.now()
    let status = 500
    try {
      const response = await handler(request)
      status = response.status
      return response
    } finally {
      const result = status >= 500 ? 'error' : status === 429 ? 'limited' : status >= 400 ? 'rejected' : 'success'
      const log = status >= 500 ? console.error : console.log
      log(`event=${event} result=${result} status=${status} duration_ms=${Date.now() - started}`)
    }
  }
}

export function databaseCode(code: unknown) {
  return typeof code === 'string' && /^(?:[A-Z0-9]{5}|PGRST\d{3})$/.test(code) ? code : 'unknown'
}
