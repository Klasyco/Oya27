// Run against a local Next.js server with node --test tests/api.test.mjs
import assert from 'node:assert/strict'
import test from 'node:test'

const origin = process.env.OYA_TEST_URL || 'http://localhost:3000'

const site = 'https://oya27.vercel.app'
const preview = site + '/api/og/wish?from=Oya27&to=You&text=Count%20down%20to%202027%20together!&template=gold'

for (const path of ['/', '/wish', '/wrapped']) {
  test(`${path} serves social metadata before JavaScript runs`, async () => {
    const response = await fetch(new URL(path, origin), { headers: { 'User-Agent': 'WhatsApp/2.23.20.0' } })
    assert.equal(response.status, 200)
    const head = (await response.text()).split('</head>')[0]
    const tags = new Map()
    for (const [tag] of head.matchAll(/<meta\b[^>]+>/g)) {
      const key = tag.match(/(?:name|property)="([^"]+)"/)?.[1]
      const value = tag.match(/content="([^"]+)"/)?.[1]?.replaceAll('&amp;', '&')
      if (key) tags.set(key, value)
    }
    assert.equal(new URL(tags.get('og:url')).href, site + path)
    assert.equal(tags.get('og:image'), preview)
    assert.equal(tags.get('og:image:width'), '1080')
    assert.equal(tags.get('og:image:height'), '1350')
    assert.equal(tags.get('og:image:alt'), 'Oya27 New Year 2027')
    assert.equal(tags.get('twitter:image'), preview)
    assert.equal(tags.get('twitter:card'), 'summary_large_image')
    for (const field of ['title', 'description']) {
      assert.ok(tags.get('og:' + field))
      assert.equal(tags.get('twitter:' + field), tags.get('og:' + field))
    }
  })
}

test('countdown reports seconds until midnight in UTC+1', async () => {
  const response = await fetch(new URL('/api/countdown', origin))
  assert.equal(response.status, 200)
  const { target, serverTime, secondsLeft } = await response.json()
  assert.equal(target, '2027-01-01T00:00:00+01:00')
  assert.equal(secondsLeft, Math.max(0, Math.ceil((Date.parse(target) - Date.parse(serverTime)) / 1000)))
})

for (const [kind, height, params] of [
  ['wish', 1350, new URL(preview).searchParams],
  ['wrapped', 1920, { title: 'Still Standing', text: 'My first job\nA new song', template: 'purple' }],
]) {
  test(`${kind} rejects missing content and streams a complete PNG`, async () => {
    const url = new URL('/api/og/' + kind, origin)
    assert.equal((await fetch(url)).status, 400)
    url.search = new URLSearchParams(params)
    const response = await fetch(url)
    assert.equal(response.status, 200)
    assert.match(response.headers.get('content-type'), /^image\/png/)
    assert.match(response.headers.get('cache-control'), /\bpublic\b/)
    assert.equal(response.headers.get('set-cookie'), null)
    const png = Buffer.from(await response.arrayBuffer())
    assert.equal(png.toString('hex', 0, 8), '89504e470d0a1a0a')
    assert.equal(png.readUInt32BE(16), 1080)
    assert.equal(png.readUInt32BE(20), height)
    assert.equal(png.subarray(-8, -4).toString(), 'IEND')
  })
}
