import { observe, databaseCode } from '../../../lib/api-log'
import { createLimiter, honeypotFilled } from '../../../lib/abuse'
import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { moderateWallText } from '../../../lib/gemini'
import { categories } from '../../../lib/community'

const fields = 'id,text,category,created_at'
const allowedCategories = new Set(categories.map(category => category.toLowerCase()))
const rejected = "That post can't be shared. Try expressing it differently."
const unavailable = 'The Wall is temporarily unavailable. Please try again later.'
const phone = /\+?\p{Nd}(?:[\s()./\p{Pd}]*\p{Nd}){9}/u
const email = /[\p{L}\p{N}._%+-]+\s*@\s*[\p{L}\p{N}-]+(?:\s*\.\s*[\p{L}\p{N}-]+)+/iu
const link = /\b(?:(?:https?|ftp):\s*\/\/|www\s*\.|(?:[\w-]+\.)+(?:com|ng|org|net|edu|gov|co|io|me|ly|app|dev|info|biz|xyz|online|site|link|click|shop|ru|uk|za|us|gg|gl|cc|tv|ai)\b|[\w.-]+\.[a-z]{2,}\/)/i
const abuse = /\b(?:nigg(?:er|a)s?|fagg?ots?|kikes?|chinks?|spics?|trann(?:y|ies)|retards?|cunts?|bitch(?:es)?|motherfuckers?|fuck(?:ing|ed|ers?)?|assholes?|whores?|sluts?)\b/i
const explicit = /\b(?:porn(?:o|ography)?|xxx videos?|blowjobs?|handjobs?|anal sex|oral sex|sex tapes?|sexting|(?:send|sell|buy|share|leak)(?: me| your| my)? nudes?)\b/i
const threat = /\b(?:kill yourself|go die|kys|(?:kill|shoot|stab|rape|murder|bomb) (?:you|your family)|i(?:'ll| will| am going to| am gonna| want to) (?:kill|shoot|stab|rape|murder|bomb) \w+|(?:i'll|i will|i'm going to|i'm gonna) hurt you|you(?:'ll| will) die)\b/i
const scam = /\b(?:double (?:your|ur) (?:money|cash|investment)|guaranteed (?:daily |weekly )?(?:returns?|profit|roi)|risk free investment|send (?:me |us )?(?:your )?(?:otp|pin|bank details)|(?:dm|message|contact) (?:me|us) for (?:cash|money|investment|profits?|loans?|giveaways?)|click (?:here|the link) to claim|claim your (?:cash|prize|reward)|get rich quick|money doubling)\b/i

function localRejection(text: string): string | null {
  // Check a normalized copy while preserving the author's spelling and formatting.
  const value = text.normalize('NFKC').replace(/\p{Cf}/gu, '').trim()
  if (!value || /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(value)) return 'Enter a post of 1 to 240 characters.'
  if (phone.test(value)) return 'Please remove phone numbers before posting.'
  if (email.test(value)) return 'Please remove email addresses before posting.'
  if (link.test(value)) return 'Please remove links before posting.'

  const words = value.replace(/’/g, "'").replace(/[^\p{L}\p{N}']+/gu, ' ').trim()
  if (abuse.test(words) || explicit.test(words) || threat.test(words) || scam.test(words)) return rejected
  if (!words && !/\p{Extended_Pictographic}/u.test(value)) return 'Please write a message before posting.'
  if (/(\S)\1{11,}/u.test(value) || /\b(\w{2,})(?: \1){5,}\b/i.test(words)) {
    return 'Please remove repeated words or characters before posting.'
  }
  // Leave room for short emphatic posts and ordinary expressions of anger or grief.
  const letters = value.match(/[\p{Lu}\p{Ll}]/gu) ?? []
  const upper = value.match(/\p{Lu}/gu)?.length ?? 0
  if (upper > letters.length * 0.9 && (letters.length >= 60 ||
    (letters.length >= 16 && /\b(?:BUY NOW|WIN BIG|FREE CASH|CLICK HERE|PROMO|SPECIAL OFFER|HURRY|LIMITED TIME)\b/.test(words)))) {
    return 'Please use fewer capital letters before posting.'
  }
  return null
}
const reserve = createLimiter('wall', 3, 10 * 60_000)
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
  return Response.json({ ok: false, error }, { status })
}

function databaseError(operation: 'list' | 'insert', status: number, code?: string) {
  console.error(`event=wall_database operation=${operation} upstream_status=${status} code=${databaseCode(code)}`)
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

export const POST = observe('wall_post', publish)

async function publish(request: Request) {
  const body = await request.json().catch(() => null)
  if (typeof body?.text !== 'string') return failure(400, 'Enter a post of 1 to 240 characters.')
  if (honeypotFilled('wall', body.website)) return failure(400, 'Please refresh the page and try again.')
  const text = body.text.trim()
  const { category } = body
  if (!text || Array.from(text).length > 240) return failure(400, 'Enter a post of 1 to 240 characters.')
  if (!allowedCategories.has(category)) return failure(400, 'Choose a valid Wall category.')
  const reason = localRejection(text)
  if (reason) {
    console.log('event=wall_moderation moderation=local result=rejected')
    return failure(400, reason)
  }

  const release = await reserve(request)
  if (!release) return failure(429, 'You can share three posts every 10 minutes. Please try again later.')
  let saved = false
  try {
    const db = wallDatabase()
    if (!db) return failure(503, unavailable)
    const verdict = await moderateWallText(text)
    if (verdict === null) console.log('event=wall_moderation moderation=local_only reason=gemini_unavailable result=allowed')
    else console.log(`event=wall_moderation moderation=gemini result=${verdict === 'SAFE' ? 'allowed' : 'rejected'}`)
    if (verdict === 'UNSAFE') return failure(400, rejected)

    const { data: post, error, status } = await db.from('posts')
      .insert({ text, category, approved: true }).select(fields).single()
    if (error || !post) return databaseError('insert', status, error?.code)
    saved = true
    try {
      const metric = await db.from('generations').insert({ type: 'wall_post' })
      if (metric.error) console.warn(`event=wall_metric result=skipped status=${metric.status} code=${databaseCode(metric.error.code)}`)
    } catch {
      console.warn('event=wall_metric result=unavailable')
    }
    return Response.json({ ok: true, post }, { status: 201 })
  } catch {
    return failure(503, unavailable)
  } finally {
    if (!saved) release()
  }
}
