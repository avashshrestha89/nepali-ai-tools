import { useEffect, useRef, useState } from 'react'
import { MAX_CALL_SECONDS, PLANS } from '../lib/voiceAgents'

const clock = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`

const TEXT = {
  ne: {
    plans: { regular: ['रेगुलर', 'कम मूल्यमा'], premium: ['प्रिमियम', 'सबैभन्दा राम्रो आवाज'] },
    choosePlan: 'प्लान छान्नुहोस्', chooseAgent: 'डेमो छान्नुहोस्',
    connecting: 'जोड्दै छ…', speaking: 'बोल्दै छ', listening: 'सुन्दै छ, बोल्नुहोस्', ended: 'कल सकियो', ready: 'कुरा गर्न तयार',
    left: 'बाँकी', log: 'कुराकानी', you: 'तपाईं', ai: 'एआई', ask: 'यस्तो सोध्नुहोस्',
    note: {
      regular: 'तपाईं एआईसँग कुरा गर्दै हुनुहुन्छ, मान्छेसँग होइन। तपाईंको आवाज Google र उसका सेवा प्रदायकले प्रोसेस गर्छन्। आफ्नो निजी विवरण नभन्नुहोस्।',
      premium: 'तपाईं एआईसँग कुरा गर्दै हुनुहुन्छ, मान्छेसँग होइन। कल रेकर्ड हुन्छ। आवाज र कुराकानी ElevenLabs, Google र उनीहरूका सेवा प्रदायकले प्रोसेस गर्छन्। आफ्नो निजी विवरण नभन्नुहोस्।',
    },
    request: 'डेमो माग्नुहोस्', requestNote: 'डेमो हेर्न WhatsApp मा लेख्नुहोस्। हामी तपाईंलाई चलाएर देखाउँछौं।',
    noAi: 'एआईसँग कुरा गर्न मन छैन?', whatsapp: 'WhatsApp मा लेख्नुहोस्', privacy: 'प्राइभेसी पोलिसी',
    end: 'कल काट्नुहोस्', again: 'सहमत छु, फेरि कुरा गर्छु', start: 'सहमत छु, कुरा सुरु गर्छु',
    notHeard: 'तपाईंको आवाज आएन। माइक जाँचेर पेज रिफ्रेस गर्नुहोस्, अनि फेरि कोसिस गर्नुहोस्।',
    errors: {
      micBlocked: 'माइक चलाउन दिनुहोस्, अनि फेरि थिच्नुहोस्।', micMissing: 'माइक भेटिएन। माइक जोडेर फेरि कोसिस गर्नुहोस्।',
      visitor_limit: 'यो प्लानको आजको डेमो सकियो। भोलि फेरि आउनुहोस् वा WhatsApp गर्नुहोस्।',
      day_limit: 'आज यो डेमो धेरैले चलाए। अर्को प्लान चलाउनुहोस् वा भोलि आउनुहोस्।',
      premium_paused: 'प्रिमियम डेमो अहिले बन्द छ। रेगुलर चलाउनुहोस् वा WhatsApp गर्नुहोस्।',
      unavailable: 'जोडिन सकेन। एकछिनपछि फेरि कोसिस गर्नुहोस्।',
    },
  },
  en: {
    plans: { regular: ['Regular', 'Lower price'], premium: ['Premium', 'Our best voice'] },
    choosePlan: 'Choose a plan', chooseAgent: 'Choose a demo',
    connecting: 'Connecting…', speaking: 'Speaking', listening: 'Listening, go ahead', ended: 'Call ended', ready: 'Ready to talk',
    left: 'left', log: 'Conversation', you: 'You', ai: 'AI', ask: 'Try asking',
    note: {
      regular: 'You will be talking to an AI, not a person. Your voice is processed by Google and its service providers. Please do not share private details.',
      premium: 'You will be talking to an AI, not a person. The call is recorded. Audio and conversation are processed by ElevenLabs, Google and their service providers. Please do not share private details.',
    },
    request: 'Ask for a demo', requestNote: 'Message us on WhatsApp and we will show you a live demo.',
    noAi: 'Prefer not to talk to an AI?', whatsapp: 'Message us on WhatsApp', privacy: 'Privacy Policy',
    end: 'End call', again: 'I agree, talk again', start: 'I agree, start talking',
    notHeard: 'We could not hear you. Check your mic, refresh the page and try again.',
    errors: {
      micBlocked: 'Please allow the microphone, then press the button again.', micMissing: 'No microphone found. Connect one and try again.',
      visitor_limit: 'You have used today\'s demos for this plan. Come back tomorrow or message us on WhatsApp.',
      day_limit: 'This demo has reached its limit for today. Try the other plan or come back tomorrow.',
      premium_paused: 'The Premium demo is paused right now. Try Regular or message us on WhatsApp.',
      unavailable: 'Could not connect. Please try again in a moment.',
    },
  },
}

// `fixedPlan`, `heading`, `testMode`, `options` and `children` are only used by the private /agents-test page.
export default function VoiceAgentDemo({ agents: allAgents, whatsappUrl, lang = 'ne', fixedPlan = null, heading, testMode = false, live = true, options = null, children = null }) {
  const t = TEXT[lang]
  const [plan, setPlan] = useState(fixedPlan || 'regular')
  const agents = allAgents.filter(a => a.plans.includes(plan))
  const engine = plan === 'regular' ? 'gemini' : 'elevenlabs'
  const [slug, setSlug] = useState(agents[0].slug)
  const [status, setStatus] = useState('idle') // idle | connecting | live | ended
  const [speaking, setSpeaking] = useState(false)
  const [left, setLeft] = useState(MAX_CALL_SECONDS)
  const [lines, setLines] = useState([])
  const [error, setError] = useState('') // a key of TEXT.errors
  const [notHeard, setNotHeard] = useState(false)
  const [usage, setUsage] = useState(null)
  const [typed, setTyped] = useState('')
  const callRef = useRef(null)
  const attemptRef = useRef(0) // bumps when a call is stopped, so a late connection is dropped
  const logRef = useRef(null)
  const agent = agents.find(a => a.slug === slug) || agents[0]
  const copy = agent[lang]
  const heard = lines.some(l => l.who === 'you')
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
    setError(''); setNotHeard(false); setLines([]); setUsage(null); setLeft(MAX_CALL_SECONDS); setStatus('connecting')
    let ctx = null
    let mic = null
    const freeMic = () => { mic?.getTracks().forEach(x => x.stop()); mic = null }
    try {
      // Must be created inside the click, or phones keep the sound blocked.
      if (engine === 'gemini') {
        ctx = new (window.AudioContext || window.webkitAudioContext)()
        ctx.resume().catch(() => {})
      }
      // Ask for the mic first, so a refused mic does not use up a demo call.
      // Keep this one open until the call has the mic. Closing and reopening it quickly can leave a silent mic.
      try {
        mic = await navigator.mediaDevices.getUserMedia({
          audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: true },
        })
      } catch (e) {
        if (!(testMode && e?.name === 'NotFoundError')) throw e // the test page can check a session without a mic
      }
      if (!current()) { freeMic(); ctx?.close().catch(() => {}); return }
      const res = await fetch('/api/agents/session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ agent: agent.slug, plan, consent: true, ...options }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw Object.assign(new Error('session refused'), { code: data.code })
      const handlers = {
        onModeChange: ({ mode }) => current() && setSpeaking(mode === 'speaking'),
        onMessage: ({ message, source }) => {
          if (!current() || !message || (source === 'user' && /^[.…\s]+$/.test(message))) return // "..." means silence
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
        if (!current()) { freeMic(); ctx.close().catch(() => {}); return }
        const stream = mic
        mic = null // the call owns it now and lets it go when it ends
        call = await startGeminiLive({ ...data, ctx, stream, ...handlers, onUsage: u => current() && setUsage(u) })
      } else {
        const { Conversation } = await import('@elevenlabs/client')
        if (!current()) { freeMic(); return }
        call = await Conversation.startSession({ signedUrl: data.signedUrl, ...handlers })
        freeMic() // the call has its own mic by now
      }
      if (!current()) { call.endSession().catch(() => {}); return }
      callRef.current = call
      setStatus('live')
    } catch (e) {
      freeMic()
      ctx?.close?.().catch(() => {})
      if (!current()) return
      setStatus('idle')
      setError(e?.name === 'NotAllowedError' ? 'micBlocked' : e?.name === 'NotFoundError' ? 'micMissing'
        : TEXT.ne.errors[e?.code] ? e.code : 'unavailable')
    }
  }

  useEffect(() => {
    if (status !== 'live') return
    const id = setInterval(() => setLeft(s => Math.max(0, s - 1)), 1000)
    return () => clearInterval(id)
  }, [status])
  useEffect(() => {
    if (heard) setNotHeard(false)
    if (status !== 'live' || speaking || heard) return
    const id = setTimeout(() => setNotHeard(true), 9000)
    return () => clearTimeout(id)
  }, [status, speaking, heard])
  useEffect(() => { if (status === 'live' && left === 0) stop() }, [left, status]) // eslint-disable-line
  useEffect(() => () => { attemptRef.current++; callRef.current?.endSession().catch(() => {}) }, [])
  useEffect(() => { if (logRef.current) logRef.current.scrollTop = logRef.current.scrollHeight }, [lines])

  const label = status === 'connecting' ? t.connecting
    : status === 'live' ? (speaking ? t.speaking : t.listening)
      : status === 'ended' ? t.ended : t.ready
  const reset = () => { setStatus('idle'); setLines([]); setError(''); setNotHeard(false); setUsage(null) }

  return (
    <div className="va">
      {heading && <h2 className="va-head">{heading}</h2>}
      {children && <fieldset disabled={busy} className="va-opts">{children}</fieldset>}
      {!fixedPlan && <div className="va-tabs" role="group" aria-label={t.choosePlan}>
        {PLANS.map(p => (
          <button key={p} type="button" aria-pressed={p === plan} disabled={busy} onClick={() => { setPlan(p); reset() }}>
            {t.plans[p][0]}<small>{t.plans[p][1]}</small>
          </button>
        ))}
      </div>}
      {agents.length > 1 && <div className="va-tabs va-sub" role="group" aria-label={t.chooseAgent}>
        {agents.map(a => (
          <button key={a.slug} type="button" aria-pressed={a.slug === agent.slug} disabled={busy}
            onClick={() => { setSlug(a.slug); reset() }}>
            {a[lang].title}
          </button>
        ))}
      </div>}

      <div className="va-stage">
        {live && <>
        <div className={`va-bars ${status === 'live' ? (speaking ? 'talk' : 'listen') : ''}`} aria-hidden="true">
          {[0, 1, 2, 3, 4, 5, 6].map(i => <i key={i} style={{ animationDelay: `${i * 90}ms` }} />)}
        </div>
        <div className="va-status" role="status">{label}</div>
        {status === 'live' && <div className="va-time">{clock(left)} {t.left}</div>}
        </>}
        {!busy && <p className="va-desc">{copy.desc}</p>}
      </div>

      {lines.length > 0 && (
        <div className="va-log" ref={logRef} tabIndex={0} aria-label={t.log}>
          {lines.map((l, i) => <p key={i} className={l.who}><b>{l.who === 'you' ? t.you : t.ai}</b>{l.text}</p>)}
        </div>
      )}

      {live && !busy && (
        <div className="va-ask">
          <span>{t.ask}</span>
          <ul>{copy.tryAsking.map(q => <li key={q}>{q}</li>)}</ul>
        </div>
      )}

      {!live && <>
        <p className="va-note">{t.requestNote}</p>
        <a className="va-go" href={whatsappUrl} target="_blank" rel="noreferrer">{t.request}</a>
      </>}

      {live && !busy && (
        <p className="va-note" id="va-note">
          {t.note[plan]} <a href="/privacy-policy">{t.privacy}</a>
          <br />{t.noAi} <a href={whatsappUrl} target="_blank" rel="noreferrer">{t.whatsapp}</a>
        </p>
      )}

      {live && (busy
        ? <button type="button" className="va-go end" onClick={stop}>{t.end}</button>
        : <button type="button" className="va-go" aria-describedby="va-note" onClick={start}>
            {status === 'ended' ? t.again : t.start}
          </button>)}

      {error && <p className="va-err" role="alert">{t.errors[error]}</p>}
      {notHeard && !error && <p className="va-err" role="alert">{t.notHeard}</p>}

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
        .va-sub{margin-top:10px}
        .va-sub button{font-size:14px;padding:8px}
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
        a.va-go{display:block;text-align:center;text-decoration:none;color:#fff}
        .va-go:hover{background:#c01030}
        .va-go.end{background:#1d1d1f}
        button:focus-visible,a:focus-visible,.va-log:focus-visible{outline:3px solid #1976D2;outline-offset:2px}
        @media (prefers-reduced-motion:reduce){.va-bars i{animation:none!important}}
      `}</style>
    </div>
  )
}
