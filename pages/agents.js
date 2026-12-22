import Head from 'next/head'
import Link from 'next/link'
import { useState } from 'react'
import VoiceAgentDemo from '../components/VoiceAgentDemo'
import { publicVoiceAgents } from '../lib/voiceAgents'
import { WHATSAPP_URL } from '../lib/knowledge'

export function getStaticProps() {
  return { props: { agents: publicVoiceAgents() } }
}

const STEPS = [
  ['हामीलाई भन्नुहोस्', 'ग्राहकले धेरै सोध्ने प्रश्न, मूल्य र खुल्ने समय पठाउनुहोस्।'],
  ['हामी बनाउँछौं', 'तपाईंको व्यवसाय अनुसार एआई तयार गर्छौं। तपाईंले केही सेटअप गर्नु पर्दैन।'],
  ['तपाईं जाँच्नुहोस्', 'आफैं कुरा गरेर हेर्नुहोस्। मिलेपछि मात्र वेबसाइटमा राख्छौं।'],
]

function LeadForm() {
  const [form, setForm] = useState({ name: '', business: '', phone: '', note: '' })
  const [state, setState] = useState('idle')
  const [error, setError] = useState('')
  const set = k => e => setForm({ ...form, [k]: e.target.value })

  async function submit(e) {
    e.preventDefault()
    setState('sending'); setError('')
    try {
      const r = await fetch('/api/agents/lead', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form),
      })
      const d = await r.json().catch(() => ({}))
      if (!r.ok) throw new Error(d.error || '')
      setState('done')
    } catch (err) {
      setError(err.message && !/fetch|network|load failed/i.test(err.message) ? err.message : 'पठाउन सकिएन। फेरि कोसिस गर्नुहोस्।')
      setState('idle')
    }
  }

  if (state === 'done') return <p className="done" role="status">धन्यवाद! हामी तपाईंलाई सम्पर्क गर्छौं।</p>
  return (
    <form onSubmit={submit}>
      <label>तपाईंको नाम<input required maxLength={80} autoComplete="name" value={form.name} onChange={set('name')} /></label>
      <label>व्यवसायको नाम<input required maxLength={120} autoComplete="organization" value={form.business} onChange={set('business')} /></label>
      <label>फोन वा WhatsApp<input required maxLength={30} type="tel" autoComplete="tel" value={form.phone} onChange={set('phone')} /></label>
      <label>ग्राहकले के धेरै सोध्छन्? (नलेखे पनि हुन्छ)<textarea rows={3} maxLength={600} value={form.note} onChange={set('note')} /></label>
      {error && <p className="err" role="alert">{error}</p>}
      <button disabled={state === 'sending'}>{state === 'sending' ? 'पठाउँदै छ…' : 'मेरो व्यवसायको लागि चाहियो'}</button>
    </form>
  )
}

