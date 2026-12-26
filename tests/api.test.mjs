// Run against a local Next.js server with node --test tests/api.test.mjs
import assert from 'node:assert/strict'
import test from 'node:test'

const origin = process.env.OYA_TEST_URL || 'http://localhost:3000'

test('countdown reports seconds until midnight in UTC+1', async () => {
  const response = await fetch(new URL('/api/countdown', origin))
  assert.equal(response.status, 200)
  const { target, serverTime, secondsLeft } = await response.json()
  assert.equal(target, '2027-01-01T00:00:00+01:00')
  assert.equal(secondsLeft, Math.max(0, Math.ceil((Date.parse(target) - Date.parse(serverTime)) / 1000)))
})

for (const [kind, height, params] of [
  ['wish', 1350, { to: 'To Tobi', from: 'Ada', text: 'Happy New Year!' }],
  ['wrapped', 1920, { title: 'Still Standing', text: 'My first job\nA new song', template: 'purple' }],
]) {
  test(`${kind} rejects missing content and streams a complete PNG`, async () => {
    const url = new URL('/api/og/' + kind, origin)
    assert.equal((await fetch(url)).status, 400)
    url.search = new URLSearchParams(params)
    const response = await fetch(url)
    assert.equal(response.status, 200)
    assert.match(response.headers.get('content-type'), /^image\/png/)
    const png = Buffer.from(await response.arrayBuffer())
    assert.equal(png.toString('hex', 0, 8), '89504e470d0a1a0a')
    assert.equal(png.readUInt32BE(16), 1080)
    assert.equal(png.readUInt32BE(20), height)
    assert.equal(png.subarray(-8, -4).toString(), 'IEND')
  })
}
