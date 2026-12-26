import { clean, Lines, png, Watermark } from '../../../../lib/og'
import { enforceRateLimit } from '../../../../lib/rate-limit'

export const runtime = 'edge'

const fields = [
  ['word', 'ONE WORD'],
  ['win', 'BIGGEST WIN'],
  ['survived', 'I SURVIVED'],
  ['song', 'SONG ON REPEAT'],
  ['energy', '2027 ENERGY'],
] as const

export async function GET(request: Request) {
  const limited = enforceRateLimit(request, 'og:wrapped', 10, 60_000)
  if (limited) return limited
  const params = new URL(request.url).searchParams
  const title = clean(params.get('title'), 84)
  // Existing shared stories store five labeled lines in a single text field.
  const legacy = params.get('text')?.trim().split(/\r?\n/)
  const answers = fields.map(([key, label], index) => ({
    label,
    value: clean(params.get(key) ?? legacy?.[index]?.replace(/^[^:]+:\s*/, '') ?? null, 100),
  }))
  if (!title || !answers.some(row => row.value)) {
    return Response.json({ error: 'Provide a title and at least one answer.' }, { status: 400 })
  }

  const gold = '#f5cb73'
  return png(
    <div style={{ display: 'flex', flexDirection: 'column', width: 1080, height: 1920, backgroundColor: '#070510', overflow: 'hidden' }}>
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
