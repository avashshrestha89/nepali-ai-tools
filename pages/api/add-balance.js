import { Redis } from '@upstash/redis'
import { clearTrialOnPurchase } from '../../lib/trial'
import { buildPaymentRecord } from '../../lib/payments'
import { validatePayment, claimTransaction, releaseTransaction, buildPaymentEvents, sendPaymentEvents } from '../../lib/paymentConfirm'

// Credit packs
export const PACKS = {
  mini:           { credits: 2500,   label: 'Mini Pack (NPR 199)' },
  starter:        { credits: 8000,   label: 'Starter Pack (NPR 499)' },
  creator:        { credits: 20000,  label: 'Creator Pack (NPR 999)' },
  founders:       { credits: 50000,  label: "Founders' Lifetime Pack (NPR 2,500)", isFounder: true },
  youtube_starter:{ credits: 35000,  label: 'YouTube Starter Pack (NPR 2,999)' },
  youtube_pro:    { credits: 65000,  label: 'YouTube Pro Pack (NPR 4,999)' },
  youtube_empire: { credits: 125000, label: 'YouTube Empire Pack (NPR 8,999)' },
  custom:         { credits: 0,      label: 'Custom amount' },
}

// Plan tiers (used for perks like Auto tag limits). Only ever moves up.
const PLAN_RANK = { starter: 1, creator: 2, founders: 3 }

// Builds the handler with its dependencies, so tests can pass a fake Redis and fetch.
export function createAddBalanceHandler({ redis, fetchImpl, env = process.env }) {
  // Writes one line to the payment log. Never lets a logging problem block the credit add.
  async function logPayment(email, pack, credits, wasPaidBefore, payment) {
    try {
      const record = buildPaymentRecord({ email, pack, credits, wasPaidBefore, payment })
      if (record) await redis.lpush('payments_log', JSON.stringify(record))
    } catch (e) {
      console.error('Payment log error:', e)
    }
  }

  // After credits are safely written: send payment_confirmed to GA. Never blocks or fails the add.
  async function reportPayment({ payment, pack, credits, wasPaidBefore }) {
    if (!payment) return { sent: false, reason: 'not_a_payment' }
    const body = buildPaymentEvents({
      transactionId: payment.transactionId, pack, credits,
      amount: payment.amount, currency: payment.currency, method: payment.method,
      isNewCustomer: !wasPaidBefore,
    })
    const out = await sendPaymentEvents(body, { fetchImpl, env })
    if (!out.sent) console.error('payment_confirmed not sent:', out.reason)
    return out
  }

  return async function handler(req, res) {
    if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })

    const { email: rawEmail, pack, customCredits, adminPassword, plan: planInput } = req.body || {}
    const email = rawEmail?.trim().toLowerCase()

    if (adminPassword !== env.ADMIN_PASSWORD) {
      return res.status(401).json({ error: 'Unauthorized' })
    }

    if (!email) return res.status(400).json({ error: 'Email required' })

    // Verified payment details (only when the admin marks this as a real payment).
    const pv = validatePayment(req.body || {})
    if (pv.error) return res.status(400).json({ error: pv.error })
    const payment = pv.isPayment ? pv.payment : null

    const packData = PACKS[pack]
    const creditsToAdd = pack === 'custom'
      ? parseInt(customCredits) || 0
      : packData?.credits || 0
    if (payment && !(creditsToAdd > 0)) return res.status(400).json({ error: 'A paid activation must add credits.' })

    // One transaction ID = one activation. Refuse a repeat before touching credits.
    if (payment) {
      let claimed = false
      try { claimed = await claimTransaction(redis, payment.transactionId, email) } catch (e) {
        console.error('Transaction claim error:', e)
        return res.status(500).json({ error: 'Could not check the transaction ID. Nothing was added. Please try again.' })
      }
      if (!claimed) {
        return res.status(409).json({ error: `Transaction ID ${payment.transactionId} was already used. No credits were added.`, duplicate: true })
      }
    }

    try {
      const raw = await redis.get(`user:${email}`)

      const isFounderPack = packData?.isFounder || false
      // Plan: explicit choice from admin, else implied by the pack bought.
      const newPlan = PLAN_RANK[planInput] ? planInput : (PLAN_RANK[pack] ? pack : null)

      if (!raw) {
        // Create new user
        const newUser = {
          email,
          createdAt: new Date().toISOString(),
          tier: 'paid',
          generationsUsed: 0,
          generationsLimit: 0,
          charsPerGeneration: 500,
          betaActive: false,
          betaEndNotified: false,
          credits: creditsToAdd,
          musicFreeUsed: false,
          isFounder: isFounderPack,
          ...(newPlan ? { plan: newPlan } : {}),
          founderMusicRemaining: isFounderPack ? 5 : 0,
        }
        await redis.set(`user:${email}`, JSON.stringify(newUser))
        await logPayment(email, pack, creditsToAdd, false, payment)
        const analytics = await reportPayment({ payment, pack, credits: creditsToAdd, wasPaidBefore: false })
        return res.status(200).json({
          success: true,
          email,
          newCredits: creditsToAdd,
          isFounder: isFounderPack,
          analytics,
          message: `New user created — ${packData?.label || 'custom'} activated`,
        })
      }

      let user = typeof raw === 'string' ? JSON.parse(raw) : raw
      const wasPaidBefore = user.tier === 'paid'
      user = clearTrialOnPurchase(user)
      const oldCredits = user.credits || 0
      user.credits = oldCredits + creditsToAdd
      user.isPendingPayment = false
      if (newPlan && (PLAN_RANK[newPlan] > (PLAN_RANK[user.plan] || 0))) user.plan = newPlan

      if (isFounderPack) {
        user.isFounder = true
        user.founderMusicRemaining = 5
      }

      user.tier = 'paid'
      await redis.set(`user:${email}`, JSON.stringify(user))
      await logPayment(email, pack, creditsToAdd, wasPaidBefore, payment)
      const analytics = await reportPayment({ payment, pack, credits: creditsToAdd, wasPaidBefore })

      return res.status(200).json({
        success: true,
        email,
        packActivated: packData?.label || 'custom',
        oldCredits,
        creditsAdded: creditsToAdd,
        newCredits: user.credits,
        isFounder: user.isFounder,
        analytics,
        message: `${packData?.label || `${creditsToAdd} credits`} activated for ${email}`,
      })
    } catch (error) {
      // Credits were not written: free the transaction ID so the admin can retry.
      if (payment) await releaseTransaction(redis, payment.transactionId)
      console.error('Add balance error:', error)
      return res.status(500).json({ error: error.message })
    }
  }
}

let realHandler = null
export default function handler(req, res) {
  if (!realHandler) {
    realHandler = createAddBalanceHandler({
      redis: new Redis({
        url: process.env.UPSTASH_REDIS_REST_URL,
        token: process.env.UPSTASH_REDIS_REST_TOKEN,
      }),
    })
  }
  return realHandler(req, res)
}
