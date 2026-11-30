// Run: node --test tests/trial.test.mjs
import test from 'node:test'
import assert from 'node:assert/strict'
import {
  TRIAL_CREDITS, TRIAL_DAYS, TRIAL_IP_DAILY_MAX, TRIAL_DAILY_MAX,
  canonicalEmail, isTrialEligible, applyTrialExpiry, trialBlocksFeature, clearTrialOnPurchase,
  maybeGrantTrial, resolveTrialState, isTrialExpired, TRIAL_FEATURE_BLOCKED_MESSAGE, trialExportFields,
} from '../lib/trial.js'
import { canUseVoiceChanger } from '../lib/voiceChanger.js'
import { createFakeRedis, createBrokenRedis } from './helpers/fakeRedis.mjs'

const fresh = () => ({ email: 'a@x.com', credits: 0, isPendingPayment: true, tier: 'free' })

test('constants match the spec', () => {
  assert.equal(TRIAL_CREDITS, 500)
  assert.equal(TRIAL_DAYS, 7)
  assert.equal(TRIAL_IP_DAILY_MAX, 5)
  assert.equal(TRIAL_DAILY_MAX, 50)
})

test('canonicalEmail strips gmail dots, plus tags, case and googlemail', () => {
  assert.equal(canonicalEmail('John.Doe+x@Gmail.com'), 'johndoe@gmail.com')
  assert.equal(canonicalEmail('johndoe@googlemail.com'), 'johndoe@gmail.com')
})

test('canonicalEmail leaves other domains alone apart from lowercase', () => {
  assert.equal(canonicalEmail('a.b@yahoo.com'), 'a.b@yahoo.com')
  assert.equal(canonicalEmail('A.B+t@Yahoo.com'), 'a.b+t@yahoo.com')
})

test('isTrialEligible is true for a fresh pending user', () => {
  assert.equal(isTrialEligible(fresh()), true)
})

for (const [name, patch] of [
  ['legacy', { isLegacy: true }],
  ['founder', { isFounder: true }],
  ['paid tier', { tier: 'paid' }],
  ['has credits', { credits: 5 }],
  ['already granted', { trialGranted: true }],
  ['not pending', { isPendingPayment: false }],
]) {
  test(`isTrialEligible is false for ${name}`, () => {
    assert.equal(isTrialEligible({ ...fresh(), ...patch }), false)
  })
}

test('applyTrialExpiry zeroes an expired trial user without mutating the input', () => {
  const u = { plan: 'trial', credits: 120, trialExpiresAt: '2026-11-01T00:00:00Z' }
  const out = applyTrialExpiry(u, new Date('2026-11-30T00:00:00Z'))
  assert.equal(out.credits, 0)
  assert.equal(out.trialExpired, true)
  assert.equal(u.credits, 120)
})

test('applyTrialExpiry keeps a live trial', () => {
  const u = { plan: 'trial', credits: 120, trialExpiresAt: '2026-12-05T00:00:00Z' }
  const out = applyTrialExpiry(u, new Date('2026-11-30T00:00:00Z'))
  assert.equal(out.credits, 120)
  assert.notEqual(out.trialExpired, true)
})

test('applyTrialExpiry never touches a non-trial user with an old trialExpiresAt', () => {
  const u = { plan: 'starter', credits: 8000, trialExpiresAt: '2026-11-01T00:00:00Z' }
  const out = applyTrialExpiry(u, new Date('2026-11-30T00:00:00Z'))
  assert.equal(out.credits, 8000)
  assert.notEqual(out.trialExpired, true)
})

test('trialBlocksFeature is true only for plan trial', () => {
  assert.equal(trialBlocksFeature({ plan: 'trial' }), true)
  assert.equal(trialBlocksFeature({ plan: 'starter' }), false)
  assert.equal(trialBlocksFeature({}), false)
})

test('clearTrialOnPurchase removes expiry fields and keeps credits', () => {
  const out = clearTrialOnPurchase({ plan: 'trial', credits: 90, trialExpiresAt: 'x', trialExpired: true })
  assert.equal('trialExpiresAt' in out, false)
  assert.equal('trialExpired' in out, false)
  assert.equal(out.credits, 90)
})

