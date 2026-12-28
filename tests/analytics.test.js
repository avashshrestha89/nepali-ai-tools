// Run: node tests/analytics.test.js
import assert from 'assert'
import {
  classifyScript, romanTextEvent, lengthBucket, creditsBucket, countBucket, durationBucket,
  failureReason, createOnceGuard, createGenerationTracker,
} from '../lib/analytics.js'

let n = 0
const ok = (name, fn) => { fn(); n++; console.log('  ✓', name) }

ok('Devanagari script is devanagari, no roman reason', () => {
  const c = classifyScript('नमस्ते! आज म तपाईंलाई Swor AI बारे बताउँछु।')
  // "Swor AI" makes it mixed, but Devanagari dominates, so no roman reason
  assert.strictEqual(c.script_type, 'mixed')
  assert.strictEqual(c.roman_reason, null)
  assert.strictEqual(c.warning_shown, false)
})

ok('Pure Roman Nepali: no_devanagari, warning shown like the page does', () => {
  const c = classifyScript('Namaste! Aaja ma tapailai Swor AI bare bataunchhu.')
  assert.strictEqual(c.script_type, 'roman')
  assert.strictEqual(c.roman_reason, 'no_devanagari')
  assert.strictEqual(c.warning_shown, true)
})

ok('Roman with digits: detected, but the current page warning does NOT show', () => {
  const c = classifyScript('Namaste 2 jana sathi haru')
  assert.strictEqual(c.roman_reason, 'no_devanagari')
  assert.strictEqual(c.warning_shown, false)
})

ok('Mostly Latin with a little Devanagari: mostly_latin', () => {
  const c = classifyScript('Hello everyone, aaja hami naya video lyayeka chhau नमस्ते')
  assert.strictEqual(c.script_type, 'mixed')
  assert.strictEqual(c.roman_reason, 'mostly_latin')
})

ok('Emotion tags are ignored when classifying', () => {
  const c = classifyScript('[excited] [whispers] नमस्ते साथीहरू')
  assert.strictEqual(c.script_type, 'devanagari')
  assert.strictEqual(c.roman_reason, null)
})

ok('Empty text', () => {
  assert.strictEqual(classifyScript('   ').script_type, 'empty')
  assert.strictEqual(classifyScript(undefined).script_type, 'empty')
})

ok('romanTextEvent sends no script text, only enums and a bucket', () => {
  const secret = 'Mero phone number 9800000000 ho ra mero naam Ram ho'
  const ev = romanTextEvent(secret, 'voiceover')
  assert.deepStrictEqual(Object.keys(ev).sort(), ['length_bucket', 'reason', 'surface', 'warning_shown'])
  const serialized = JSON.stringify(ev)
  for (const word of ['phone', '9800000000', 'Ram', 'naam']) assert.ok(!serialized.includes(word), `leaked ${word}`)
  assert.strictEqual(romanTextEvent('नमस्ते', 'voiceover'), null)
})

ok('Buckets', () => {
  assert.strictEqual(lengthBucket(0), '0')
  assert.strictEqual(lengthBucket(50), '1-50')
  assert.strictEqual(lengthBucket(300), '201-500')
  assert.strictEqual(lengthBucket(5000), '1001+')
  assert.strictEqual(creditsBucket(0), '0')
  assert.strictEqual(creditsBucket(500), '300-2499')
  assert.strictEqual(creditsBucket(20000), '10000+')
  assert.strictEqual(countBucket(0), '0')
  assert.strictEqual(countBucket(1), '1')
  assert.strictEqual(countBucket(5), '5+')
  assert.strictEqual(durationBucket(8000), '5-15s')
})

ok('failureReason maps statuses to fixed codes', () => {
  assert.strictEqual(failureReason(403, 'Not enough credits'), 'insufficient_credits')
  assert.strictEqual(failureReason(403, 'Your account is on hold'), 'account_on_hold')
  assert.strictEqual(failureReason(429, 'Too many'), 'rate_limited')
  assert.strictEqual(failureReason(503, 'x'), 'server_error')
  assert.strictEqual(failureReason(0, 'Failed to fetch'), 'network')
})

ok('Once guard dedupes by key', () => {
  const once = createOnceGuard()
  assert.strictEqual(once('roman:no_devanagari'), true)
  assert.strictEqual(once('roman:no_devanagari'), false)
  assert.strictEqual(once('roman:mostly_latin'), true)
})

ok('Generation tracker: each event once per id; end needs a start', () => {
  const sent = []
  const g = createGenerationTracker((name, p) => sent.push([name, p.generation_id]))
  assert.strictEqual(g.complete('a', {}), false)          // completed without start: ignored
  assert.strictEqual(g.start('a', { surface: 'voiceover' }), true)
  assert.strictEqual(g.start('a', { surface: 'voiceover' }), false) // double click: ignored
  assert.strictEqual(g.complete('a', {}), true)
  assert.strictEqual(g.complete('a', {}), false)          // repeat: ignored
  assert.strictEqual(g.fail('a', {}), false)              // already ended: ignored
  g.start('b', {}); g.fail('b', { reason: 'network' })
  g.start('c', {})                                         // started, never ended = abandoned
  assert.deepStrictEqual(sent, [
    ['generation_started', 'a'], ['generation_completed', 'a'],
    ['generation_started', 'b'], ['generation_failed', 'b'],
    ['generation_started', 'c'],
  ])
})

console.log(`\nanalytics: ${n} passed`)
