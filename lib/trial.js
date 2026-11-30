// Free trial rules. Pure functions only here; the Redis-backed grant is added below.
// Spec: docs/superpowers/specs/2026-11-30-free-trial-design.md

export const TRIAL_CREDITS = 500
export const TRIAL_DAYS = 7
export const TRIAL_IP_DAILY_MAX = 5
export const TRIAL_DAILY_MAX = 50

export const TRIAL_FEATURE_BLOCKED_MESSAGE = 'Free trial covers voiceover only. Buy a pack to use this.'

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

// A purchase ends the trial: expiry fields go, and plan 'trial' becomes 'starter' (the lowest
// paid plan, which is how Auto tag already treats an unknown plan). A higher plan is kept.
export function clearTrialOnPurchase(user) {
  const { trialExpiresAt, trialExpired, ...rest } = user
  if (rest.plan === 'trial') rest.plan = 'starter'
  return rest
}

const GUARD_TTL_SECONDS = 2 * 24 * 60 * 60

// Grants the trial when the user is eligible and all three guards pass.
// Redis only needs get/set(nx)/incr/decr/expire/del, so tests use an in-memory fake.
// Fails closed: any Redis error, or a missing IP, means no trial.
export async function maybeGrantTrial(redis, email, user, ip, now = new Date()) {
  const refuse = (unavailable = null) => ({ user, granted: false, unavailable })
  if (!isTrialEligible(user)) return refuse()
  if (!ip) return refuse()

  const day = now.toISOString().slice(0, 10)
  const emailKey = `trial:email:${canonicalEmail(email)}`
  const ipKey = `trial:ip:${ip}:${day}`
  const dayKey = `trial:day:${day}`
  const held = { email: false, ip: false, day: false }

  const release = async () => {
    const undo = [
      held.day && (() => redis.decr(dayKey)),
      held.ip && (() => redis.decr(ipKey)),
      held.email && (() => redis.del(emailKey)),
    ].filter(Boolean)
    for (const fn of undo) { try { await fn() } catch { /* best effort */ } }
  }

  try {
    held.email = (await redis.set(emailKey, now.toISOString(), { nx: true })) === 'OK'
    if (!held.email) return refuse('already_used')

    const ipCount = await redis.incr(ipKey)
    held.ip = true
    if (ipCount === 1) await redis.expire(ipKey, GUARD_TTL_SECONDS)
    if (ipCount > TRIAL_IP_DAILY_MAX) { await release(); return refuse('ip_cap') }

    const dayCount = await redis.incr(dayKey)
    held.day = true
    if (dayCount === 1) await redis.expire(dayKey, GUARD_TTL_SECONDS)
    if (dayCount > TRIAL_DAILY_MAX) { await release(); return refuse('daily_cap') }
  } catch (err) {
    await release()
    return refuse()
  }

  const expires = new Date(now.getTime() + TRIAL_DAYS * 24 * 60 * 60 * 1000)
  return {
    granted: true,
    unavailable: null,
    user: {
      ...user,
      credits: TRIAL_CREDITS,
      isPendingPayment: false,
      plan: 'trial',
      trialGranted: true,
      trialGrantedAt: now.toISOString(),
      trialExpiresAt: expires.toISOString(),
    },
  }
}

// Called when a verified session loads the user. Applies expiry, then tries a grant,
// and saves the user record once if either changed it. If saving a fresh grant fails,
// the trial is refused and the email guard is freed so the person can try again later.
export async function resolveTrialState(redis, email, user, ip, now = new Date()) {
  let current = applyTrialExpiry(user, now)
  const grant = await maybeGrantTrial(redis, email, current, ip, now)
  current = grant.user

  if (current !== user) {
    try {
      await redis.set(`user:${email}`, JSON.stringify(current))
    } catch (err) {
      if (grant.granted) {
        try { await redis.del(`trial:email:${canonicalEmail(email)}`) } catch { /* best effort */ }
        return { user, granted: false, unavailable: null }
      }
      // expiry could not be saved; it is re-applied on the next read, so keep going
    }
  }
  return { user: current, granted: grant.granted, unavailable: grant.unavailable }
}

// Handlers that spend credits call this and refuse when true. They do not rewrite the
// record; the next session read persists the zeroing through resolveTrialState.
export function isTrialExpired(user, now = new Date()) {
  if (!user || user.plan !== 'trial') return false
  if (user.trialExpired) return true
  return !!user.trialExpiresAt && new Date(user.trialExpiresAt) <= now
}

// Columns for the admin CSV export. Expiry is a plain day (no time), blank when none.
export function trialExportFields(user) {
  const exp = user && user.trialExpiresAt ? String(user.trialExpiresAt).slice(0, 10) : ''
  return { trial_granted: user && user.trialGranted ? 'yes' : 'no', trial_expires: exp }
}
