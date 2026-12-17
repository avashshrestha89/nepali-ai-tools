// Shared Gemini caller for the script generator and Auto tag.
// Adds a hard time limit per try, a short wait between tries, and an optional
// fallback model (set GEMINI_FALLBACK_MODEL in Vercel) when Google is overloaded.

const RETRY_STATUSES = new Set([429, 500, 502, 503, 504])

export const GEMINI_TIMEOUT_MS = 20000
export const GEMINI_ATTEMPTS = 3   // defaults; callers can pass timeoutMs and attempts
const WAITS_MS = [1000, 2500]

const sleep = ms => new Promise(r => setTimeout(r, ms))

// Which model to use on a given try. The last try uses the fallback if one is set.
export function pickModel(primary, fallback, attempt, attempts = GEMINI_ATTEMPTS) {
  return fallback && attempt === attempts - 1 ? fallback : primary
}

// Returns { ok: true, text } or { ok: false, reason: 'busy' | 'timeout' | 'failed' | 'empty' }.
export async function callGemini({ model, fallbackModel, body, apiKey, timeoutMs = GEMINI_TIMEOUT_MS, attempts = GEMINI_ATTEMPTS, log = console.error }) {
  let reason = 'failed'
  for (let attempt = 0; attempt < attempts; attempt++) {
    const useModel = pickModel(model, fallbackModel, attempt, attempts)
    const ctrl = new AbortController()
    const timer = setTimeout(() => ctrl.abort(), timeoutMs)
    try {
      const r = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${useModel}:generateContent?key=${apiKey}`,
        { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: ctrl.signal }
      )
      if (!r.ok) {
        log(`Gemini ${useModel} error: ${r.status} (try ${attempt + 1})`)
        if (!RETRY_STATUSES.has(r.status)) return { ok: false, reason: 'failed' }
        reason = 'busy'
      } else {
        const data = await r.json()
        const text = (data.candidates?.[0]?.content?.parts?.[0]?.text || '').trim()
        if (text) return { ok: true, text }
        reason = 'empty'
      }
    } catch (e) {
      const timedOut = e?.name === 'AbortError'
      log(`Gemini ${useModel} ${timedOut ? 'timeout' : 'error: ' + e.message} (try ${attempt + 1})`)
      reason = timedOut ? 'timeout' : 'failed'
    } finally {
      clearTimeout(timer)
    }
    if (attempt < attempts - 1) await sleep(WAITS_MS[attempt] || 2500)
  }
  return { ok: false, reason }
}

export function busyMessage(reason, what) {
  if (reason === 'busy' || reason === 'timeout') return `The AI is busy right now. Please try ${what} again in a minute.`
  return `${what[0].toUpperCase() + what.slice(1)} did not work this time. Please try again.`
}