// ── maybeGrantTrial ─────────────────────────────────────────────────────────
const NOW = new Date('2026-11-30T10:00:00Z')
const DAY = '2026-11-30'
const mk = (email) => ({ email, credits: 0, isPendingPayment: true, tier: 'free' })

test('maybeGrantTrial grants 500 credits, plan trial, 7 day expiry', async () => {
  const r = createFakeRedis()
  const out = await maybeGrantTrial(r, 'a@x.com', mk('a@x.com'), '1.1.1.1', NOW)
  assert.equal(out.granted, true)
  assert.equal(out.unavailable, null)
  assert.equal(out.user.credits, 500)
  assert.equal(out.user.isPendingPayment, false)
  assert.equal(out.user.plan, 'trial')
  assert.equal(out.user.trialGranted, true)
  assert.equal(out.user.trialExpiresAt, '2026-12-07T10:00:00.000Z')
})

test('maybeGrantTrial blocks a second grant for the same canonical email', async () => {
  const r = createFakeRedis()
  await maybeGrantTrial(r, 'john.doe@gmail.com', mk('john.doe@gmail.com'), '1.1.1.1', NOW)
  const again = await maybeGrantTrial(r, 'johndoe+2@googlemail.com', mk('johndoe+2@googlemail.com'), '2.2.2.2', NOW)
  assert.equal(again.granted, false)
  assert.equal(again.unavailable, 'already_used')
  assert.equal(again.user.credits, 0)
})

test('two simultaneous calls for one email grant exactly once', async () => {
  const r = createFakeRedis()
  const results = await Promise.all([
    maybeGrantTrial(r, 'a@x.com', mk('a@x.com'), '1.1.1.1', NOW),
    maybeGrantTrial(r, 'a@x.com', mk('a@x.com'), '1.1.1.1', NOW),
  ])
  assert.equal(results.filter(x => x.granted).length, 1)
})

test('sixth grant from one IP is refused with ip_cap and frees the email guard', async () => {
  const r = createFakeRedis()
  for (let i = 1; i <= 5; i++) {
    const g = await maybeGrantTrial(r, `u${i}@x.com`, mk(`u${i}@x.com`), '9.9.9.9', NOW)
    assert.equal(g.granted, true)
  }
  const sixth = await maybeGrantTrial(r, 'u6@x.com', mk('u6@x.com'), '9.9.9.9', NOW)
  assert.equal(sixth.granted, false)
  assert.equal(sixth.unavailable, 'ip_cap')
  assert.equal(await r.get('trial:email:u6@x.com'), null)
  assert.equal(await r.get(`trial:ip:9.9.9.9:${DAY}`), 5)
})

test('51st grant of the day is refused with daily_cap and releases email and IP guards', async () => {
  const r = createFakeRedis()
  await r.set(`trial:day:${DAY}`, 50)
  const out = await maybeGrantTrial(r, 'late@x.com', mk('late@x.com'), '3.3.3.3', NOW)
  assert.equal(out.granted, false)
  assert.equal(out.unavailable, 'daily_cap')
  assert.equal(await r.get('trial:email:late@x.com'), null)
  assert.equal(await r.get(`trial:ip:3.3.3.3:${DAY}`), 0)
  assert.equal(await r.get(`trial:day:${DAY}`), 50)
})

test('ineligible users are returned unchanged and use no guards', async () => {
  const r = createFakeRedis()
  const paid = { email: 'p@x.com', credits: 0, isPendingPayment: true, tier: 'paid' }
  const out = await maybeGrantTrial(r, 'p@x.com', paid, '1.1.1.1', NOW)
  assert.equal(out.granted, false)
  assert.equal(out.unavailable, null)
  assert.equal(out.user, paid)
  assert.equal(r.store.size, 0)
})

test('a missing IP does not throw and grants nothing', async () => {
  for (const ip of ['', undefined]) {
    const r = createFakeRedis()
    const out = await maybeGrantTrial(r, 'a@x.com', mk('a@x.com'), ip, NOW)
    assert.equal(out.granted, false)
    assert.equal(r.store.size, 0)
  }
})

test('a Redis failure does not throw and grants nothing', async () => {
  const out = await maybeGrantTrial(createBrokenRedis(), 'a@x.com', mk('a@x.com'), '1.1.1.1', NOW)
  assert.equal(out.granted, false)
  assert.equal(out.user.credits, 0)
})

