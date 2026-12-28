import { clean, Lines, png, Watermark } from '../../../../lib/og'
import { enforceRateLimit } from '../../../../lib/rate-limit'
import { parseCard } from '../../../../lib/cards'

export const runtime = 'edge'

const fields = [
  ['word', 'ONE WORD'],
  ['win', 'BIGGEST WIN'],
  ['survived', 'I SURVIVED'],
  ['song', 'SONG ON REPEAT'],
  ['energy', '2027 ENERGY'],
] as const

function backgroundsFor(survived: string, energy: string) {
  const gold = 'bg7-wrapped-gold.jpg'
  const purple = 'bg8-wrapped-purple.jpg'
  const mood = energy.toLowerCase().replace(/-/g, ' ')
  const challenge = survived.toLowerCase()
  const survivor = ['all of the above', 'survivor', 'sapa', 'nepa', 'nepe', 'heartbreak', 'no gree']
  if (survivor.includes(challenge) || survivor.includes(mood)) return ['bg9-wrapped-survivor.jpg']
  if (['midnight', 'focus'].includes(mood)) return ['bg20-wrapped-midnight.jpg', purple]
  if (['love', 'rose', 'gratitude'].includes(mood)) return ['bg21-wrapped-rose.jpg', gold]
  if (['health', 'discipline', 'legacy'].includes(mood)) return ['bg22-wrapped-emerald.jpg', gold]
  if (['purple', 'peace'].includes(mood)) return [purple]
  if (challenge === 'health') return ['bg22-wrapped-emerald.jpg', gold]
  return [gold]
}

// Concurrent renders of the same artwork should share the fetch and its fallback.
// Only fixed background filenames are keys. Never cache card data or failed loads.
const pendingBackgrounds = new Map<string, Promise<string | null>>()

function loadBackground(file: string) {
  const pending = pendingBackgrounds.get(file)
  if (pending) return pending
  const request = fetchBackground(file).finally(() => pendingBackgrounds.delete(file))
  pendingBackgrounds.set(file, request)
  return request
}

async function fetchBackground(file: string) {
  try {
    const url = new URL('/cards/' + file, process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000')
    const response = await fetch(url, { signal: AbortSignal.timeout(3000) })
    if (!response.ok) return null
    const bytes = new Uint8Array(await response.arrayBuffer())
    // Reject HTML error pages, Git LFS pointers and incomplete JPEGs.
    if (bytes[0] !== 0xff || bytes[1] !== 0xd8 || bytes.at(-2) !== 0xff || bytes.at(-1) !== 0xd9) return null
    let binary = ''
    for (let i = 0; i < bytes.length; i += 8192) {
      binary += String.fromCharCode(...bytes.subarray(i, i + 8192))
    }
    return 'data:image/jpeg;base64,' + btoa(binary)
  } catch {
    return null
  }
}

export async function GET(request: Request) {
  const limited = enforceRateLimit(request, 'og:wrapped', 10, 60_000)
  if (limited) return limited
  const params = new URL(request.url).searchParams
  const shared = params.has('id') ? parseCard('wrapped', params) : null
  const title = clean(shared?.title ?? params.get('title'), 84)
  // Existing shared stories store five labeled lines in a single text field.
  const legacy = (shared?.text ?? params.get('text'))?.trim().split(/\r?\n/)
  const answers = fields.map(([key, label], index) => ({
    key,
    label,
    value: clean(params.get(key) ?? legacy?.[index]?.replace(/^[^:]+:\s*/, '') ?? null, 100),
  }))
  if (!title || !answers.some(row => row.value)) {
    return Response.json({ error: 'Provide a title and at least one answer.' }, { status: 400 })
  }

  const survived = answers.find(row => row.key === 'survived')?.value ?? ''
  const energy = answers.find(row => row.key === 'energy')?.value ?? ''
  const [primary, fallback] = backgroundsFor(survived, energy)
  const background = await loadBackground(primary) ?? (fallback ? await loadBackground(fallback) : null)
  const gold = '#f5cb73'
  return png(
    <div style={{ display: 'flex', flexDirection: 'column', width: 1080, height: 1920, backgroundColor: '#070510', backgroundImage: 'radial-gradient(ellipse at 50% 0%, #28133b, #070510 72%)', overflow: 'hidden' }}>
      {background && <img alt="" src={background} width={1080} height={1920} style={{ position: 'absolute', top: 0, left: 0, objectFit: 'cover' }} />}
      {background && <div style={{ position: 'absolute', top: 0, left: 0, width: 1080, height: 1920, backgroundColor: 'rgba(5, 3, 12, 0.45)' }} />}
      <div style={{ display: 'flex', flexDirection: 'column', margin: '110px 92px 0', width: 896 }}>
        <div style={{ display: 'flex', alignItems: 'center', fontFamily: 'Inter', fontWeight: 600, fontSize: 30, letterSpacing: 6, color: gold }}>
          <div style={{ width: 54, height: 4, backgroundColor: gold, marginRight: 24 }} />
          OYA27 WRAPPED
        </div>
        <div style={{ display: 'flex', alignItems: 'center', width: '100%', height: 410, overflow: 'hidden' }}>
          <Lines text={title} size={title.length <= 28 ? 102 : title.length <= 52 ? 78 : 62} lines={title.length <= 52 ? 3 : 5} color={gold} />
        </div>
        {answers.map(({ label, value }, index) => (
          <div key={label} style={{ display: 'flex', flexDirection: 'column', width: '100%', height: 238, overflow: 'hidden', borderTop: '2px solid #393342', paddingTop: 30 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 22, fontFamily: 'Inter', fontWeight: 600, fontSize: 24, letterSpacing: 4, color: '#c0b6cb' }}>
              <span style={{ color: gold }}>{'0' + (index + 1)}</span>{label}
            </div>
            <div style={{ display: 'flex', width: '100%', marginTop: 14 }}>
              <Lines text={value || '—'} size={value.length <= 28 ? 58 : value.length <= 55 ? 48 : 38} lines={value.length <= 55 ? 2 : 3} color="#fcf9ff" />
            </div>
          </div>
        ))}
      </div>
      <Watermark />
    </div>, 1920,
  )
}
