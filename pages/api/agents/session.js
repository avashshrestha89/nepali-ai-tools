// Gives a visitor a short-lived link to one demo call. The API key never leaves the server.
import fetch from 'node-fetch'
import { createRedisClient } from '../../../lib/redis'
import { getVoiceAgent, LIVE_DEMO } from '../../../lib/voiceAgents'
import { pickModel, tokenRequest } from '../../../lib/geminiLiveAgent'
import { WHATSAPP_URL } from '../../../lib/knowledge'

const PREVIEW = process.env.VERCEL_ENV === 'preview' // more tries, so the owner can test
const PRODUCTION = process.env.VERCEL_ENV === 'production'

// Cost guard per plan and day. `all` is every visitor together.
const LIMITS = {
  regular: { visitor: PREVIEW ? 30 : 3, all: 30 },
  premium: { visitor: PREVIEW ? 30 : 2, all: 8 },
}
// Premium demos use the same ElevenLabs credits as paying voiceover customers.
// Below this many credits the Premium demo pauses, so customers never run out because of it.
const RESERVED_CREDITS = 15000
// Used when the balance cannot be read (the ElevenLabs key needs the "User: Read" permission for that).
const PREMIUM_CALLS_IF_BALANCE_UNKNOWN = 3

const BUSY = 'अहिले डेमो चलेन। एकछिनपछि फेरि कोसिस गर्नुहोस्।'

function clientIp(req) {
  return req.headers['x-forwarded-for']?.split(',')[0].trim() || req.socket?.remoteAddress || 'unknown'
}

const elevenKey = () => process.env.ELEVENLABS_AGENTS_API_KEY || process.env.ELEVENLABS_API_KEY

async function creditsLeft() {
  const r = await fetch('https://api.elevenlabs.io/v1/user/subscription', { headers: { 'xi-api-key': elevenKey() } })
  if (!r.ok) throw new Error(`credit check ${r.status}`)
  const d = await r.json()
  const left = d.character_limit - d.character_count
  if (!Number.isFinite(left)) throw new Error('credit check gave no number')
  return left
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })
  res.setHeader('Cache-Control', 'no-store')
  // Preview keeps working so the owner can test.
  if (PRODUCTION && !LIVE_DEMO) return res.status(403).json({ code: 'unavailable', error: 'Live demo is off.', whatsapp: WHATSAPP_URL })

  const agent = getVoiceAgent(req.body?.agent)
  const plan = req.body?.plan
  if (!agent || !agent.plans.includes(plan)) return res.status(400).json({ code: 'unknown', error: 'Unknown demo.' })
  if (req.body?.consent !== true) return res.status(400).json({ error: 'पहिले सहमति दिनुहोस्।' })

  const day = new Date().toISOString().slice(0, 10)
  let callsPerDay = LIMITS[plan].all
  if (plan === 'premium') {
    const left = await creditsLeft().catch(e => {
      console.warn('agent credit check:', e.message)
      return null
    })
    if (left === null) callsPerDay = PREMIUM_CALLS_IF_BALANCE_UNKNOWN
    else if (left < RESERVED_CREDITS) {
      return res.status(503).json({ code: 'premium_paused', error: 'प्रिमियम डेमो अहिले बन्द छ। रेगुलर चलाउनुहोस्।' })
    }
  }

  let giveBack = async () => {}
  try {
    const redis = createRedisClient()
    const visitorKey = `agentdemo:d:${plan}:${clientIp(req)}:${day}`
    const globalKey = `agentdemo:g:${plan}:${day}`
    const mine = await redis.incr(visitorKey)
    if (mine === 1) await redis.expire(visitorKey, 60 * 60 * 30)
    if (mine > LIMITS[plan].visitor) {
      return res.status(429).json({ code: 'visitor_limit', error: 'आजको डेमो सकियो। भोलि फेरि आउनुहोस् वा WhatsApp गर्नुहोस्।', whatsapp: WHATSAPP_URL })
    }
    const all = await redis.incr(globalKey)
    if (all === 1) await redis.expire(globalKey, 60 * 60 * 30)
    if (all > callsPerDay) {
      return res.status(429).json({ code: 'day_limit', error: 'आज धेरैले डेमो चलाए। भोलि फेरि आउनुहोस् वा WhatsApp गर्नुहोस्।', whatsapp: WHATSAPP_URL })
    }
    // A call that never started must not use up the visitor's tries.
    giveBack = async () => {
      try { await Promise.all([redis.decr(visitorKey), redis.decr(globalKey)]) } catch {}
    }
  } catch (e) {
    // No limit check means no call: each call costs money.
    console.error('agent session limit error:', e.message)
    return res.status(503).json({ code: 'unavailable', error: BUSY, whatsapp: WHATSAPP_URL })
  }

  if (plan === 'regular') {
    // Only the private test page may choose a model or a voice.
    const choice = PRODUCTION ? {} : { model: req.body.model, voice: req.body.voice }
    try {
      const r = await fetch('https://generativelanguage.googleapis.com/v1beta/auth_tokens', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': process.env.SWORAIAPIKEY || '' },
        body: JSON.stringify(tokenRequest(choice)),
      })
      const data = await r.json().catch(() => ({}))
      if (!r.ok || !data.name) {
        console.error('gemini live token error:', r.status, String(data?.error?.message || '').slice(0, 300))
        await giveBack()
        return res.status(502).json({ code: 'unavailable', error: BUSY, whatsapp: WHATSAPP_URL })
      }
      return res.status(200).json({ token: data.name, model: pickModel(choice.model) })
    } catch (e) {
      console.error('gemini live session error:', e.message)
      await giveBack()
      return res.status(502).json({ code: 'unavailable', error: BUSY, whatsapp: WHATSAPP_URL })
    }
  }

  try {
    const r = await fetch(
      `https://api.elevenlabs.io/v1/convai/conversation/get-signed-url?agent_id=${encodeURIComponent(agent.agentId)}`,
      { headers: { 'xi-api-key': elevenKey() } }
    )
    if (!r.ok) {
      // The status code inside the error says why (e.g. missing_permissions). It holds no secrets.
      const why = await r.json().catch(() => ({}))
      console.error('agent signed url error:', r.status, String(why?.detail?.status || why?.detail?.code || '').slice(0, 60))
      await giveBack()
      return res.status(502).json({ code: 'unavailable', error: BUSY, whatsapp: WHATSAPP_URL })
    }
    const { signed_url: signedUrl } = await r.json()
    if (!signedUrl) throw new Error('no signed url')
    return res.status(200).json({ signedUrl })
  } catch (e) {
    console.error('agent session error:', e.message)
    await giveBack()
    return res.status(502).json({ code: 'unavailable', error: BUSY, whatsapp: WHATSAPP_URL })
  }
}
