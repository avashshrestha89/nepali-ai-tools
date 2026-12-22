// "Set this up for my business" requests from /agents. Saved in Redis and emailed to the owner.
import { Resend } from 'resend'
import { createRedisClient } from '../../../lib/redis'
import { cleanLead, escapeHtml } from '../../../lib/voiceAgents'
import { WHATSAPP_URL } from '../../../lib/knowledge'

const LEADS_PER_VISITOR_PER_DAY = 5

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })

  const { lead, error, code } = cleanLead(req.body)
  if (error) return res.status(400).json({ error, code })

  try {
    const redis = createRedisClient()
    const ip = req.headers['x-forwarded-for']?.split(',')[0].trim() || req.socket?.remoteAddress || 'unknown'
    const key = `agentlead:d:${ip}:${new Date().toISOString().slice(0, 10)}`
    const n = await redis.incr(key)
    if (n === 1) await redis.expire(key, 60 * 60 * 30)
    if (n > LEADS_PER_VISITOR_PER_DAY) {
      return res.status(429).json({ code: 'limit', error: 'धेरै पटक पठाइयो। WhatsApp मा लेख्नुहोस्।', whatsapp: WHATSAPP_URL })
    }
    await redis.lpush('agent_leads', JSON.stringify({ ...lead, at: new Date().toISOString() }))
  } catch (e) {
    console.error('agent lead save error:', e.message)
    return res.status(503).json({ error: 'पठाउन सकिएन। WhatsApp मा लेख्नुहोस्।', whatsapp: WHATSAPP_URL })
  }

  // The lead is saved already, so a failed email must not show the visitor an error.
  try {
    const rows = Object.entries(lead).map(([k, v]) => `<p><b>${k}:</b> ${escapeHtml(v || '-')}</p>`).join('')
    await new Resend(process.env.RESEND_API_KEY).emails.send({
      from: 'Swor AI <hello@meroadai.com>',
      to: 'AVASHSHRESTHAUSA@GMAIL.COM',
      subject: `New voice agent lead: ${lead.business.replace(/[\r\n]+/g, ' ')}`,
      html: `<div style="font-family:sans-serif">${rows}</div>`,
    })
  } catch (e) {
    console.error('agent lead email error:', e.message)
  }
  return res.status(200).json({ ok: true })
}
