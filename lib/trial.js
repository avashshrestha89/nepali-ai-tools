// Free trial rules. Pure functions only here; the Redis-backed grant is added below.
// Spec: docs/superpowers/specs/2026-11-30-free-trial-design.md

export const TRIAL_CREDITS = 500
export const TRIAL_DAYS = 7
export const TRIAL_IP_DAILY_MAX = 5
export const TRIAL_DAILY_MAX = 50

const GMAIL_DOMAINS = new Set(['gmail.com', 'googlemail.com'])

// Used only to detect the same person signing up twice. Never the account key.
export function canonicalEmail(email) {
  const lower = String(email || '').trim().toLowerCase()
  const at = lower.lastIndexOf('@')
  if (at < 1) return lower
  let local = lower.slice(0, at)
  const domain = lower.slice(at + 1)
  if (!GMAIL_DOMAINS.has(domain)) return lower
  local = local.split('+')[0].replace(/\./g, '')
  return `${local}@gmail.com`
}

export function isTrialEligible(user) {
  if (!user) return false
  if (user.isLegacy || user.isFounder) return false
  if (user.tier === 'paid') return false
  if ((user.credits || 0) !== 0) return false
  if (user.trialGranted) return false
  return user.isPendingPayment === true
}

export function applyTrialExpiry(user, now = new Date()) {
  if (!user || user.plan !== 'trial' || !user.trialExpiresAt) return user
  if (new Date(user.trialExpiresAt) > now) return user
  return { ...user, credits: 0, trialExpired: true }
}

export function trialBlocksFeature(user) {
  return !!user && user.plan === 'trial'
}

export function clearTrialOnPurchase(user) {
  const { trialExpiresAt, trialExpired, ...rest } = user
  return rest
}
