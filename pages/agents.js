import Head from 'next/head'
import Link from 'next/link'
import { useEffect, useState } from 'react'
import VoiceAgentDemo from '../components/VoiceAgentDemo'
import { publicVoiceAgents, LIVE_DEMO } from '../lib/voiceAgents'
import { WHATSAPP_URL } from '../lib/knowledge'

export function getStaticProps() {
  return { props: { agents: publicVoiceAgents() } }
}

const TEXT = {
  ne: {
    whatsapp: 'WhatsApp गर्नुहोस्',
    h1: 'ग्राहकले सोध्छन्। एआईले नेपालीमै जवाफ दिन्छ।',
    lead: 'तपाईंको वेबसाइटमा बस्ने सहायक, जो नेपाली र अंग्रेजी दुवै बोल्छ। मूल्य, समय र सेवाको बारेमा दिनरात जवाफ दिन्छ।',
    tryIt: 'दुई प्लान छन्, रेगुलर र प्रिमियम। डेमो हेर्न हामीलाई भन्नुहोस्।',
    cta: 'मेरो व्यवसायको लागि चाहियो',
    how: 'कसरी सुरु हुन्छ?',
    steps: [
      ['हामीलाई भन्नुहोस्', 'ग्राहकले धेरै सोध्ने प्रश्न, मूल्य र खुल्ने समय पठाउनुहोस्।'],
      ['हामी बनाउँछौं', 'तपाईंको व्यवसाय अनुसार एआई तयार गर्छौं। तपाईंले केही सेटअप गर्नु पर्दैन।'],
      ['तपाईं जाँच्नुहोस्', 'आफैं कुरा गरेर हेर्नुहोस्। मिलेपछि मात्र वेबसाइटमा राख्छौं।'],
    ],
    startTitle: 'तपाईंको व्यवसायको लागि कुरा गरौं',
    startText: 'विवरण पठाउनुहोस्। तपाईंको काम बुझेर मूल्य भन्छौं।',
    name: 'तपाईंको नाम', business: 'व्यवसायको नाम', phone: 'फोन वा WhatsApp', note: 'ग्राहकले के धेरै सोध्छन्? (नलेखे पनि हुन्छ)',
    sending: 'पठाउँदै छ…', done: 'धन्यवाद! हामी तपाईंलाई सम्पर्क गर्छौं।',
    errors: {
      missing: 'नाम, व्यवसाय र फोन नम्बर चाहिन्छ।', phone: 'फोन नम्बर मिलेन। फेरि हेर्नुहोस्।',
      limit: 'धेरै पटक पठाइयो। WhatsApp मा लेख्नुहोस्।', other: 'पठाउन सकिएन। फेरि कोसिस गर्नुहोस् वा WhatsApp मा लेख्नुहोस्।',
    },
    privacy: 'प्राइभेसी', terms: 'नियम',
  },
  en: {
    whatsapp: 'WhatsApp us',
    h1: 'Customers ask. AI answers in Nepali.',
    lead: 'A voice assistant for your website that speaks both Nepali and English. It answers questions about prices, hours and services, day and night.',
    tryIt: 'There are two plans, Regular and Premium. Ask us for a demo.',
    cta: 'I want this for my business',
    how: 'How does it start?',
    steps: [
      ['Tell us about your business', 'Send us the questions customers ask most, your prices and your opening hours.'],
      ['We build it', 'We set up the AI around your business. You do not have to set up anything.'],
      ['You test it', 'Talk to it yourself. It goes on your website only after you are happy with it.'],
    ],
    startTitle: 'Let\'s talk about your business',
    startText: 'Send us your details. We will learn how you work and give you a price.',
    name: 'Your name', business: 'Business name', phone: 'Phone or WhatsApp', note: 'What do customers ask most? (optional)',
    sending: 'Sending…', done: 'Thank you! We will contact you.',
    errors: {
      missing: 'Please fill in your name, business and phone number.', phone: 'That phone number does not look right. Please check it.',
      limit: 'Too many requests today. Please message us on WhatsApp.', other: 'Could not send. Try again or message us on WhatsApp.',
    },
    privacy: 'Privacy', terms: 'Terms',
  },
}

function LeadForm({ t }) {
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
      if (r.ok) return setState('done')
      setError(t.errors[d.code] ? d.code : 'other')
      setState('idle')
    } catch {
      setError('other')
      setState('idle')
    }
  }

  if (state === 'done') return <p className="done" role="status">{t.done}</p>
  return (
    <form onSubmit={submit}>
      <label>{t.name}<input required maxLength={80} autoComplete="name" value={form.name} onChange={set('name')} /></label>
      <label>{t.business}<input required maxLength={120} autoComplete="organization" value={form.business} onChange={set('business')} /></label>
      <label>{t.phone}<input required maxLength={30} type="tel" autoComplete="tel" value={form.phone} onChange={set('phone')} /></label>
      <label>{t.note}<textarea rows={3} maxLength={600} value={form.note} onChange={set('note')} /></label>
      {error && <p className="err" role="alert">{t.errors[error]}</p>}
      <button disabled={state === 'sending'}>{state === 'sending' ? t.sending : t.cta}</button>
    </form>
  )
}

