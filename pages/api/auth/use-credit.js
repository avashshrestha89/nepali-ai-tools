import { Redis } from '@upstash/redis'
import { isTrialExpired, trialBlocksFeature, TRIAL_FEATURE_BLOCKED_MESSAGE } from '../../../lib/trial'
import { isFrozen, FROZEN_MESSAGE } from '../../../lib/freeze'

const redis = new Redis({
  url: process.env.UPSTASH_REDIS_REST_URL,
  token: process.env.UPSTASH_REDIS_REST_TOKEN,
})

// Credit costs
const MUSIC_CREDIT_COST_PER_30S = 100
const LEGACY_VOICEOVER_COST = 25
const LEGACY_CHAR_LIMIT = 500

function getMusicCreditCost(durationSeconds) {
  return Math.ceil(durationSeconds * MUSIC_CREDIT_COST_PER_30S / 30)
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })

  const { type, charCount, durationSeconds } = req.body
  const sessionToken = req.cookies.swor_session

  if (!sessionToken) return res.status(401).json({ error: 'Not logged in' })

  try {
    const rawEmail = await redis.get(`session:${sessionToken}`)
if (!rawEmail) return res.status(401).json({ error: 'Invalid session' })

const email = typeof rawEmail === 'string' ? rawEmail.trim().toLowerCase() : rawEmail

const raw = await redis.get(`user:${email}`)
    if (!raw) return res.status(401).json({ error: 'User not found' })

    const user = typeof raw === 'string' ? JSON.parse(raw) : raw

    if (isFrozen(user)) {
      return res.status(403).json({ error: FROZEN_MESSAGE, code: 'ACCOUNT_FROZEN' })
    }

    if (isTrialExpired(user)) {
      return res.status(403).json({ error: 'Your free trial has ended. Buy a pack to keep going.', code: 'TRIAL_EXPIRED' })
    }

    // Trial credits are for standard voiceover only.
    if (type !== 'voiceover' && trialBlocksFeature(user)) {
      return res.status(403).json({ error: TRIAL_FEATURE_BLOCKED_MESSAGE, code: 'TRIAL_FEATURE_BLOCKED' })
    }

    // ── VOICEOVER ──
    if (type === 'voiceover') {
      const charsToCharge = parseInt(charCount) || 0

      if (charsToCharge <= 0) {
        return res.status(400).json({ error: 'No text provided.' })
      }

      const credits = user.credits || 0

      // ── LEGACY USERS (grandfathered until August 31, 2026) ──
      if (user.isLegacy) {
        // Check if legacy period has expired
        const legacyExpiry = new Date('2099-12-31T23:59:59Z')
        const now = new Date()

        if (now > legacyExpiry) {
          // Legacy expired — switch to new system automatically
          user.isLegacy = false
          await redis.set(`user:${email}`, JSON.stringify(user))
        } else {
          // Still in legacy period — use old flat rate
          if (charsToCharge > LEGACY_CHAR_LIMIT) {
            return res.status(400).json({
              error: `Maximum ${LEGACY_CHAR_LIMIT} characters allowed.`
            })
          }
          if (credits < LEGACY_VOICEOVER_COST) {
            return res.status(403).json({
              error: 'Not enough credits. Purchase a credit pack to continue.',
              credits,
              required: LEGACY_VOICEOVER_COST,
            })
          }
          user.credits = credits - LEGACY_VOICEOVER_COST
          await redis.set(`user:${email}`, JSON.stringify(user))
          return res.status(200).json({
            success: true,
            source: 'credits',
            credits: user.credits,
            creditsUsed: LEGACY_VOICEOVER_COST,
            isLegacy: true,
          })
        }
      }

      // ── NEW SYSTEM — 1 credit per character ──
      if (credits < charsToCharge) {
        return res.status(403).json({
          error: `Not enough credits. This generation costs ${charsToCharge} credits.`,
          credits,
          required: charsToCharge,
        })
      }

      user.credits = credits - charsToCharge
      await redis.set(`user:${email}`, JSON.stringify(user))
      return res.status(200).json({
        success: true,
        source: 'credits',
        credits: user.credits,
        creditsUsed: charsToCharge,
      })
    }

    // ── MUSIC ──
    if (type === 'music') {
      const dur = parseInt(durationSeconds) || 30

      // Founders lifetime music bonus
      if (user.isFounder && user.founderMusicRemaining > 0) {
        user.founderMusicRemaining -= 1
        await redis.set(`user:${email}`, JSON.stringify(user))
        return res.status(200).json({
          success: true,
          source: 'founder_bonus',
          founderMusicRemaining: user.founderMusicRemaining,
          credits: user.credits || 0,
        })
      }

      // Use paid credits
      const creditCost = getMusicCreditCost(dur)
      const credits = user.credits || 0

      if (credits < creditCost) {
        return res.status(403).json({
          error: `Not enough credits. This ${dur}s track costs ${creditCost} credits.`,
          credits,
          required: creditCost,
        })
      }

      user.credits = credits - creditCost
      await redis.set(`user:${email}`, JSON.stringify(user))
      return res.status(200).json({
        success: true,
        source: 'credits',
        credits: user.credits,
        creditsUsed: creditCost,
      })
    }

    return res.status(400).json({ error: 'Invalid type. Use voiceover or music.' })

  } catch (error) {
    console.error('Use credit error:', error)
    return res.status(500).json({ error: error.message })
  }
}
