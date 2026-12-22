import Head from 'next/head'
import Link from 'next/link'
import { useState, useEffect, useRef } from 'react'
import HomepageDemoBox from '../components/HomepageDemoBox'
import EditorialHeroBanner from '../components/EditorialHeroBanner'

const FORMSPREE_ID = 'xaqkjezd'

const FEATURED_VOICES = [
  { 
    voice_id: '1zUSi8LeHs9M2mV8X6YS', 
      name: 'Priyanka', 
    label: 'Romantic',
    badge: '🔥 Most Popular',
    photo: '/priyanka.jpg',
    script: '[whispers] कहिलेकाहीँ, सबैभन्दा सुन्दर पलहरू [pause] कुनै योजना बिना नै आउँछन्। [sighs] अनि थाहा हुन्छ, माया भन्नु सँगै हुनु मात्र होइन, मौनतामा पनि एकअर्कालाई महसुस गर्नु रहेछ।'
  },
  { 
    voice_id: 'LK1Sn9bmEczSFI65RF0v', 
    name: 'Sunita', 
    label: 'Nepali Aunty', 
    photo: '/sunita.jpg',
    script: 'हेर न बाबु, समय कति छिटो बित्छ है! [laughs] हिजो जस्तै लाग्छ, तिमीहरू आँगनमा खेलेको। [sighs] जे भए पनि, पहिले तातो चिया खाऊ, बाँकी कुरा बिस्तारै मिल्दै जान्छ नि!'
  },
  { 
    voice_id: 'FszY75334ExxVmg7yl0U', 
    name: 'Dhurundhar', 
    label: 'Narration',
    badge: '💎 Staff Pick',
    photo: '/dhurundhar.jpg',
    script: '[serious] इतिहासका केही रातहरूले सिंगो सभ्यताको भाग्य बदल्छन्। [pause] मध्यरातमा दरबारभित्र एउटा भीषण विस्फोट भयो। [explosion] बिहानसम्म, त्यो साम्राज्यको भविष्य सधैंका लागि बदलियो।'
  },
  { 
    voice_id: 'ecp3DWciuUyW7BYM7II1', 
    name: 'Anika', 
    label: 'Social Media',
    badge: '✨ New',
    photo: '/anika.jpg',
    script: '[excited] साथीहरू, एउटा कुरा थाहा छ? अब भिडियोको लागि घण्टौँ माइक अगाडि बस्नै पर्दैन! [laughs] [mischievously] आफ्नो स्क्रिप्ट लेख्नुस्, मनपर्ने आवाज छान्नुस्, अनि भ्वाइसओभर तयार!'
  },
  { 
    voice_id: 'rHhok70RpCi5GgianXRA', 
    name: 'Rudra', 
    label: 'Romantic Male', 
    photo: '/rudra.jpg',
    script: '[whispers] यदि तिमी भोलि मेरो जीवनमा रहेनौ भने? [pause] [gulps] यो सोच्दा पनि डर लाग्छ। मैले संसारसँग लड्न सक्छु, तर तिमीलाई गुमाउने पीडा कहिल्यै सहन सक्दिनँ।'
  },
  { 
    voice_id: '2W8HrWcBFzCEf5cQQdIL', 
    name: 'Karan', 
    label: 'Documentary', 
    photo: '/karan.jpg',
    script: '[whispers] रातको ठीक दुई बजे, घरको बत्ती निभ्यो। [pause] अँध्यारोमा कसैको पाइला मतिर बढ्दै थियो। अचानक, गोली चल्यो! [gunshot] त्यसपछि सुनिएको आवाजले मेरो सास नै रोकियो।'
  },
]

const ALL_VOICES = [
  { voice_id: '1zUSi8LeHs9M2mV8X6YS', name: 'Priyanka', desc: 'Romantic & Elegant', color: '#FF6B8A', initial: 'P', gender: 'female' },
  { voice_id: 'LK1Sn9bmEczSFI65RF0v', name: 'Sunita', desc: 'Soft Spoken Aunty', color: '#E91E8C', initial: 'S', gender: 'female' },
  { voice_id: 'duDBJHU6G1oq7ZdK4Kxf', name: 'Anjali', desc: 'Motivational', color: '#FF8C42', initial: 'A', gender: 'female' },
  { voice_id: 'TmPeb2hSxdVrThJLywkg', name: 'Vanishree', desc: 'Professional News Anchor', color: '#0077CC', initial: 'V', gender: 'female' },
  { voice_id: 'ttdbme4R1Xu2uQuj8Mcz', name: 'Urvashi', desc: 'Sweet & Lively', color: '#26A69A', initial: 'U', gender: 'female' },
  { voice_id: 'ecp3DWciuUyW7BYM7II1', name: 'Anika', desc: 'Sweet & Lively', color: '#7B2FBE', initial: 'A', gender: 'female' },
  { voice_id: 'f0JpDwzbGK384Dd1WH2s', name: 'Mina', desc: 'Friendly & Polished', color: '#00897B', initial: 'M', gender: 'female' },
  { voice_id: 'Pc57DSBXmCXyEAmow7lW', name: 'Shraddha', desc: 'Credible & Trustworthy', color: '#5C6BC0', initial: 'S', gender: 'female' },
  { voice_id: '6qL48o1LBmtR94hIYAQh', name: 'Monika', desc: 'Suspense & Drama', color: '#1C1C2E', initial: 'M', gender: 'female' },
  { voice_id: 'FszY75334ExxVmg7yl0U', name: 'Dhurundhar', desc: 'Deep & Commanding', color: '#1A3A5C', initial: 'D', gender: 'male' },
  { voice_id: 'WdZjiN0nNcik2LBjOHiv', name: 'Bishnu', desc: 'Wise Documentary Narrator', color: '#4E342E', initial: 'B', gender: 'male' },
  { voice_id: 'CwhRBWXzGAHq8TQ4Fs17', name: 'Rohan', desc: 'Casual & Laid-Back', color: '#546E7A', initial: 'R', gender: 'male' },
  { voice_id: 'TX3LPaxmHKxFdv7VOQHJ', name: 'Arjun', desc: 'Energetic Reels', color: '#F57C00', initial: 'A', gender: 'male' },
  { voice_id: 'g1FVKFidZjHPxXdfA89c', name: 'Vikram', desc: 'Confident & Warm', color: '#2E7D32', initial: 'V', gender: 'male' },
  { voice_id: '2W8HrWcBFzCEf5cQQdIL', name: 'Karan', desc: 'Dark Documentary', color: '#212121', initial: 'K', gender: 'male' },
  { voice_id: 'rHhok70RpCi5GgianXRA', name: 'Rudra', desc: 'Intense & Romantic', color: '#880E4F', initial: 'R', gender: 'male' },
  { voice_id: '34lPwSZ54D8fWbX1aHzk', name: 'Suraj', desc: 'Upbeat TV Announcer', color: '#FFA000', initial: 'S', gender: 'male' },
  { voice_id: 'gU0LNdkMOQCOrPrwtbee', name: 'Saurav', desc: 'Sports Commentator', color: '#B71C1C', initial: 'S', gender: 'male' },
  { voice_id: 'BtWabtumIemAotTjP5sk', name: 'Prakash', desc: 'Clear & Professional', color: '#37474F', initial: 'P', gender: 'male' },
  { voice_id: 'e6h2ged6ThVk1jTnIwnC', name: 'Ridhi', desc: 'Elegant Ad Narration', color: '#00ACC1', initial: 'R', gender: 'female' },
  { voice_id: 'm3yAHyFEFKtbCIM5n7GF', name: 'Asha', desc: 'Conversational & Bright', color: '#D81B60', initial: 'A', gender: 'female' },
  { voice_id: '6fZce9LFNG3iEITDfqZZ', name: 'Chameli', desc: 'Gen Z & Modern Reels', color: '#E91E63', initial: 'C', gender: 'female' },
  { voice_id: '7PoJrtDD6yvTa56HTDt1', name: 'Kritika', desc: 'UGC & Influencer Content', color: '#FF4081', initial: 'K', gender: 'female' },
  { voice_id: 'A6TsrDqI2qlO9AWAfZHY', name: 'Shreya', desc: 'Sultry Adult Narration', color: '#AD1457', initial: 'S', gender: 'female' },
  { voice_id: 'YDCfZMLWcUmsGvqHq0rS', name: 'Reshma', desc: 'Femme Fatale', color: '#6A1B9A', initial: 'R', gender: 'female' },
  { voice_id: 'nz8zH5px6I7CAT1IHAwU', name: 'Aryan', desc: 'Luxury Ads & Commercials', color: '#1B5E20', initial: 'A', gender: 'male' },
  { voice_id: 'CXoGcuszI2UkuF6sqV8W', name: 'Nisha', desc: 'Premium Female Commercial', color: '#F06292', initial: 'N', gender: 'female' },
  { voice_id: 'wAGzRVkxKEs8La0lmdrE', name: 'Sanjay', desc: 'Mature Deep & Intriguing', color: '#263238', initial: 'S', gender: 'male' },
  { voice_id: 'Df0A8fHl2LOO7kDNIlpg', name: 'Chandramukhi', desc: 'Mysterious & Powerful', color: '#4A148C', initial: 'C', gender: 'female' },
  { voice_id: 'zA6D7RyKdc2EClouEMkP', name: 'Sonia', desc: 'Tranquil ASMR & Meditation', color: '#26A69A', initial: 'S', gender: 'female' },
  { voice_id: 'GL7nHO5mDrxcHlJPJK5T', name: 'Veronika', desc: 'Serene ASMR Whispering', color: '#80CBC4', initial: 'V', gender: 'female' },
]

export default function Landing() {
  const [email, setEmail] = useState('')
  const [status, setStatus] = useState('idle')
  const [scrolled, setScrolled] = useState(false)
  const [isNepali, setIsNepali] = useState(false)
  const [filter, setFilter] = useState('all')
  const [playingId, setPlayingId] = useState(null)
  const [activeScript, setActiveScript] = useState(null)
  const audioRef = useRef(null)
  const [isMobile, setIsMobile] = useState(false)
const [founderLang, setFounderLang] = useState('en');
const [calcPack, setCalcPack] = useState('starter')
const [calcDuration, setCalcDuration] = useState(30)
const [calcCustom, setCalcCustom] = useState('')
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40)
    window.addEventListener('scroll', onScroll)
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth <= 768)
    checkMobile()
    window.addEventListener('resize', checkMobile)
    return () => window.removeEventListener('resize', checkMobile)
  }, [])

  useEffect(() => {
    window.googleTranslateElementInit = function () {
      new window.google.translate.TranslateElement(
        { pageLanguage: 'en', includedLanguages: 'ne', autoDisplay: false },
        'gt_element'
      )
    }
    const s = document.createElement('script')
    s.src = '//translate.google.com/translate_a/element.js?cb=googleTranslateElementInit'
    s.async = true
    document.body.appendChild(s)
  }, [])

  function toggleLanguage() {
    if (!isNepali) {
      const combo = document.querySelector('.goog-te-combo')
      if (combo) { combo.value = 'ne'; combo.dispatchEvent(new Event('change')); setIsNepali(true) }
    } else {
      document.cookie = 'googtrans=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;'
      document.cookie = `googtrans=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/; domain=${window.location.hostname}`
      window.location.reload()
    }
  }

function playPreview(voiceId) {
    if (playingId === voiceId) {
      audioRef.current?.pause()
      audioRef.current = null
      setPlayingId(null)
      setActiveScript(null)
      return
    }
    audioRef.current?.pause()
    const audio = new Audio(`/previews/${voiceId}.mp3`)
    audioRef.current = audio
    audio.play()
    setPlayingId(voiceId)
    const voice = FEATURED_VOICES.find(v => v.voice_id === voiceId)
    setActiveScript(voice?.script || null)
    audio.onended = () => { setPlayingId(null); setActiveScript(null) }
    audio.onerror = () => { setPlayingId(null); setActiveScript(null) }
  }

