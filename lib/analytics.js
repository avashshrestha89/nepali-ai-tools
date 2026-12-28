// Pure helpers for GA4 events. No network, no DOM: safe to unit test.
// Rule: never send the user's script, email, phone or any free text to GA.
// Only send enums and buckets built here.

import { stripTags } from './tags.js'

const DEVANAGARI = /[\u0900-\u097F]/g
const LATIN = /[A-Za-z]/g
// The exact condition /voiceover uses today to show its yellow "write in Devanagari" warning.
const VOICEOVER_WARNING_RE = /^[a-zA-Z\s.,!?]+$/

export function lengthBucket(n) {
  const c = Number(n) || 0
  if (c <= 0) return '0'
  if (c <= 50) return '1-50'
  if (c <= 200) return '51-200'
  if (c <= 500) return '201-500'
  if (c <= 1000) return '501-1000'
  return '1001+'
}

export function creditsBucket(n) {
  const c = Number(n) || 0
  if (c <= 0) return '0'
  if (c < 300) return '1-299'
  if (c < 2500) return '300-2499'
  if (c < 10000) return '2500-9999'
  return '10000+'
}

export function countBucket(n) {
  const c = Number(n) || 0
  if (c <= 0) return '0'
  if (c === 1) return '1'
  if (c <= 4) return '2-4'
  return '5+'
}

// Classifies a script by its letters (emotion [tags] removed first).
// script_type: empty | devanagari | roman | mixed | other
// roman_reason (only when Latin letters dominate): no_devanagari | mostly_latin
export function classifyScript(raw) {
  const text = typeof raw === 'string' ? raw : ''
  const spoken = stripTags(text)
  const dev = (spoken.match(DEVANAGARI) || []).length
  const lat = (spoken.match(LATIN) || []).length
  const trimmed = text.trim()
  let script_type = 'other'
  if (!trimmed) script_type = 'empty'
  else if (dev > 0 && lat === 0) script_type = 'devanagari'
  else if (lat > 0 && dev === 0) script_type = 'roman'
  else if (dev > 0 && lat > 0) script_type = 'mixed'

  let roman_reason = null
  if (lat > 0 && dev === 0) roman_reason = 'no_devanagari'
  else if (lat > 0 && lat > dev) roman_reason = 'mostly_latin'

  return {
    script_type,
    roman_reason,
    // Whether /voiceover's current yellow warning is visible for this text.
    warning_shown: trimmed.length > 0 && VOICEOVER_WARNING_RE.test(text),
    length_bucket: lengthBucket(stripTags(text).trim().length),
  }
}

// Parameters for roman_text_detected, or null when the text is not Roman-dominant.
export function romanTextEvent(raw, surface) {
  const c = classifyScript(raw)
  if (!c.roman_reason) return null
  return {
    surface,
    reason: c.roman_reason,
    warning_shown: c.warning_shown,
    length_bucket: c.length_bucket,
  }
}

// Maps an error from a generation request to a short, fixed reason code.
export function failureReason(status, message) {
  const m = String(message || '').toLowerCase()
  if (status === 403 && /credit/.test(m)) return 'insufficient_credits'
  if (status === 403 && /hold|frozen/.test(m)) return 'account_on_hold'
  if (status === 402 || /payment/.test(m)) return 'pending_payment'
  if (status === 429 || /limit/.test(m)) return 'rate_limited'
  if (status === 400) return 'bad_request'
  if (status >= 500) return 'server_error'
  if (status === 0 || /network|failed to fetch|connection/.test(m)) return 'network'
  if (/no audio/.test(m)) return 'no_audio'
  return 'other'
}

// Remembers which event keys were already sent in this page view.
export function createOnceGuard() {
  const seen = new Set()
  return function once(key) {
    if (seen.has(key)) return false
    seen.add(key)
    return true
  }
}

// One tracker per generation attempt. started/completed/failed fire at most once each,
// and completed/failed are ignored unless started fired first with the same id.
export function createGenerationTracker(send) {
  const started = new Set()
  const ended = new Set()
  return {
    start(id, params) {
      if (!id || started.has(id)) return false
      started.add(id)
      send('generation_started', { generation_id: id, ...params })
      return true
    },
    complete(id, params) {
      if (!started.has(id) || ended.has(id)) return false
      ended.add(id)
      send('generation_completed', { generation_id: id, ...params })
      return true
    },
    fail(id, params) {
      if (!started.has(id) || ended.has(id)) return false
      ended.add(id)
      send('generation_failed', { generation_id: id, ...params })
      return true
    },
  }
}

export function durationBucket(ms) {
  const s = (Number(ms) || 0) / 1000
  if (s < 5) return '<5s'
  if (s < 15) return '5-15s'
  if (s < 30) return '15-30s'
  if (s < 60) return '30-60s'
  return '60s+'
}
