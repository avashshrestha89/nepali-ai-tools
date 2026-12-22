// Private comparison page: same script, two engines. Returns 404 on the live site.
import Head from 'next/head'
import VoiceAgentDemo from '../components/VoiceAgentDemo'
import { publicVoiceAgents } from '../lib/voiceAgents'
import { WHATSAPP_URL } from '../lib/knowledge'

export function getServerSideProps() {
  if (process.env.VERCEL_ENV === 'production') return { notFound: true }
  return { props: { agents: publicVoiceAgents().filter(a => a.slug === 'travel') } }
}

export default function AgentsTest({ agents }) {
  return (
    <div className="t">
      <Head><title>Voice engine test</title><meta name="robots" content="noindex" /><meta name="viewport" content="width=device-width, initial-scale=1" /></Head>
      <h1>Same travel agent, two engines</h1>
      <p>Ask both the same questions. Listen for the voice, the delay, and whether it understands you. Run one call at a time.</p>
      <div className="g">
        <VoiceAgentDemo heading="A. ElevenLabs" agents={agents} whatsappUrl={WHATSAPP_URL} testMode />
        <VoiceAgentDemo heading="B. Gemini Live" engine="gemini" agents={agents} whatsappUrl={WHATSAPP_URL} testMode />
      </div>
      <style jsx global>{`
        *{box-sizing:border-box;margin:0;padding:0}
        body{font-family:Manrope,'Noto Sans Devanagari',system-ui,sans-serif;color:#1d1d1f;background:#f5f5f7}
        .t{max-width:1040px;margin:0 auto;padding:32px 18px 100px}
        .t h1{font-size:28px;line-height:1.3}
        .t>p{font-size:16px;line-height:1.7;color:#44444a;margin:8px 0 24px;max-width:60ch}
        .g{display:grid;grid-template-columns:1fr 1fr;gap:20px;align-items:start}
        @media(max-width:800px){.g{grid-template-columns:1fr}}
      `}</style>
    </div>
  )
}
