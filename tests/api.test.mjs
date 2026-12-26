// Run against a local Next.js server with node --test tests/api.test.mjs
import assert from 'node:assert/strict'
import test from 'node:test'

const origin = process.env.OYA_TEST_URL || 'http://localhost:3000'

const site = 'https://oya27.vercel.app'
const preview = site + '/api/og/wish?from=Oya27&to=You&text=Count%20down%20to%202027%20together!&template=gold'

const wishPreview = site + '/api/og/wish?from=Oya27&to=You&text=Happy%20New%20Year%202027&template=gold'
const wrappedPreview = site + '/api/og/wrapped?title=My%202026%20Wrapped&word=Omo&win=Biggest%20win&survived=All%20of%20the%20above&song=My%20song&energy=Money'
const id = Buffer.from(['r1', 'Growth', 'My first flat', 'Work', 'Essence', 'Peace'].join('\0')).toString('base64url')
const sharedImage = site + '/api/og/wrapped?id=' + id

for (const [path, image, height, alt, canonical = path] of [
  ['/', preview, 1350, 'Oya27 New Year 2027'],
  ['/wish', wishPreview, 1350, 'Happy New Year 2027 from Oya27'],
  ['/wrapped', wrappedPreview, 1920, 'My 2026 Wrapped'],
  ['/wrapped?title=Out+of+Office%2C+In+My+Era&id=' + id, sharedImage, 1920, 'Out of Office, In My Era', '/wrapped?id=' + id],
  ['/wrapped?id=invalid', wrappedPreview, 1920, 'My 2026 Wrapped', '/wrapped'],
]) {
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
    assert.equal(new URL(tags.get('og:url')).href, site + canonical)
    assert.equal(tags.get('og:image'), image)
    assert.equal(tags.get('og:image:width'), '1080')
    assert.equal(tags.get('og:image:height'), String(height))
    assert.equal(tags.get('og:image:alt'), alt)
    assert.equal(tags.get('twitter:image'), image)
    assert.equal(tags.get('twitter:card'), 'summary_large_image')
    for (const field of ['title', 'description']) {
      assert.ok(tags.get('og:' + field))
      assert.equal(tags.get('twitter:' + field), tags.get('og:' + field))
    }
  })
}

test('a Wrapped ID renders the same PNG as the original title and answers', async () => {
  const params = new URLSearchParams({
    title: 'Out of Office, In My Era', word: 'Growth', win: 'My first flat',
    survived: 'Work', song: 'Essence', energy: 'Peace',
  })
  const [shared, original] = await Promise.all([new URL(sharedImage).search, '?' + params].map(async query => {
    const response = await fetch(new URL('/api/og/wrapped' + query, origin))
    assert.equal(response.status, 200)
    return Buffer.from(await response.arrayBuffer())
  }))
  assert.ok(shared.equals(original))
})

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
