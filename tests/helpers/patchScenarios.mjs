// Scenarios for the atomic "patch user" script. Run against the JS emulation (fake redis)
// AND the real Lua on a real redis-server, so the two cannot drift apart.
const pending = { email: 'a@x.com', isPendingPayment: true, credits: 0, tier: 'free', profile: { tags: ['x', 'y'], n: 2 } }
const grantPatch = { credits: 500, isPendingPayment: false, plan: 'trial', trialGranted: true, trialExpiresAt: '2026-12-07T10:00:00.000Z' }
const trialUser = { email: 'a@x.com', plan: 'trial', credits: 80, isPendingPayment: false, trialGranted: true, trialExpiresAt: '2026-11-20T00:00:00.000Z', profile: { tags: ['x', 'y'], n: 2 } }
const expirePatch = { credits: 0, trialExpired: true }
const same = (o) => o
const merged = (o, p) => ({ ...o, ...p })

export const scenarios = [
  { name: 'grant applies to an eligible pending user and keeps other fields', stored: pending, mode: 'grant', patch: grantPatch, applied: true, expected: merged(pending, grantPatch) },
  { name: 'grant treats a stored null trialGranted as not granted', stored: { ...pending, trialGranted: null }, mode: 'grant', patch: grantPatch, applied: true, expected: merged({ ...pending, trialGranted: null }, grantPatch) },
  { name: 'grant is refused when the user has since paid', stored: { ...pending, tier: 'paid', plan: 'starter', credits: 8000, isPendingPayment: false }, mode: 'grant', patch: grantPatch, applied: false, expected: same({ ...pending, tier: 'paid', plan: 'starter', credits: 8000, isPendingPayment: false }) },
  { name: 'grant is refused when credits were added', stored: { ...pending, credits: 5 }, mode: 'grant', patch: grantPatch, applied: false, expected: same({ ...pending, credits: 5 }) },
  { name: 'grant is refused when a trial was already granted', stored: { ...pending, trialGranted: true }, mode: 'grant', patch: grantPatch, applied: false, expected: same({ ...pending, trialGranted: true }) },
  { name: 'grant is refused for legacy and founder users', stored: { ...pending, isLegacy: true }, mode: 'grant', patch: grantPatch, applied: false, expected: same({ ...pending, isLegacy: true }) },
  { name: 'grant is refused when the user is no longer pending', stored: { ...pending, isPendingPayment: false }, mode: 'grant', patch: grantPatch, applied: false, expected: same({ ...pending, isPendingPayment: false }) },
  { name: 'grant is refused when the record is missing', stored: null, mode: 'grant', patch: grantPatch, applied: false, expected: null },
  { name: 'expire applies to a trial user and keeps other fields', stored: trialUser, mode: 'expire', patch: expirePatch, applied: true, expected: merged(trialUser, expirePatch) },
  { name: 'expire is refused when the user has since bought a plan', stored: { ...trialUser, plan: 'starter', credits: 8080, tier: 'paid' }, mode: 'expire', patch: expirePatch, applied: false, expected: same({ ...trialUser, plan: 'starter', credits: 8080, tier: 'paid' }) },
]

// JS emulation of the Lua rules, used by the fake redis in unit tests.
export function emulatePatchUser(storedJson, mode, patch) {
  if (storedJson == null) return { applied: false, stored: storedJson }
  const user = JSON.parse(storedJson)
  const truthy = (v) => v !== undefined && v !== null && v !== false
  if (mode === 'grant') {
    if (user.isPendingPayment !== true) return { applied: false, stored: storedJson }
    if ((Number(user.credits) || 0) !== 0) return { applied: false, stored: storedJson }
    if (truthy(user.trialGranted) || truthy(user.isLegacy) || truthy(user.isFounder)) return { applied: false, stored: storedJson }
    if (user.tier === 'paid') return { applied: false, stored: storedJson }
  } else if (mode === 'expire') {
    if (user.plan !== 'trial') return { applied: false, stored: storedJson }
  } else {
    throw new Error('BAD_MODE')
  }
  return { applied: true, stored: JSON.stringify({ ...user, ...patch }) }
}