const filtered = ALL_VOICES.filter(v => {
  if (filter === 'all') return true
  if (filter === 'female') return v.gender === 'female'
  if (filter === 'male') return v.gender === 'male'
  if (filter === 'news') return ['Vanishree','Urvashi','Bishnu','Dhurundhar','Karan','Prakash'].includes(v.name)
  if (filter === 'social') return ['Arjun','Anika','Rohan','Suraj','Saurav','Chameli','Kritika'].includes(v.name)
  if (filter === 'romantic') return ['Priyanka','Rudra','Sunita','Monika','Shreya','Reshma'].includes(v.name)
  if (filter === 'business') return ['Ridhi','Shraddha','Vikram','Anjali','Aryan','Nisha'].includes(v.name)
  if (filter === 'conversational') return ['Asha','Mina'].includes(v.name)
  if (filter === 'dark') return ['Sanjay','Chandramukhi'].includes(v.name)
  if (filter === 'asmr') return ['Sonia','Veronika'].includes(v.name)
  return true
})
  async function handleSubmit(e) {
    e.preventDefault()
    setStatus('loading')
    try {
      const formData = new FormData(e.target)
      const data = Object.fromEntries(formData.entries())
      data.email = email
      const res = await fetch(`https://formspree.io/f/${FORMSPREE_ID}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(data),
      })
      setStatus(res.ok ? 'success' : 'error')
    } catch { setStatus('error') }
  }

  return (
    <>
      <Head>
    <link rel="canonical" href="https://meroadai.com" />
    <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
        <title>Swor AI — Nepal's #1 Nepali AI Voice Generator & Text to Speech</title>
<meta name="description" content="Nepal's #1 Nepali AI voice generator and text to speech platform. Generate professional Nepali voiceovers for TikTok, YouTube, news and ads using 30 natural AI voices. Free preview, no signup needed. Pay with eSewa or Khalti. Try free at meroadai.com" />
<meta name="keywords" content="nepali text to speech, nepali ai voice generator, nepali voiceover, nepali tts free, ai nepali voice, swor ai, meroadai, nepali voice generator, nepali youtube voiceover, nepali tiktok voiceover, nepali ai music, devanagari text to speech" />
        <meta name="keywords" content="Nepali AI voice generator, नेपाली voiceover, Nepali subtitle generator, AI Nepali text to speech, Swor AI" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link href="https://fonts.googleapis.com/css2?family=Sora:wght@400;500;600;700;800&family=Manrope:wght@400;500;600;700&family=Righteous&display=swap" rel="stylesheet" />
      </Head>

      <style>{`
  *{box-sizing:border-box;margin:0;padding:0}
  @keyframes pulse{0%,100%{opacity:1}50%{opacity:0.4}}
        html{scroll-behavior:smooth}
        body{font-family:'Manrope',sans-serif;background:#fff;color:#1d1d1f;-webkit-font-smoothing:antialiased}
        a{text-decoration:none;color:inherit}
        .goog-te-banner-frame,.skiptranslate{display:none!important}
        #gt_element{display:none}
        body{top:0!important}

        @keyframes fadeUp{from{opacity:0;transform:translateY(22px)}to{opacity:1;transform:translateY(0)}}
        @keyframes pulse{0%,100%{transform:scale(1)}50%{transform:scale(1.1)}}
        @keyframes shimmer{0%{background-position:200% center}100%{background-position:-200% center}}
        @keyframes glow{0%,100%{text-shadow:0 0 20px rgba(220,20,60,.3)}50%{text-shadow:0 0 40px rgba(220,20,60,.6),0 0 80px rgba(255,106,138,.2)}}

        .fu{animation:fadeUp .65s ease both}
        .fu1{animation-delay:.08s}.fu2{animation-delay:.18s}.fu3{animation-delay:.28s}.fu4{animation-delay:.4s}

        .swor-brand{
          font-family:'Righteous',sans-serif;
          font-size:clamp(52px,8vw,110px);
          font-weight:400;
          background:linear-gradient(135deg,#DC143C 0%,#FF3366 25%,#FF6B8A 50%,#FF9500 75%,#FFB347 100%);
          background-size:200% auto;
          -webkit-background-clip:text;
          -webkit-text-fill-color:transparent;
          background-clip:text;
          animation:shimmer 4s linear infinite,glow 3s ease-in-out infinite;
          letter-spacing:4px;
          line-height:1;
          text-align:center;
        }

        .btn-primary{background:#DC143C;color:#fff;border:none;padding:14px 30px;border-radius:12px;font-size:15px;font-weight:700;font-family:'Sora',sans-serif;cursor:pointer;transition:all .15s;box-shadow:0 4px 18px rgba(220,20,60,.25)}
        .btn-primary:hover{transform:translateY(-2px);box-shadow:0 8px 28px rgba(220,20,60,.35)}
        .btn-secondary{background:#f5f5f7;color:#1d1d1f;border:none;padding:14px 30px;border-radius:12px;font-size:15px;font-weight:600;font-family:'Sora',sans-serif;cursor:pointer;transition:background .15s}
        .btn-secondary:hover{background:#e8e8ed}

        .voice-card{background:#fff;border:1.5px solid #f0f0f0;border-radius:14px;padding:14px 16px;display:flex;align-items:center;gap:12px;cursor:pointer;transition:all .2s}
        .voice-card:hover{border-color:rgba(220,20,60,.2);box-shadow:0 4px 20px rgba(0,0,0,.07);transform:translateY(-2px)}

        .hero-voice-card{border-radius:16px;padding:12px 14px;display:flex;align-items:center;gap:12px;background:rgba(255,255,255,0.95);backdrop-filter:blur(12px);border:1px solid rgba(255,255,255,0.9);box-shadow:0 4px 24px rgba(0,0,0,.1);cursor:pointer;transition:all .2s}
        .hero-voice-card:hover{transform:translateY(-4px);box-shadow:0 12px 36px rgba(0,0,0,.14)}

        .play-btn{width:34px;height:34px;border-radius:50%;display:flex;align-items:center;justify-content:center;border:none;cursor:pointer;flex-shrink:0;transition:all .15s;font-size:12px;margin-left:auto}
        .filter-btn{padding:8px 20px;border-radius:24px;border:1.5px solid #e8e8ed;background:#fff;font-size:13px;font-weight:600;cursor:pointer;transition:all .15s;font-family:'Sora',sans-serif;color:#555}
        .filter-btn.on{background:#1d1d1f;color:#fff;border-color:#1d1d1f}
        .lang-btn{background:transparent;border:1.5px solid #d2d2d7;border-radius:20px;padding:5px 14px;font-size:12px;font-weight:700;cursor:pointer;transition:all .15s;font-family:'Sora',sans-serif;color:#555}
        .lang-btn:hover,.lang-btn.on{background:#DC143C;border-color:#DC143C;color:#fff}
        .lang-btn-scroll{border-color:#e0e0e0;color:#555}
        .lang-btn-scroll:hover,.lang-btn-scroll.on{background:#DC143C;border-color:#DC143C;color:#fff}
        .email-input{width:100%;padding:15px 20px;border:2px solid #e8e8ed;border-radius:12px;font-size:16px;font-family:'Manrope',sans-serif;outline:none;transition:border-color .2s;background:rgba(255,255,255,.06);color:#fff;border-color:rgba(255,255,255,.15)}
        .email-input:focus{border-color:#DC143C}
        .email-input::placeholder{color:rgba(255,255,255,.35)}
        .feature-card{background:#f8f8f8;border-radius:20px;padding:32px 28px;transition:all .25s}
        .feature-card:hover{transform:translateY(-4px);box-shadow:0 16px 48px rgba(0,0,0,.08)}

        @keyframes swBar{0%{transform:scaleX(0)}55%,100%{transform:scaleX(1)}}
        @keyframes swReady{0%,50%{opacity:0}58%,92%{opacity:1}100%{opacity:0}}
        @keyframes swDot{0%,100%{opacity:1}50%{opacity:.35}}
        @keyframes swWave{0%,100%{transform:scaleY(.4)}50%{transform:scaleY(1)}}
        .sw-bar{transform-origin:left center;animation:swBar 6s ease-in-out infinite}
        .sw-ready{animation:swReady 6s ease-in-out infinite}
        .sw-dot{animation:swDot 1.2s ease-in-out infinite}
        @keyframes swLayer{0%{opacity:0}3%,43%{opacity:1}49%,100%{opacity:0}}
        @keyframes swPop{0%,2%{opacity:0;transform:translateY(8px) scale(.85)}5%{opacity:1;transform:translateY(0) scale(1.12)}8%,40%{opacity:1;transform:translateY(0) scale(1)}44%,100%{opacity:0;transform:translateY(0) scale(1)}}
        @keyframes swPlay{from{transform:translateX(-100%)}to{transform:translateX(0)}}
        @keyframes swPan{from{transform:scale(1.02) translateX(0)}to{transform:scale(1.16) translateX(-4%)}}
        .sw-layer{animation:swLayer 8s ease-in-out infinite backwards}
        .sw-layer-b{animation-delay:4s}
        .sw-w{display:inline-block;margin:0 2px;animation:swPop 8s ease-out infinite backwards}
        .sw-play{animation:swPlay 8s linear infinite}
        .sw-pan{animation:swPan 8s ease-in-out infinite alternate}
        .sw-wave{transform-origin:center bottom;animation:swWave 1.1s ease-in-out infinite}
        @media (max-width:900px){.nav-wide{display:none}}
        @media (max-width:768px){.hero-voice-card{gap:6px!important}.hero-voice-card .play-btn{width:28px;height:28px;font-size:10px}}
        @media (prefers-reduced-motion:reduce){
          .sw-bar,.sw-ready,.sw-dot,.sw-wave,.sw-layer,.sw-w,.sw-play,.sw-pan{animation:none!important}
        }

        .faq-q{display:flex;align-items:center;justify-content:space-between;gap:16px;padding:20px 0;cursor:pointer;list-style:none}
        .faq-q::-webkit-details-marker{display:none}
        .faq-q:focus-visible{outline:2px solid #DC143C;outline-offset:2px;border-radius:6px}
        .faq-plus{flex-shrink:0;width:28px;height:28px;border-radius:50%;background:#f5f5f7;display:flex;align-items:center;justify-content:center;font-size:18px;font-weight:700;color:#DC143C;transition:transform .2s}
        details[open] .faq-plus{transform:rotate(45deg)}
      `}</style>

      <div id="gt_element" />

      {/* ══ NAV ══ */}
      <nav style={{
        position:'fixed',top:0,left:0,right:0,zIndex:200,
        background:scrolled?'rgba(255,255,255,.95)':'transparent',
        backdropFilter:scrolled?'blur(20px)':'none',
        borderBottom:scrolled?'1px solid rgba(0,0,0,.06)':'none',
        transition:'all .3s',padding:isMobile?'0 14px':'0 32px',height:isMobile?56:62,
        display:'flex',alignItems:'center',justifyContent:'space-between'
      }}>
        <Link href="/" style={{display:'flex',alignItems:'center',gap:8,flexShrink:0,whiteSpace:'nowrap'}}>
          <div style={{width:30,height:30,borderRadius:8,background:'linear-gradient(135deg,#DC143C,#FF6B8A)',display:'flex',alignItems:'center',justifyContent:'center',fontSize:13,color:'#fff',fontWeight:800}}>S</div>
          <span style={{fontSize:15,fontWeight:700,fontFamily:'Sora,sans-serif',letterSpacing:'-0.3px',color:scrolled?'#1d1d1f':'#1d1d1f'}}>Swor AI</span>
        </Link>
        <div style={{display:'flex',alignItems:'center',gap:isMobile?8:10}}>
          <button onClick={toggleLanguage} className={`lang-btn${scrolled?' lang-btn-scroll':''}${isNepali?' on':''}`}>
            {isNepali?'English':'नेपाली'}
          </button>
{!isMobile && <>
  <a href="#voices" style={{fontSize:13,fontWeight:600,color:'#555',textDecoration:'none',marginRight:4}}>Voices</a>
  <a href="#pricing" style={{fontSize:13,fontWeight:600,color:'#555',textDecoration:'none',marginRight:4}}>Pricing</a>
  <a className="nav-wide" href="#faq" style={{fontSize:13,fontWeight:600,color:'#555',textDecoration:'none',marginRight:4}}>FAQ</a>
  <Link className="nav-wide" href="/elevenlabs-alternative-nepal" style={{fontSize:13,fontWeight:600,color:'#555',textDecoration:'none',marginRight:4}}>Compare</Link>
  <Link href="/agents" style={{fontSize:13,fontWeight:600,color:'#555',textDecoration:'none',marginRight:4,whiteSpace:'nowrap'}}>Voice Agents</Link>
  <Link href="/for-business"><button style={{background:'#7B2FBE',color:'#fff',border:'none',padding:'9px 20px',borderRadius:10,fontSize:13,fontWeight:700,cursor:'pointer',marginRight:4}}>For Business</button></Link>
</>}
{!isMobile && <Link href="/reviews"><button style={{background:'transparent',color:'#555',border:'1.5px solid #e8e8ed',padding:isMobile?'7px 12px':'9px 20px',borderRadius:10,fontSize:isMobile?11:13,fontWeight:700,cursor:'pointer',marginRight:4}}>Reviews</button></Link>}
<Link href="/voiceover"><button className="btn-primary" style={{padding:isMobile?'8px 14px':'9px 20px',fontSize:isMobile?13:13,whiteSpace:'nowrap'}}>{isMobile?'Try Free →':'🎙️ Try Free →'}</button></Link>
        </div>
      </nav>

      {/* ══ HERO ══ */}
      <section style={{minHeight:'100vh',display:'flex',flexDirection:'column',alignItems:'center',padding:isMobile?'80px 16px 40px':'90px 48px 60px',background:'linear-gradient(160deg,#fff 0%,#fff5f7 40%,#fff8f0 70%,#fff 100%)',position:'relative',overflow:'hidden'}}>
        <div style={{position:'absolute',top:'5%',left:'50%',transform:'translateX(-50%)',width:800,height:800,borderRadius:'50%',background:'radial-gradient(circle,rgba(220,20,60,.04) 0%,transparent 65%)',pointerEvents:'none'}} />
        <div style={{position:'absolute',top:'20%',right:'5%',width:300,height:300,borderRadius:'50%',background:'radial-gradient(circle,rgba(255,149,0,.05) 0%,transparent 70%)',pointerEvents:'none'}} />

        {/* SWOR AI Brand Name */}
        <div className="fu" style={{marginBottom:8,position:'relative',zIndex:1}}>
          <div className="swor-brand">SWOR AI</div>
        </div>

        {/* Two column layout */}
        <div style={{display:'grid',gridTemplateColumns:isMobile?'minmax(0,1fr)':'1fr 1fr',gap:isMobile?24:48,alignItems:'center',width:'100%',maxWidth:1100,position:'relative',zIndex:1,marginTop:32}}>

          {/* LEFT */}
          <div>
          <div className="fu fu1" style={{display:'inline-flex',alignItems:'center',gap:6,background:'rgba(220,20,60,.08)',border:'1px solid rgba(220,20,60,.2)',borderRadius:20,padding:'5px 14px',fontSize:11,fontWeight:700,color:'#DC143C',letterSpacing:'0.08em',textTransform:'uppercase',marginBottom:18}}>
  Nepal's #1 Nepali AI Voice Generator &amp; Text to Speech Platform
</div>
<h1 className="fu fu2" style={{fontFamily:'Sora,sans-serif',fontSize:isMobile?'20px':'clamp(28px,3.8vw,50px)',fontWeight:800,lineHeight:1.15,letterSpacing:'-1.2px',marginBottom:20,color:'#1d1d1f'}}>
  Studio-Quality Nepali Voiceovers{' '}
  <span style={{color:'#DC143C',fontStyle:'italic'}}>in Seconds.</span><br/>
  No mic. No studio. Just type and generate.
</h1>
<p className="fu fu3" style={{fontSize:16,color:'#6e6e73',lineHeight:1.75,marginBottom:32,maxWidth:440}}>
  Turn <span style={{fontFamily:'Noto Sans Devanagari, sans-serif',color:'#1d1d1f'}}>देवनागरी</span> text into 30+ natural-sounding Nepali voices for your{' '}
  <strong style={{color:'#1d1d1f'}}>TikToks, Reels, YouTube videos, and ads</strong>.
  Studio-grade narration in under 10 seconds — without expensive recording gear or robotic accents.
</p>
            {/* Voice agents: phones only, because the phone menu has no room for the link */}
            {isMobile && (
              <Link href="/agents" style={{display:'flex',alignItems:'center',gap:12,background:'#1d1d1f',borderRadius:14,padding:'14px 16px',marginBottom:12,textDecoration:'none'}}>
                <span style={{fontSize:22,flexShrink:0}} aria-hidden="true">📞</span>
                <span style={{flex:1,minWidth:0}}>
                  <span style={{display:'block',fontSize:14,fontWeight:800,color:'#fff'}}>New: AI Voice Agents for business</span>
                  <span style={{display:'block',fontSize:12.5,color:'rgba(255,255,255,.8)',marginTop:3,fontWeight:500}}>Answers your customers in Nepali. Talk to it free.</span>
                </span>
                <span style={{color:'#fff',fontSize:18,fontWeight:800,flexShrink:0}} aria-hidden="true">→</span>
              </Link>
            )}
            {/* Music announcement */}
          <div style={{display:'flex',alignItems:'center',gap:12,background:'linear-gradient(135deg,#5B2D9E,#7B3FBE)',border:'1px solid rgba(107,63,190,.4)',borderRadius:14,padding:'14px 20px',marginBottom:20,flexWrap:'wrap',boxShadow:'0 4px 20px rgba(107,63,190,.25)'}}>
              <span style={{fontSize:22,flexShrink:0}}>🎵</span>
              <div style={{flex:1,minWidth:0}}>
                <div style={{fontSize:isMobile?13:15,fontWeight:800,color:'#fff',letterSpacing:'-0.3px'}}>Now also: Generate original Nepali music</div>
                <div style={{fontSize:isMobile?12:14,color:'rgba(255,255,255,.8)',marginTop:3,fontWeight:500}}>Type a prompt. Get a royalty-free Nepali song in seconds.</div>
              </div>
              <Link href="/tool"><button style={{background:'#fff',color:'#6B3FBE',border:'none',padding:'8px 16px',borderRadius:8,fontSize:13,fontWeight:800,cursor:'pointer',flexShrink:0,whiteSpace:'nowrap'}}>Try Free Music →</button></Link>
            </div>
            <div className="fu fu4" style={{display:'flex',gap:12,flexWrap:'wrap',marginBottom:20}}>
              <Link href="/tool"><button className="btn-primary">🎙️ Generate Free Nepali Voiceover →</button></Link>
              <a href="#homepage-demo"><button className="btn-secondary">▶ Listen to Sample</button></a>
            </div>
            <div style={{display:'flex',flexWrap:'wrap',gap:'6px 20px',fontSize:12,color:'#6e6e73',fontWeight:600}}>
              <span>✓ Free trial credits included</span>
              <span>✓ No monthly subscription</span>
              <span>✓ Credits never expire</span>
              <span>✓ eSewa &amp; Khalti supported</span>
            </div>
          </div>

          {/* RIGHT — Badge + Voice Cards */}
          <div>
            <div style={{textAlign:'center',marginBottom:14}}>
              <div style={{display:'inline-flex',alignItems:'center',gap:8,background:'rgba(220,20,60,.08)',border:'1px solid rgba(220,20,60,.2)',borderRadius:20,padding:'6px 16px',fontSize:12,fontWeight:700,color:'#DC143C',letterSpacing:'0.06em',textTransform:'uppercase'}}>
                ▶ &nbsp;Test Demo Below — Click Any Voice
              </div>
            </div>
            <div style={{display:'grid',gridTemplateColumns:isMobile?'repeat(2,minmax(0,1fr))':'1fr 1fr',gap:isMobile?6:10,width:'100%'}}>
            {FEATURED_VOICES.map((v,i)=>(
              <div
                key={v.voice_id}
                className="hero-voice-card"
                onClick={()=>playPreview(v.voice_id)}
                style={{animation:`fadeUp .6s ease ${i*0.08}s both`,padding:isMobile?'10px 8px':'16px 18px'}}
              >
                <div style={{width:isMobile?36:64,height:isMobile?36:64,borderRadius:isMobile?10:14,overflow:'hidden',flexShrink:0,border:'2px solid rgba(220,20,60,.1)'}}>
                  <img
                    src={v.photo}
                    alt={v.name}
                    style={{width:'100%',height:'100%',objectFit:'cover'}}
                    onError={e=>{e.target.style.display='none';e.target.parentNode.style.background='linear-gradient(135deg,#DC143C,#FF6B8A)';e.target.parentNode.innerHTML=`<span style="color:#fff;font-weight:700;font-size:16px;display:flex;align-items:center;justify-content:center;width:100%;height:100%">${v.name[0]}</span>`}}
                  />
                </div>
                              <div style={{flex:1,minWidth:0}}>
                  <div style={{display:'flex',alignItems:'center',gap:6,flexWrap:'wrap'}}>
                    <div style={{fontSize:isMobile?12:13,fontWeight:700,color:'#1d1d1f',lineHeight:1.2,overflow:isMobile?'visible':'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{v.name}</div>
                    {v.badge && <span style={{fontSize:10,fontWeight:700,background:'#fff3f5',color:'#DC143C',borderRadius:6,padding:'2px 6px',whiteSpace:isMobile?'normal':'nowrap'}}>{v.badge}</span>}
                  </div>
                  <div style={{fontSize:11,color:'#999',marginTop:1}}>{v.label}</div>
                </div>
                <button
                  className="play-btn"
                  style={{
                    background:playingId===v.voice_id?'#DC143C':'#f5f5f7',
                    color:playingId===v.voice_id?'#fff':'#555',
                    animation:playingId===v.voice_id?'pulse 1s infinite':''
                  }}
                >
                  {playingId===v.voice_id?'■':'▶'}
                </button>
              </div>
                    ))}
            </div>

            {/* REVEAL UI — Script popup */}
            {activeScript && (
              <div style={{
                marginTop:16,
                background:'linear-gradient(135deg,#1d1d1f,#2d1020)',
                borderRadius:16,
                padding:'16px 20px',
                border:'1px solid rgba(220,20,60,.3)',
                animation:'fadeUp .3s ease',
                maxWidth:640,
                margin:'16px auto 0',
              }}>
                <div style={{fontSize:10,fontWeight:700,color:'rgba(220,20,60,.7)',letterSpacing:'0.1em',textTransform:'uppercase',marginBottom:10}}>
                  🎙️ Script — See how emotion tags work
                </div>
                <div style={{fontSize:13,fontFamily:'Noto Sans Devanagari, Manrope, sans-serif',color:'rgba(255,255,255,.85)',lineHeight:1.9}}>
                  {activeScript.split(/(\[[^\]]+\])/g).map((part, i) => 
                    /^\[[^\]]+\]$/.test(part) ? (
                      <span key={i} style={{
                        color:'#DC143C',
                        fontWeight:700,
                        fontFamily:'Courier New, monospace',
                        fontSize:12,
                        background:'rgba(220,20,60,.12)',
                        padding:'1px 6px',
                        borderRadius:6,
                        margin:'0 2px',
                      }}>{part}</span>
                    ) : (
                      <span key={i}>{part}</span>
                    )
                  )}
                </div>
                <div style={{fontSize:11,color:'rgba(255,255,255,.3)',marginTop:10}}>
                  Tap any voice card to hear it speak this script ✨
                </div>
              </div>
            )}

          </div>
        </div>
      </section>

{/* ══ EDITORIAL HERO BANNER ══ */}
<EditorialHeroBanner />

{/* ══ HOMEPAGE DEMO BOX ══ */}
<section id="homepage-demo" style={{padding:isMobile?'40px 16px':'60px 48px',background:'#fff',borderTop:'1px solid #f0f0f0'}}>
        <div style={{maxWidth:640,margin:'0 auto'}}>
          <div style={{textAlign:'center',marginBottom:28}}>
            <div style={{display:'inline-flex',alignItems:'center',gap:6,background:'rgba(220,20,60,.08)',border:'1px solid rgba(220,20,60,.15)',borderRadius:20,padding:'5px 14px',fontSize:12,fontWeight:700,color:'#DC143C',marginBottom:12}}>
              🎙️ TRY FREE — NO SIGNUP NEEDED
            </div>
         <h2 style={{fontFamily:'Sora,sans-serif',fontSize:isMobile?'20px':'clamp(20px,3vw,30px)',fontWeight:800,letterSpacing:'-0.8px',marginBottom:8}}>
  Try a Free Voice Sample
</h2>
<div style={{fontSize:14,color:'#6e6e73',lineHeight:1.65}}>
  Test any voice with this quick preview! Upgrade to any pack to unlock all 30+ natural Nepali voices, full-length audio generation, and HD downloads.
  <br /><br />
  <span style={{fontFamily:'Noto Sans Devanagari, sans-serif'}}>
    यो छोटो नमुनाबाट आवाजको गुणस्तर सुन्नुहोस्! जुनसुकै प्याक रोजेर २० भन्दा बढी प्राकृतिक नेपाली आवाजहरू र सम्पूर्ण फिचरहरू प्रयोग गर्नुहोस्।
  </span>
</div>
          </div>
          <HomepageDemoBox isMobile={isMobile} />
        </div>
      </section>

{/* ══ REVIEWS — COMBINED ══ */}
<section style={{padding:isMobile?'40px 16px':'60px 48px',background:'#fff',borderTop:'1px solid #f0f0f0'}}>
  <div style={{maxWidth:1100,margin:'0 auto'}}>
    <div style={{textAlign:'center',marginBottom:32}}>
      <div style={{display:'inline-flex',alignItems:'center',gap:6,background:'rgba(52,199,89,.08)',border:'1px solid rgba(52,199,89,.2)',borderRadius:20,padding:'6px 16px',fontSize:12,fontWeight:700,color:'#34C759',marginBottom:12}}>
        ✓ Verified Customer Reviews
      </div>
      <h2 style={{fontFamily:'Sora,sans-serif',fontSize:'clamp(20px,3vw,32px)',fontWeight:800,letterSpacing:'-0.8px',marginBottom:8}}>
        What Our Customers Say
      </h2>
      <p style={{fontSize:14,color:'#6e6e73'}}>
        Real Nepali creators sharing their experience with Swor AI
      </p>
    </div>

    <div style={{display:'flex',flexDirection:isMobile?'column':'row',gap:24,alignItems:'stretch'}}>

     {/* LEFT — Reviews (static list, each review shown once) */}
<div style={{flex:1,maxHeight:isMobile?'none':500,overflowY:isMobile?'visible':'auto'}}>
  <div style={{display:'flex',flexDirection:'column',gap:16}}>
    {[
      { name:'Sujan Karmacharya', text:'I love this Swor AI platform so much. It makes our work easier and convenient. I have also suggested this to my friends!', color:'#DC143C' },
      { name:'Birendra Chaudhary', text:'Voiceover garna ko lagi yo AI Swor dherai ramro chha. Ajasamma maile dekheko euta matra yesto app ho, jasko voice tone dherai ramro ra gunasthariya chha.', color:'#2E7D32' },
      { name:'Adopt a Dog Nepal', text:'नेपाली भाषामा यति स्वाभाविक, स्पष्ट र भावना व्यक्त गर्न सक्ने AI आवाज मैले पहिले कहिल्यै प्रयोग गरेको थिएन। स्वर AI एउटा हुनै पर्ने टुल हो!', color:'#FF6B8A' },
      { name:'Nabin • Digital Marketer', text:'Swor AI prayog garna thalepachi mero ad ko conversion rate hwattai badheko chha. Nepal ka pratyek marketers ka lagi euta anibarya tool ho!', color:'#FF9500' },
      { name:'Sonam • Content Creator', text:'Swor AI le mero kaam dherai sahaj banaidiyeko chha. 30 bhanda badhi Nepali AI aawajharu yati natural suninchhan ki audience le pharak nai chhutyauna sakdainan!', color:'#7B2FBE' },
    ].map((r, i) => (
      <div key={i} style={{background:'#f8f8f8',border:'1px solid #e8e8ed',borderRadius:16,padding:'16px 20px',flexShrink:0}}>
        <div style={{fontSize:13,marginBottom:8}}>⭐⭐⭐⭐⭐</div>
        <p style={{fontSize:13,color:'#1d1d1f',lineHeight:1.7,marginBottom:12,fontFamily:'Noto Sans Devanagari, Manrope, sans-serif'}}>"{r.text}"</p>
        <div style={{display:'flex',alignItems:'center',gap:8}}>
          <div style={{width:28,height:28,borderRadius:'50%',background:r.color,display:'flex',alignItems:'center',justifyContent:'center',fontSize:12,fontWeight:700,color:'#fff',flexShrink:0}}>{r.name[0]}</div>
          <div style={{fontSize:12,fontWeight:700,color:'#1d1d1f'}}>{r.name}</div>
        </div>
      </div>
    ))}
  </div>
</div>

{/* RIGHT — Video review */}
      <div style={{
        flexShrink:0,
        width:isMobile?'100%':280,
        height:500,
        borderRadius:16,
        overflow:'hidden',
        boxShadow:'0 20px 60px rgba(0,0,0,.15)'
      }}>
        <iframe
          src="https://www.youtube.com/embed/YMDYghSAT_4"
          title="Swor AI Customer Review"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
          style={{
            width:'100%',
            height:'100%',
            border:'none',
            display:'block'
          }}
        />
      </div>

    </div>

    <div style={{textAlign:'center',marginTop:24}}>
      <a href="/reviews" style={{fontSize:14,fontWeight:700,color:'#DC143C',textDecoration:'none'}}>
        Read all customer reviews →
      </a>
    </div>
  </div>
</section>
      {/* ══ VOICE LIBRARY ══ */}
      <section id="voices" style={{padding:isMobile?'60px 16px':'100px 48px',background:'#fff'}}>        <div style={{maxWidth:1100,margin:'0 auto'}}>
          <div style={{textAlign:'center',marginBottom:48}}>
            <h2 style={{fontFamily:'Sora,sans-serif',fontSize:'clamp(26px,3.5vw,44px)',fontWeight:800,letterSpacing:'-1px',marginBottom:14}}>
              The most natural{' '}
              <span style={{color:'#DC143C',fontFamily:'Noto Sans Devanagari, sans-serif'}}>नेपाली</span>{' '}
              voices
            </h2>
            <p style={{fontSize:16,color:'#6e6e73',marginBottom:32,lineHeight:1.65}}>
              Choose the perfect voice — click <strong style={{color:'#1d1d1f'}}>▶</strong> to preview any voice instantly
            </p>
<div style={{display:'flex',flexDirection:'column',alignItems:'center',gap:10}}>
  {/* Row 1 — Gender filters */}
  <div style={{display:'flex',gap:8,justifyContent:'center'}}>
    {[['all','All'],['female','Female'],['male','Male']].map(([f,l])=>(
      <button key={f} className={`filter-btn${filter===f?' on':''}`} onClick={()=>setFilter(f)}>{l}</button>
    ))}
  </div>
  {/* Row 2 — Category filters */}
  <div style={{display:'flex',gap:8,justifyContent:'center',flexWrap:'wrap'}}>
    {[
     ['news','📺 News & Docs'],
['social','📱 Social Media'],
['romantic','💕 Romantic'],
['business','🏢 Business'],
['conversational','💬 Conversational'],
['dark','🎭 Dark & Cinematic'],
['asmr','🎧 ASMR & Meditation'],
    ].map(([f,l])=>(
      <button key={f}
        onClick={()=>setFilter(f)}
        style={{
          padding:'6px 14px',
          borderRadius:20,
          border:'1.5px solid',
          borderColor: filter===f ? '#DC143C' : '#e8e8ed',
          background: filter===f ? 'rgba(220,20,60,.08)' : '#fff',
          color: filter===f ? '#DC143C' : '#6e6e73',
          fontSize:12,
          fontWeight:600,
          cursor:'pointer',
          transition:'all .15s'
        }}>
        {l}
      </button>
    ))}
  </div>
</div>
          </div>

          <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(280px,1fr))',gap:12}}>
            {filtered.map(v=>(
              <div key={v.voice_id} className="voice-card" onClick={()=>playPreview(v.voice_id)}>
                <div style={{width:46,height:46,borderRadius:12,background:`linear-gradient(135deg,${v.color},${v.color}88)`,display:'flex',alignItems:'center',justifyContent:'center',fontSize:17,fontWeight:700,color:'#fff',flexShrink:0}}>
                  {v.initial}
                </div>
                <div style={{flex:1,minWidth:0}}>
                  <div style={{fontSize:14,fontWeight:700,color:'#1d1d1f'}}>{v.name}</div>
                  <div style={{fontSize:12,color:'#999',marginTop:2}}>{v.desc}</div>
                  <div style={{fontSize:10,fontWeight:700,color:v.gender==='female'?'#E91E8C':'#1565C0',marginTop:4,textTransform:'uppercase',letterSpacing:'0.06em'}}>{v.gender}</div>
                </div>
                <button
                  className="play-btn"
                  style={{background:playingId===v.voice_id?v.color:'#f5f5f7',color:playingId===v.voice_id?'#fff':'#555',animation:playingId===v.voice_id?'pulse 1s infinite':''}}
                >
                  {playingId===v.voice_id?'■':'▶'}
                </button>
              </div>
            ))}
          </div>

          <div style={{textAlign:'center',marginTop:40}}>
            <Link href="/tool">
              <button className="btn-primary" style={{fontSize:15,padding:'14px 32px'}}>
                Generate your Nepali voiceover now →
              </button>
            </Link>
          </div>
        </div>
      </section>

      {/* ══ MIDDLE STRIP ══ */}
      <section style={{background:'#1d1d1f',padding:isMobile?'20px 16px':'28px 48px',textAlign:'center'}}>
        <div style={{fontFamily:'Sora,sans-serif',fontSize:'clamp(16px,2vw,24px)',fontWeight:700,color:'#fff',letterSpacing:'-0.3px',marginBottom:8}}>
          Start saving <span style={{color:'#FF6B8A'}}>90%</span> of your time and budget today!
        </div>
        <div style={{fontSize:13,color:'rgba(255,255,255,.65)',fontWeight:500,letterSpacing:'0.02em'}}>
          <span style={{color:'#FF9500',fontWeight:700}}>Swor AI</span>
          {' '}—{' '}
          <span style={{color:'rgba(255,255,255,.8)'}}>A Product of MeroAD.ai</span>
        </div>
      </section>



      {/* ══ SWOR IS ULTIMATE ══ */}
      <section style={{padding:'100px 48px',background:'#f5f5f7'}}>
        <div style={{maxWidth:1100,margin:'0 auto'}}>
          <div style={{textAlign:'center',marginBottom:60}}>
            <h2 style={{fontFamily:'Sora,sans-serif',fontSize:'clamp(26px,3.5vw,44px)',fontWeight:800,letterSpacing:'-1px',marginBottom:14}}>
              Swor is the <span style={{color:'#DC143C',fontStyle:'italic'}}>ultimate</span> Nepali AI content tool
            </h2>
            <p style={{fontSize:16,color:'#6e6e73',maxWidth:500,margin:'0 auto',lineHeight:1.65}}>
              Everything you need to create professional Nepali content — without the expensive equipment or studio time.
            </p>
          </div>
          <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(300px,1fr))',gap:20,alignItems:'start'}}>

            <div className="feature-card">
              <div style={{width:52,height:52,borderRadius:14,background:'linear-gradient(135deg,#FF8C42,#FFB347)',display:'flex',alignItems:'center',justifyContent:'center',fontSize:22,marginBottom:20}}>⏱</div>
              <div style={{background:'#fff',borderRadius:12,padding:16,marginBottom:20,border:'1px solid #e8e8ed'}}>
                <div style={{display:'flex',alignItems:'center',gap:8,marginBottom:10}}>
                  <div className="sw-dot" style={{width:8,height:8,borderRadius:'50%',background:'#34C759'}} />
                  <div style={{fontSize:11,color:'#999'}}>Generating Nepali voiceover...</div>
                </div>
                <div style={{height:6,background:'#f0f0f3',borderRadius:3,overflow:'hidden',marginBottom:8}}>
                  <div className="sw-bar" style={{height:6,width:'100%',background:'linear-gradient(90deg,#DC143C,#FF6B8A)',borderRadius:3,transform:'scaleX(.75)'}} />
                </div>
                <div style={{display:'flex',justifyContent:'space-between',fontSize:11,color:'#999'}}>
                  <span>0:00</span><span className="sw-ready" style={{color:'#34C759',fontWeight:700}}>✓ Ready in 8s</span>
                </div>
              </div>
              <h3 style={{fontFamily:'Sora,sans-serif',fontSize:20,fontWeight:700,marginBottom:10}}>Save 90% of your time</h3>
              <p style={{fontSize:14,color:'#6e6e73',lineHeight:1.7}}>Nepali content creators used to spend hours recording, re-recording, and editing audio. Now the same job takes under 60 seconds — paste your script, pick a voice, download. That's the whole workflow.</p>
            </div>

            <div className="feature-card">
              <div style={{width:52,height:52,borderRadius:14,background:'linear-gradient(135deg,#DC143C,#FF6B8A)',display:'flex',alignItems:'center',justifyContent:'center',fontSize:22,marginBottom:20}}>🎙️</div>
              <div style={{background:'#fff',borderRadius:12,padding:16,marginBottom:20,border:'1px solid #e8e8ed'}}>
                <div style={{fontSize:12,color:'#1d1d1f',fontWeight:600,marginBottom:10}}>Priyanka — Romantic</div>
                <div style={{display:'flex',gap:3,alignItems:'flex-end',height:28,marginBottom:8}}>
                  {[14,22,18,28,20,24,16,30,22,18,26,20,14,24,18].map((h,i)=>(
                    <div key={i} className="sw-wave" style={{flex:1,height:h,borderRadius:2,background:i%2===0?'#DC143C':'#FF6B8A',opacity:.7,animationDelay:`${(i%5)*0.14}s`}} />
                  ))}
                </div>
                <div style={{fontSize:11,color:'#999'}}>नमस्ते! म तपाईँको आवाज हुँ...</div>
              </div>
              <h3 style={{fontFamily:'Sora,sans-serif',fontSize:20,fontWeight:700,marginBottom:10}}>30 natural Nepali voices</h3>
              <p style={{fontSize:14,color:'#6e6e73',lineHeight:1.7}}>Each Nepali AI voice was built specifically for Nepali content — not translated from English or adapted from Hindi. Priyanka for romantic reels, Dhurundhar for documentaries, Sunita for everything in between.</p>
            </div>

            <div className="feature-card">
              <div style={{width:52,height:52,borderRadius:14,background:'linear-gradient(135deg,#007AFF,#00C7FF)',display:'flex',alignItems:'center',justifyContent:'center',fontSize:22,marginBottom:20}}>📝</div>
              <div style={{background:'#1d1d1f',borderRadius:12,padding:12,marginBottom:20}}>
                <div style={{position:'relative',aspectRatio:'16/9',borderRadius:8,overflow:'hidden',background:'linear-gradient(180deg,#141b3d,#3a2a5c 60%,#7a3b5e)'}}>
                  <div className="sw-pan" style={{position:'absolute',inset:0}}>
                    <svg viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice" aria-hidden="true" style={{position:'absolute',inset:0,width:'100%',height:'100%'}}>
                      <circle cx="236" cy="62" r="16" fill="#FFD9A0" opacity=".9" />
                      <polygon points="0,180 0,120 60,70 105,115 150,55 215,125 262,90 320,135 320,180" fill="#2b2650" />
                      <polygon points="0,180 0,150 70,108 120,148 180,100 250,152 320,120 320,180" fill="#1a1838" />
                    </svg>
                  </div>
                  <div className="sw-layer" style={{position:'absolute',left:0,right:0,bottom:10,textAlign:'center',opacity:1}}>
                    <div style={{background:'rgba(0,0,0,.72)',borderRadius:6,padding:'4px 8px',fontSize:13,fontWeight:700,color:'#fff',lineHeight:1.5,display:'inline-block'}}>
                      {['नमस्ते,','यो','हाम्रो','नयाँ','भिडियो','हो'].map((w,i)=>(<span key={i} className="sw-w" style={{animationDelay:`${i*0.35}s`}}>{w}</span>))}
                    </div>
                  </div>
                  <div className="sw-layer sw-layer-b" style={{position:'absolute',left:0,right:0,bottom:10,textAlign:'center',opacity:0}}>
                    <div style={{background:'rgba(0,0,0,.72)',borderRadius:6,padding:'4px 8px',fontSize:13,fontWeight:700,color:'#fff',lineHeight:1.5,display:'inline-block'}}>
                      {['Namaste,','yo','hamro','nayan','video','ho'].map((w,i)=>(<span key={i} className="sw-w" style={{animationDelay:`${4+i*0.35}s`}}>{w}</span>))}
                    </div>
                  </div>
                </div>
                <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',marginTop:10,gap:8}}>
                  <span style={{fontSize:10,color:'rgba(255,255,255,.55)',fontWeight:600}}>Export</span>
                  <div style={{display:'flex',gap:6}}>
                    <span style={{position:'relative',overflow:'hidden',fontSize:10,fontWeight:700,padding:'3px 9px',borderRadius:10,color:'#fff',border:'1px solid rgba(255,255,255,.25)'}}>
                      <span className="sw-layer" style={{position:'absolute',inset:0,background:'#DC143C',opacity:1}} />
                      <span style={{position:'relative'}}>देवनागरी</span>
                    </span>
                    <span style={{position:'relative',overflow:'hidden',fontSize:10,fontWeight:700,padding:'3px 9px',borderRadius:10,color:'#fff',border:'1px solid rgba(255,255,255,.25)'}}>
                      <span className="sw-layer sw-layer-b" style={{position:'absolute',inset:0,background:'#DC143C',opacity:0}} />
                      <span style={{position:'relative'}}>Roman</span>
                    </span>
                  </div>
                </div>
                <div style={{position:'relative',height:30,marginTop:8,borderRadius:6,overflow:'hidden',background:'rgba(255,255,255,.06)',display:'flex',alignItems:'center',gap:3,padding:'0 6px'}}>
                  {[8,14,10,18,12,20,9,16,22,11,17,13,19,10,15,21,12,18,9,14].map((h,i)=>(<div key={i} style={{flex:1,height:h,borderRadius:2,background:'rgba(255,255,255,.35)'}} />))}
                  <div className="sw-play" style={{position:'absolute',inset:0,background:'rgba(255,107,138,.22)',borderRight:'2px solid #FF6B8A',transform:'translateX(-45%)'}} />
                </div>
              </div>
              <h3 style={{fontFamily:'Sora,sans-serif',fontSize:20,fontWeight:700,marginBottom:10}}>Accurate Nepali subtitles</h3>
              <p style={{fontSize:14,color:'#6e6e73',lineHeight:1.7}}>Devanagari captions auto-synced to your video, frame by frame. Export in Devanagari or Roman script — ready to drop straight into CapCut, Premiere, or any editor. No manual timing, no copy-paste.</p>
            </div>

          </div>
        </div>
      </section>


      {/* ══ PRICING SECTION ══ */}
      <section id="pricing" style={{padding:isMobile?'60px 16px':'100px 48px',background:'#f5f5f7'}}>
        <div style={{maxWidth:1100,margin:'0 auto'}}>
          <div style={{textAlign:'center',marginBottom:60}}>
  <div style={{fontSize:12,fontWeight:700,color:'#DC143C',letterSpacing:'0.12em',textTransform:'uppercase',marginBottom:12}}>Simple pricing</div>
  <h2 style={{fontFamily:'Sora,sans-serif',fontSize:'clamp(28px,3.5vw,46px)',fontWeight:800,letterSpacing:'-1px',marginBottom:14}}>
    Choose your credit pack
  </h2>
  <p style={{fontSize:16,color:'#6e6e73',maxWidth:520,margin:'0 auto 16px',lineHeight:1.65}}>
    One universal currency for everything — voiceovers, subtitles, and music.
    Credits never expire. Use them however you want.
  </p>
  <div style={{display:'inline-flex',gap:8,background:'#fff',borderRadius:12,padding:'10px 20px',border:'1px solid #e8e8ed',fontSize:13,color:'#555'}}>
    <span>✓ Credits never expire</span>
    <span style={{color:'#e8e8ed'}}>|</span>
    <span>✓ <strong style={{color:'#34C759'}}>Subtitles always free</strong></span>
  </div>
</div>

{/* ── CREDIT CALCULATOR ── */}
<div style={{background:'#fff',borderRadius:20,padding:isMobile?'24px 20px':'28px 32px',border:'1.5px solid #e8e8ed',marginBottom:32}}>
  <div style={{fontSize:11,fontWeight:700,color:'#DC143C',letterSpacing:'0.1em',textTransform:'uppercase',marginBottom:8}}>UNDERSTAND YOUR CREDITS</div>
  <div style={{fontFamily:'Sora,sans-serif',fontSize:'clamp(18px,2vw,24px)',fontWeight:800,marginBottom:6,letterSpacing:'-0.3px',color:'#1d1d1f'}}>Know What Your Credits Can Create</div>
  <p style={{fontSize:13,color:'#6e6e73',marginBottom:24,lineHeight:1.6,maxWidth:480}}>Estimate how many Nepali voiceovers you can generate before choosing a pack.</p>
  <div style={{display:'grid',gridTemplateColumns:isMobile?'1fr':'1fr 1fr',gap:16,marginBottom:20}}>
    <div>
      <label style={{fontSize:12,fontWeight:700,color:'#555',display:'block',marginBottom:8}}>Choose credit balance</label>
      <select
        value={calcPack}
        onChange={e=>{setCalcPack(e.target.value);if(e.target.value!=='custom')setCalcCustom('');}}
        style={{width:'100%',padding:'10px 12px',borderRadius:10,border:'1.5px solid #e8e8ed',fontSize:13,fontWeight:600,color:'#1d1d1f',background:'#f5f5f7',outline:'none',cursor:'pointer'}}
      >
        <option value="starter">Starter Pack — 8,000 credits (NPR 499)</option>
        <option value="creator">Creator Pack — 20,000 credits (NPR 999)</option>
        <option value="founders">Founders Lifetime — 50,000 credits (NPR 2,500)</option>
        <option value="custom">Enter your own credit amount</option>
      </select>
      {calcPack==='custom'&&(
        <input
          type="number"
          placeholder="e.g. 15000"
          value={calcCustom}
          onChange={e=>setCalcCustom(e.target.value)}
          style={{width:'100%',marginTop:8,padding:'10px 12px',borderRadius:10,border:'1.5px solid #e8e8ed',fontSize:13,color:'#1d1d1f',background:'#fff',boxSizing:'border-box',outline:'none'}}
        />
      )}
    </div>
    <div>
      <label style={{fontSize:12,fontWeight:700,color:'#555',display:'block',marginBottom:8}}>Typical voiceover duration</label>
      <div style={{display:'flex',gap:8}}>
        {[20,30].map(d=>(
          <button
            key={d}
            onClick={()=>setCalcDuration(d)}
            style={{flex:1,padding:'10px',borderRadius:10,border:`1.5px solid ${calcDuration===d?'#DC143C':'#e8e8ed'}`,background:calcDuration===d?'rgba(220,20,60,.08)':'#f5f5f7',color:calcDuration===d?'#DC143C':'#555',fontSize:13,fontWeight:700,cursor:'pointer',transition:'all .15s'}}
          >
            {d} sec
          </button>
        ))}
      </div>
      <div style={{fontSize:11,color:'#999',marginTop:8}}>Typical short-form video length</div>
    </div>
  </div>
  {(()=>{
    const packCredits={starter:8000,creator:20000,founders:50000}
    const credits=calcPack==='custom'?Math.max(0,parseInt(calcCustom)||0):(packCredits[calcPack]||0)
    const costMin=calcDuration===30?250:170
    const costMax=calcDuration===30?300:200
    if(!credits&&calcPack==='custom') return(
      <div style={{textAlign:'center',padding:'20px',color:'#999',fontSize:13}}>Enter a credit amount above to see your estimate.</div>
    )
    const minV=Math.floor(credits/costMax)
    const maxV=Math.floor(credits/costMin)
    return(
      <div style={{background:'rgba(220,20,60,.04)',borderRadius:14,padding:'20px 24px',border:'1px solid rgba(220,20,60,.12)'}}>
        <div style={{display:'flex',alignItems:'center',gap:isMobile?16:32,flexWrap:'wrap'}}>
          <div style={{textAlign:'center',minWidth:100}}>
            <div style={{fontFamily:'Sora,sans-serif',fontSize:42,fontWeight:800,color:'#DC143C',lineHeight:1}}>{minV}–{maxV}</div>
            <div style={{fontSize:12,fontWeight:700,color:'#555',marginTop:4}}>est. voiceovers</div>
            <div style={{fontSize:11,color:'#999',marginTop:2}}>at {calcDuration}s each</div>
          </div>
          <div style={{flex:1,minWidth:180}}>
            <div style={{fontSize:13,color:'#1d1d1f',fontWeight:600,marginBottom:4}}>{credits.toLocaleString()} credits</div>
            <div style={{fontSize:12,color:'#6e6e73',lineHeight:1.7}}>
              At ~{costMin}–{costMax} credits per {calcDuration}s voiceover. <strong style={{color:'#1d1d1f'}}>Actual usage depends on your script length</strong> — 1 credit = 1 Nepali character typed.
            </div>
          </div>
        </div>
        <div style={{fontSize:11,color:'#888',marginTop:12,padding:'8px 12px',background:'rgba(0,0,0,.03)',borderRadius:8,lineHeight:1.6}}>
          ⓘ Estimate only. A {calcDuration}-second script typically contains {costMin}–{costMax} Nepali characters. Shorter scripts use fewer credits proportionally.
        </div>
      </div>
    )
  })()}
</div>

{/* SCARCITY COUNTER */}
<div style={{background:'linear-gradient(135deg,#1d1d1f,#2d1020)',borderRadius:16,padding:'14px 24px',marginBottom:24,display:'flex',alignItems:'center',justifyContent:'space-between',flexWrap:'wrap',gap:12,border:'1px solid rgba(220,20,60,.2)'}}>
  <div style={{display:'flex',alignItems:'center',gap:10}}>
    <div style={{width:10,height:10,borderRadius:'50%',background:'#DC143C',boxShadow:'0 0 8px rgba(220,20,60,.8)',animation:'pulse 1.5s infinite'}} />
    <div style={{fontSize:13,fontWeight:700,color:'#fff'}}>
      ⚡ Early Adopter Launch
    </div>
    <div style={{fontSize:13,color:'rgba(255,255,255,.6)'}}>
      — Only <span style={{color:'#FF9500',fontWeight:800}}>7</span> of 50 Founders Lifetime seats remaining at NPR 2,500. Price increases after current cohort fills.
    </div>
  </div>
  <div style={{display:'flex',alignItems:'center',gap:6,background:'rgba(255,149,0,.1)',border:'1px solid rgba(255,149,0,.3)',borderRadius:20,padding:'4px 12px'}}>
    <span style={{fontSize:12,fontWeight:700,color:'#FF9500'}}>🔥 7 spots left</span>
  </div>
</div>

{/* SHORT FORM LABEL */}
<div style={{textAlign:'center',marginBottom:24}}>
  <div style={{display:'inline-flex',alignItems:'center',gap:8,background:'linear-gradient(135deg,rgba(220,20,60,.08),rgba(255,107,138,.08))',border:'1.5px solid rgba(220,20,60,.2)',borderRadius:20,padding:'8px 20px'}}>
    <span style={{fontSize:16}}>📱</span>
    <div>
      <div style={{fontSize:13,fontWeight:800,color:'#DC143C',letterSpacing:'0.04em'}}>FOR TIKTOK, INSTAGRAM & REELS CREATORS</div>
      <div style={{fontSize:11,color:'#888',marginTop:1}}>Short-form content · 15 to 60 second videos</div>
    </div>
  </div>
</div>

 {/* ── 3-COLUMN PRICING GRID ── */}
<div style={{display:'grid',gridTemplateColumns:isMobile?'1fr':'repeat(3,1fr)',gap:16,marginBottom:20,alignItems:'start'}}>

  {/* STARTER */}
  <div style={{background:'#fff',borderRadius:20,padding:'28px 24px',border:'1.5px solid #e8e8ed',position:'relative'}}>
    <div style={{fontSize:13,fontWeight:700,color:'#6e6e73',marginBottom:8}}>Starter Pack</div>
   <div style={{fontSize:14,fontWeight:700,color:'#999',marginBottom:4,textDecoration:'line-through'}}>NPR 1,000</div>
<div style={{fontFamily:'Sora,sans-serif',fontSize:36,fontWeight:800,color:'#1d1d1f',lineHeight:1,marginBottom:4}}>NPR 499</div>
<div style={{fontSize:13,color:'#999',marginBottom:4}}>$4.99 USD &nbsp;·&nbsp; one-time</div>
<div style={{fontSize:12,fontWeight:700,color:'#1d1d1f',marginBottom:12,background:'#f5f5f7',borderRadius:8,padding:'6px 10px',display:'block',width:'fit-content'}}>8,000 credits &nbsp;≈&nbsp; <span style={{color:'#DC143C'}}>26–32 voiceovers</span> <span style={{fontWeight:400,color:'#999'}}>(30s est.)</span></div>
    <div style={{display:'inline-flex',alignItems:'center',gap:6,background:'rgba(52,199,89,.1)',borderRadius:8,padding:'4px 10px',fontSize:12,fontWeight:700,color:'#1A9E6A',marginBottom:16}}>
      First Week Experience
    </div>
    <div style={{display:'flex',flexDirection:'column',gap:8,marginBottom:16}}>
      {[
        '8,000 Swor Credits — never expire',
        'Unlimited subtitles forever',
        'All 30 Nepali AI voices included',
        'Commercial usage rights'
      ].map(f=>(
        <div key={f} style={{fontSize:13,color:'#555',display:'flex',alignItems:'flex-start',gap:6}}>
          <span style={{color:'#34C759',fontWeight:700,flexShrink:0}}>✓</span> {f}
        </div>
      ))}
    </div>
    <div style={{fontSize:13,fontWeight:600,color:'#DC143C',marginBottom:16,background:'rgba(220,20,60,.06)',padding:'8px 12px',borderRadius:8}}>
      Test Swor AI risk-free. Perfect for your first batch of Nepali voiceovers.
    </div>
    <div style={{display:'flex',flexDirection:'column',gap:8}}>
      <a href="https://wa.me/19255379425?text=Hi! I want to buy the Swor AI Starter Pack (NPR 499). Nepal: eSewa/Khalti. Please confirm."
        target="_blank" rel="noreferrer"
        style={{background:'#1d1d1f',color:'#fff',padding:'11px',borderRadius:10,fontSize:14,fontWeight:600,textDecoration:'none',textAlign:'center'}}>
        💬 Buy via WhatsApp
      </a>
      <a href="https://paypal.me/sworai/4.99" target="_blank" rel="noreferrer"
        style={{background:'#f5f5f7',color:'#1d1d1f',padding:'11px',borderRadius:10,fontSize:14,fontWeight:600,textDecoration:'none',textAlign:'center',border:'1px solid #e8e8ed'}}>
        💳 PayPal ($4.99)
      </a>
    </div>
  </div>

  {/* FOUNDERS — MOST POPULAR (CENTER) */}
  <div style={{background:'linear-gradient(135deg,#7A5C08 0%,#C9940A 40%,#92700A 100%)',borderRadius:20,padding:'28px 24px',border:'2px solid rgba(255,215,0,.5)',position:'relative',boxShadow:'0 8px 40px rgba(201,148,10,.3)',transform:isMobile?'none':'scale(1.03)'}}>
    <div style={{position:'absolute',top:-14,left:'50%',transform:'translateX(-50%)',background:'#DC143C',color:'#fff',fontSize:11,fontWeight:700,padding:'5px 16px',borderRadius:20,whiteSpace:'nowrap',letterSpacing:'0.06em'}}>
      ⭐ MOST POPULAR
    </div>
    <div style={{display:'flex',alignItems:'center',gap:8,marginBottom:8,flexWrap:'wrap'}}>
      <div style={{background:'rgba(255,255,255,.15)',color:'#fff',fontSize:10,fontWeight:700,padding:'3px 10px',borderRadius:20}}>⚡ FOUNDERS' DEAL</div>
      <div style={{background:'rgba(255,255,255,.1)',color:'rgba(255,255,255,.7)',fontSize:10,fontWeight:600,padding:'3px 10px',borderRadius:20}}>Limited spots</div>
    </div>
    <div style={{fontSize:13,fontWeight:700,color:'rgba(255,255,255,.7)',marginBottom:4}}>Founders' Lifetime Pack</div>
    <div style={{fontSize:14,fontWeight:700,color:'rgba(255,255,255,.5)',marginBottom:4,textDecoration:'line-through'}}>NPR 5,000</div>
    <div style={{fontFamily:'Sora,sans-serif',fontSize:36,fontWeight:800,color:'#fff',lineHeight:1,marginBottom:4}}>NPR 2,500</div>
    <div style={{fontSize:13,color:'rgba(255,255,255,.6)',marginBottom:8}}>$19.99 USD — one-time, forever</div>
    <div style={{fontSize:12,fontWeight:700,color:'#fff',marginBottom:12,background:'rgba(255,255,255,.15)',borderRadius:8,padding:'6px 10px',display:'block',width:'fit-content'}}>50,000 credits &nbsp;≈&nbsp; <span style={{color:'#FFD700'}}>166–200 voiceovers</span> <span style={{fontWeight:400,color:'rgba(255,255,255,.6)'}}>(30s est.)</span></div>
    <div style={{display:'inline-flex',alignItems:'center',gap:6,background:'rgba(255,255,255,.15)',borderRadius:8,padding:'4px 10px',fontSize:12,fontWeight:700,color:'#fff',marginBottom:16}}>
      One Time Payment — Credits Never Expire
    </div>
    <div style={{display:'flex',flexDirection:'column',gap:8,marginBottom:16}}>
      {[
        '50,000 Swor Credits (Lifetime Pool)',
        '5 AI Background Music Tracks',
        'Unlimited subtitles forever',
        'Credits NEVER expire',
        'Exclusive Founders Status & Badge',
        'Priority WhatsApp support',
        'Early access to new voices & features',
        'Commercial usage rights'
      ].map(f=>(
        <div key={f} style={{fontSize:13,color:'#fff',display:'flex',alignItems:'flex-start',gap:6,fontWeight:600}}>
          <span style={{color:'#34C759',fontWeight:700,flexShrink:0}}>✓</span> {f}
        </div>
      ))}
    </div>
    <div style={{fontSize:13,fontWeight:700,color:'rgba(255,255,255,.8)',marginBottom:16,background:'rgba(255,255,255,.1)',padding:'8px 12px',borderRadius:8}}>
   Credits are only deducted when you use them. They never expire automatically — no monthly resets, no pressure.
    </div>
    <div style={{display:'flex',flexDirection:'column',gap:8}}>
      <a href="https://wa.me/19255379425?text=Hi! I want to buy the Swor AI Founders Lifetime Pack (NPR 2,500 / $19.99 USD). Nepal: eSewa/Khalti. International: PayPal @sworai. Please confirm."
        target="_blank" rel="noreferrer"
        style={{background:'#25D366',color:'#fff',padding:'12px',borderRadius:10,fontSize:14,fontWeight:700,textDecoration:'none',textAlign:'center'}}>
        💬 Buy via WhatsApp (NPR)
      </a>
      <a href="https://paypal.me/sworai" target="_blank" rel="noreferrer"
        style={{background:'#003087',color:'#fff',padding:'12px',borderRadius:10,fontSize:14,fontWeight:700,textDecoration:'none',textAlign:'center'}}>
        💳 Buy via PayPal ($19.99)
      </a>
    </div>
  </div>

  {/* CREATOR */}
  <div style={{background:'#fff',borderRadius:20,padding:'28px 24px',border:'1.5px solid #e8e8ed',position:'relative'}}>
    <div style={{fontSize:13,fontWeight:700,color:'#6e6e73',marginBottom:8}}>Creator Value Pack</div>
  <div style={{fontSize:14,fontWeight:700,color:'#999',marginBottom:4,textDecoration:'line-through'}}>NPR 1,899</div>
<div style={{fontFamily:'Sora,sans-serif',fontSize:36,fontWeight:800,color:'#1d1d1f',lineHeight:1,marginBottom:4}}>NPR 999</div>
<div style={{fontSize:13,color:'#999',marginBottom:4}}>$8.99 USD &nbsp;·&nbsp; one-time</div>
<div style={{fontSize:12,fontWeight:700,color:'#1d1d1f',marginBottom:12,background:'#f5f5f7',borderRadius:8,padding:'6px 10px',display:'block',width:'fit-content'}}>20,000 credits &nbsp;≈&nbsp; <span style={{color:'#DC143C'}}>66–80 voiceovers</span> <span style={{fontWeight:400,color:'#999'}}>(30s est.)</span></div>
    <div style={{display:'inline-flex',alignItems:'center',gap:6,background:'rgba(52,199,89,.1)',borderRadius:8,padding:'4px 10px',fontSize:12,fontWeight:700,color:'#1A9E6A',marginBottom:16}}>
      🚀 Launch Pricing — Save 47%
    </div>
    <div style={{display:'flex',flexDirection:'column',gap:8,marginBottom:16}}>
      {[
        '20,000 Swor Credits — never expire',
        'Unlimited subtitles forever',
        'All 30 Nepali AI voices included',
        'Commercial usage rights',
        'Priority WhatsApp support'
      ].map(f=>(
        <div key={f} style={{fontSize:13,color:'#555',display:'flex',alignItems:'flex-start',gap:6}}>
          <span style={{color:'#34C759',fontWeight:700,flexShrink:0}}>✓</span> {f}
        </div>
      ))}
    </div>
    <div style={{fontSize:13,fontWeight:600,color:'#DC143C',marginBottom:16,background:'rgba(220,20,60,.06)',padding:'8px 12px',borderRadius:8}}>
      Two weeks of daily content sorted. Build your audience on autopilot.
    </div>
    <div style={{display:'flex',flexDirection:'column',gap:8}}>
      <a href="https://wa.me/19255379425?text=Hi! I want to buy the Swor AI Creator Value Pack (NPR 999). Nepal: eSewa/Khalti. Please confirm."
        target="_blank" rel="noreferrer"
        style={{background:'#DC143C',color:'#fff',padding:'11px',borderRadius:10,fontSize:14,fontWeight:600,textDecoration:'none',textAlign:'center',boxShadow:'0 4px 16px rgba(220,20,60,.25)'}}>
        💬 Buy via WhatsApp
      </a>
      <a href="https://paypal.me/sworai/8.99" target="_blank" rel="noreferrer"
        style={{background:'#f5f5f7',color:'#1d1d1f',padding:'11px',borderRadius:10,fontSize:14,fontWeight:600,textDecoration:'none',textAlign:'center',border:'1px solid #e8e8ed'}}>
        💳 PayPal ($8.99)
      </a>
    </div>
  </div>

</div>

{/* YOUTUBE LONG-FORM LABEL */}
<div style={{textAlign:'center',margin:'60px 0 24px'}}>
  <div style={{display:'inline-flex',alignItems:'center',gap:8,background:'linear-gradient(135deg,rgba(255,0,0,.06),rgba(255,100,0,.06))',border:'1.5px solid rgba(255,0,0,.2)',borderRadius:20,padding:'8px 20px'}}>
    <span style={{fontSize:16}}>🎬</span>
    <div>
      <div style={{fontSize:13,fontWeight:800,color:'#FF0000',letterSpacing:'0.04em'}}>FOR YOUTUBE LONG-FORM CREATORS</div>
      <div style={{fontSize:11,color:'#888',marginTop:1}}>Long-form content · 10 to 20+ minute videos</div>
    </div>
  </div>
</div>

{/* YOUTUBE PACKS GRID */}
<div style={{display:'grid',gridTemplateColumns:isMobile?'1fr':'repeat(3,1fr)',gap:16,marginBottom:20}}>

  {/* YOUTUBE STARTER */}
  <div style={{background:'#fff',borderRadius:20,padding:'28px 24px',border:'1.5px solid #e8e8ed',position:'relative'}}>
    <div style={{fontSize:11,fontWeight:700,color:'#888',letterSpacing:'0.08em',textTransform:'uppercase',marginBottom:8}}>YouTube Starter</div>
    <div style={{fontFamily:'Sora,sans-serif',fontSize:36,fontWeight:800,color:'#1d1d1f',lineHeight:1,marginBottom:4}}>NPR 2,999</div>
    <div style={{fontSize:13,color:'#999',marginBottom:12}}>$22.50 USD</div>
    <div style={{display:'inline-flex',alignItems:'center',gap:6,background:'rgba(255,0,0,.06)',borderRadius:8,padding:'4px 10px',fontSize:12,fontWeight:700,color:'#FF0000',marginBottom:16}}>
      68,000 Credits — ~113 mins audio
    </div>
    <div style={{display:'flex',flexDirection:'column',gap:8,marginBottom:16}}>
      {[
        '68,000 Swor Credits — never expire',
        'All 30 Nepali AI voices included',
        'Unlimited subtitles forever',
        'Commercial usage rights',
      ].map(f=>(
        <div key={f} style={{fontSize:13,color:'#555',display:'flex',alignItems:'flex-start',gap:6}}>
          <span style={{color:'#34C759',fontWeight:700,flexShrink:0}}>✓</span> {f}
        </div>
      ))}
    </div>
    <div style={{fontSize:13,fontWeight:600,color:'#FF0000',marginBottom:16,background:'rgba(255,0,0,.04)',padding:'8px 12px',borderRadius:8}}>
      Perfect for casual YouTubers posting 1-2 videos per month.
    </div>
    <div style={{display:'flex',flexDirection:'column',gap:8}}>
      <a href="https://wa.me/19255379425?text=Hi! I want to buy the Swor AI YouTube Starter Pack (NPR 2,999). Please confirm."
        target="_blank" rel="noreferrer"
        style={{background:'#1d1d1f',color:'#fff',padding:'11px',borderRadius:10,fontSize:14,fontWeight:600,textDecoration:'none',textAlign:'center'}}>
        💬 Buy via WhatsApp
      </a>
      <a href="https://paypal.me/sworai/22.50" target="_blank" rel="noreferrer"
        style={{background:'#f5f5f7',color:'#1d1d1f',padding:'11px',borderRadius:10,fontSize:14,fontWeight:600,textDecoration:'none',textAlign:'center',border:'1px solid #e8e8ed'}}>
        💳 PayPal ($22.50)
      </a>
    </div>
  </div>

  {/* YOUTUBE PRO — MOST POPULAR */}
  <div style={{background:'linear-gradient(135deg,#1a1a2e 0%,#16213e 100%)',borderRadius:20,padding:'28px 24px',border:'2px solid rgba(255,0,0,.4)',position:'relative',boxShadow:'0 8px 40px rgba(255,0,0,.15)',transform:isMobile?'none':'scale(1.03)'}}>
    <div style={{position:'absolute',top:-14,left:'50%',transform:'translateX(-50%)',background:'#FF0000',color:'#fff',fontSize:11,fontWeight:700,padding:'5px 16px',borderRadius:20,whiteSpace:'nowrap',letterSpacing:'0.06em'}}>
      ⭐ MOST POPULAR
    </div>
    <div style={{fontSize:11,fontWeight:700,color:'rgba(255,255,255,.5)',letterSpacing:'0.08em',textTransform:'uppercase',marginBottom:8}}>YouTube Pro</div>
    <div style={{fontFamily:'Sora,sans-serif',fontSize:36,fontWeight:800,color:'#fff',lineHeight:1,marginBottom:4}}>NPR 4,999</div>
    <div style={{fontSize:13,color:'rgba(255,255,255,.5)',marginBottom:12}}>$37.50 USD</div>
    <div style={{display:'inline-flex',alignItems:'center',gap:6,background:'rgba(255,0,0,.15)',borderRadius:8,padding:'4px 10px',fontSize:12,fontWeight:700,color:'#FF6B6B',marginBottom:16}}>
      118,000 Credits — ~196 mins audio
    </div>
    <div style={{display:'flex',flexDirection:'column',gap:8,marginBottom:16}}>
      {[
        '118,000 Swor Credits — never expire',
        'All 30 Nepali AI voices included',
        'Unlimited subtitles forever',
        'Commercial usage rights',
      ].map(f=>(
        <div key={f} style={{fontSize:13,color:'rgba(255,255,255,.8)',display:'flex',alignItems:'flex-start',gap:6,fontWeight:500}}>
          <span style={{color:'#34C759',fontWeight:700,flexShrink:0}}>✓</span> {f}
        </div>
      ))}
    </div>
    <div style={{fontSize:13,fontWeight:600,color:'rgba(255,255,255,.7)',marginBottom:16,background:'rgba(255,255,255,.06)',padding:'8px 12px',borderRadius:8}}>
      Weekly uploads sorted. Build your channel without a microphone or studio.
    </div>
    <div style={{display:'flex',flexDirection:'column',gap:8}}>
      <a href="https://wa.me/19255379425?text=Hi! I want to buy the Swor AI YouTube Pro Pack (NPR 4,999). Please confirm."
        target="_blank" rel="noreferrer"
        style={{background:'#FF0000',color:'#fff',padding:'12px',borderRadius:10,fontSize:14,fontWeight:700,textDecoration:'none',textAlign:'center',boxShadow:'0 4px 16px rgba(255,0,0,.3)'}}>
        💬 Buy via WhatsApp
      </a>
      <a href="https://paypal.me/sworai/37.50" target="_blank" rel="noreferrer"
        style={{background:'rgba(255,255,255,.08)',color:'rgba(255,255,255,.7)',padding:'11px',borderRadius:10,fontSize:14,fontWeight:600,textDecoration:'none',textAlign:'center',border:'1px solid rgba(255,255,255,.1)'}}>
        💳 PayPal ($37.50)
      </a>
    </div>
  </div>

  {/* YOUTUBE EMPIRE */}
  <div style={{background:'#fff',borderRadius:20,padding:'28px 24px',border:'1.5px solid #e8e8ed',position:'relative'}}>
    <div style={{fontSize:11,fontWeight:700,color:'#888',letterSpacing:'0.08em',textTransform:'uppercase',marginBottom:8}}>YouTube Empire</div>
    <div style={{fontFamily:'Sora,sans-serif',fontSize:36,fontWeight:800,color:'#1d1d1f',lineHeight:1,marginBottom:4}}>NPR 8,999</div>
    <div style={{fontSize:13,color:'#999',marginBottom:12}}>$67.50 USD</div>
    <div style={{display:'inline-flex',alignItems:'center',gap:6,background:'rgba(255,0,0,.06)',borderRadius:8,padding:'4px 10px',fontSize:12,fontWeight:700,color:'#FF0000',marginBottom:16}}>
      215,000 Credits — ~358 mins audio
    </div>
    <div style={{display:'flex',flexDirection:'column',gap:8,marginBottom:16}}>
      {[
        '215,000 Swor Credits — never expire',
        'All 30 Nepali AI voices included',
        'Unlimited subtitles forever',
        'Commercial usage rights',
      ].map(f=>(
        <div key={f} style={{fontSize:13,color:'#555',display:'flex',alignItems:'flex-start',gap:6}}>
          <span style={{color:'#34C759',fontWeight:700,flexShrink:0}}>✓</span> {f}
        </div>
      ))}
    </div>
    <div style={{fontSize:13,fontWeight:600,color:'#FF0000',marginBottom:16,background:'rgba(255,0,0,.04)',padding:'8px 12px',borderRadius:8}}>
      For multi-channel operators and daily creators who need bulk volume.
    </div>
    <div style={{display:'flex',flexDirection:'column',gap:8}}>
      <a href="https://wa.me/19255379425?text=Hi! I want to buy the Swor AI YouTube Empire Pack (NPR 8,999). Please confirm."
        target="_blank" rel="noreferrer"
        style={{background:'#1d1d1f',color:'#fff',padding:'11px',borderRadius:10,fontSize:14,fontWeight:600,textDecoration:'none',textAlign:'center'}}>
        💬 Buy via WhatsApp
      </a>
      <a href="https://paypal.me/sworai/67.50" target="_blank" rel="noreferrer"
        style={{background:'#f5f5f7',color:'#1d1d1f',padding:'11px',borderRadius:10,fontSize:14,fontWeight:600,textDecoration:'none',textAlign:'center',border:'1px solid #e8e8ed'}}>
        💳 PayPal ($67.50)
      </a>
    </div>
  </div>

</div>
          {/* Custom Plan */}
          <div style={{background:'linear-gradient(135deg,#1d1d1f 0%,#2d1a2d 100%)',borderRadius:20,padding:'36px 40px',marginBottom:20,border:'1px solid rgba(107,63,190,.3)',position:'relative',overflow:'hidden'}}>
            <div style={{position:'absolute',top:'-30%',left:'5%',width:300,height:300,borderRadius:'50%',background:'radial-gradient(circle,rgba(107,63,190,.1) 0%,transparent 70%)',pointerEvents:'none'}} />
            <div style={{display:'flex',alignItems:'flex-start',justifyContent:'space-between',flexWrap:'wrap',gap:32,position:'relative',zIndex:1}}>
              <div style={{flex:1,minWidth:280}}>
                <div style={{display:'inline-flex',alignItems:'center',gap:8,marginBottom:16}}>
                  <div style={{background:'rgba(107,63,190,.3)',color:'#C084FC',fontSize:11,fontWeight:700,padding:'4px 12px',borderRadius:20,letterSpacing:'0.06em'}}>✦ CUSTOM PLAN</div>
                  <div style={{background:'rgba(255,255,255,.08)',color:'rgba(255,255,255,.5)',fontSize:11,fontWeight:600,padding:'4px 12px',borderRadius:20}}>For agencies & brands</div>
                </div>
                <div style={{fontFamily:'Sora,sans-serif',fontSize:'clamp(20px,2.5vw,30px)',fontWeight:800,color:'#fff',letterSpacing:'-0.3px',marginBottom:8}}>Need more than our standard plans?</div>
                <div style={{fontSize:14,color:'rgba(255,255,255,.5)',lineHeight:1.7,marginBottom:24,maxWidth:420}}>
                  Built for high-volume creators, agencies, and Nepal brands who need a tailored solution.
                </div>
                <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:12}}>
                  {[
                    {icon:'🎙️',title:'Custom Brand Voice Cloning',desc:"Clone your brand ambassador's voice instantly"},
                    {icon:'⚡',title:'High-Volume Bulk Access',desc:'Generate unlimited content without limits'},
                    {icon:'🚀',title:'Priority Rendering',desc:'Skip the queue for instant generations'},
                    {icon:'👥',title:'Team Access Workspace',desc:'Single credit pool for your entire agency'},
                    {icon:'🧾',title:'Local Invoicing & PAN Billing',desc:'Tax-compliant corporate billing in NPR'},
                    {icon:'💬',title:'Dedicated WhatsApp Support',desc:'VIP troubleshooting via direct chat'},
                  ].map(f=>(
                    <div key={f.title} style={{display:'flex',gap:10,alignItems:'flex-start'}}>
                      <span style={{fontSize:18,flexShrink:0,marginTop:2}}>{f.icon}</span>
                      <div>
                        <div style={{fontSize:13,fontWeight:700,color:'#fff',marginBottom:2}}>{f.title}</div>
                        <div style={{fontSize:11,color:'rgba(255,255,255,.4)',lineHeight:1.5}}>{f.desc}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
              <div style={{display:'flex',flexDirection:'column',gap:10,flexShrink:0,minWidth:200}}>
                <div style={{fontFamily:'Sora,sans-serif',fontSize:28,fontWeight:800,color:'#fff',textAlign:'center',marginBottom:4}}>Let's talk</div>
                <div style={{fontSize:12,color:'rgba(255,255,255,.4)',textAlign:'center',marginBottom:8}}>Custom pricing for your needs</div>
                <a href="https://wa.me/19255379425?text=Hi! I'm interested in a Custom Plan for Swor AI. Can we discuss pricing?" target="_blank" rel="noreferrer"
                  style={{background:'#25D366',color:'#fff',padding:'12px 24px',borderRadius:10,fontSize:14,fontWeight:700,textDecoration:'none',textAlign:'center'}}>
                  💬 WhatsApp Us
                </a>
                <a href="mailto:meroadaiofficial@gmail.com?subject=Custom Plan Inquiry — Swor AI" target="_blank" rel="noreferrer"
                  style={{background:'rgba(255,255,255,.08)',color:'rgba(255,255,255,.8)',border:'1px solid rgba(255,255,255,.15)',padding:'12px 24px',borderRadius:10,fontSize:14,fontWeight:600,textDecoration:'none',textAlign:'center'}}>
                  ✉️ Email Us
                </a>
              </div>
            </div>
          </div>

          {/* Payment Instructions */}
          <div style={{background:'#FFFBF0',borderRadius:16,padding:'28px',border:'2px solid rgba(201,148,10,.25)',textAlign:'center'}}>
            <div style={{fontSize:16,fontWeight:700,color:'#1d1d1f',marginBottom:10}}>How payment works</div>
            <div style={{fontSize:14,color:'#555',lineHeight:1.9,maxWidth:560,margin:'0 auto 16px'}}>
              Click "Buy via WhatsApp" → send your eSewa, Khalti, or IME Pay transfer screenshot →
              credits activated within <strong style={{color:'#1d1d1f'}}>10 minutes</strong>.
              International users pay via PayPal (<a href="https://paypal.me/sworai" style={{color:'#DC143C'}}>@sworai</a>), Venmo (@TwentyfourAS), or Zelle (AVASHSHRESTHAUSA@GMAIL.COM).
            </div>
            <div style={{background:'rgba(255,149,0,.1)',border:'1px solid rgba(255,149,0,.3)',borderRadius:10,padding:'10px 16px',display:'inline-flex',alignItems:'center',gap:8,fontSize:13,color:'#B45309',fontWeight:600,marginBottom:16}}>
⚡ Send payment screenshot to WhatsApp — credits activated within 10 minutes.            </div>
            <div style={{display:'flex',gap:10,justifyContent:'center',flexWrap:'wrap'}}>
              {[{n:'eSewa',c:'#60B843'},{n:'Khalti',c:'#7B3FC4'},{n:'IME Pay',c:'#E8392A'},{n:'Bank Transfer',c:'#1d1d1f'},{n:'PayPal',c:'#003087'},{n:'Venmo',c:'#008CFF'},{n:'Zelle',c:'#6D1ED4'}].map(p=>(
                <span key={p.n} style={{background:'rgba(255,255,255,.8)',border:`1.5px solid ${p.c}`,borderRadius:8,padding:'7px 14px',fontSize:12,fontWeight:700,color:p.c}}>{p.n}</span>
              ))}
            </div>
          </div>
        </div>
      </section>
{/* ══ FOUNDER TRUST SECTION ══ */}
<section style={{padding:isMobile?'52px 16px':'72px 48px',background:'#fff',borderTop:'1px solid #e8e8ed'}}>
  <div style={{maxWidth:860,margin:'0 auto'}}>

    {/* Header + toggle */}
    <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',marginBottom:36,flexWrap:'wrap',gap:12}}>
      <div>
        <div style={{fontSize:11,fontWeight:700,color:'#DC143C',letterSpacing:'0.1em',textTransform:'uppercase',marginBottom:6}}>Who is behind Swor AI</div>
        <h2 style={{fontFamily:'Sora,sans-serif',fontSize:isMobile?20:24,fontWeight:800,margin:0,letterSpacing:'-0.3px'}}>
          {founderLang==='en' ? 'Built in Nepal. By name.' : 'नेपालमा बनाइएको। नाम सहित।'}
        </h2>
      </div>
      <div style={{display:'inline-flex',borderRadius:10,overflow:'hidden',border:'1px solid #e8e8ed',flexShrink:0}}>
        {['en','np'].map(lang=>(
          <button key={lang} onClick={()=>setFounderLang(lang)}
            style={{padding:'8px 18px',fontSize:12,fontWeight:700,border:'none',cursor:'pointer',
              background:founderLang===lang?'#DC143C':'#fff',
              color:founderLang===lang?'#fff':'#6e6e73',
              transition:'all 0.2s'}}>
            {lang==='en'?'EN':'नेपाली'}
          </button>
        ))}
      </div>
    </div>

    {/* Content */}
    <div style={{display:'flex',flexDirection:isMobile?'column':'row',gap:isMobile?28:44,alignItems:'flex-start'}}>

      {/* Photo + WhatsApp */}
      <div style={{flexShrink:0,display:'flex',flexDirection:'column',alignItems:'center',gap:12}}>
        <img
          src="https://elfqryasvlhawhrlwhvn.supabase.co/storage/v1/object/public/hamropets-media/AVASH.jpeg"
          alt="Avash Shrestha — Founder, Swor AI"
          style={{width:120,height:120,borderRadius:'50%',objectFit:'cover',border:'3px solid #f0f0f0'}}
        />
        <a href="https://wa.me/19255379425" target="_blank" rel="noopener noreferrer"
          style={{display:'inline-flex',alignItems:'center',gap:6,background:'#25D366',color:'#fff',
            borderRadius:10,padding:'8px 14px',fontSize:12,fontWeight:600,textDecoration:'none'}}>
          💬 {founderLang==='en'?'WhatsApp me':'म्यासेज गर्नुस्'}
        </a>
      </div>

      {/* Bio */}
      <div style={{flex:1}}>
        <h3 style={{fontFamily:'Sora,sans-serif',fontSize:18,fontWeight:800,margin:'0 0 2px'}}>Avash Shrestha</h3>
        <p style={{fontSize:13,color:'#6e6e73',margin:'0 0 18px',fontWeight:500}}>
          {founderLang==='en'?'Founder · Kathmandu, Nepal':'संस्थापक · काठमाडौं, नेपाल'}
        </p>

          {founderLang==='en' ? (
          <div style={{fontSize:14,color:'#1d1d1f',lineHeight:1.85}}>
            <p style={{margin:'0 0 14px'}}>नमस्ते, I&apos;m Avash Shrestha. You might already know me from Adopt a Dog Nepal or <a href="https://hamropets.com" target="_blank" rel="noopener noreferrer" style={{color:'#DC143C',fontWeight:600,textDecoration:'none'}}>HamroPets.com</a> — which I have operated publicly in Nepal since 2018, rehoming 1,000+ pets and serving 90,000+ community members.</p>
            <p style={{margin:'0 0 14px'}}>I built Swor AI because I know how frustrating and expensive it is for Nepali creators to get clean, professional audio. Before this, I spent about 8 years in banking in Nepal and the US, including 6 years at <strong>Wells Fargo Silicon Valley</strong>, then led compliance systems projects in pharma and tech.</p>
            <p style={{margin:'0 0 20px'}}>Swor AI is not an anonymous foreign site. It operates legally and locally right here in Kathmandu—every eSewa and Khalti payment is personally backed by me, your credits never expire, and I am directly available on WhatsApp. In 2015, I also organized a fundraiser that raised <strong>USD 28,000 for Nepal earthquake victims</strong> — <a href="https://dailyvoice.com/article/university-of-bridgeport-students-take-a-lunch-break-to-help-nepal/" target="_blank" rel="noopener noreferrer" style={{color:'#DC143C',textDecoration:'none'}}>covered by the Daily Voice, Bridgeport CT</a>.</p>
          </div>
        ) : (
          <div style={{fontSize:14,color:'#1d1d1f',lineHeight:1.85}}>
            <p style={{margin:'0 0 14px'}}>नमस्ते, म Avash Shrestha हुँ। तपाईंले मलाई Adopt a Dog Nepal वा <a href="https://hamropets.com" target="_blank" rel="noopener noreferrer" style={{color:'#DC143C',fontWeight:600,textDecoration:'none'}}>HamroPets.com</a> बाट चिन्नुहुन्छ होला — जुन मैले २०१८ देखि नेपालमा सार्वजनिक रूपमा सञ्चालन गर्दै आएको छु, १,०००+ जनावरहरूलाई घर दिँदै र ९०,०००+ समुदाय सदस्यहरूको सेवा गर्दै।</p>
            <p style={{margin:'0 0 14px'}}>मैले Swor AI यसलिए बनाएँ किनभने नेपाली क्रिएटरहरूका लागि सफा, व्यावसायिक अडियो पाउन कति महँगो र झञ्झटिलो छ भन्ने मलाई राम्ररी थाहा छ। यसभन्दा पहिले, मैले नेपाल र अमेरिकामा करिब ८ वर्ष बैंकिङमा काम गरेँ, जसमध्ये ६ वर्ष <strong>Wells Fargo Silicon Valley</strong> मा। त्यसपछि फार्मा र टेक क्षेत्रमा कम्प्लायन्स सिस्टम प्रोजेक्टहरूको नेतृत्व गरेँ।</p>
            <p style={{margin:'0 0 20px'}}>Swor AI कुनै अज्ञात विदेशी साइट होइन। यो काठमाडौंबाट कानुनी रूपमा सञ्चालित छ — प्रत्येक eSewa र Khalti भुक्तानी मेरो व्यक्तिगत जिम्मेवारीमा छ, तपाईंको क्रेडिट कहिल्यै एक्सपायर हुँदैन, र म WhatsApp मा सिधै उपलब्ध छु। २०१५ मा मैले नेपाल भूकम्प पीडितहरूका लागि <strong>USD २८,०००</strong> उठाएँ — <a href="https://dailyvoice.com/article/university-of-bridgeport-students-take-a-lunch-break-to-help-nepal/" target="_blank" rel="noopener noreferrer" style={{color:'#DC143C',textDecoration:'none'}}>Daily Voice, Bridgeport CT ले कभर गरेको</a>।</p>
          </div>
        )}

        {/* Credential pills */}
        <div style={{display:'flex',flexWrap:'wrap',gap:8}}>
          {(founderLang==='en'?[
            {e:'🏦', t:'Wells Fargo Silicon Valley · Financial Professional'},
            {e:'🎓', t:'MBA · California Intercontinental University'},
            {e:'🐾', t:'ADAN founder since April 2018'},
            {e:'🌐', t:'HamroPets.com — publicly verifiable'},
            {e:'📍', t:'Kathmandu, Nepal'},
          ]:[
            {e:'🏦', t:'Wells Fargo Silicon Valley · वित्तीय पेशेवर'},
            {e:'🎓', t:'MBA · California Intercontinental University'},
            {e:'🐾', t:'ADAN संस्थापक — अप्रिल २०१८'},
            {e:'🌐', t:'HamroPets.com — सार्वजनिक प्रमाण'},
            {e:'📍', t:'काठमाडौं, नेपाल'},
          ]).map((b,i)=>(
            <div key={i} style={{display:'inline-flex',alignItems:'center',gap:6,background:'#f5f5f7',
              borderRadius:20,padding:'6px 12px',fontSize:12,color:'#1d1d1f',fontWeight:500}}>
              <span>{b.e}</span><span>{b.t}</span>
            </div>
          ))}
        </div>
      </div>

    </div>
  </div>
</section>

 

{/* ══ JSON-LD ENTITY SCHEMA: brand = Swor AI, parent = MeroAD.ai ══ */}
<script
  type="application/ld+json"
  dangerouslySetInnerHTML={{__html: JSON.stringify({
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": "https://meroadai.com/#organization",
        "name": "MeroAD.ai",
        "url": "https://meroadai.com",
        "brand": { "@id": "https://meroadai.com/#software" },
        "foundingLocation": { "@type": "Place", "name": "Kathmandu, Nepal" },
        "sameAs": [
          "https://www.tiktok.com/@meroadai",
          "https://facebook.com/meroadai",
          "https://instagram.com/meroadai"
        ]
      },
      {
        "@type": "WebSite",
        "@id": "https://meroadai.com/#website",
        "name": "Swor AI",
        "alternateName": ["SWOR AI", "Swor AI by MeroAD.ai", "sworai.com"],
        "url": "https://meroadai.com",
        "inLanguage": ["en", "ne"],
        "publisher": { "@id": "https://meroadai.com/#organization" }
      },
      {
        "@type": "SoftwareApplication",
        "@id": "https://meroadai.com/#software",
        "name": "Swor AI",
        "description": "Swor AI is a Nepali text-to-speech platform that turns Devanagari text into 30+ natural Nepali AI voices for TikTok, YouTube, news and ads. A product of MeroAD.ai, Kathmandu, Nepal.",
        "url": "https://meroadai.com",
        "applicationCategory": "MultimediaApplication",
        "operatingSystem": "Web",
        "publisher": { "@id": "https://meroadai.com/#organization" },
        "offers": {
          "@type": "Offer",
          "price": "499",
          "priceCurrency": "NPR",
          "description": "Starter Pack, 8,000 credits"
        }
      }
    ]
  })}}
/>

{/* ══ JSON-LD FAQ SCHEMA FOR SEO / AEO ══ */}
<script
  type="application/ld+json"
  dangerouslySetInnerHTML={{__html: JSON.stringify({
    "@context": "https://schema.org",
    "@type": "FAQPage",
    "mainEntity": [
      {
        "@type": "Question",
        "name": "What is Swor AI?",
        "acceptedAnswer": {
          "@type": "Answer",
          "text": "Swor AI is Nepal's premier Nepali text-to-speech (TTS) and AI voiceover platform. It allows creators and businesses to generate studio-quality Nepali voiceovers in under 10 seconds without microphones or recording studios."
        }
      },
      {
        "@type": "Question",
        "name": "How does Nepali text to speech work on Swor AI?",
        "acceptedAnswer": {
          "@type": "Answer",
          "text": "Simply paste your Nepali text in Devanagari script, select from 30+ realistic Nepali male and female voices, and click Generate. Your voiceover is exported as an MP3 file ready for YouTube, TikTok, and commercial ads."
        }
      },
      {
        "@type": "Question",
        "name": "Can I monetize YouTube videos and TikToks using Swor AI voiceovers?",
        "acceptedAnswer": {
          "@type": "Answer",
          "text": "Yes, Swor AI voiceovers are 100% royalty-free and copyright-safe for YouTube monetization, TikTok, Instagram Reels, and commercial broadcast ads."
        }
      },
      {
        "@type": "Question",
        "name": "How many Nepali AI voices are available on Swor AI?",
        "acceptedAnswer": {
          "@type": "Answer",
          "text": "Swor AI offers 30+ natural Nepali AI voices covering documentary narration, high-energy reels, romantic storytelling, news broadcast, corporate promos, and casual conversation."
        }
      },
      {
        "@type": "Question",
        "name": "What are the pricing plans for Swor AI?",
        "acceptedAnswer": {
          "@type": "Answer",
          "text": "Swor AI offers a Starter Pack (NPR 499 for 8,000 credits), a Creator Pack (NPR 999 for 20,000 credits), and a Founders Lifetime Pack (NPR 2,500 one-time for 50,000 credits). Local payments via eSewa, Khalti and international PayPal accepted."
        }
      },
      {
        "@type": "Question",
        "name": "Can I pay with eSewa or Khalti for Swor AI?",
        "acceptedAnswer": {
          "@type": "Answer",
          "text": "Yes, Swor AI supports seamless local digital payments via eSewa, Khalti, and mobile banking, eliminating the need for international USD cards."
        }
      },
      {
        "@type": "Question",
        "name": "Can I use Swor AI to make money from a faceless YouTube or TikTok channel in Nepal?",
        "acceptedAnswer": {
          "@type": "Answer",
          "text": "Yes. All audio generated on Swor AI includes a 100% commercial usage license. Creators can monetize Nepali voiceovers across YouTube AdSense, Facebook in-stream ads, TikTok Creator Rewards, and brand sponsorships without copyright strikes or voice talent royalties."
        }
      },
      {
        "@type": "Question",
        "name": "Why should I use AI voiceover instead of recording my own voice?",
        "acceptedAnswer": {
          "@type": "Answer",
          "text": "Swor AI eliminates the high equipment costs of condenser microphones, room acoustic treatments, and hours spent cutting out background noise and retakes. Creators can generate clean, studio-grade Nepali narration in under 10 seconds, allowing daily content publishing with zero voice fatigue."
        }
      }
    ]
  })}}
/>

{/* ══ FAQ SECTION ══ */}
<section
  id="faq"
  itemScope
  itemType="https://schema.org/FAQPage"
  style={{padding:isMobile?'60px 16px':'100px 48px',background:'#f5f5f7'}}>
  <div style={{maxWidth:900,margin:'0 auto'}}>
    <header style={{textAlign:'center',marginBottom:28}}>
      <h2 style={{fontFamily:'Sora,sans-serif',fontSize:'clamp(24px,3.5vw,40px)',fontWeight:800,letterSpacing:'-1px',marginBottom:14}}>
        Frequently Asked Questions
      </h2>
      <p style={{fontSize:16,color:'#6e6e73',lineHeight:1.65}}>
        Everything you need to know about Nepali text-to-speech, AI voiceovers, and pricing.
      </p>
    </header>
    <div style={{background:'#fff',borderRadius:20,padding:isMobile?'4px 20px':'4px 36px'}}>
      {[
        {
          q:'What is Swor AI?',
          a:'Swor AI is Nepal\'s #1 Nepali AI voice generator and text-to-speech platform. Designed for Nepali creators, agencies, and businesses, it generates ultra-realistic Nepali voiceovers in under 10 seconds — eliminating the need for studio rentals, expensive microphones, or voice artists.'
        },
        {
          q:'How does Nepali text to speech work?',
          a:'Simply paste or type your Nepali text in Devanagari script, select from 30+ natural Nepali male and female voices, and click Generate. Your studio-grade Nepali voiceover is produced instantly as an MP3 ready for download.'
        },
        {
          q:'Can I monetize YouTube videos and TikToks made with Swor AI?',
          a:'Yes. All audio generated on Swor AI includes full commercial usage rights. The voices are 100% royalty-free and copyright-safe for YouTube monetization, TikTok, Facebook Reels, and corporate advertisements.'
        },
        {
          q:'How many Nepali AI voices are available?',
          a:'Swor AI offers 30+ natural Nepali AI voices covering diverse vocal styles: documentary narration, high-energy reels, romantic storytelling, news broadcast, corporate promos, and casual conversation.'
        },
        {
          q:'Can I control emotions and pacing in the voiceover?',
          a:'Yes. Swor AI supports custom emotion tags like [excited], [whispers], [calm], [serious], and [dramatic] directly inside your script to fine-tune cadence, tone, and inflection.'
        },
        {
          q:'What are the pricing plans and payment options?',
          a:'Swor AI offers a Starter Pack (NPR 499 for 8,000 credits), a Creator Pack (NPR 999 for 20,000 credits), and a Founders Lifetime Pack (NPR 2,500 one-time for 50,000 credits). We accept eSewa, Khalti, and PayPal for international customers.'
        },
        {
          q:'Can I pay with eSewa or Khalti?',
          a:'Yes. Swor AI supports seamless local digital payments via eSewa, Khalti, and Nepali bank transfers — no international USD card needed.'
        },
               {
          q:'Can I create a faceless Nepali YouTube channel with Swor AI?',
          a:'Absolutely. Swor AI is the go-to tool for faceless Nepali YouTube channels. Generate professional narration for documentary, educational, and entertainment channels without showing your face or recording your voice.'
        },
        {
          q:'Can I use Swor AI to make money from a faceless YouTube or TikTok channel in Nepal?',
          a:'Yes. All audio generated on Swor AI includes a 100% commercial usage license. Creators can monetize Nepali voiceovers across YouTube AdSense, Facebook in-stream ads, TikTok Creator Rewards, and brand sponsorships without copyright strikes or voice talent royalties.'
        },
        {
          q:'Why should I use AI voiceover instead of recording my own voice?',
          a:'Swor AI eliminates the high equipment costs of condenser microphones, room acoustic treatments, and hours spent cutting out background noise and retakes. Creators can generate clean, studio-grade Nepali narration in under 10 seconds, allowing daily content publishing with zero voice fatigue.'
        },
      ].map((faq,i) => (
        <details
          key={i}
          itemScope
          itemProp="mainEntity"
          itemType="https://schema.org/Question"
          style={{borderBottom:'1px solid #f0f0f0'}}>
          <summary className="faq-q">
            <h3
              itemProp="name"
              style={{fontFamily:'Sora,sans-serif',fontSize:17,fontWeight:700,color:'#1d1d1f',margin:0}}>
              {faq.q}
            </h3>
            <span className="faq-plus" aria-hidden="true">+</span>
          </summary>
          <div
            itemScope
            itemProp="acceptedAnswer"
            itemType="https://schema.org/Answer"
            style={{paddingBottom:22}}>
            <p
              itemProp="text"
              style={{fontSize:15,color:'#6e6e73',lineHeight:1.75,margin:0}}>
              {faq.a}
            </p>
          </div>
        </details>
      ))}
    </div>
  </div>
</section>

  {/* ══ FOOTER ══ */}
<footer style={{padding:isMobile?'48px 24px':'64px 48px',background:'#111'}}>
  <div style={{maxWidth:1100,margin:'0 auto'}}>
    
    {/* TOP ROW — 4 COLUMNS */}
    <div style={{display:'grid',gridTemplateColumns:isMobile?'1fr 1fr':'1fr 1fr 1fr 1fr',gap:isMobile?32:40,marginBottom:48}}>
      
      {/* COLUMN 1 — Brand */}
      <div>
        <div style={{display:'flex',alignItems:'center',gap:8,marginBottom:12}}>
          <div style={{width:26,height:26,borderRadius:7,background:'linear-gradient(135deg,#DC143C,#FF6B8A)',display:'flex',alignItems:'center',justifyContent:'center',fontSize:11,color:'#fff',fontWeight:800}}>M</div>
          <span style={{fontFamily:'Sora,sans-serif',fontSize:14,fontWeight:700,color:'#fff'}}>Swor AI</span>
        </div>
        <p style={{fontSize:12,color:'rgba(255,255,255,.35)',lineHeight:1.7,marginBottom:16}}>
          Nepal's #1 Nepali AI voice generator. 30+ natural voices. NPR pricing. Credits never expire.
        </p>
        <div style={{display:'flex',gap:8,flexWrap:'wrap'}}>
          {[
            {l:'Instagram',h:'https://instagram.com/meroadai'},
            {l:'Facebook',h:'https://facebook.com/meroadai'},
            {l:'TikTok',h:'https://tiktok.com/@meroadai'},
          ].map(s=>(
            <a key={s.l} href={s.h} target="_blank" rel="noreferrer" style={{background:'rgba(255,255,255,.06)',border:'1px solid rgba(255,255,255,.08)',borderRadius:8,padding:'6px 12px',fontSize:11,fontWeight:600,color:'rgba(255,255,255,.5)',textDecoration:'none'}}>
              {s.l}
            </a>
          ))}
        </div>
      </div>

      {/* COLUMN 2 — Product */}
      <div>
        <div style={{fontSize:11,fontWeight:700,color:'rgba(255,255,255,.3)',letterSpacing:'0.1em',textTransform:'uppercase',marginBottom:16}}>Product</div>
        {[
          {l:'Voiceover Tool',h:'/voiceover'},
          {l:'AI Music Generator',h:'/music'},
          {l:'Nepali Subtitles',h:'/subtitles'},
          {l:'Voice Agents',h:'/agents'},
          {l:'For Business',h:'/for-business'},
          {l:'Reviews',h:'/reviews'},
        ].map(s=>(
          <a key={s.l} href={s.h} style={{display:'block',fontSize:13,color:'rgba(255,255,255,.45)',textDecoration:'none',marginBottom:10,fontWeight:500}}>
            {s.l}
          </a>
        ))}
      </div>

      {/* COLUMN 3 — Compare & SEO */}
      <div>
        <div style={{fontSize:11,fontWeight:700,color:'rgba(255,255,255,.3)',letterSpacing:'0.1em',textTransform:'uppercase',marginBottom:16}}>Compare & Learn</div>
        {[
          {l:'ElevenLabs Alternative Nepal',h:'/elevenlabs-alternative-nepal'},
          {l:'Nepali Text to Speech',h:'/nepali-text-to-speech'},
          {l:'Nepali Voice Generator',h:'/nepali-voice-generator'},
          {l:'TikTok Voiceover',h:'/nepali-tiktok-voiceover'},
          {l:'YouTube Voiceover',h:'/nepali-youtube-voiceover'},
        ].map(s=>(
          <a key={s.l} href={s.h} style={{display:'block',fontSize:13,color:'rgba(255,255,255,.45)',textDecoration:'none',marginBottom:10,fontWeight:500}}>
            {s.l}
          </a>
        ))}
      </div>

      {/* COLUMN 4 — Contact & Payment */}
      <div>
        <div style={{fontSize:11,fontWeight:700,color:'rgba(255,255,255,.3)',letterSpacing:'0.1em',textTransform:'uppercase',marginBottom:16}}>Contact & Payment</div>
        <a href="https://wa.me/19255379425" target="_blank" rel="noreferrer" style={{display:'flex',alignItems:'center',gap:8,background:'rgba(37,211,102,.1)',border:'1px solid rgba(37,211,102,.2)',borderRadius:10,padding:'10px 14px',marginBottom:10,textDecoration:'none'}}>
          <span style={{fontSize:16}}>💬</span>
          <div>
            <div style={{fontSize:12,fontWeight:700,color:'#25D366'}}>WhatsApp Support</div>
            <div style={{fontSize:11,color:'rgba(255,255,255,.3)'}}>+1 925 537 9425</div>
          </div>
        </a>
        <a href="mailto:meroadaiofficial@gmail.com" style={{display:'flex',alignItems:'center',gap:8,background:'rgba(255,255,255,.04)',border:'1px solid rgba(255,255,255,.08)',borderRadius:10,padding:'10px 14px',marginBottom:10,textDecoration:'none'}}>
          <span style={{fontSize:16}}>✉️</span>
          <div style={{fontSize:12,fontWeight:600,color:'rgba(255,255,255,.45)'}}>meroadaiofficial@gmail.com</div>
        </a>
        <div style={{fontSize:11,color:'rgba(255,255,255,.25)',marginTop:12}}>
          Payment: eSewa · Khalti · PayPal
        </div>
        <div style={{fontSize:11,color:'rgba(255,255,255,.25)',marginTop:6}}>
          <a href="https://paypal.me/sworai" target="_blank" rel="noreferrer" style={{color:'rgba(255,255,255,.35)',textDecoration:'none'}}>paypal.me/sworai</a>
        </div>
      </div>

    </div>

    {/* DIVIDER */}
    <div style={{borderTop:'1px solid rgba(255,255,255,.08)',paddingTop:24,display:'flex',alignItems:'center',justifyContent:'space-between',flexWrap:'wrap',gap:12}}>
      <div style={{fontSize:11,color:'rgba(255,255,255,.2)'}}>© 2026 Swor AI · MeroAD.ai · Kathmandu, Nepal</div>
      <div style={{display:'flex',gap:16}}>
        <a href="/privacy-policy" style={{fontSize:11,color:'rgba(255,255,255,.2)',textDecoration:'none'}}>Privacy Policy</a>
        <a href="/terms" style={{fontSize:11,color:'rgba(255,255,255,.2)',textDecoration:'none'}}>Terms of Service</a>
        <a href="/nepali-text-to-speech" style={{fontSize:11,color:'rgba(255,255,255,.2)',textDecoration:'none'}}>Sitemap</a>
      </div>
    </div>

  </div>
</footer>
    </>
  )
}
