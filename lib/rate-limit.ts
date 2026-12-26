type RateLimitBucket = { count: number; resetAt: number }

const buckets = new Map<string, RateLimitBucket>()
const maxBuckets = 10_000

export function enforceRateLimit(request: Request, scope: string, limit: number, windowMs: number) {
  const forwardedIp = request.headers.get('x-forwarded-for')?.split(',')[0] ?? request.headers.get('x-real-ip')
  const ip = forwardedIp?.trim() && /^[\da-f:.]+$/i.test(forwardedIp.trim()) ? forwardedIp.trim() : 'unknown'
  let key = `${scope}:${ip}`
  const now = Date.now()
  let bucket = buckets.get(key)

  if (!bucket || now >= bucket.resetAt) {
    if (buckets.size >= maxBuckets - 1) {
      for (const [bucketKey, entry] of buckets) {
        if (now >= entry.resetAt) buckets.delete(bucketKey)
      }
    }
    if (buckets.size >= maxBuckets) key = `${scope}:overflow`
    bucket = buckets.get(key)
  }

  if (!bucket || now >= bucket.resetAt) {
    bucket = { count: 0, resetAt: now + windowMs }
    buckets.set(key, bucket)
  }

  bucket.count += 1

  if (bucket.count <= limit) return null

  return Response.json(
    { error: 'Too many requests. Please try again later.' },
    {
      status: 429,
      headers: {
        'Cache-Control': 'no-store',
        'Retry-After': String(Math.max(1, Math.ceil((bucket.resetAt - now) / 1000))),
        'X-RateLimit-Limit': String(limit),
        'X-RateLimit-Remaining': '0',
      },
    },
  )
}
