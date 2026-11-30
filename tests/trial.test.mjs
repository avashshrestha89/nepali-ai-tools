// Run: node --test tests/trial.test.mjs
import test from 'node:test'
import assert from 'node:assert/strict'
import {
  TRIAL_CREDITS, TRIAL_DAYS, TRIAL_IP_DAILY_MAX, TRIAL_DAILY_MAX,
  canonicalEmail, isTrialEligible, applyTrialExpiry, trialBlocksFeature, clearTrialOnPurchase,
} from '../lib/trial.js'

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
