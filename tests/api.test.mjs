// Run against a local Next.js server with node --test tests/api.test.mjs
import assert from 'node:assert/strict'
import test from 'node:test'

const origin = process.env.OYA_TEST_URL || 'http://localhost:3000'

const site = 'https://oya27.vercel.app'
const preview = site + '/api/og/home'

const wishPreview = site + '/api/og/wish?from=Oya27&to=You&text=Happy%20New%20Year%202027&template=gold'
const wrappedPreview = site + '/api/og/wrapped?title=My%202026%20Wrapped&word=Growth&win=Biggest%20win&survived=All%20of%20the%20above&song=My%20song&energy=Money'
const id = Buffer.from(['r1', 'Growth', 'My first flat', 'Work', 'Essence', 'Peace'].join('\0')).toString('base64url')
const sharedImage = site + '/api/og/wrapped?id=' + id
const legacyId = Buffer.from(['r1', 'Hope', 'My flat', 'A big change', 'Essence', 'Confidence'].join('\0')).toString('base64url')
const expandedId = Buffer.from(['r2', 'Hope', 'My flat', 'Business', 'Essence', 'Bold Moves'].join('\0')).toString('base64url')
const titles = {
  '/': 'Oya27 · New Year Countdown',
  '/map': 'Crossover Map · Oya27',
  '/wall': 'The Wall · Leave It In 2026 · Oya27',
  '/dev': 'Developers · Oya27 Countdown Widget',
  '/wish': 'Wish · Oya27',
  '/wrapped': '2026 Wrapped · Oya27',
}

for (const [path, image, height, alt, canonical = path] of [
  ['/', site + '/og-home.png', 630, 'Oya27 New Year 2027'],
  ...['/map', '/wall', '/dev'].map(path => [path, preview, 630, 'Oya27 New Year Countdown 2027']),
  ['/wish', wishPreview, 1350, 'Happy New Year 2027 from Oya27'],
  ['/wrapped', wrappedPreview, 1920, 'My 2026 Wrapped'],
  ['/wrapped?id=' + id, sharedImage, 1920, 'Out of Office, In My Era'],
  ['/wrapped?id=' + legacyId, site + '/api/og/wrapped?id=' + legacyId, 1920, 'Ready for What’s Next'],
  ['/wrapped?id=' + expandedId, site + '/api/og/wrapped?id=' + expandedId, 1920, 'Building My Own Empire'],
  ['/wrapped?id=' + id + '&title=Custom', sharedImage + '&title=Custom', 1920, 'Custom'],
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
    assert.equal(tags.get('og:title'), titles[new URL(path, site).pathname])
    const version = tags.get('oya27-version')
    assert.ok(version && version !== 'undefined')
    const versioned = image + (image.includes('?') ? '&' : '?') + 'v=' + encodeURIComponent(version)
    assert.equal(tags.get('og:image'), versioned)
    assert.equal(tags.get('og:image:width'), height === 630 ? '1200' : '1080')
    if (path === '/') {
      assert.equal(head.match(/property="og:image"/g)?.length, 1)
      assert.equal(tags.get('og:url'), site + '/')
      assert.equal(tags.get('og:image:type'), 'image/png')
      assert.equal(tags.get('twitter:image:alt'), alt)
      assert.equal(tags.get('author'), 'Oya27')
      assert.ok(tags.get('description').length >= 100 && tags.get('description').length <= 130)
    }
    assert.equal(tags.get('og:image:height'), String(height))
    assert.equal(tags.get('og:image:alt'), alt)
    assert.equal(tags.get('twitter:image'), versioned)
    assert.equal(tags.get('twitter:card'), 'summary_large_image')
    for (const field of ['title', 'description']) {
      assert.ok(tags.get('og:' + field))
      assert.equal(tags.get('twitter:' + field), tags.get('og:' + field))
    }
  })
}

test('the static homepage PNG is 1200x630 and under 250 KB', async () => {
  const response = await fetch(new URL('/og-home.png', origin))
  assert.equal(response.status, 200)
  assert.match(response.headers.get('content-type'), /^image\/png/)
  const png = Buffer.from(await response.arrayBuffer())
  assert.ok(png.length < 250000)
  assert.equal(png.toString('hex', 0, 8), '89504e470d0a1a0a')
  assert.equal(png.readUInt32BE(16), 1200)
  assert.equal(png.readUInt32BE(20), 630)
})

test('live version agrees with all revalidated page shells', async () => {
  const response = await fetch(new URL('/api/version', origin))
  assert.match(response.headers.get('cache-control'), /no-store/)
  const { version } = await response.json()
  assert.ok(version)
  for (const path of ['/', '/wish', '/wrapped', '/map', '/wall', '/dev', '/celebration']) {
    const page = await fetch(new URL(path, origin))
    assert.equal(page.status, 200, path)
    assert.match(page.headers.get('cache-control'), /no-cache|no-store|max-age=0\b/, path)
    assert.ok((await page.text()).includes(`name="oya27-version" content="${version}"`), path)
  }
})

