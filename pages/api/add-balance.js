import { Redis } from '@upstash/redis'
import { clearTrialOnPurchase } from '../../lib/trial'
import { buildPaymentRecord } from '../../lib/payments'

const redis = new Redis({
  url: process.env.UPSTASH_REDIS_REST_URL,
  token: process.env.UPSTASH_REDIS_REST_TOKEN,
})

// Credit packs
const PACKS = {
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

// Writes one line to the payment log. Never lets a logging problem block the credit add.
async function logPayment(email, pack, credits, wasPaidBefore) {
  try {
    const record = buildPaymentRecord({ email, pack, credits, wasPaidBefore })
    if (record) await redis.lpush('payments_log', JSON.stringify(record))
  } catch (e) {
    console.error('Payment log error:', e)
  }
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })

const { email: rawEmail, pack, customCredits, adminPassword, plan: planInput } = req.body
const email = rawEmail?.trim().toLowerCase()

  if (adminPassword !== process.env.ADMIN_PASSWORD) {
    return res.status(401).json({ error: 'Unauthorized' })
  }

  if (!email) return res.status(400).json({ error: 'Email required' })

  try {
    const raw = await redis.get(`user:${email}`)

    const packData = PACKS[pack]
    const creditsToAdd = pack === 'custom'
      ? parseInt(customCredits) || 0
      : packData?.credits || 0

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
      await logPayment(email, pack, creditsToAdd, false)
      return res.status(200).json({
        success: true,
        email,
        newCredits: creditsToAdd,
        isFounder: isFounderPack,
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
    await logPayment(email, pack, creditsToAdd, wasPaidBefore)

    return res.status(200).json({
      success: true,
      email,
      packActivated: packData?.label || 'custom',
      oldCredits,
      creditsAdded: creditsToAdd,
      newCredits: user.credits,
      isFounder: user.isFounder,
      message: `${packData?.label || `${creditsToAdd} credits`} activated for ${email}`,
    })
  } catch (error) {
    console.error('Add balance error:', error)
    return res.status(500).json({ error: error.message })
  }
}
