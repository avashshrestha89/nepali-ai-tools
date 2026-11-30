// Run: node --test tests/trial-lua.test.mjs   (needs redis-server and redis-cli on PATH; skips otherwise)
import test from 'node:test'
import assert from 'node:assert/strict'
import { spawn, execFileSync } from 'node:child_process'
import { LUA_PATCH_USER } from '../lib/trial.js'
import { scenarios, emulatePatchUser } from './helpers/patchScenarios.mjs'

const PORT = '6399'
const cli = (...args) => execFileSync('redis-cli', ['-p', PORT, ...args], { encoding: 'utf8' }).trim()
let server
let available = true
try { execFileSync('which', ['redis-server', 'redis-cli'], { stdio: 'ignore' }) } catch { available = false }

test.before(async () => {
  if (!available) return
  server = spawn('redis-server', ['--port', PORT, '--save', '', '--appendonly', 'no'], { stdio: 'ignore' })
  for (let i = 0; i < 50; i++) {
    try { if (cli('PING') === 'PONG') return } catch {}
    await new Promise(r => setTimeout(r, 100))
  }
  throw new Error('redis-server did not start')
})
test.after(() => { if (server) server.kill() })

for (const sc of scenarios) {
  test(`real Lua: ${sc.name}`, { skip: !available && 'redis-server not installed' }, () => {
    const key = 'user:a@x.com'
    cli('DEL', key)
    if (sc.stored) cli('SET', key, JSON.stringify(sc.stored))
    const applied = cli('EVAL', LUA_PATCH_USER, '1', key, sc.mode, JSON.stringify(sc.patch))
    assert.equal(applied, sc.applied ? '1' : '0')
    const raw = cli('GET', key)
    assert.deepEqual(raw === '' ? null : JSON.parse(raw), sc.expected)
  })
}

for (const sc of scenarios) {
  test(`JS emulation matches: ${sc.name}`, () => {
    const out = emulatePatchUser(sc.stored ? JSON.stringify(sc.stored) : null, sc.mode, sc.patch)
    assert.equal(out.applied, sc.applied)
    assert.deepEqual(out.stored == null ? null : JSON.parse(out.stored), sc.expected)
  })
}
