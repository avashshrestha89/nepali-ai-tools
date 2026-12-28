// Payment log helpers. Pure functions only; the Redis list is written by pages/api/add-balance.js
// and read by pages/api/payments-report.js.

// NPR price of each standard pack. 'custom' is deliberately absent: custom top-ups
// (gifts, bridge credits, bonuses) are not payments.
export const PACK_PRICES_NPR = {
  mini: 199,
  starter: 499,
  creator: 999,
  founders: 2500,
  youtube_starter: 2999,
  youtube_pro: 4999,
  youtube_empire: 8999,
}

// Returns the record to store, or null when this credit add is not a payment.
// `payment` (optional) is a verified payment from lib/paymentConfirm.js: with it, custom
// top-ups count too, and the record keeps the real amount, method and transaction ID.
export function buildPaymentRecord({ email, pack, credits, wasPaidBefore, payment = null, now = new Date() }) {
  const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase() : ''
  const listNpr = Object.prototype.hasOwnProperty.call(PACK_PRICES_NPR, pack) ? PACK_PRICES_NPR[pack] : null
  if (!cleanEmail || !(credits > 0)) return null
  if (payment) {
    const npr = payment.currency === 'NPR' ? payment.amount : (listNpr || 0)
    return {
      email: cleanEmail, pack, credits, npr, isNew: !wasPaidBefore, at: now.toISOString(),
      amount: payment.amount, currency: payment.currency, method: payment.method, transactionId: payment.transactionId, verified: true,
    }
  }
  if (listNpr === null) return null
  return { email: cleanEmail, pack, credits, npr: listNpr, isNew: !wasPaidBefore, at: now.toISOString() }
}

const NEPAL_OFFSET_MS = (5 * 60 + 45) * 60 * 1000
const WEEK_MS = 7 * 24 * 60 * 60 * 1000

// Monday 00:00 Nepal time of the week containing `ms`, as a UTC-based timestamp of that local midnight.
function weekStartLocalMs(ms) {
  const local = new Date(ms + NEPAL_OFFSET_MS)
  const sinceMonday = (local.getUTCDay() + 6) % 7
  return Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate() - sinceMonday)
}

const label = (localMs) => new Date(localMs).toISOString().slice(0, 10)

// Payments per week for the last `weeks` weeks (current week last), counted in Nepal time.
export function weeklyReport(records, { now = new Date(), weeks = 8 } = {}) {
  const lastStart = weekStartLocalMs(now.getTime())
  const rows = []
  for (let i = weeks - 1; i >= 0; i--) {
    rows.push({ weekStart: label(lastStart - i * WEEK_MS), payments: 0, newCustomers: 0, returning: 0, npr: 0 })
  }
  const byStart = new Map(rows.map(r => [r.weekStart, r]))
  for (const rec of Array.isArray(records) ? records : []) {
    const t = rec && rec.at ? Date.parse(rec.at) : NaN
    if (Number.isNaN(t)) continue
    const row = byStart.get(label(weekStartLocalMs(t)))
    if (!row) continue
    row.payments += 1
    if (rec.isNew) row.newCustomers += 1; else row.returning += 1
    row.npr += Number(rec.npr) || 0
  }
  const totals = rows.reduce((a, r) => ({
    payments: a.payments + r.payments, newCustomers: a.newCustomers + r.newCustomers,
    returning: a.returning + r.returning, npr: a.npr + r.npr,
  }), { payments: 0, newCustomers: 0, returning: 0, npr: 0 })
  return { weeks: rows, totals }
}