export default function Agents({ agents }) {
  const [lang, setLang] = useState('ne')
  const t = TEXT[lang]
  // meroadai.com/agents?lang=en opens in English. Otherwise use the visitor's last choice.
  useEffect(() => {
    let saved = new URLSearchParams(window.location.search).get('lang')
    try { saved = saved || localStorage.getItem('swor_agents_lang') } catch {}
    if (TEXT[saved]) setLang(saved)
  }, [])
  function choose(l) {
    setLang(l)
    try { localStorage.setItem('swor_agents_lang', l) } catch {}
  }
  return (
    <>
      <Head>
        <title>नेपाली बोल्ने एआई सहायक | Swor AI Voice Agents</title>
        <meta name="description" content="Nepali AI voice agents for business, set up by Swor AI. Answers customer questions in Nepali and English on your website. Ask us for a demo." />
        <link rel="canonical" href="https://meroadai.com/agents" />
        <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link href="https://fonts.googleapis.com/css2?family=Sora:wght@700;800&family=Manrope:wght@400;500;600;700&family=Noto+Sans+Devanagari:wght@400;600;700;800&display=swap" rel="stylesheet" />
      </Head>
      <div className="page" lang={lang}>
        <nav>
          <Link href="/" className="brand">Swor AI</Link>
          <div className="right">
            <div className="lang" role="group" aria-label="Language / भाषा">
              <button type="button" lang="ne" aria-pressed={lang === 'ne'} onClick={() => choose('ne')}>नेपाली</button>
              <button type="button" lang="en" aria-pressed={lang === 'en'} onClick={() => choose('en')}>English</button>
            </div>
            <a href={WHATSAPP_URL} target="_blank" rel="noreferrer">{t.whatsapp}</a>
          </div>
        </nav>
        <main>
          <section className="hero">
            <div>
              <h1>{t.h1}</h1>
              <p className="lead">{t.lead}</p>
              <p className="lead">{t.tryIt}</p>
              <a className="cta" href="#start">{t.cta}</a>
            </div>
            <VoiceAgentDemo live={LIVE_DEMO} lang={lang} agents={agents} whatsappUrl={WHATSAPP_URL} />
          </section>

          <section className="how">
            <h2>{t.how}</h2>
            <ol>{t.steps.map(([h, d]) => <li key={h}><h3>{h}</h3><p>{d}</p></li>)}</ol>
          </section>

          <section className="start" id="start">
            <div>
              <h2>{t.startTitle}</h2>
              <p>{t.startText}</p>
            </div>
            <LeadForm t={t} />
          </section>
        </main>
        <footer>© 2026 Swor AI · Kathmandu, Nepal · <Link href="/privacy-policy">{t.privacy}</Link> · <Link href="/terms">{t.terms}</Link></footer>
      </div>

      <style jsx global>{`
        *{box-sizing:border-box;margin:0;padding:0}
        html{scroll-behavior:smooth}
        body{background:#fff;color:#1d1d1f;-webkit-font-smoothing:antialiased}
        .page{font-family:'Manrope','Noto Sans Devanagari',sans-serif}
        .page nav{max-width:1120px;margin:0 auto;padding:16px 24px;display:flex;justify-content:space-between;align-items:center;gap:16px}
        .page nav a{color:#1d1d1f;text-decoration:none;font-weight:600;font-size:15px}
        .page nav .brand{font-family:Sora,sans-serif;font-weight:800;font-size:18px;color:#DC143C}
        .page nav .right{display:flex;align-items:center;gap:18px}
        .lang{display:flex;border:1.5px solid #d2d2d7;border-radius:10px;overflow:hidden}
        .lang button{font:inherit;font-size:14px;font-weight:600;padding:8px 12px;border:0;background:#fff;color:#44444a;cursor:pointer}
        .lang button[aria-pressed=true]{background:#1d1d1f;color:#fff}
        .lang button:focus-visible{outline:3px solid #1976D2;outline-offset:-3px}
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
        .page[lang=en] .how h3:before{content:counter(s) '. '}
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
        @media (max-width:480px){.page nav{padding:14px 18px}.page nav .right{gap:10px}.page nav a{font-size:14px}.lang button{padding:8px 9px;font-size:13px}}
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