test('custom wishes reject blank, phone and threat text before rendering', async () => {
  for (const text of ['   ', 'Call +234 800 000 0000', 'I will hurt you']) {
    const url = new URL('/api/og/wish', origin)
    url.search = new URLSearchParams({ from: 'Tobi', to: 'Ada', text })
    const response = await fetch(url)
    assert.equal(response.status, 400)
    assert.ok((await response.json()).error)
  }
})

test('a 240-character custom wish renders a full portrait PNG', async () => {
  const url = new URL('/api/og/wish', origin)
  const text = 'Joy & peace + good health! '.repeat(9).slice(0, 240)
  url.search = new URLSearchParams({ from: 'Tobi', to: 'Ada', text, template: 'purple' })
  const response = await fetch(url)
  assert.equal(response.status, 200)
  const png = Buffer.from(await response.arrayBuffer())
  assert.equal(png.readUInt32BE(16), 1080)
  assert.equal(png.readUInt32BE(20), 1350)
  assert.equal(png.subarray(-8, -4).toString(), 'IEND')
})

test('a Wrapped ID renders the same PNG as the original title and answers', async () => {
  const params = new URLSearchParams({
    title: 'Out of Office, In My Era', word: 'Growth', win: 'My first flat',
    survived: 'Work', song: 'Essence', energy: 'Peace',
  })
  const [shared, original] = await Promise.all([new URL(sharedImage).search, '?' + params].map(async query => {
    const response = await fetch(new URL('/api/og/wrapped' + query, origin))
    assert.equal(response.status, 200)
    const png = Buffer.from(await response.arrayBuffer())
    assert.match(response.headers.get('content-type'), /^image\/png/)
    assert.equal(png.toString('hex', 0, 8), '89504e470d0a1a0a')
    assert.equal(png.readUInt32BE(16), 1080)
    assert.equal(png.readUInt32BE(20), 1920)
    assert.equal(png.subarray(-8, -4).toString(), 'IEND')
    return png
  }))
  assert.ok(shared.equals(original))
})

test('all 22 card backgrounds serve real JPEGs', async () => {
  const names = [
    'gold-fireworks', 'purple-skyline', 'church-crossover', 'owambe-gold', 'green-naija', 'purple-neon',
    'wrapped-gold', 'wrapped-purple', 'wrapped-survivor', 'sunset', 'emerald', 'midnight-blue', 'rose-gold',
    'royal-purple', 'beach-fireworks', 'rooftop-lights', 'concert-stage', 'vigil-candlelight', 'afro-luxury',
    'wrapped-midnight', 'wrapped-rose', 'wrapped-emerald',
  ]
  for (const [index, name] of names.entries()) {
    const path = `/cards/bg${index + 1}-${name}.jpg`
    const response = await fetch(new URL(path, origin))
    assert.equal(response.status, 200, path)
    const jpeg = Buffer.from(await response.arrayBuffer())
    assert.equal(jpeg.toString('hex', 0, 2), 'ffd8', path)
    assert.equal(jpeg.subarray(-2).toString('hex'), 'ffd9', path)
  }
})

test('countdown reports seconds until midnight in UTC+1', async () => {
  const response = await fetch(new URL('/api/countdown', origin))
  assert.equal(response.status, 200)
  const { target, serverTime, secondsLeft } = await response.json()
  assert.equal(target, '2027-01-01T00:00:00+01:00')
  assert.equal(secondsLeft, Math.max(0, Math.ceil((Date.parse(target) - Date.parse(serverTime)) / 1000)))
})

for (const [kind, width, height, sample] of [
  ['home', 1200, 630, preview],
  ['wish', 1080, 1350, wishPreview],
  ['wrapped', 1080, 1920, wrappedPreview],
]) {
  test(`${kind} streams a complete public PNG`, async () => {
    const url = new URL('/api/og/' + kind, origin)
    if (kind !== 'home') assert.equal((await fetch(url)).status, 400)
    url.search = new URL(sample).search
    const response = await fetch(url)
    assert.equal(response.status, 200)
    assert.match(response.headers.get('content-type'), /^image\/png/)
    assert.match(response.headers.get('cache-control'), /\bpublic\b/)
    assert.equal(response.headers.get('set-cookie'), null)
    const png = Buffer.from(await response.arrayBuffer())
    assert.equal(png.toString('hex', 0, 8), '89504e470d0a1a0a')
    assert.equal(png.readUInt32BE(16), width)
    assert.equal(png.readUInt32BE(20), height)
    assert.equal(png.subarray(-8, -4).toString(), 'IEND')
    if (kind !== 'home') {
      assert.match(response.headers.get('cache-control'), /must-revalidate/)
      const { version } = await (await fetch(new URL('/api/version', origin))).json()
      url.searchParams.set('v', version)
      const current = await fetch(url)
      assert.equal(current.status, 200)
      assert.match(current.headers.get('cache-control'), /must-revalidate/)
      assert.ok(png.equals(Buffer.from(await current.arrayBuffer())))
    }
  })
}