// ── resolveTrialState ───────────────────────────────────────────────────────
const stored = async (r, email) => JSON.parse(await r.get(`user:${email}`))
const seed = async (r, user) => { await r.set(`user:${user.email}`, JSON.stringify(user)); r.userWrites = 0; return user }
const expiredTrialUser = () => ({ email: 'e@x.com', plan: 'trial', credits: 80, isPendingPayment: false, tier: 'free',
  trialGranted: true, trialExpiresAt: '2026-11-20T00:00:00.000Z' })
const paidRecord = (email) => ({ email, plan: 'starter', credits: 8000, isPendingPayment: false, tier: 'paid' })

test('resolveTrialState grants and persists the user record', async () => {
  const r = createFakeRedis()
  const u = await seed(r, mk('a@x.com'))
  const out = await resolveTrialState(r, 'a@x.com', u, '1.1.1.1', NOW)
  assert.equal(out.granted, true)
  assert.equal(out.user.plan, 'trial')
  assert.equal((await stored(r, 'a@x.com')).credits, 500)
})

test('resolveTrialState zeroes an expired trial, persists it, and never grants a second trial', async () => {
  const r = createFakeRedis()
  const u = await seed(r, expiredTrialUser())
  const out = await resolveTrialState(r, 'e@x.com', u, '1.1.1.1', NOW)
  assert.equal(out.granted, false)
  assert.equal(out.user.credits, 0)
  assert.equal(out.user.trialExpired, true)
  const saved = await stored(r, 'e@x.com')
  assert.equal(saved.credits, 0)
  assert.equal(saved.trialExpired, true)
  const again = await resolveTrialState(r, 'e@x.com', saved, '1.1.1.1', NOW)
  assert.equal(again.granted, false)
  assert.equal(again.user.credits, 0)
})

test('resolveTrialState makes no writes for an already-expired trial user on repeated reads', async () => {
  const r = createFakeRedis()
  const u = await seed(r, { ...expiredTrialUser(), credits: 0, trialExpired: true })
  for (let i = 0; i < 3; i++) await resolveTrialState(r, 'e@x.com', u, '1.1.1.1', NOW)
  assert.equal(r.userWrites, 0)
})

test('resolveTrialState does not write a paid user at all', async () => {
  const r = createFakeRedis()
  const paid = await seed(r, paidRecord('p@x.com'))
  const out = await resolveTrialState(r, 'p@x.com', paid, '1.1.1.1', NOW)
  assert.equal(out.user, paid)
  assert.equal(r.userWrites, 0)
})

test('an expiry never overwrites a purchase made after the user was read', async () => {
  const r = createFakeRedis()
  const staleRead = expiredTrialUser()                       // what session.js read
  await seed(r, { ...paidRecord('e@x.com'), trialGranted: true }) // admin add-balance landed since
  const out = await resolveTrialState(r, 'e@x.com', staleRead, '1.1.1.1', NOW)
  assert.equal((await stored(r, 'e@x.com')).credits, 8000)
  assert.equal(out.user.credits, 8000)
  assert.equal(out.user.plan, 'starter')
  assert.equal(r.userWrites, 0)
})

test('a grant never overwrites a purchase made after the user was read, and frees every guard', async () => {
  const r = createFakeRedis()
  const staleRead = mk('a@x.com')                            // pending when session.js read it
  await seed(r, paidRecord('a@x.com'))                       // then add-balance activated it
  const out = await resolveTrialState(r, 'a@x.com', staleRead, '1.1.1.1', NOW)
  assert.equal(out.granted, false)
  assert.equal(out.user.credits, 8000)
  assert.equal((await stored(r, 'a@x.com')).credits, 8000)
  assert.equal(await r.get('trial:email:a@x.com'), null)
  assert.equal(await r.get(`trial:ip:1.1.1.1:${DAY}`), 0)
  assert.equal(await r.get(`trial:day:${DAY}`), 0)
})

