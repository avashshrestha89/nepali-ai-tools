// Run: node tests/freeze.test.js
import assert from 'assert'
import { isFrozen, setFrozen, FROZEN_MESSAGE } from '../lib/freeze.js'

// isFrozen: only an explicit true freezes
assert.strictEqual(isFrozen({ frozen: true }), true)
assert.strictEqual(isFrozen({ frozen: false }), false)
assert.strictEqual(isFrozen({}), false)
assert.strictEqual(isFrozen(null), false)
assert.strictEqual(isFrozen({ frozen: 'true' }), false)

// setFrozen(true): credits, plan and everything else stay exactly as they were
const before = { email: 'a@b.com', credits: 12345, plan: 'creator', tier: 'paid', isFounder: false }
const copy = JSON.parse(JSON.stringify(before))
const f = setFrozen(before, true, new Date('2026-12-22T00:00:00Z'))
assert.strictEqual(f.frozen, true)
assert.strictEqual(f.frozenAt, '2026-12-22T00:00:00.000Z')
assert.strictEqual(f.credits, 12345)
assert.strictEqual(f.plan, 'creator')
assert.strictEqual(f.tier, 'paid')
assert.deepStrictEqual(before, copy)              // input not mutated

// setFrozen(false): lifts the freeze, credits untouched, no leftover fields
const u = setFrozen(f, false)
assert.strictEqual(isFrozen(u), false)
assert.strictEqual('frozenAt' in u, false)
assert.strictEqual(u.credits, 12345)

// freezing twice keeps the first timestamp
const again = setFrozen(f, true, new Date('2027-01-01T00:00:00Z'))
assert.strictEqual(again.frozenAt, '2026-12-22T00:00:00.000Z')

// zero credits is fine
assert.strictEqual(setFrozen({ credits: 0 }, true).credits, 0)

assert.ok(/on hold/i.test(FROZEN_MESSAGE) && /WhatsApp/.test(FROZEN_MESSAGE))
console.log('freeze.test.js passed')
