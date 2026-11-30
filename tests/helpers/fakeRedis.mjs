// In-memory stand-in for the Upstash client calls the trial code uses.
export function createFakeRedis() {
  const store = new Map()
  return {
    store,
    async get(k) { return store.has(k) ? store.get(k) : null },
    async set(k, v, opts = {}) {
      if (opts.nx && store.has(k)) return null
      store.set(k, v)
      return 'OK'
    },
    async incr(k) { const n = (Number(store.get(k)) || 0) + 1; store.set(k, n); return n },
    async decr(k) { const n = (Number(store.get(k)) || 0) - 1; store.set(k, n); return n },
    async expire() { return 1 },
    async del(k) { return store.delete(k) ? 1 : 0 },
  }
}
// A client whose every call fails, to test fail-closed behaviour.
export function createBrokenRedis() {
  const boom = async () => { throw new Error('redis down') }
  return { get: boom, set: boom, incr: boom, decr: boom, expire: boom, del: boom }
}
