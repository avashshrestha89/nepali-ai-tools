import { Redis } from '@upstash/redis'
import { removeCredits } from '../../lib/removeCredits'

const redis = new Redis({
  url: process.env.UPSTASH_REDIS_REST_URL,
  token: process.env.UPSTASH_REDIS_REST_TOKEN,
})

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })

  const { email: rawEmail, amount, resetPlan, adminPassword } = req.body
  const email = rawEmail?.trim().toLowerCase()

  if (!process.env.ADMIN_PASSWORD || adminPassword !== process.env.ADMIN_PASSWORD) {
    return res.status(401).json({ error: 'Unauthorized' })
  }
  if (!email) return res.status(400).json({ error: 'Email required' })

  try {
    const raw = await redis.get(`user:${email}`)
    if (!raw) return res.status(404).json({ error: 'User not found' })
    const user = typeof raw === 'string' ? JSON.parse(raw) : raw

    const out = removeCredits(user, amount, !!resetPlan)
    if (out.error) return res.status(400).json({ error: out.error })

    await redis.set(`user:${email}`, JSON.stringify(out.user))
    console.log(`Admin removed ${out.removed} credits from ${email}`)

    return res.status(200).json({
      success: true,
      email,
      oldCredits: out.oldCredits,
      removed: out.removed,
      newCredits: out.newCredits,
      planReset: out.planReset,
      message: `Removed ${out.removed} credits from ${email}`,
    })
  } catch (error) {
    console.error('Remove credits error:', error)
    return res.status(500).json({ error: error.message })
  }
}
