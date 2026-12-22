import { createRedisClient } from '../../../lib/redis'
import { canUseVoiceChanger } from '../../../lib/voiceChanger'
import { resolveTrialState } from '../../../lib/trial'
import { isFrozen } from '../../../lib/freeze'

export default async function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' })

  const sessionToken = req.cookies.swor_session
  if (!sessionToken) return res.status(200).json({ loggedIn: false })

  let redis
  try {
    redis = createRedisClient()
  } catch (configErr) {
    console.error('session: Redis config error:', configErr.message)
    return res.status(503).json({ error: 'Service temporarily unavailable.' })
  }

  try {
    const email = await redis.get(`session:${sessionToken}`)
    if (!email) return res.status(200).json({ loggedIn: false })

    const raw = await redis.get(`user:${email}`)
    if (!raw) return res.status(200).json({ loggedIn: false })

    let user = typeof raw === 'string' ? JSON.parse(raw) : raw

    // Free trial: grant (first verified read) and expiry. Fails closed, never throws.
    const ip = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim()
    const trial = await resolveTrialState(redis, email, user, ip)
    user = trial.user

    const betaRemaining = user.betaActive
      ? Math.max(0, user.generationsLimit - user.generationsUsed)
      : 0

    const credits = user.credits || 0

    // Founder monthly music remaining
    let founderMusicRemaining = 0
    if (user.isFounder) {
      const now = new Date()
      const resetDate = user.founderMusicResetAt ? new Date(user.founderMusicResetAt) : null
      if (!resetDate || now >= resetDate) {
        founderMusicRemaining = 5
      } else {
        founderMusicRemaining = user.founderMusicThisMonth || 0
      }
    }

return res.status(200).json({
      loggedIn: true,
      email: user.email,
      credits,
      betaActive: user.betaActive,
      betaRemaining,
      charsPerGeneration: user.charsPerGeneration || 500,
      musicFreeUsed: user.musicFreeUsed || false,
      isFounder: user.isFounder || false,
      founderMusicRemaining,
      isLegacy: user.isLegacy || false,
      isPendingPayment: user.isPendingPayment || false,
      isFrozen: isFrozen(user),
      canVoiceChange: canUseVoiceChanger(user),
      plan: user.plan || null,
      isTrial: user.plan === 'trial',
      trialExpiresAt: user.trialExpiresAt || null,
      trialExpired: user.trialExpired || false,
      trialUnavailable: trial.unavailable,
      trialJustGranted: trial.granted,
    })
  } catch (error) {
    console.error('Session error:', error)
    return res.status(500).json({ error: error.message })
  }
}
