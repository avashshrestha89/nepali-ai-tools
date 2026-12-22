// Browser side of a Gemini Live call. Used only by /agents-test.
// Mic -> 16 kHz PCM -> Google. Google -> 24 kHz PCM -> speaker.

const WS_URL = 'wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContentConstrained'

// USD per 1M tokens for Gemini 3.8 Live (Google price page, Dec 2026).
const PRICE = { in: { AUDIO: 3, TEXT: 0.75 }, out: { AUDIO: 12, TEXT: 4.5 } }

// Runs on the audio thread: averages the mic down to 16 kHz and posts 40 ms chunks.
const MIC_WORKLET = `
class Mic extends AudioWorkletProcessor {
  constructor() { super(); this.step = sampleRate / 16000; this.pos = 0; this.sum = 0; this.n = 0; this.out = new Int16Array(640); this.i = 0 }
  process(inputs) {
    const ch = inputs[0][0]
    if (!ch) return true
    for (let k = 0; k < ch.length; k++) {
      this.sum += ch[k]; this.n++; this.pos++
      if (this.pos >= this.step) {
        this.pos -= this.step
        const v = Math.max(-1, Math.min(1, this.sum / this.n))
        this.out[this.i++] = v * 32767
        this.sum = 0; this.n = 0
        if (this.i === 640) { this.port.postMessage(this.out.buffer, [this.out.buffer]); this.out = new Int16Array(640); this.i = 0 }
      }
    }
    return true
  }
}
registerProcessor('swor-mic', Mic)`

function toBase64(buffer) {
  const bytes = new Uint8Array(buffer)
  let s = ''
  for (let i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i])
  return btoa(s)
}

export function pcmToFloat(b64) {
  const s = atob(b64)
  const out = new Float32Array(s.length >> 1)
  for (let i = 0; i < out.length; i++) {
    const v = s.charCodeAt(2 * i) | (s.charCodeAt(2 * i + 1) << 8)
    out[i] = (v >= 0x8000 ? v - 0x10000 : v) / 32768
  }
  return out
}

// Tokens in one usage report -> USD.
export function usageCost(u) {
  const side = (list, total, price) => {
    if (!list?.length) return (total || 0) * price.AUDIO
    return list.reduce((sum, d) => sum + (d.tokenCount || 0) * (price[d.modality] ?? price.TEXT), 0)
  }
  return (side(u.promptTokensDetails, u.promptTokenCount, PRICE.in) +
    side(u.responseTokensDetails, u.responseTokenCount, PRICE.out)) / 1e6
}

export async function startGeminiLive({ token, model, ctx, hasMic, onModeChange, onMessage, onDisconnect, onError, onUsage }) {
  const ws = new WebSocket(`${WS_URL}?access_token=${encodeURIComponent(token)}`)
  let stream = null
  let closed = false
  let nextAt = 0
  let usd = 0
  let startedAt = 0
  const playing = new Set()
  const send = o => { if (ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify(o)) }

  function clearPlayback() {
    playing.forEach(n => { n.onended = null; try { n.stop() } catch {} })
    playing.clear(); nextAt = 0
    onModeChange({ mode: 'listening' })
  }

  function play(b64) {
    const pcm = pcmToFloat(b64)
    if (!pcm.length || closed) return
    const buf = ctx.createBuffer(1, pcm.length, 24000)
    buf.copyToChannel(pcm, 0)
    const node = ctx.createBufferSource()
    node.buffer = buf
    node.connect(ctx.destination)
    nextAt = Math.max(nextAt, ctx.currentTime + 0.06)
    node.start(nextAt)
    nextAt += buf.duration
    if (!playing.size) onModeChange({ mode: 'speaking' })
    playing.add(node)
    node.onended = () => { playing.delete(node); if (!playing.size) onModeChange({ mode: 'listening' }) }
  }

  function shutdown() {
    if (closed) return
    closed = true
    stream?.getTracks().forEach(t => t.stop())
    playing.forEach(n => { n.onended = null; try { n.stop() } catch {} })
    playing.clear()
    ctx.close().catch(() => {})
    try { ws.close() } catch {}
  }

  await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('Gemini Live timed out')), 15000)
    ws.onopen = () => send({ setup: { model: `models/${model}` } }) // the rest is locked in the token
    ws.onerror = () => { clearTimeout(timer); onError('socket error'); reject(new Error('Gemini Live socket error')) }
    ws.onclose = e => {
      clearTimeout(timer)
      if (!closed && e.code !== 1000) onError(`closed ${e.code} ${e.reason}`)
      const wasOpen = startedAt > 0 && !closed
      shutdown()
      if (wasOpen) onDisconnect()
      reject(new Error(`Gemini Live closed ${e.code}`))
    }
    ws.onmessage = async e => {
      let m
      try { m = JSON.parse(typeof e.data === 'string' ? e.data : await e.data.text()) } catch { return }
      if (m.setupComplete) { clearTimeout(timer); startedAt = Date.now(); resolve() }
      const c = m.serverContent
      if (c) {
        if (c.interrupted) clearPlayback()
        if (c.inputTranscription?.text) onMessage({ source: 'user', message: c.inputTranscription.text })
        if (c.outputTranscription?.text) onMessage({ source: 'ai', message: c.outputTranscription.text })
        c.modelTurn?.parts?.forEach(p => { if (p.inlineData?.data) play(p.inlineData.data) })
      }
      if (m.usageMetadata) {
        usd += usageCost(m.usageMetadata)
        onUsage({ usd, seconds: (Date.now() - startedAt) / 1000 })
      }
    }
  }).catch(e => { shutdown(); throw e })

  try {
    if (hasMic) {
      stream = await navigator.mediaDevices.getUserMedia({
        audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: true },
      })
      if (closed) { stream.getTracks().forEach(t => t.stop()); throw new Error('Gemini Live closed early') }
      const url = URL.createObjectURL(new Blob([MIC_WORKLET], { type: 'application/javascript' }))
      try { await ctx.audioWorklet.addModule(url) } finally { URL.revokeObjectURL(url) }
      const mic = new AudioWorkletNode(ctx, 'swor-mic', { numberOfOutputs: 1 })
      mic.port.onmessage = ev => send({ realtimeInput: { audio: { data: toBase64(ev.data), mimeType: 'audio/pcm;rate=16000' } } })
      ctx.createMediaStreamSource(stream).connect(mic)
      mic.connect(ctx.destination) // outputs silence, but keeps the node running
    }
    ctx.resume().catch(() => {})
    send({ realtimeInput: { text: '[call started]' } })
  } catch (e) { shutdown(); throw e }

  return { endSession: async () => shutdown(), sendText: text => send({ realtimeInput: { text } }) }
}
