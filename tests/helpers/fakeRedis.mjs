// In-memory stand-in for the Upstash client calls the trial code uses.
import { LUA_PATCH_USER } from '../../lib/trial.js'
import { emulatePatchUser } from './patchScenarios.mjs'

export function createFakeRedis() {
  const store = new Map()
  const api = {
    store,
    userWrites: 0, // counts writes to user:* keys (set or eval)
    async get(k) { return store.has(k) ? store.get(k) : null },
    async set(k, v, opts = {}) {
      if (opts.nx && store.has(k)) return null
      if (String(k).startsWith('user:')) api.userWrites++
      store.set(k, v)
      return 'OK'
    },
    async incr(k) { const n = (Number(store.get(k)) || 0) + 1; store.set(k, n); return n },
    async decr(k) { const n = (Number(store.get(k)) || 0) - 1; store.set(k, n); return n },
    async expire() { return 1 },
    async del(k) { return store.delete(k) ? 1 : 0 },
    async eval(script, keys, args) {
      if (script !== LUA_PATCH_USER) throw new Error('fake redis only emulates LUA_PATCH_USER')
      const key = keys[0]
      const out = emulatePatchUser(store.has(key) ? store.get(key) : null, args[0], JSON.parse(args[1]))
      if (out.applied) { api.userWrites++; store.set(key, out.stored) }
      return out.applied ? 1 : 0
    },
  }
  return api
}
// A client whose every call fails, to test fail-closed behaviour.
export function createBrokenRedis() {
  const boom = async () => { throw new Error('redis down') }
  return { get: boom, set: boom, incr: boom, decr: boom, expire: boom, del: boom, eval: boom }
}
