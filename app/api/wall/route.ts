import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { moderateWallText } from '../../../lib/gemini'
import { categories } from '../../../lib/community'

const fields = 'id,text,category,created_at'
const allowedCategories = new Set(categories.map(category => category.toLowerCase()))
const rejected = "That post can't be shared. Try expressing it differently."
const unavailable = 'The Wall is temporarily unavailable. Please try again later.'
const phone = /\+?\p{Nd}(?:[\s().\p{Pd}]*\p{Nd}){9}/u
const blocked = /\b(?:nigg(?:er|a)s?|fagg?ots?|cunts?|bitch(?:es)?|motherfuckers?|fuck(?:ing|ed|ers?)?|assholes?|kill yourself|go die|kys|rape you|kill you)\b/i
const windowMs = 10 * 60 * 1000
const requests = new Map<string, number[]>()
let serverClient: SupabaseClient | undefined

function wallDatabase() {
  if (serverClient) return serverClient
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim()
  const secret = process.env.SUPABASE_SECRET_KEY?.trim()
  console.log('[wall] Supabase configuration', { SUPABASE_SECRET_KEY: Boolean(secret) })
  const key = secret || process.env.SUPABASE_SERVICE_ROLE_KEY?.trim()
  if (!url || !key) return null
  serverClient = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    global: { fetch: (input, init) => fetch(input, { ...init, cache: 'no-store' }) },
  })
  return serverClient
}

function failure(status: number, error: string) {
  console.log('[wall] request rejected', status, error)
  return Response.json({ ok: false, error }, { status })
}

function databaseError(operation: string, status: number, code?: string) {
  console.log('[wall] database operation failed', { operation, status, code })
  return failure(503, unavailable)
}

export async function GET() {
  try {
    const db = wallDatabase()
    if (!db) return failure(503, unavailable)
    const { data, error, status } = await db.from('posts').select(fields)
      .eq('approved', true).order('created_at', { ascending: false }).limit(100)
    if (error) return databaseError('list', status, error.code)
    return Response.json({ posts: data ?? [] }, { headers: { 'Cache-Control': 'no-store' } })
  } catch {
    return failure(503, unavailable)
  }
}

// Reserve before awaiting moderation so parallel submissions cannot exceed the limit.
function reserve(ip: string) {
  const now = Date.now()
  const cutoff = now - windowMs
  for (const [address, times] of requests) {
    if (times[times.length - 1] > cutoff) break
    requests.delete(address)
  }
  const recent = (requests.get(ip) ?? []).filter(time => time > cutoff)
  if (recent.length >= 3) return null
  requests.delete(ip)
  requests.set(ip, [...recent, now])
  return () => {
    const times = requests.get(ip)
    if (!times) return
    const index = times.indexOf(now)
    if (index !== -1) times.splice(index, 1)
    if (!times.length) requests.delete(ip)
  }
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => null)
  if (typeof body?.text !== 'string') return failure(400, 'Enter a post of 1 to 240 characters.')
  const text = body.text.trim()
  const { category } = body
  if (!text || Array.from(text).length > 240) return failure(400, 'Enter a post of 1 to 240 characters.')
  if (!allowedCategories.has(category)) return failure(400, 'Choose a valid Wall category.')
  const normalized = text.normalize('NFKC').replace(/\p{Cf}/gu, '')
  if (!normalized.trim()) return failure(400, 'Enter a post of 1 to 240 characters.')
  if (phone.test(normalized)) return failure(400, 'Please remove phone numbers before posting.')
  if (blocked.test(normalized)) return failure(400, rejected)

  const ip = request.headers.get('x-forwarded-for')?.split(',')[0].trim() || 'unknown'
  const release = reserve(ip)
  if (!release) return failure(429, 'You can share three posts every 10 minutes. Please try again later.')
  let saved = false
  try {
    const db = wallDatabase()
    if (!db) return failure(503, unavailable)
    const verdict = await moderateWallText(text)
    console.log('[wall] moderation', verdict ?? 'Gemini moderation skipped. Local checks passed.')
    if (verdict === 'UNSAFE') return failure(400, rejected)

    const { data: post, error, status } = await db.from('posts')
      .insert({ text, category, approved: true }).select(fields).single()
    if (error || !post) return databaseError('insert', status, error?.code)
    saved = true
    try {
      const metric = await db.from('generations').insert({ type: 'wall_post' })
      if (metric.error) console.log('[wall] optional generation log skipped', metric.status, metric.error.code)
    } catch {
      console.log('[wall] optional generation log unavailable')
    }
    return Response.json({ ok: true, post }, { status: 201 })
  } catch {
    return failure(503, unavailable)
  } finally {
    if (!saved) release()
  }
}
