// Run: node --import ./tests/helpers/register-ext.mjs tests/payment-confirmed.test.mjs
// Exercises the real /api/add-balance handler with a fake Redis and a fake GA endpoint.
import assert from 'assert'
import { createAddBalanceHandler } from '../pages/api/add-balance.js'
import { validatePayment, serverClientId, buildPaymentEvents, sendPaymentEvents } from '../lib/paymentConfirm.js'

// ── fakes ──
function fakeRedis() {
  const store = new Map(); const lists = new Map()
  let failUserSet = false
  return {
    store, lists,
    breakUserWrites() { failUserSet = true },
    async get(k) { return store.has(k) ? store.get(k) : null },
    async set(k, v, o = {}) {
      if (String(k).startsWith('user:') && failUserSet) throw new Error('redis down')
      if (o.nx && store.has(k)) return null
      store.set(k, v); return 'OK'
    },
    async del(k) { return store.delete(k) ? 1 : 0 },
    async lpush(k, v) { const l = lists.get(k) || []; l.unshift(v); lists.set(k, l); return l.length },
  }
}
function fakeGA(status = 204) {
  const calls = []
  const fetchImpl = async (url, opts) => { calls.push({ url, body: JSON.parse(opts.body) }); return { status } }
  return { calls, fetchImpl }
}
function call(handler, body) {
  return new Promise((resolve) => {
    const res = { statusCode: 200, status(c) { this.statusCode = c; return this }, json(d) { resolve({ status: this.statusCode, body: d }) } }
    handler({ method: 'POST', body }, res)
  })
}
const ENV = { ADMIN_PASSWORD: 'pw', NEXT_PUBLIC_GA_ID: 'G-TEST123', GA4_API_SECRET: 'secret' }
const paid = (over = {}) => ({ adminPassword: 'pw', email: 'Buyer@Example.com', pack: 'starter', paymentType: 'paid', paymentMethod: 'esewa', currency: 'NPR', amount: '499', transactionId: 'abc123xyz', ...over })

let n = 0
const t = async (name, fn) => { await fn(); n++; console.log('  ✓', name) }

await t('Paid activation adds credits, logs payment, sends payment_confirmed once', async () => {
  const redis = fakeRedis(); const ga = fakeGA()
  const h = createAddBalanceHandler({ redis, fetchImpl: ga.fetchImpl, env: ENV })
  const r = await call(h, paid())
  assert.strictEqual(r.status, 200)
  assert.strictEqual(r.body.newCredits, 8000)
  assert.deepStrictEqual(r.body.analytics, { sent: true, reason: 'ok' })
  assert.strictEqual(ga.calls.length, 1)
  const ev = ga.calls[0].body.events.find(e => e.name === 'payment_confirmed')
  assert.deepStrictEqual(ev.params, {
    transaction_id: 'ABC123XYZ', value: 499, currency: 'NPR', engagement_time_msec: 1,
    package: 'starter', payment_method: 'esewa', credits_added: 8000, customer_type: 'new',
  })
  assert.ok(ga.calls[0].body.events.some(e => e.name === 'purchase' && e.params.transaction_id === 'ABC123XYZ'))
  assert.ok(!JSON.stringify(ga.calls[0].body).toLowerCase().includes('example.com'), 'email must never reach GA')
  const log = JSON.parse(redis.lists.get('payments_log')[0])
  assert.strictEqual(log.transactionId, 'ABC123XYZ'); assert.strictEqual(log.method, 'esewa'); assert.strictEqual(log.verified, true)
})

await t('Same transaction ID again: refused with 409, no credits, no second event', async () => {
  const redis = fakeRedis(); const ga = fakeGA()
  const h = createAddBalanceHandler({ redis, fetchImpl: ga.fetchImpl, env: ENV })
  await call(h, paid())
  const r = await call(h, paid({ transactionId: '  ABC123xyz ' }))   // same ID, different spacing/case
  assert.strictEqual(r.status, 409); assert.strictEqual(r.body.duplicate, true)
  const user = JSON.parse(redis.store.get('user:buyer@example.com'))
  assert.strictEqual(user.credits, 8000, 'credits must not be added twice')
  assert.strictEqual(ga.calls.length, 1)
  assert.strictEqual(redis.lists.get('payments_log').length, 1)
})

await t('Same ID used for a different customer is also refused', async () => {
  const redis = fakeRedis(); const ga = fakeGA()
  const h = createAddBalanceHandler({ redis, fetchImpl: ga.fetchImpl, env: ENV })
  await call(h, paid())
  const r = await call(h, paid({ email: 'other@example.com' }))
  assert.strictEqual(r.status, 409)
  assert.strictEqual(redis.store.has('user:other@example.com'), false)
})

await t('Missing transaction ID / method / amount: 400, nothing written', async () => {
  for (const over of [{ transactionId: '' }, { paymentMethod: 'cash-in-hand' }, { amount: '0' }, { amount: 'abc' }, { currency: 'EUR' }, { transactionId: 'a b c' }]) {
    const redis = fakeRedis(); const ga = fakeGA()
    const h = createAddBalanceHandler({ redis, fetchImpl: ga.fetchImpl, env: ENV })
    const r = await call(h, paid(over))
    assert.strictEqual(r.status, 400, JSON.stringify(over))
    assert.strictEqual(redis.store.size, 0); assert.strictEqual(ga.calls.length, 0)
  }
})

