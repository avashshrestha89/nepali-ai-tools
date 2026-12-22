import { useEffect, useRef, useState } from 'react'
import { MAX_CALL_SECONDS } from '../lib/voiceAgents'

const clock = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`

// `engine`, `heading` and `testMode` are only used by the private /agents-test page.
export default function VoiceAgentDemo({ agents, whatsappUrl, engine = 'elevenlabs', heading, testMode = false, options = null, children = null }) {
  const [slug, setSlug] = useState(agents[0].slug)
  const [status, setStatus] = useState('idle') // idle | connecting | live | ended
  const [speaking, setSpeaking] = useState(false)
  const [left, setLeft] = useState(MAX_CALL_SECONDS)
  const [lines, setLines] = useState([])
  const [error, setError] = useState('')
  const [usage, setUsage] = useState(null)
  const [typed, setTyped] = useState('')
  const callRef = useRef(null)
  const attemptRef = useRef(0) // bumps when a call is stopped, so a late connection is dropped
  const logRef = useRef(null)
  const agent = agents.find(a => a.slug === slug)
  const busy = status === 'connecting' || status === 'live'

  async function stop() {
    attemptRef.current++
    const call = callRef.current
    callRef.current = null
    setSpeaking(false)
    setStatus('ended')
    try { await call?.endSession() } catch {}
  }

  async function start() {
    const attempt = ++attemptRef.current
    const current = () => attemptRef.current === attempt
    setError(''); setLines([]); setUsage(null); setLeft(MAX_CALL_SECONDS); setStatus('connecting')
    let ctx = null
    try {
      // Must be created inside the click, or phones keep the sound blocked.
      if (engine === 'gemini') {
        ctx = new (window.AudioContext || window.webkitAudioContext)()
        ctx.resume().catch(() => {})
      }
      // Ask for the mic first, so a refused mic does not use up a demo call.
      let hasMic = true
      try {
        const mic = await navigator.mediaDevices.getUserMedia({ audio: true })
        mic.getTracks().forEach(t => t.stop())
      } catch (e) {
        if (!(testMode && engine === 'gemini' && e?.name === 'NotFoundError')) throw e
        hasMic = false // the test page can also be used by typing
      }
      if (!current()) { ctx?.close().catch(() => {}); return }
      const res = await fetch('/api/agents/session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ agent: slug, consent: true, engine, ...options }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw Object.assign(new Error(data.error), { shown: true })
      const handlers = {
        onModeChange: ({ mode }) => current() && setSpeaking(mode === 'speaking'),
        onMessage: ({ message, source }) => {
          if (!current() || !message) return
          const who = source === 'user' ? 'you' : 'ai'
          setLines(l => {
            const last = l[l.length - 1]
            // Gemini sends each sentence in small pieces: join them.
            if (engine === 'gemini' && last?.who === who) return [...l.slice(0, -1), { who, text: last.text + message }]
            return [...l.slice(-30), { who, text: message }]
          })
        },
        onDisconnect: () => {
          if (!current()) return
          callRef.current = null
          setSpeaking(false); setStatus('ended')
        },
        onError: m => console.error('voice demo:', m),
      }
      let call
      if (engine === 'gemini') {
        const { startGeminiLive } = await import('../lib/geminiLiveClient')
        if (!current()) { ctx.close().catch(() => {}); return }
        call = await startGeminiLive({ ...data, ctx, hasMic, ...handlers, onUsage: u => current() && setUsage(u) })
      } else {
        const { Conversation } = await import('@elevenlabs/client')
        if (!current()) return
        call = await Conversation.startSession({ signedUrl: data.signedUrl, ...handlers })
      }
      if (!current()) { call.endSession().catch(() => {}); return }
      callRef.current = call
      setStatus('live')
    } catch (e) {
      ctx?.close?.().catch(() => {})
      if (!current()) return
      setStatus('idle')
      setError(
        e?.name === 'NotAllowedError' ? 'माइक चलाउन दिनुहोस्, अनि फेरि थिच्नुहोस्।'
          : e?.name === 'NotFoundError' ? 'माइक भेटिएन। माइक जोडेर फेरि कोसिस गर्नुहोस्।'
            : e?.shown && e.message ? e.message : 'जोडिन सकेन। एकछिनपछि फेरि कोसिस गर्नुहोस्।'
      )
    }
  }

  useEffect(() => {
    if (status !== 'live') return
    const t = setInterval(() => setLeft(s => Math.max(0, s - 1)), 1000)
    return () => clearInterval(t)
  }, [status])
  useEffect(() => { if (status === 'live' && left === 0) stop() }, [left, status]) // eslint-disable-line
  useEffect(() => () => { attemptRef.current++; callRef.current?.endSession().catch(() => {}) }, [])
  useEffect(() => { if (logRef.current) logRef.current.scrollTop = logRef.current.scrollHeight }, [lines])

  const label = status === 'connecting' ? 'जोड्दै छ…'
    : status === 'live' ? (speaking ? 'बोल्दै छ' : 'सुन्दै छ, बोल्नुहोस्')
      : status === 'ended' ? 'कल सकियो' : 'कुरा गर्न तयार'

  return (
    <div className="va">
      {heading && <h2 className="va-head">{heading}</h2>}
      {children && <fieldset disabled={busy} className="va-opts">{children}</fieldset>}
      {agents.length > 1 && <div className="va-tabs" role="group" aria-label="डेमो छान्नुहोस्">
        {agents.map(a => (
          <button key={a.slug} type="button" aria-pressed={a.slug === slug} disabled={busy}
            onClick={() => { setSlug(a.slug); setStatus('idle'); setLines([]); setError('') }}>
            {a.title}<small>{a.titleEn}</small>
          </button>
        ))}
      </div>}

      <div className="va-stage">
        <div className={`va-bars ${status === 'live' ? (speaking ? 'talk' : 'listen') : ''}`} aria-hidden="true">
          {[0, 1, 2, 3, 4, 5, 6].map(i => <i key={i} style={{ animationDelay: `${i * 90}ms` }} />)}
        </div>
        <div className="va-status" role="status">{label}</div>
        {status === 'live' && <div className="va-time">{clock(left)} बाँकी</div>}
        {!busy && <p className="va-desc">{agent.desc}</p>}
      </div>

      {lines.length > 0 && (
        <div className="va-log" ref={logRef} tabIndex={0} aria-label="कुराकानी">
          {lines.map((l, i) => <p key={i} className={l.who}><b>{l.who === 'you' ? 'तपाईं' : 'एआई'}</b>{l.text}</p>)}
        </div>
      )}

      {!busy && (
        <div className="va-ask">
          <span>यस्तो सोध्नुहोस्</span>
          <ul>{agent.tryAsking.map(q => <li key={q}>{q}</li>)}</ul>
        </div>
      )}

      {!busy && (
        <p className="va-note" id="va-note">
          तपाईं एआईसँग कुरा गर्दै हुनुहुन्छ, मान्छेसँग होइन। कल रेकर्ड हुन्छ। आवाज र कुराकानी {engine === 'gemini' ? 'Google' : 'ElevenLabs, Google'}{' '}
          र उनीहरूका सेवा प्रदायकले प्रोसेस गर्छन्। आफ्नो निजी विवरण नभन्नुहोस्। <a href="/privacy-policy">Privacy Policy</a>
          <br />एआईसँग कुरा गर्न मन छैन? <a href={whatsappUrl} target="_blank" rel="noreferrer">WhatsApp मा लेख्नुहोस्</a>
        </p>
      )}

      {busy
        ? <button type="button" className="va-go end" onClick={stop}>कल काट्नुहोस्</button>
        : <button type="button" className="va-go" aria-describedby="va-note" onClick={start}>
            {status === 'ended' ? 'सहमत छु, फेरि कुरा गर्छु' : 'सहमत छु, कुरा सुरु गर्छु'}
          </button>}

      {error && <p className="va-err" role="alert">{error}</p>}

      {testMode && engine === 'gemini' && status === 'live' && (
        <form className="va-type" onSubmit={e => {
          e.preventDefault()
          const text = typed.trim()
          if (!text) return
          callRef.current?.sendText(text); setTyped('')
          setLines(l => [...l, { who: 'you', text }])
        }}>
          <input value={typed} onChange={e => setTyped(e.target.value)} maxLength={300} placeholder="वा यहाँ लेख्नुहोस्" aria-label="प्रश्न लेख्नुहोस्" />
          <button>पठाउनुहोस्</button>
        </form>
      )}
      {testMode && usage && (
        <p className="va-cost">Estimated cost so far: ${usage.usd.toFixed(4)} (Rs {(usage.usd * 148).toFixed(2)}). Rs {(usage.usd * 148 / Math.max(usage.seconds, 1) * 60).toFixed(2)} a minute</p>
      )}

      <style jsx>{`
        .va-head{font-size:20px;margin-bottom:6px}
        .va-opts{border:0;padding:0;margin:8px 0 0;min-width:0}
        .va-type{display:flex;gap:8px;margin-top:12px}
        .va-type input{flex:1;min-width:0;font:inherit;font-size:16px;padding:10px 12px;border:1.5px solid #c9c9d0;border-radius:10px}
        .va-type button{font:inherit;font-weight:700;padding:0 14px;border:0;border-radius:10px;background:#1d1d1f;color:#fff;cursor:pointer}
        .va-cost{font-size:14px;color:#44444a;margin-top:12px}
        .va{background:#fff;border:1.5px solid #e8e8ed;border-radius:20px;padding:20px;box-shadow:0 18px 50px rgba(29,29,31,.09);text-align:left}
        .va-tabs{display:grid;grid-template-columns:1fr 1fr;gap:8px}
        .va-tabs button{font:inherit;font-weight:700;font-size:15px;padding:10px;border-radius:12px;border:1.5px solid #e8e8ed;background:#fff;color:#1d1d1f;cursor:pointer}
        .va-tabs button[aria-pressed=true]{border-color:#DC143C;background:#fff5f7;color:#b30f30}
        .va-tabs button:disabled{cursor:default;opacity:.6}
        .va-tabs small{display:block;font-weight:500;font-size:12px;color:#6e6e73}
        .va-stage{text-align:center;padding:26px 0 18px}
        .va-bars{height:64px;display:flex;align-items:center;justify-content:center;gap:7px}
        .va-bars i{width:8px;height:16px;border-radius:8px;background:#e3c3ca}
        .va-bars.listen i{background:#DC143C;animation:b 1.8s ease-in-out infinite}
        .va-bars.talk i{background:#DC143C;height:52px;animation:b .7s ease-in-out infinite}
        @keyframes b{0%,100%{transform:scaleY(.45)}50%{transform:scaleY(1)}}
        .va-status{font-size:18px;font-weight:700;margin-top:10px}
        .va-time{font-size:14px;color:#6e6e73;font-variant-numeric:tabular-nums}
        .va-desc{font-size:15px;color:#55555a;line-height:1.7;margin-top:4px}
        .va-log{max-height:200px;overflow-y:auto;background:#f5f5f7;border-radius:12px;padding:12px 14px;margin-bottom:14px}
        .va-log p{font-size:15px;line-height:1.7;margin-bottom:8px}
        .va-log b{margin-right:8px;color:#6e6e73;font-size:13px}
        .va-log .ai b{color:#b30f30}
        .va-ask{margin-bottom:14px;font-size:15px}
        .va-ask span{font-size:13px;font-weight:700;color:#6e6e73}
        .va-ask ul{list-style:none;padding:0;margin:4px 0 0}
        .va-ask li{line-height:1.6;padding:6px 0;border-top:1px solid #f0f0f0}
        .va-err{background:#fff0f2;color:#a30d2a;border-radius:10px;padding:10px 12px;font-size:14px;line-height:1.6;margin-top:12px;font-weight:600}
        .va-note{font-size:13.5px;line-height:1.7;color:#44444a;margin-bottom:14px}
        .va-note a{color:#b30f30;text-decoration:underline}
        .va-go{width:100%;font:inherit;font-size:17px;font-weight:700;color:#fff;background:#DC143C;border:0;border-radius:12px;padding:15px;cursor:pointer}
        .va-go:hover{background:#c01030}
        .va-go.end{background:#1d1d1f}
        button:focus-visible,a:focus-visible,.va-log:focus-visible{outline:3px solid #1976D2;outline-offset:2px}
        @media (prefers-reduced-motion:reduce){.va-bars i{animation:none!important}}
      `}</style>
    </div>
  )
}
