// Fires many concurrent bookings at a small event and checks nothing is oversold,
// then fails one payment and checks the seats come back (booking.failed over Redis).
//   usage: pnpm test:oversell   (gateway on :4000, admin seeded from .env)
const API = process.env.API_URL || 'http://localhost:4000/api'
const ADMIN_EMAIL = process.env.ADMIN_EMAIL || 'admin@example.com'
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'admin1234'
const SEATS = 10
const REQUESTS = 60

async function req(method, path, body, token) {
  const res = await fetch(API + path, {
    method,
    headers: { 'content-type': 'application/json', ...(token && { authorization: `Bearer ${token}` }) },
    body: body && JSON.stringify(body),
  })
  return { status: res.status, body: await res.json().catch(() => ({})) }
}
const fail = (msg) => {
  console.error('✗ ' + msg)
  process.exit(1)
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

const admin = await req('POST', '/auth/login', { email: ADMIN_EMAIL, password: ADMIN_PASSWORD })
if (admin.status !== 200) fail(`admin login failed (${admin.status}): set ADMIN_EMAIL/ADMIN_PASSWORD`)

const ev = await req(
  'POST',
  '/events',
  { title: `Oversell test ${Date.now()}`, venue: 'Test', date: new Date(Date.now() + 864e5).toISOString(), price: 100, totalSeats: SEATS },
  admin.body.accessToken,
)
if (ev.status !== 201) fail(`create event failed: ${JSON.stringify(ev.body)}`)
const eventId = ev.body.id

const email = `buyer${Date.now()}@test.local`
const user = await req('POST', '/auth/register', { email, password: 'secret123', name: 'Buyer' })
const token = user.body.accessToken

console.log(`→ ${REQUESTS} concurrent bookings for ${SEATS} seats…`)
const results = await Promise.all(
  Array.from({ length: REQUESTS }, () => req('POST', '/bookings', { eventId, quantity: 1 }, token)),
)
const count = (s) => results.filter((r) => r.status === s).length
console.log(`  201 Created: ${count(201)}   409 Sold out: ${count(409)}   other: ${REQUESTS - count(201) - count(409)}`)

const after = await req('GET', `/events/${eventId}`)
console.log(`  availableSeats now: ${after.body.availableSeats}`)
if (count(201) !== SEATS || after.body.availableSeats !== 0) fail('overselling detected!')
console.log('✓ no overselling')

const booking = results.find((r) => r.status === 201).body
const paid = await req('POST', `/bookings/${booking.id}/pay`, { success: false }, token)
if (paid.body.status !== 'FAILED') fail(`pay(false) returned ${JSON.stringify(paid.body)}`)
const again = await req('POST', `/bookings/${booking.id}/pay`, { success: true }, token)
if (again.status !== 409) fail(`second payment should be 409, got ${again.status}`)
await sleep(500) // booking.failed travels over Redis Pub/Sub
const released = await req('GET', `/events/${eventId}`)
if (released.body.availableSeats !== 1) fail(`expected 1 seat released, got ${released.body.availableSeats}`)
console.log('✓ failed payment released the seat via booking.failed; double payment rejected (409)')