await t('Not a payment (gift/bonus/test): credits added, no event, no ID needed', async () => {
  const redis = fakeRedis(); const ga = fakeGA()
  const h = createAddBalanceHandler({ redis, fetchImpl: ga.fetchImpl, env: ENV })
  const r = await call(h, { adminPassword: 'pw', email: 'g@example.com', pack: 'custom', customCredits: '5000', paymentType: 'none' })
  assert.strictEqual(r.status, 200); assert.strictEqual(r.body.newCredits, 5000)
  assert.deepStrictEqual(r.body.analytics, { sent: false, reason: 'not_a_payment' })
  assert.strictEqual(ga.calls.length, 0)
})

await t('Old admin calls without payment fields behave exactly as before (no event)', async () => {
  const redis = fakeRedis(); const ga = fakeGA()
  const h = createAddBalanceHandler({ redis, fetchImpl: ga.fetchImpl, env: ENV })
  const r = await call(h, { adminPassword: 'pw', email: 'old@example.com', pack: 'creator' })
  assert.strictEqual(r.status, 200); assert.strictEqual(r.body.newCredits, 20000)
  assert.strictEqual(ga.calls.length, 0)
  const log = JSON.parse(redis.lists.get('payments_log')[0])
  assert.strictEqual(log.npr, 999); assert.strictEqual(log.verified, undefined)
})

await t('Credit write fails: 500, ID released, no event; retry then works once', async () => {
  const redis = fakeRedis(); const ga = fakeGA()
  const h = createAddBalanceHandler({ redis, fetchImpl: ga.fetchImpl, env: ENV })
  redis.breakUserWrites()
  const r1 = await call(h, paid())
  assert.strictEqual(r1.status, 500); assert.strictEqual(ga.calls.length, 0)
  assert.strictEqual(redis.store.has('payment_tx:ABC123XYZ'), false, 'ID must be freed for retry')
  const redis2 = redis; // same store, writes working again
  const h2 = createAddBalanceHandler({ redis: { ...redis2, set: async (k, v, o = {}) => { if (o.nx && redis2.store.has(k)) return null; redis2.store.set(k, v); return 'OK' } }, fetchImpl: ga.fetchImpl, env: ENV })
  const r2 = await call(h2, paid())
  assert.strictEqual(r2.status, 200); assert.strictEqual(ga.calls.length, 1)
})

await t('GA down or not configured: credits still added, reason reported', async () => {
  const redis = fakeRedis(); const ga = fakeGA(500)
  const h = createAddBalanceHandler({ redis, fetchImpl: ga.fetchImpl, env: ENV })
  const r = await call(h, paid())
  assert.strictEqual(r.status, 200); assert.deepStrictEqual(r.body.analytics, { sent: false, reason: 'http_500' })
  const redis2 = fakeRedis(); const ga2 = fakeGA()
  const h2 = createAddBalanceHandler({ redis: redis2, fetchImpl: ga2.fetchImpl, env: { ADMIN_PASSWORD: 'pw' } })
  const r2 = await call(h2, paid())
  assert.strictEqual(r2.status, 200); assert.strictEqual(r2.body.analytics.reason, 'not_configured'); assert.strictEqual(ga2.calls.length, 0)
})

await t('Paid custom top-up (like a newsroom plan) is logged with the real amount', async () => {
  const redis = fakeRedis(); const ga = fakeGA()
  const h = createAddBalanceHandler({ redis, fetchImpl: ga.fetchImpl, env: ENV })
  const r = await call(h, paid({ pack: 'custom', customCredits: '250000', amount: '11500', paymentMethod: 'bank', transactionId: 'BANK-2026-12-06' }))
  assert.strictEqual(r.status, 200)
  const log = JSON.parse(redis.lists.get('payments_log')[0])
  assert.strictEqual(log.npr, 11500); assert.strictEqual(log.pack, 'custom')
  assert.strictEqual(ga.calls[0].body.events[0].params.value, 11500)
})

await t('Wrong admin password: 401, nothing claimed', async () => {
  const redis = fakeRedis(); const ga = fakeGA()
  const h = createAddBalanceHandler({ redis, fetchImpl: ga.fetchImpl, env: ENV })
  const r = await call(h, paid({ adminPassword: 'nope' }))
  assert.strictEqual(r.status, 401); assert.strictEqual(redis.store.size, 0)
})

await t('Helpers: client_id is stable and anonymous; USD PayPal validates', async () => {
  assert.strictEqual(serverClientId('ABC'), serverClientId('ABC'))
  assert.notStrictEqual(serverClientId('ABC'), serverClientId('ABD'))
  assert.match(serverClientId('ABC'), /^\d+\.\d+$/)
  const v = validatePayment({ paymentType: 'paid', paymentMethod: 'paypal', currency: 'usd', amount: '4.99', transactionId: '5TY12345AB678' })
  assert.deepStrictEqual(v.payment, { transactionId: '5TY12345AB678', method: 'paypal', currency: 'USD', amount: 4.99 })
  const body = buildPaymentEvents({ transactionId: 'X1Y', pack: 'mini', credits: 2500, amount: 199, currency: 'NPR', method: 'khalti', isNewCustomer: false })
  assert.strictEqual(body.events[0].params.customer_type, 'returning')
  const timeout = await sendPaymentEvents(body, { env: ENV, timeoutMs: 20, fetchImpl: (u, o) => new Promise((_, rej) => o.signal.addEventListener('abort', () => { const e = new Error('aborted'); e.name = 'AbortError'; rej(e) })) })
  assert.deepStrictEqual(timeout, { sent: false, reason: 'timeout' })
})

console.log(`\npayment_confirmed: ${n} passed`)
