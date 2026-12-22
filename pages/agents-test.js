// Private comparison page: same script, two engines. Returns 404 on the live site.
import { useEffect, useState } from 'react'
import Head from 'next/head'
import VoiceAgentDemo from '../components/VoiceAgentDemo'
import { publicVoiceAgents } from '../lib/voiceAgents'
import { WHATSAPP_URL } from '../lib/knowledge'

export function getServerSideProps() {
  if (process.env.VERCEL_ENV === 'production') return { notFound: true }
  return { props: { agents: publicVoiceAgents().filter(a => a.slug === 'travel') } }
}

const MODELS = [['gemini-live-1', 'Gemini Live 1 (newest)'], ['gemini-4-live', 'Gemini 4 Live'], ['gemini-3.8-live', 'Gemini 3.8 Live (your first test)']]
const VOICES = [['Kore', 'Kore, female'], ['Aoede', 'Aoede, female'], ['Leda', 'Leda, female'], ['Sulafat', 'Sulafat, female'], ['Achernar', 'Achernar, female'],
  ['Puck', 'Puck, male'], ['Charon', 'Charon, male'], ['Orus', 'Orus, male'], ['Achird', 'Achird, male']]

export default function AgentsTest({ agents }) {
  const [model, setModel] = useState(MODELS[0][0])
  const [voice, setVoice] = useState('ne-np-podcaster-2')
  const [nepali, setNepali] = useState(null) // null = still loading
  useEffect(() => {
    fetch('/api/agents/voices').then(r => r.json()).then(d => setNepali(d.voices || [])).catch(() => setNepali([]))
  }, [])
  return (
    <div className="t">
      <Head><title>Voice engine test</title><meta name="robots" content="noindex" /><meta name="viewport" content="width=device-width, initial-scale=1" /></Head>
      <h1>Same travel agent, two engines</h1>
      <p>Ask both the same questions. Listen for the voice, the delay, and whether it understands you. Run one call at a time.</p>
      <div className="g">
        <VoiceAgentDemo heading="A. ElevenLabs" fixedPlan="premium" agents={agents} whatsappUrl={WHATSAPP_URL} testMode />
        <VoiceAgentDemo heading="B. Gemini Live" fixedPlan="regular" agents={agents} whatsappUrl={WHATSAPP_URL} testMode options={{ model, voice }}>
          <label className="o">Model
            <select value={model} onChange={e => { setModel(e.target.value); if (!VOICES.some(v => v[0] === voice)) setVoice('Kore') }}>
              {MODELS.map(([id, t]) => <option key={id} value={id}>{t}</option>)}
            </select>
          </label>
          <label className="o">Voice
            <select value={voice} onChange={e => setVoice(e.target.value)}>
              {model !== 'gemini-3.8-live' && nepali?.length > 0 && (
                <optgroup label="Nepali voices">{nepali.map(v => <option key={v.id} value={v.id}>{v.name}{v.gender && `, ${v.gender.toLowerCase()}`}</option>)}</optgroup>
              )}
              <optgroup label="General voices">{VOICES.map(([id, t]) => <option key={id} value={id}>{t}</option>)}</optgroup>
            </select>
          </label>
          <p className="n">{nepali === null ? 'Checking for Nepali voices…' : `Google voices made for Nepali: ${nepali.length}`}</p>
        </VoiceAgentDemo>
      </div>
      <style jsx global>{`
        *{box-sizing:border-box;margin:0;padding:0}
        body{font-family:Manrope,'Noto Sans Devanagari',system-ui,sans-serif;color:#1d1d1f;background:#f5f5f7}
        .t{max-width:1040px;margin:0 auto;padding:32px 18px 100px}
        .t h1{font-size:28px;line-height:1.3}
        .t>p{font-size:16px;line-height:1.7;color:#44444a;margin:8px 0 24px;max-width:60ch}
        .g{display:grid;grid-template-columns:1fr 1fr;gap:20px;align-items:start}
        .o{display:grid;grid-template-columns:64px 1fr;align-items:center;gap:8px;font-size:15px;font-weight:600;margin-top:8px}
        .o select{font:inherit;font-weight:400;font-size:16px;padding:9px 10px;border:1.5px solid #c9c9d0;border-radius:10px;background:#fff;color:#1d1d1f;min-width:0;width:100%}
        .n{font-size:14px;color:#6e6e73;margin-top:8px}
        @media(max-width:800px){.g{grid-template-columns:1fr}}
      `}</style>
    </div>
  )
}
