// Gives a visitor a short-lived link to one demo call. The API key never leaves the server.
import fetch from 'node-fetch'
import { createRedisClient } from '../../../lib/redis'
import { getVoiceAgent } from '../../../lib/voiceAgents'
import { WHATSAPP_URL } from '../../../lib/knowledge'

const CALLS_PER_VISITOR_PER_DAY = 3
const CALLS_ALL_VISITORS_PER_DAY = 40 // cost guard: at most 40 calls x 3 minutes

const BUSY = 'अहिले डेमो चलेन। एकछिनपछि फेरि कोसिस गर्नुहोस्।'

function clientIp(req) {
  return req.headers['x-forwarded-for']?.split(',')[0].trim() || req.socket?.remoteAddress || 'unknown'
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })
  res.setHeader('Cache-Control', 'no-store')

  const agent = getVoiceAgent(req.body?.agent)
  if (!agent) return res.status(400).json({ error: 'Unknown demo.' })
  if (req.body?.consent !== true) return res.status(400).json({ error: 'पहिले सहमति दिनुहोस्।' })

  const day = new Date().toISOString().slice(0, 10)
  try {
    const redis = createRedisClient()
    const visitorKey = `agentdemo:d:${clientIp(req)}:${day}`
    const globalKey = `agentdemo:g:${day}`
    const mine = await redis.incr(visitorKey)
    if (mine === 1) await redis.expire(visitorKey, 60 * 60 * 30)
    if (mine > CALLS_PER_VISITOR_PER_DAY) {
      return res.status(429).json({ error: 'आजको डेमो सकियो। भोलि फेरि आउनुहोस् वा WhatsApp गर्नुहोस्।', whatsapp: WHATSAPP_URL })
    }
    const all = await redis.incr(globalKey)
    if (all === 1) await redis.expire(globalKey, 60 * 60 * 30)
    if (all > CALLS_ALL_VISITORS_PER_DAY) {
      return res.status(429).json({ error: 'आज धेरैले डेमो चलाए। भोलि फेरि आउनुहोस् वा WhatsApp गर्नुहोस्।', whatsapp: WHATSAPP_URL })
    }
  } catch (e) {
    // No limit check means no call: each call costs money.
    console.error('agent session limit error:', e.message)
    return res.status(503).json({ error: BUSY, whatsapp: WHATSAPP_URL })
  }

  try {
    const r = await fetch(
      `https://api.elevenlabs.io/v1/convai/conversation/get-signed-url?agent_id=${encodeURIComponent(agent.agentId)}`,
      { headers: { 'xi-api-key': process.env.ELEVENLABS_AGENTS_API_KEY || process.env.ELEVENLABS_API_KEY } }
    )
    if (!r.ok) {
      console.error('agent signed url error:', r.status)
      return res.status(502).json({ error: BUSY, whatsapp: WHATSAPP_URL })
    }
    const { signed_url: signedUrl } = await r.json()
    if (!signedUrl) throw new Error('no signed url')
    return res.status(200).json({ signedUrl })
  } catch (e) {
    console.error('agent session error:', e.message)
    return res.status(502).json({ error: BUSY, whatsapp: WHATSAPP_URL })
  }
}
