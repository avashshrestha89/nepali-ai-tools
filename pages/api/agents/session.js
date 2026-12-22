// Gives a visitor a short-lived link to one demo call. The API key never leaves the server.
import fetch from 'node-fetch'
import { createRedisClient } from '../../../lib/redis'
import { getVoiceAgent } from '../../../lib/voiceAgents'
import { pickModel, tokenRequest } from '../../../lib/geminiLiveAgent'
import { WHATSAPP_URL } from '../../../lib/knowledge'

// Preview deployments get more tries so the owner can test.
const CALLS_PER_VISITOR_PER_DAY = process.env.VERCEL_ENV === 'preview' ? 30 : 3
const CALLS_ALL_VISITORS_PER_DAY = 40 // cost guard: at most 40 calls x 3 minutes

const BUSY = 'अहिले डेमो चलेन। एकछिनपछि फेरि कोसिस गर्नुहोस्।'

function clientIp(req) {
  return req.headers['x-forwarded-for']?.split(',')[0].trim() || req.socket?.remoteAddress || 'unknown'
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })
  res.setHeader('Cache-Control', 'no-store')

  const agent = getVoiceAgent(req.body?.agent)
  // The Gemini version is a private test. It never runs on the live site.
  const gemini = req.body?.engine === 'gemini'
  if (gemini && (process.env.VERCEL_ENV === 'production' || req.body.agent !== 'travel')) {
    return res.status(400).json({ error: 'Unknown demo.' })
  }
  if (!agent) return res.status(400).json({ error: 'Unknown demo.' })
  if (req.body?.consent !== true) return res.status(400).json({ error: 'पहिले सहमति दिनुहोस्।' })

  const day = new Date().toISOString().slice(0, 10)
  let giveBack = async () => {}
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
    // A call that never started must not use up the visitor's tries.
    giveBack = async () => {
      try { await Promise.all([redis.decr(visitorKey), redis.decr(globalKey)]) } catch {}
    }
  } catch (e) {
    // No limit check means no call: each call costs money.
    console.error('agent session limit error:', e.message)
    return res.status(503).json({ error: BUSY, whatsapp: WHATSAPP_URL })
  }

  if (gemini) {
    try {
      const r = await fetch('https://generativelanguage.googleapis.com/v1beta/auth_tokens', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': process.env.SWORAIAPIKEY || '' },
        body: JSON.stringify(tokenRequest({ model: req.body.model, voice: req.body.voice })),
      })
      const data = await r.json().catch(() => ({}))
      if (!r.ok || !data.name) {
        console.error('gemini live token error:', r.status, String(data?.error?.message || '').slice(0, 300))
        await giveBack()
        return res.status(502).json({ error: BUSY, whatsapp: WHATSAPP_URL })
      }
      return res.status(200).json({ token: data.name, model: pickModel(req.body.model) })
    } catch (e) {
      console.error('gemini live session error:', e.message)
      await giveBack()
      return res.status(502).json({ error: BUSY, whatsapp: WHATSAPP_URL })
    }
  }

  try {
    const r = await fetch(
      `https://api.elevenlabs.io/v1/convai/conversation/get-signed-url?agent_id=${encodeURIComponent(agent.agentId)}`,
      { headers: { 'xi-api-key': process.env.ELEVENLABS_AGENTS_API_KEY || process.env.ELEVENLABS_API_KEY } }
    )
    if (!r.ok) {
      // The status code inside the error says why (e.g. missing_permissions). It holds no secrets.
      const why = await r.json().catch(() => ({}))
      console.error('agent signed url error:', r.status, String(why?.detail?.status || why?.detail?.code || '').slice(0, 60))
      await giveBack()
      return res.status(502).json({ error: BUSY, whatsapp: WHATSAPP_URL })
    }
    const { signed_url: signedUrl } = await r.json()
    if (!signedUrl) throw new Error('no signed url')
    return res.status(200).json({ signedUrl })
  } catch (e) {
    console.error('agent session error:', e.message)
    await giveBack()
    return res.status(502).json({ error: BUSY, whatsapp: WHATSAPP_URL })
  }
}
