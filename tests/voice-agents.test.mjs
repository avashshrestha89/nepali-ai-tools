// Run: node tests/voice-agents.test.mjs
import assert from 'assert'
import { readFileSync } from 'fs'
const src = readFileSync(new URL('../lib/voiceAgents.js', import.meta.url), 'utf8')
const m = await import('data:text/javascript;base64,' + Buffer.from(src).toString('base64'))

assert.ok(m.getVoiceAgent('travel').agentId)
for (const bad of ['nope', '__proto__', 'constructor', undefined, {}, ['travel']]) assert.strictEqual(m.getVoiceAgent(bad), null)
assert.ok(!JSON.stringify(m.publicVoiceAgents()).includes('agent_'))
assert.strictEqual(m.escapeHtml('<a href="x">&\'</a>'), '&lt;a href=&quot;x&quot;&gt;&amp;&#39;&lt;/a&gt;')
assert.ok(m.cleanLead({}).error)
assert.ok(m.cleanLead({ name: 'A', business: 'B', phone: '12' }).error)
assert.strictEqual(m.cleanLead({ name: ' A ', business: 'B', phone: '9851000000' }).lead.name, 'A')
assert.ok(m.cleanLead({ name: { $: 1 }, business: 'B', phone: '9851000000' }).error)
console.log('voice-agents.test.mjs passed')
