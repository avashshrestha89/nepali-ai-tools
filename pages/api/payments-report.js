import { Redis } from '@upstash/redis'
import { weeklyReport } from '../../lib/payments'

const redis = new Redis({
  url: process.env.UPSTASH_REDIS_REST_URL,
  token: process.env.UPSTASH_REDIS_REST_TOKEN,
})

// Admin only: payments per week from the log that /api/add-balance writes.
export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })
  const { adminPassword, weeks } = req.body || {}
  if (!process.env.ADMIN_PASSWORD || adminPassword !== process.env.ADMIN_PASSWORD) {
    return res.status(401).json({ error: 'Unauthorized' })
  }
  try {
    const raw = await redis.lrange('payments_log', 0, 4999)
    const records = raw.map(r => {
      if (typeof r !== 'string') return r
      try { return JSON.parse(r) } catch { return null }
    }).filter(Boolean)
    const count = Math.min(Math.max(parseInt(weeks) || 8, 1), 26)
    const report = weeklyReport(records, { weeks: count })
    return res.status(200).json({ success: true, logged: records.length, ...report })
  } catch (error) {
    console.error('Payments report error:', error)
    return res.status(500).json({ error: 'Could not read the payment log' })
  }
}
