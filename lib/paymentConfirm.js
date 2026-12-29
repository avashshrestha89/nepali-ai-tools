// Verified-payment helpers for /api/add-balance.
// payment_confirmed is sent to GA4 only by the server, only after the admin has entered
// a verified payment (method, amount, transaction ID) AND the credits were written.
// A transaction ID can be used once; a repeat is refused before any credits are added.
// No email or name is ever sent to GA.

import { createHash } from 'crypto'

export const PAYMENT_METHODS = ['esewa', 'khalti', 'imepay', 'fonepay', 'bank', 'paypal', 'venmo', 'zelle', 'other']
export const CURRENCIES = ['NPR', 'USD']
const TX_RE = /^[A-Za-z0-9._\-/]{3,64}$/

export function normalizeTransactionId(raw) {
  if (typeof raw !== 'string') return ''
  return raw.trim().toUpperCase()
}

// Validates the payment fields sent with a credit add.
// Returns { isPayment:false } for gifts, bonuses and tests (paymentType 'none' or not sent),
// { isPayment:true, payment } when valid, or { error } when a payment is missing a field.
export function validatePayment(body = {}) {
  const type = body.paymentType
  if (type !== 'paid') return { isPayment: false }

  const transactionId = normalizeTransactionId(body.transactionId)
  if (!transactionId) return { error: 'Transaction ID is required for a paid activation.' }
  if (!TX_RE.test(transactionId)) return { error: 'Transaction ID must be 3 to 64 letters, numbers, dots, dashes or slashes.' }

  const method = String(body.paymentMethod || '').toLowerCase()
  if (!PAYMENT_METHODS.includes(method)) return { error: 'Choose how the customer paid.' }

  const currency = String(body.currency || 'NPR').toUpperCase()
  if (!CURRENCIES.includes(currency)) return { error: 'Currency must be NPR or USD.' }

  const amount = Number(body.amount)
  if (!Number.isFinite(amount) || amount <= 0 || amount > 1000000) return { error: 'Enter the amount actually paid.' }

  return { isPayment: true, payment: { transactionId, method, currency, amount: Math.round(amount * 100) / 100 } }
}

const txKey = (id) => `payment_tx:${id}`

// Reserves a transaction ID. Returns true only for the first caller.
export async function claimTransaction(redis, transactionId, email, now = new Date()) {
  const res = await redis.set(txKey(transactionId), JSON.stringify({ email, at: now.toISOString() }), { nx: true })
  return res === 'OK'
}

// Frees a reserved ID when the credit write failed, so the admin can retry.
export async function releaseTransaction(redis, transactionId) {
  try { await redis.del(txKey(transactionId)) } catch {}
}

// GA4 needs a client_id. We use a stable, anonymous one derived from the transaction ID,
// so the event is never tied to the admin's own browser or to the customer's email.
export function serverClientId(transactionId) {
  const h = createHash('sha256').update(`swor-payment:${transactionId}`).digest('hex')
  return `${parseInt(h.slice(0, 8), 16)}.${parseInt(h.slice(8, 16), 16)}`
}

// Measurement Protocol body. Sends payment_confirmed plus GA4's standard purchase event
// (GA itself drops repeat purchase events that reuse a transaction_id).
export function buildPaymentEvents({ transactionId, pack, credits, amount, currency, method, isNewCustomer }) {
  const common = {
    transaction_id: transactionId,
    value: amount,
    currency,
    engagement_time_msec: 1,
  }
  return {
    client_id: serverClientId(transactionId),
    non_personalized_ads: true,
    events: [
      {
        name: 'payment_confirmed',
        params: {
          ...common,
          package: pack,
          payment_method: method,
          credits_added: credits,
          customer_type: isNewCustomer ? 'new' : 'returning',
        },
      },
      {
        name: 'purchase',
        params: {
          ...common,
          payment_type: method,
          items: [{ item_id: pack, item_name: pack, price: amount, quantity: 1 }],
        },
      },
    ],
  }
}

// Sends the events. Never throws. Returns { sent, reason }.
export async function sendPaymentEvents(body, { fetchImpl, env = process.env, timeoutMs = 3000 } = {}) {
  const measurementId = env.NEXT_PUBLIC_GA_ID
  const apiSecret = env.GA4_API_SECRET
  if (!measurementId || !apiSecret) return { sent: false, reason: 'not_configured' }
  const f = fetchImpl || (typeof fetch === 'function' ? fetch : null)
  if (!f) return { sent: false, reason: 'no_fetch' }
  const url = `https://www.google-analytics.com/mp/collect?measurement_id=${encodeURIComponent(measurementId)}&api_secret=${encodeURIComponent(apiSecret)}`
  const ctrl = typeof AbortController === 'function' ? new AbortController() : null
  const timer = ctrl ? setTimeout(() => ctrl.abort(), timeoutMs) : null
  try {
    const r = await f(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: ctrl ? ctrl.signal : undefined })
    if (r && r.status >= 200 && r.status < 300) return { sent: true, reason: 'ok' }
    return { sent: false, reason: `http_${r ? r.status : 'none'}` }
  } catch (e) {
    return { sent: false, reason: e && e.name === 'AbortError' ? 'timeout' : 'network' }
  } finally {
    if (timer) clearTimeout(timer)
  }
}
