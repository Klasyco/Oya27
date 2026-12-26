import 'server-only'
import { createClient, type PostgrestError, type SupabaseClient } from '@supabase/supabase-js'

let client: SupabaseClient | undefined

export function getSupabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim()
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim()
  console.log('[supabase] configuration', {
    NEXT_PUBLIC_SUPABASE_URL: Boolean(url),
    NEXT_PUBLIC_SUPABASE_ANON_KEY: Boolean(anonKey),
  })
  if (client) return client
  if (!url || !anonKey) return null
  client = createClient(url, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    global: { fetch: (input, init) => fetch(input, { ...init, cache: 'no-store' }) },
  })
  return client
}

// Select only PostgREST diagnostics. Never serialize the client, headers or request.
export function supabaseDiagnostics(error: PostgrestError, status: number, statusText: string) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim()
  const secrets = [url, url && URL.canParse(url) ? new URL(url).hostname : null, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim()]
  function redact(value: string | null) {
    if (!value) return value
    for (const secret of secrets) {
      if (secret) value = value.replaceAll(secret, '[redacted]').replaceAll(encodeURIComponent(secret), '[redacted]')
    }
    return value
  }
  return {
    status,
    statusText: redact(statusText),
    error: {
      code: redact(error.code),
      message: redact(error.message),
      details: redact(error.details),
      hint: redact(error.hint),
    },
  }
}
