import { createClient } from '@supabase/supabase-js'
import { createLimiter, honeypotFilled } from '../../../lib/abuse'
import { databaseCode } from '../../../lib/api-log'
import { isCommunityId, reportReasons } from '../../../lib/community'

const reserve = createLimiter('report', 5, 10 * 60_000)

export async function POST(request: Request) {
  const body = await request.json().catch(() => null)
  if (honeypotFilled('report', body?.website)) {
    return Response.json({ error: 'Please refresh the page and try again.' }, { status: 400 })
  }
  const { id, reason, target } = body ?? {}
  if ((target !== 'post' && target !== 'spot') || !isCommunityId(id) || !reportReasons.includes(reason)) {
    return Response.json({ error: 'Choose a valid item and reason.' }, { status: 400 })
  }
  if (!await reserve(request)) {
    return Response.json({ error: 'Too many reports. Please try again in 10 minutes.' }, { status: 429 })
  }
  console.log('[community-report]', { target, id, reason })
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim()
  const secret = process.env.SUPABASE_SECRET_KEY?.trim()
  if (!url || !secret) {
    console.error('event=report_insert result=missing_config')
  } else {
    try {
      const db = createClient(url, secret, {
        auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
      })
      const { error, status } = await db.from('reports')
        .insert({ target_type: target, target_id: id, reason })
        .abortSignal(AbortSignal.timeout(5000))
      if (!error) return Response.json({ ok: true })
      console.error(`event=report_insert result=error status=${status} code=${databaseCode(error.code)}`)
    } catch {
      console.error('event=report_insert result=request_failed')
    }
  }
  return Response.json({ ok: true, message: 'Thanks. Your report was received for review.' }, { status: 202 })
}
