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
  if (user.trialExpired && (user.credits || 0) === 0) return user   // nothing left to change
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

// Atomic, conditional update of the stored user record. It re-reads the CURRENT record and only
// applies `patch` if the situation the caller decided on still holds, so a stale copy read earlier
// can never overwrite a purchase or an admin change made in between. Returns 1 if applied, 0 if not.
//   mode 'grant':  record must still be pending, 0 credits, no trial yet, not legacy/founder/paid
//   mode 'expire': record must still be on plan 'trial'
export const LUA_PATCH_USER = `
local raw = redis.call('GET', KEYS[1])
if not raw then return 0 end
local user = cjson.decode(raw)
local mode = ARGV[1]
local patch = cjson.decode(ARGV[2])
local function truthy(v) return v ~= nil and v ~= cjson.null and v ~= false end
if mode == 'grant' then
  if user.isPendingPayment ~= true then return 0 end
  if (tonumber(user.credits) or 0) ~= 0 then return 0 end
  if truthy(user.trialGranted) or truthy(user.isLegacy) or truthy(user.isFounder) then return 0 end
  if user.tier == 'paid' then return 0 end
elseif mode == 'expire' then
  if user.plan ~= 'trial' then return 0 end
else
  return redis.error_reply('BAD_MODE')
end
for k, v in pairs(patch) do user[k] = v end
redis.call('SET', KEYS[1], cjson.encode(user))
return 1
`

export async function patchUser(redis, email, mode, patch) {
  const result = await redis.eval(LUA_PATCH_USER, [`user:${email}`], [mode, JSON.stringify(patch)])
  return Number(result) === 1
}

// Gives back all three guards after a grant that did not stick (best effort).
export async function releaseTrialGuards(redis, email, ip, now = new Date()) {
  const day = now.toISOString().slice(0, 10)
  const undo = [
    () => redis.del(`trial:email:${canonicalEmail(email)}`),
    () => redis.decr(`trial:ip:${ip}:${day}`),
    () => redis.decr(`trial:day:${day}`),
  ]
  for (const fn of undo) { try { await fn() } catch { /* best effort */ } }
}

// Called when a verified session loads the user. Writes only through patchUser, so it can never
// overwrite a newer record, and it writes nothing when there is nothing to change.
export async function resolveTrialState(redis, email, user, ip, now = new Date()) {
  const reread = async () => {
    try {
      const raw = await redis.get(`user:${email}`)
      if (!raw) return user
      return typeof raw === 'string' ? JSON.parse(raw) : raw
    } catch { return user }
  }

  const expired = applyTrialExpiry(user, now)
  if (expired !== user) {
    try {
      const applied = await patchUser(redis, email, 'expire', { credits: 0, trialExpired: true })
      // not applied means the record changed under us (for example a purchase): trust the record
      return { user: applied ? expired : await reread(), granted: false, unavailable: null }
    } catch {
      // could not save; handlers refuse expired trials anyway and the next read retries
      return { user: expired, granted: false, unavailable: null }
    }
  }

  const grant = await maybeGrantTrial(redis, email, user, ip, now)
  if (!grant.granted) return { user, granted: false, unavailable: grant.unavailable }

  const g = grant.user
  let applied = false
  try {
    applied = await patchUser(redis, email, 'grant', {
      credits: g.credits, isPendingPayment: g.isPendingPayment, plan: g.plan,
      trialGranted: g.trialGranted, trialGrantedAt: g.trialGrantedAt, trialExpiresAt: g.trialExpiresAt,
    })
  } catch { applied = false }

  if (!applied) {
    await releaseTrialGuards(redis, email, ip, now)
    return { user: await reread(), granted: false, unavailable: null }
  }
  return { user: g, granted: true, unavailable: null }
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