test('resolveTrialState refuses the trial and frees every guard when the atomic save fails', async () => {
  const r = createFakeRedis()
  const u = await seed(r, mk('a@x.com'))
  r.eval = async () => { throw new Error('write failed') }
  const out = await resolveTrialState(r, 'a@x.com', u, '1.1.1.1', NOW)
  assert.equal(out.granted, false)
  assert.equal(out.user.credits, 0)
  assert.equal(await r.get('trial:email:a@x.com'), null)
  assert.equal(await r.get(`trial:ip:1.1.1.1:${DAY}`), 0)
  assert.equal(await r.get(`trial:day:${DAY}`), 0)
})

test('applyTrialExpiry returns the same object when the trial is already expired with 0 credits', () => {
  const u = { plan: 'trial', credits: 0, trialExpired: true, trialExpiresAt: '2026-11-01T00:00:00Z' }
  assert.equal(applyTrialExpiry(u, new Date('2026-11-30T00:00:00Z')), u)
})

// ── isTrialExpired (used by handlers that deduct credits) ───────────────────
test('isTrialExpired is true for a trial past its date, or already flagged', () => {
  assert.equal(isTrialExpired({ plan: 'trial', trialExpiresAt: '2026-11-01T00:00:00Z' }, NOW), true)
  assert.equal(isTrialExpired({ plan: 'trial', trialExpired: true }, NOW), true)
})

test('isTrialExpired is false for a live trial and for any non-trial plan', () => {
  assert.equal(isTrialExpired({ plan: 'trial', trialExpiresAt: '2026-12-05T00:00:00Z' }, NOW), false)
  assert.equal(isTrialExpired({ plan: 'starter', trialExpiresAt: '2026-11-01T00:00:00Z', trialExpired: true }, NOW), false)
  assert.equal(isTrialExpired({}, NOW), false)
})

// ── purchase handling (Review Focus 2) ──────────────────────────────────────
test('clearTrialOnPurchase moves plan trial to starter so any purchase leaves the trial', () => {
  const out = clearTrialOnPurchase({ plan: 'trial', credits: 90 + 35000, trialExpiresAt: 'x' })
  assert.equal(out.plan, 'starter')
})

test('clearTrialOnPurchase keeps a higher plan and a missing plan as they are', () => {
  assert.equal(clearTrialOnPurchase({ plan: 'creator', credits: 1 }).plan, 'creator')
  assert.equal('plan' in clearTrialOnPurchase({ credits: 1 }), false)
})

test('after a purchase the old trial expiry can never zero the credits', () => {
  const bought = clearTrialOnPurchase({ plan: 'trial', credits: 8090, trialExpiresAt: '2026-11-01T00:00:00Z' })
  const later = applyTrialExpiry(bought, new Date('2026-12-30T00:00:00Z'))
  assert.equal(later.credits, 8090)
  assert.equal(trialBlocksFeature(bought), false)
  assert.equal(isTrialExpired(bought, new Date('2026-12-30T00:00:00Z')), false)
})

// ── feature restrictions ────────────────────────────────────────────────────
test('trial users cannot use the Voice Changer, paid creator and founders still can', () => {
  assert.equal(canUseVoiceChanger({ plan: 'trial', isPendingPayment: false }), false)
  assert.equal(canUseVoiceChanger({ plan: 'creator', isPendingPayment: false }), true)
  assert.equal(canUseVoiceChanger({ plan: 'founders', isPendingPayment: false }), true)
})

test('the blocked-feature message is plain copy without an em dash', () => {
  assert.match(TRIAL_FEATURE_BLOCKED_MESSAGE, /trial/i)
  assert.equal(TRIAL_FEATURE_BLOCKED_MESSAGE.includes('\u2014'), false)
})

// ── admin export columns ────────────────────────────────────────────────────
test('trialExportFields reports a granted trial with its expiry day', () => {
  assert.deepEqual(
    trialExportFields({ trialGranted: true, trialExpiresAt: '2026-12-07T10:00:00.000Z' }),
    { trial_granted: 'yes', trial_expires: '2026-12-07' },
  )
})

test('trialExportFields is no and empty for a user who never had a trial or after purchase cleared expiry', () => {
  assert.deepEqual(trialExportFields({}), { trial_granted: 'no', trial_expires: '' })
  assert.deepEqual(trialExportFields({ trialGranted: true }), { trial_granted: 'yes', trial_expires: '' })
})
