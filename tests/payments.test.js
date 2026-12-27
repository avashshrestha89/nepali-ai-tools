// Run: node tests/payments.test.js
import assert from 'assert'
import { buildPaymentRecord, weeklyReport, PACK_PRICES_NPR } from '../lib/payments.js'

const NOW = new Date('2026-12-27T10:00:00Z')

// Prices match the packs on the site
assert.strictEqual(PACK_PRICES_NPR.mini, 199)
assert.strictEqual(PACK_PRICES_NPR.starter, 499)
assert.strictEqual(PACK_PRICES_NPR.creator, 999)
assert.strictEqual(PACK_PRICES_NPR.founders, 2500)

// A standard pack becomes a payment record
const r = buildPaymentRecord({ email: ' Foo@Bar.com ', pack: 'mini', credits: 2500, wasPaidBefore: false, now: NOW })
assert.deepStrictEqual(r, { email: 'foo@bar.com', pack: 'mini', credits: 2500, npr: 199, isNew: true, at: '2026-12-27T10:00:00.000Z' })

// A returning customer is not new
assert.strictEqual(buildPaymentRecord({ email: 'a@b.com', pack: 'creator', credits: 20000, wasPaidBefore: true, now: NOW }).isNew, false)

// Custom top-ups, unknown packs and zero credits are not payments
assert.strictEqual(buildPaymentRecord({ email: 'a@b.com', pack: 'custom', credits: 5000, wasPaidBefore: true, now: NOW }), null)
assert.strictEqual(buildPaymentRecord({ email: 'a@b.com', pack: 'nope', credits: 5000, wasPaidBefore: false, now: NOW }), null)
assert.strictEqual(buildPaymentRecord({ email: 'a@b.com', pack: 'starter', credits: 0, wasPaidBefore: false, now: NOW }), null)
assert.strictEqual(buildPaymentRecord({ email: '', pack: 'starter', credits: 8000, wasPaidBefore: false, now: NOW }), null)

// Weekly report: weeks start Monday, Nepal time (UTC+5:45), oldest first, empty weeks included
const rec = (at, over = {}) => ({ email: 'x@y.com', pack: 'starter', credits: 8000, npr: 499, isNew: true, at, ...over })
const records = [
  rec('2026-12-20T17:00:00Z'),                               // Sun 22:45 Nepal -> week of Dec 14
  rec('2026-12-20T18:15:00Z', { isNew: false }),             // Mon 00:00 Nepal -> week of Dec 21
  rec('2026-12-26T09:00:00Z', { pack: 'mini', npr: 199 }),   // week of Dec 21
  { email: 'junk' },                                         // no date: ignored
]
const rep = weeklyReport(records, { now: NOW, weeks: 4 })
// NOW is Sunday 27 Dec 15:45 Nepal time, so the current week starts Monday 21 Dec
assert.deepStrictEqual(rep.weeks.map(w => w.weekStart), ['2026-11-30', '2026-12-07', '2026-12-14', '2026-12-21'])
const [w0, w1, w2, w3] = rep.weeks
assert.deepStrictEqual(w0, { weekStart: '2026-11-30', payments: 0, newCustomers: 0, returning: 0, npr: 0 })
assert.strictEqual(w1.payments, 0)
assert.deepStrictEqual(w2, { weekStart: '2026-12-14', payments: 1, newCustomers: 1, returning: 0, npr: 499 })
assert.deepStrictEqual(w3, { weekStart: '2026-12-21', payments: 2, newCustomers: 1, returning: 1, npr: 698 })
assert.deepStrictEqual(rep.totals, { payments: 3, newCustomers: 2, returning: 1, npr: 1197 })

// Records older than the window are left out of the weeks and the totals
const old = weeklyReport([rec('2026-01-05T00:00:00Z')], { now: NOW, weeks: 4 })
assert.strictEqual(old.totals.payments, 0)

// No records at all still gives empty weeks
assert.strictEqual(weeklyReport([], { now: NOW, weeks: 8 }).weeks.length, 8)

console.log('payments.test.js passed')
