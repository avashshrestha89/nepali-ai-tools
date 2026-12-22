import { Redis } from '@upstash/redis'
import { setFrozen, isFrozen } from '../../lib/freeze'

const redis = new Redis({
  url: process.env.UPSTASH_REDIS_REST_URL,
  token: process.env.UPSTASH_REDIS_REST_TOKEN,
})

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })

  const { email: rawEmail, frozen, adminPassword } = req.body
  const email = rawEmail?.trim().toLowerCase()

  if (!process.env.ADMIN_PASSWORD || adminPassword !== process.env.ADMIN_PASSWORD) {
    return res.status(401).json({ error: 'Unauthorized' })
  }
  if (!email) return res.status(400).json({ error: 'Email required' })
  if (typeof frozen !== 'boolean') return res.status(400).json({ error: 'frozen must be true or false' })

  try {
    const raw = await redis.get(`user:${email}`)
    if (!raw) return res.status(404).json({ error: 'User not found' })
    const user = typeof raw === 'string' ? JSON.parse(raw) : raw

    const next = setFrozen(user, frozen)
    await redis.set(`user:${email}`, JSON.stringify(next))
    console.log(`Admin ${frozen ? 'froze' : 'unfroze'} ${email}`)

    return res.status(200).json({
      success: true,
      email,
      frozen: isFrozen(next),
      credits: next.credits || 0,
      message: frozen
        ? `${email} is now on hold. Credits kept (${next.credits || 0}).`
        : `${email} is unlocked.`,
    })
  } catch (error) {
    console.error('Freeze account error:', error)
    return res.status(500).json({ error: error.message })
  }
}