export default function Agents({ agents }) {
  return (
    <>
      <Head>
        <title>नेपाली बोल्ने एआई सहायक | Swor AI Voice Agents</title>
        <meta name="description" content="Nepali AI voice agents for business, set up by Swor AI. Answers customer questions in Nepali and English on your website. Try a live demo." />
        <link rel="canonical" href="https://meroadai.com/agents" />
        <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link href="https://fonts.googleapis.com/css2?family=Sora:wght@700;800&family=Manrope:wght@400;500;600;700&family=Noto+Sans+Devanagari:wght@400;600;700;800&display=swap" rel="stylesheet" />
      </Head>
      <div className="page">
        <nav>
          <Link href="/" className="brand">Swor AI</Link>
          <a href={WHATSAPP_URL} target="_blank" rel="noreferrer">WhatsApp गर्नुहोस्</a>
        </nav>
        <main>
          <section className="hero">
            <div>
              <h1>ग्राहकले सोध्छन्। एआईले नेपालीमै जवाफ दिन्छ।</h1>
              <p className="lead">तपाईंको वेबसाइटमा बस्ने सहायक, जो नेपाली र English दुवै बोल्छ। मूल्य, समय र सेवाको बारेमा दिनरात जवाफ दिन्छ।</p>
              <p className="lead">यहीँ कुरा गरेर हेर्नुहोस्। माइक चाहिन्छ, डेमो ३ मिनेटको हुन्छ।</p>
              <a className="cta" href="#start">मेरो व्यवसायको लागि चाहियो</a>
            </div>
            <VoiceAgentDemo agents={agents} whatsappUrl={WHATSAPP_URL} />
          </section>

          <section className="how">
            <h2>कसरी सुरु हुन्छ?</h2>
            <ol>{STEPS.map(([t, d]) => <li key={t}><h3>{t}</h3><p>{d}</p></li>)}</ol>
          </section>

          <section className="start" id="start">
            <div>
              <h2>तपाईंको व्यवसायको लागि कुरा गरौं</h2>
              <p>विवरण पठाउनुहोस्। तपाईंको काम बुझेर मूल्य भन्छौं।</p>
            </div>
            <LeadForm />
          </section>
        </main>
        <footer>© 2026 Swor AI · Kathmandu, Nepal · <Link href="/privacy-policy">Privacy</Link> · <Link href="/terms">Terms</Link></footer>
      </div>

      <style jsx global>{`
        *{box-sizing:border-box;margin:0;padding:0}
        html{scroll-behavior:smooth}
        body{background:#fff;color:#1d1d1f;-webkit-font-smoothing:antialiased}
        .page{font-family:'Manrope','Noto Sans Devanagari',sans-serif}
        .page nav{max-width:1120px;margin:0 auto;padding:16px 24px;display:flex;justify-content:space-between;align-items:center;gap:16px}
        .page nav a{color:#1d1d1f;text-decoration:none;font-weight:600;font-size:15px}
        .page nav .brand{font-family:Sora,sans-serif;font-weight:800;font-size:18px;color:#DC143C}
        .page h1,.page h2,.page h3{font-family:Sora,'Noto Sans Devanagari',sans-serif;font-weight:800;text-wrap:balance}
        .page h1{font-size:clamp(30px,4.4vw,50px);line-height:1.35}
        .page h2{font-size:clamp(24px,3vw,34px);line-height:1.4}
        .hero{max-width:1120px;margin:0 auto;padding:40px 24px 80px;display:grid;grid-template-columns:1.1fr 1fr;gap:56px;align-items:start}
        .hero>div:first-child{padding-top:28px}
        .lead{font-size:18px;line-height:1.8;color:#44444a;margin-top:18px;max-width:34em}
        .cta{display:inline-block;margin-top:28px;padding:14px 22px;border:1.5px solid #1d1d1f;border-radius:12px;color:#1d1d1f;font-weight:700;text-decoration:none}
        .how{background:#f5f5f7;padding:72px 24px}
        .how>*{max-width:1072px;margin-left:auto;margin-right:auto}
        .how ol{list-style:none;counter-reset:s;display:grid;grid-template-columns:repeat(3,1fr);gap:36px;margin-top:32px}
        .how li{counter-increment:s;border-top:2px solid #1d1d1f;padding-top:16px}
        .how h3{font-size:19px;line-height:1.5}
        .how h3:before{content:counter(s,devanagari) '. '}
        .how p{font-size:16px;line-height:1.8;color:#44444a;margin-top:6px}
        .start{max-width:1120px;margin:0 auto;padding:80px 24px;display:grid;grid-template-columns:1fr 1.1fr;gap:56px}
        .start p{font-size:17px;line-height:1.8;color:#44444a;margin-top:12px}
        .start form{display:grid;gap:16px}
        .start label{font-size:15px;font-weight:600;display:grid;gap:6px}
        .start input,.start textarea{font:inherit;font-weight:400;font-size:16px;padding:12px 14px;border:1.5px solid #c9c9d0;border-radius:10px;width:100%;background:#fff;color:#1d1d1f}
        .start button{font:inherit;font-size:17px;font-weight:700;color:#fff;background:#DC143C;border:0;border-radius:12px;padding:15px;cursor:pointer}
        .start button:disabled{opacity:.6}
        .start .err{color:#a30d2a;margin:0;font-size:15px}
        .start .done{font-size:20px;font-weight:700;color:#1d1d1f}
        .page a:focus-visible,.start input:focus-visible,.start textarea:focus-visible,.start button:focus-visible{outline:3px solid #1976D2;outline-offset:2px}
        .page footer{border-top:1px solid #f0f0f0;padding:24px;text-align:center;font-size:14px;color:#6e6e73}
        .page footer a{color:#6e6e73}
        @media (max-width:860px){
          .hero,.start{grid-template-columns:1fr;gap:32px;padding-left:18px;padding-right:18px}
          .hero{padding-top:12px;padding-bottom:56px}
          .hero>div:first-child{padding-top:0}
          .hero .cta{display:none}
          .lead{font-size:17px;margin-top:12px}
          .how ol{grid-template-columns:1fr;gap:24px}
        }
      `}</style>
    </>
  )
}
