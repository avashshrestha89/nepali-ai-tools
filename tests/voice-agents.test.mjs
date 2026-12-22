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
for (const a of m.publicVoiceAgents()) {
  assert.ok(a.plans.length && a.plans.every(p => m.PLANS.includes(p)))
  for (const l of ['ne', 'en']) assert.ok(a[l].title && a[l].desc && a[l].tryAsking.length === 3)
}
assert.deepStrictEqual(m.getVoiceAgent('pets').plans, ['premium'])
assert.strictEqual(m.cleanLead({}).code, 'missing')
console.log('voice-agents.test.mjs passed')

// Gemini Live helpers
const load = async f => import('data:text/javascript;base64,' + Buffer.from(readFileSync(new URL(f, import.meta.url), 'utf8')).toString('base64'))
const g = await load('../lib/geminiLiveClient.js')
assert.deepStrictEqual([...g.pcmToFloat(Buffer.from([0, 0, 0, 128, 0, 64]).toString('base64'))], [0, -1, 0.5])
const cost = g.usageCost({ promptTokensDetails: [{ modality: 'AUDIO', tokenCount: 1e6 }, { modality: 'TEXT', tokenCount: 1e6 }], responseTokensDetails: [{ modality: 'AUDIO', tokenCount: 1e6 }] })
assert.ok(Math.abs(cost - 15.75) < 1e-9)
const ga = await load('../lib/geminiLiveAgent.js')
const t = ga.tokenRequest({ model: 'evil', voice: 'a b<' }, 0)
assert.strictEqual(t.bidiGenerateContentSetup.model, 'models/gemini-live-1')
assert.strictEqual(t.bidiGenerateContentSetup.generationConfig.speechConfig.voiceConfig.prebuiltVoiceConfig.voiceName, 'ne-np-podcaster-2')
assert.strictEqual(t.uses, 1)
assert.ok(t.bidiGenerateContentSetup.systemInstruction.parts[0].text.includes('Safar Namuna'))
console.log('gemini live helpers passed')
