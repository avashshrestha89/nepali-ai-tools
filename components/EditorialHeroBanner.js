import { useCallback, useEffect, useRef, useState } from 'react'
import Image from 'next/image'
import Head from 'next/head'

/* ─────────────────────────────────────────────────────────────
   EDIT HERE. Swap images, copy and voices without touching the rest.

   image      : path under /public, portrait 3:4, WebP, under 200 KB. Original artwork only.
   focus      : CSS object-position that keeps the face in frame on every crop.
   voiceId    : plays /public/previews/{voiceId}.mp3
   Text is always live HTML. Never bake text into the images.
   ───────────────────────────────────────────────────────────── */
export const MAGAZINE_CARDS = [
  {
    id: 'ads',
    issue: 'Issue 01 • Business ads',
    title: 'Bold Ads & Reels',
    hookEn: 'Make your small business the one everyone talks about.',
    hookNe: 'तपाईंको व्यवसाय, सबैको कुरामा।',
    voiceId: 'e6h2ged6ThVk1jTnIwnC', // Ridhi, Elegant Ad Narration
    voiceName: 'Ridhi',
    image: '/editorial/ads.webp',
    focus: '50% 14%',
    imageAlt: 'Fictional Nepali boutique owner laughing while filming on a phone gimbal, holding shopping bags',
    theme: { from: '#DC143C', to: '#2a0a14', accent: '#FFB3C1' },
  },
  {
    id: 'news',
    issue: 'Issue 02 • News & docs',
    title: 'News & Documentaries',
    hookEn: 'Give every story the voice it deserves.',
    hookNe: 'हरेक कथालाई उपयुक्त आवाज।',
    voiceId: 'TmPeb2hSxdVrThJLywkg', // Vanishree, Professional News Anchor
    voiceName: 'Vanishree',
    image: '/editorial/news.webp',
    focus: '50% 10%',
    imageAlt: 'Fictional Nepali news presenter holding a microphone and clipboard',
    theme: { from: '#1f4f8f', to: '#0a1226', accent: '#A9D0FF' },
  },
  {
    id: 'faceless',
    issue: 'Issue 03 • Faceless',
    title: 'Faceless Creators',
    hookEn: 'Build an audience without ever showing your face.',
    hookNe: 'अनुहार नदेखाई, आफ्नै पहिचान।',
    voiceId: 'WdZjiN0nNcik2LBjOHiv', // Bishnu, Wise Documentary Narrator
    voiceName: 'Bishnu',
    image: '/editorial/faceless.webp',
    focus: '50% 18%',
    imageAlt: 'Fictional hooded creator seen from behind, wearing headphones and editing an audio waveform',
    theme: { from: '#6b36b8', to: '#150a28', accent: '#E0C9FF' },
  },
]

const CYCLE_MS = 5500         // how long each cover stays in focus (desktop highlight, phone slide)
const HOLD_AFTER_TOUCH = 9000 // pause the phone carousel this long after someone swipes
const STAT_TARGET = 3.53      // billion rupees (३ अर्ब ५३ करोड), Nepal Rastra Bank, FY 2081/82 (2024/25)
const toNe = (n) => String(n).replace(/\d/g, (d) => '०१२३४५६७८९'[d])
const fmtAmount = (v) => `रु. ${toNe(v.toFixed(2))} अर्ब`

export default function EditorialHeroBanner({ cards = MAGAZINE_CARDS }) {
  const [playingId, setPlayingId] = useState(null)
  const [activeIdx, setActiveIdx] = useState(0)
  const [hovered, setHovered] = useState(false)
  const [isDesktop, setIsDesktop] = useState(false)
  const [reduceMotion, setReduceMotion] = useState(false)
  const [inView, setInView] = useState(false)
  const [held, setHeld] = useState(false)
  const [announce, setAnnounce] = useState('')
  const [stat, setStat] = useState(STAT_TARGET)
  const [phase, setPhase] = useState('ssr') // ssr (visible) -> armed (hidden) -> seen (animating)
  const statRef = useRef(null)
  const audioRef = useRef(null)
  const trackRef = useRef(null)
  const rafRef = useRef(0)
  const rootRef = useRef(null)
  const holdTimer = useRef(0)
  const autoScroll = useRef(false)

  useEffect(() => {
    const desk = window.matchMedia('(min-width: 900px)')
    const rm = window.matchMedia('(prefers-reduced-motion: reduce)')
    const sync = () => { setIsDesktop(desk.matches); setReduceMotion(rm.matches) }
    sync()
    desk.addEventListener('change', sync)
    rm.addEventListener('change', sync)
    return () => { desk.removeEventListener('change', sync); rm.removeEventListener('change', sync) }
  }, [])

  // Entrance waits until the banner is on screen; inView keeps the loop off when it is not.
  useEffect(() => {
    const el = rootRef.current
    if (!el || typeof IntersectionObserver === 'undefined') return undefined
    if (!reduceMotion) setPhase((p) => (p === 'seen' ? p : 'armed'))
    const io = new IntersectionObserver(([e]) => {
      setInView(e.isIntersecting)
      if (e.isIntersecting && !reduceMotion) setPhase('seen')
    }, { threshold: 0.2 })
    io.observe(el)
    return () => io.disconnect()
  }, [reduceMotion])

  // Count the statistic up once, when it scrolls into view.
  useEffect(() => {
    const el = statRef.current
    if (!el || reduceMotion || typeof IntersectionObserver === 'undefined') { setStat(STAT_TARGET); return undefined }
    setStat(0)
    let raf
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return
      io.disconnect()
      const t0 = performance.now()
      const tick = (now) => {
        const k = Math.min(1, (now - t0) / 1600)
        setStat(STAT_TARGET * (1 - Math.pow(1 - k, 3)))
        if (k < 1) raf = requestAnimationFrame(tick)
      }
      raf = requestAnimationFrame(tick)
    }, { threshold: 0.5 })
    io.observe(el)
    return () => { io.disconnect(); if (raf) cancelAnimationFrame(raf) }
  }, [reduceMotion])

  const goToSlide = useCallback((i, smooth = true) => {
    const el = trackRef.current
    const child = el && el.children[i]
    if (!child) return
    autoScroll.current = true
    el.scrollTo({ left: child.offsetLeft + child.offsetWidth / 2 - el.clientWidth / 2, behavior: smooth && !reduceMotion ? 'smooth' : 'auto' })
    setActiveIdx(i)
    setTimeout(() => { autoScroll.current = false }, 800)
  }, [reduceMotion])

  // The loop: one cover in focus at a time, cycling forever while the banner is on screen.
  // Desktop: the focused card lifts. Phone and tablet: the carousel slides to the next card.
  const paused = reduceMotion || !inView || !!playingId || (isDesktop ? hovered : held)
  useEffect(() => {
    if (paused) return undefined
    const t = setInterval(() => {
      setActiveIdx((i) => {
        const next = (i + 1) % cards.length
        if (!isDesktop) setTimeout(() => goToSlide(next), 0)
        return next
      })
    }, CYCLE_MS)
    return () => clearInterval(t)
  }, [paused, isDesktop, cards.length, goToSlide])

  const holdCarousel = () => {
    if (isDesktop) return
    setHeld(true)
    clearTimeout(holdTimer.current)
    holdTimer.current = setTimeout(() => setHeld(false), HOLD_AFTER_TOUCH)
  }
  useEffect(() => () => clearTimeout(holdTimer.current), [])

  const onTrackScroll = () => {
    const el = trackRef.current
    if (!el || isDesktop || autoScroll.current) return
    const mid = el.scrollLeft + el.clientWidth / 2
    let best = 0
    let bestD = Infinity
    Array.from(el.children).forEach((c, i) => {
      const d = Math.abs(c.offsetLeft + c.offsetWidth / 2 - mid)
      if (d < bestD) { bestD = d; best = i }
    })
    setActiveIdx(best)
  }

  const stopAudio = useCallback(() => {
    if (audioRef.current) { audioRef.current.pause(); audioRef.current = null }
    setPlayingId(null)
  }, [])
  useEffect(() => stopAudio, [stopAudio])

  const toggle = useCallback((card, idx) => {
    if (playingId === card.id) { stopAudio(); setAnnounce(`Paused ${card.voiceName} sample`); return }
    if (audioRef.current) audioRef.current.pause() // one card at a time
    const audio = new Audio(`/previews/${card.voiceId}.mp3`)
    audioRef.current = audio
    setActiveIdx(idx)
    setPlayingId(card.id)
    const done = () => { if (audioRef.current === audio) { audioRef.current = null; setPlayingId(null) } }
    audio.onended = done
    audio.onerror = done
    audio.play().then(() => setAnnounce(`Playing ${card.voiceName} sample`), done)
  }, [playingId, stopAudio])

  // Mouse parallax (desktop only). Writes CSS variables directly, no React re-render.
  const onMove = (e) => {
    if (!isDesktop || reduceMotion || rafRef.current) return
    const el = trackRef.current
    if (!el) return
    const { clientX, clientY } = e
    rafRef.current = requestAnimationFrame(() => {
      rafRef.current = 0
      const r = el.getBoundingClientRect()
      el.style.setProperty('--pmx', ((clientX - r.left) / r.width - 0.5).toFixed(3))
      el.style.setProperty('--pmy', ((clientY - r.top) / r.height - 0.5).toFixed(3))
    })
  }
  const resetMove = () => {
    const el = trackRef.current
    if (!el) return
    el.style.setProperty('--pmx', '0')
    el.style.setProperty('--pmy', '0')
  }
  useEffect(() => () => { if (rafRef.current) cancelAnimationFrame(rafRef.current) }, [])

  return (
    <section className={`eh ${phase}${paused ? ' paused' : ''}`} ref={rootRef} aria-labelledby="eh-title" data-editorial-banner="">
      <Head>
        <link rel="preload" href="/fonts/noto-sans-devanagari-devanagari-800-normal.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
        <link rel="preload" href="/fonts/noto-sans-devanagari-devanagari-700-normal.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
      </Head>
      <div className="eh-inner">
        <div className="eh-copy" lang="ne">
          <p className="eh-kick rv" style={{ '--d': '0ms' }}>के तपाईंलाई थाहा छ?</p>
          <h2 id="eh-title" className="eh-head rv" style={{ '--d': '90ms' }}>नेपाली क्रिएटरहरूको डिजिटल कमाइ</h2>
          <p className="eh-stat rv" ref={statRef} style={{ '--d': '180ms' }}>
            <span className="amt" aria-label={fmtAmount(STAT_TARGET)}>
              <span className="amt-final" aria-hidden="true">{fmtAmount(STAT_TARGET)}</span>
              <span className="amt-live" aria-hidden="true">{fmtAmount(stat)}</span>
            </span>
          </p>
          <p className="eh-ctx rv" style={{ '--d': '260ms' }}>YouTube, TikTok र Facebook बाट</p>
          <p className="eh-src rv" style={{ '--d': '340ms' }}>स्रोत: नेपाल राष्ट्र बैंक · आ.व. २०८१/८२</p>
        </div>

        <div className="eh-stage">
          <div
            className="eh-track"
            ref={trackRef}
            onScroll={onTrackScroll}
            onTouchStart={holdCarousel}
            onPointerDown={holdCarousel}
            onWheel={holdCarousel}
            onMouseEnter={() => setHovered(true)}
            onMouseMove={onMove}
            onMouseLeave={() => { setHovered(false); resetMove() }}
            role="list"
            aria-label="Swor AI use cases"
          >
            {cards.map((c, i) => {
              const playing = playingId === c.id
              const active = activeIdx === i
              return (
                <div className={`slot rv${active ? ' on' : ''}`} role="listitem" key={c.id} style={{ '--d': `${420 + i * 110}ms`, '--i': i }}>
                  <div className="float">
                    <article
                      className={`card${active ? ' is-active' : ''}${playing ? ' is-playing' : ''}`}
                      style={{ '--from': c.theme.from, '--to': c.theme.to, '--accent': c.theme.accent }}
                      onMouseEnter={() => isDesktop && setActiveIdx(i)}
                      onFocus={() => setActiveIdx(i)}
                    >
                      <div className="media">
                        <div className="kb">
                          <Image
                            src={c.image}
                            alt={c.imageAlt}
                            fill
                            priority={i === 0}
                            sizes="(min-width: 900px) 260px, (min-width: 600px) 320px, 90vw"
                            style={{ objectFit: 'cover', objectPosition: c.focus }}
                          />
                        </div>
                      </div>
                      <div className="scrim" />
                      <div className="sheen" aria-hidden="true" />
                      <div className="mast"><i aria-hidden="true" />{c.issue}</div>

                      <div className="body">
                        <h3>{c.title}</h3>
                        <p className="hook">{c.hookEn}</p>
                        <p className="hook ne" lang="ne">{c.hookNe}</p>
                        <button
                          type="button"
                          className="play"
                          aria-pressed={playing}
                          aria-label={`${playing ? 'Pause' : 'Play'} ${c.voiceName} voice sample: ${c.title}`}
                          onClick={() => toggle(c, i)}
                        >
                          {playing ? (
                            <span className="eq" aria-hidden="true"><b /><b /><b /><b /></span>
                          ) : (
                            <span className="ico" aria-hidden="true">▶</span>
                          )}
                          {playing ? 'Pause' : 'Listen'}
                        </button>
                      </div>
                    </article>
                  </div>
                </div>
              )
            })}
          </div>

          <div className="dots" role="group" aria-label="Choose a cover">
            {cards.map((c, i) => (
              <button
                key={c.id}
                type="button"
                className={i === activeIdx ? 'on' : ''}
                aria-label={`Show cover ${i + 1} of ${cards.length}: ${c.title}`}
                aria-current={i === activeIdx ? 'true' : undefined}
                onClick={() => { holdCarousel(); goToSlide(i) }}
              ><span /></button>
            ))}
          </div>
        </div>
      </div>
      <div className="sr" aria-live="polite">{announce}</div>

      <style jsx global>{`
        @font-face{font-family:'Swor Devanagari';font-weight:400;font-display:swap;src:url('/fonts/noto-sans-devanagari-devanagari-400-normal.woff2') format('woff2');unicode-range:U+0900-097F,U+1CD0-1CF9,U+200C-200D,U+20A8,U+20B9,U+20F0,U+25CC,U+A830-A839,U+A8E0-A8FF,U+11B00-11B09}
        @font-face{font-family:'Swor Devanagari';font-weight:500;font-display:swap;src:url('/fonts/noto-sans-devanagari-devanagari-500-normal.woff2') format('woff2');unicode-range:U+0900-097F,U+1CD0-1CF9,U+200C-200D,U+20A8,U+20B9,U+20F0,U+25CC,U+A830-A839,U+A8E0-A8FF,U+11B00-11B09}
        @font-face{font-family:'Swor Devanagari';font-weight:600;font-display:swap;src:url('/fonts/noto-sans-devanagari-devanagari-600-normal.woff2') format('woff2');unicode-range:U+0900-097F,U+1CD0-1CF9,U+200C-200D,U+20A8,U+20B9,U+20F0,U+25CC,U+A830-A839,U+A8E0-A8FF,U+11B00-11B09}
        @font-face{font-family:'Swor Devanagari';font-weight:700;font-display:swap;src:url('/fonts/noto-sans-devanagari-devanagari-700-normal.woff2') format('woff2');unicode-range:U+0900-097F,U+1CD0-1CF9,U+200C-200D,U+20A8,U+20B9,U+20F0,U+25CC,U+A830-A839,U+A8E0-A8FF,U+11B00-11B09}
        @font-face{font-family:'Swor Devanagari';font-weight:800;font-display:swap;src:url('/fonts/noto-sans-devanagari-devanagari-800-normal.woff2') format('woff2');unicode-range:U+0900-097F,U+1CD0-1CF9,U+200C-200D,U+20A8,U+20B9,U+20F0,U+25CC,U+A830-A839,U+A8E0-A8FF,U+11B00-11B09}
        @font-face{font-family:'Swor Devanagari';font-weight:400;font-display:swap;src:url('/fonts/noto-sans-devanagari-latin-400-normal.woff2') format('woff2');unicode-range:U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD}
        @font-face{font-family:'Swor Devanagari';font-weight:500;font-display:swap;src:url('/fonts/noto-sans-devanagari-latin-500-normal.woff2') format('woff2');unicode-range:U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD}
        @font-face{font-family:'Swor Devanagari';font-weight:600;font-display:swap;src:url('/fonts/noto-sans-devanagari-latin-600-normal.woff2') format('woff2');unicode-range:U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD}
        @font-face{font-family:'Swor Devanagari';font-weight:700;font-display:swap;src:url('/fonts/noto-sans-devanagari-latin-700-normal.woff2') format('woff2');unicode-range:U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD}
        @font-face{font-family:'Swor Devanagari';font-weight:800;font-display:swap;src:url('/fonts/noto-sans-devanagari-latin-800-normal.woff2') format('woff2');unicode-range:U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD}
        @font-face{font-family:'Swor Manrope';font-weight:700;font-display:swap;src:url('/fonts/manrope-latin-700-normal.woff2') format('woff2')}
        @font-face{font-family:'Swor Inter';font-weight:400;font-display:swap;src:url('/fonts/inter-latin-400-normal.woff2') format('woff2')}
        @font-face{font-family:'Swor Inter';font-weight:500;font-display:swap;src:url('/fonts/inter-latin-500-normal.woff2') format('woff2')}
        @font-face{font-family:'Swor Inter';font-weight:600;font-display:swap;src:url('/fonts/inter-latin-600-normal.woff2') format('woff2')}
      `}</style>

      <style jsx>{`
        .eh{--ink:#17171C;--crimson:#D7193F;--mute:#62626B;--src:#6F6F78;--gut:20px;
          --ne:'Swor Devanagari','Noto Sans Devanagari',sans-serif;--head:'Swor Manrope',sans-serif;--body:'Swor Inter',sans-serif;
          background:#FAF9F7;border-top:1px solid #ece9e4;padding:32px 0 24px;overflow:hidden;position:relative}
        .eh-inner{max-width:1280px;margin:0 auto;padding:0 var(--gut);display:flex;flex-direction:column;gap:22px}
        .sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}

        /* ── editorial statistic (mobile first, 375px) ── */
        .eh-copy{font-family:var(--ne);color:var(--ink)}
        .eh-copy p,.eh-copy h2{margin:0}
        .eh-kick{font-weight:600;font-size:16px;line-height:1.4;color:var(--crimson)}
        .eh-head{margin-top:6px!important;font-weight:700;font-size:clamp(29px,8vw,32px);line-height:1.28;max-width:13em}
        .eh-stat{margin-top:10px!important;font-weight:800;font-size:clamp(48px,13.6vw,54px);line-height:1.12;color:var(--crimson)}
        .amt{position:relative;display:inline-block}
        .amt-final{visibility:hidden;white-space:nowrap}
        .amt-live{position:absolute;left:0;top:0;white-space:nowrap}
        .eh-ctx{margin-top:2px!important;font-weight:400;font-size:16px;line-height:1.5;color:var(--mute)}
        .eh-src{margin-top:12px!important;padding-top:10px;border-top:1px solid #e6e2dc;max-width:22em;font-weight:400;font-size:12px;line-height:1.5;color:var(--src)}

        /* ── covers: one dominant card per swipe ── */
        .eh-track{--pmx:0;--pmy:0;position:relative;display:flex;gap:12px;overflow-x:auto;scroll-snap-type:x mandatory;
          margin:0 calc(var(--gut) * -1);padding:4px 6vw 6px;-webkit-overflow-scrolling:touch;scrollbar-width:none;overscroll-behavior-x:contain}
        .eh-track::-webkit-scrollbar{display:none}
        .slot{flex:0 0 88vw;scroll-snap-align:center;scroll-snap-stop:always;position:relative}
        .card{position:relative;aspect-ratio:4/5;border-radius:14px;overflow:hidden;color:#fff;background:var(--to);
          box-shadow:0 6px 18px rgba(23,23,28,.14);transition:transform .5s cubic-bezier(.2,.8,.2,1),box-shadow .5s}
        .media{position:absolute;inset:-4%;transform:translate3d(calc(var(--pmx) * -12px),calc(var(--pmy) * -8px),0);transition:transform .45s ease-out}
        .kb{position:absolute;inset:0;animation:kb 16s ease-in-out infinite alternate;animation-delay:calc(var(--i) * -5s);will-change:transform}
        @keyframes kb{from{transform:scale(1.02) translate(0,0)}to{transform:scale(1.12) translate(-2%,1.5%)}}

        .scrim{position:absolute;inset:0;
          background:linear-gradient(to top,rgba(8,8,16,.96) 0%,rgba(8,8,16,.9) 30%,rgba(8,8,16,.45) 48%,rgba(8,8,16,0) 62%);
          background:linear-gradient(to top,color-mix(in srgb,var(--to) 97%,transparent) 0%,color-mix(in srgb,var(--to) 90%,transparent) 30%,color-mix(in srgb,var(--to) 45%,transparent) 48%,transparent 62%)}
        .sheen{position:absolute;inset:0;pointer-events:none;background:linear-gradient(105deg,transparent 40%,rgba(255,255,255,.2) 50%,transparent 60%);transform:translateX(-130%)}
        .eh.seen .card.is-active .sheen{animation:sheen 1.4s ease-out .2s}
        @keyframes sheen{to{transform:translateX(130%)}}

        .mast{position:absolute;top:14px;left:18px;display:inline-flex;align-items:center;gap:7px;max-width:calc(100% - 36px);
          background:rgba(10,10,18,.5);backdrop-filter:blur(6px);color:#fff;border-radius:999px;padding:5px 11px 5px 9px;
          font:600 11px/1.2 var(--body);letter-spacing:.06em;text-transform:uppercase;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
        .mast i{flex:0 0 6px;height:6px;border-radius:50%;background:var(--accent)}
        .body{position:absolute;left:0;right:0;bottom:0;padding:0 18px 18px}
        .body h3{font:700 23px/1.15 var(--head);letter-spacing:-.01em;margin:0 0 6px;color:#fff}
        .hook{font:400 15px/1.42 var(--body);color:rgba(255,255,255,.88);margin:0 0 4px}
        .hook.ne{font:500 15px/1.55 var(--ne);color:#fff;margin:0 0 12px}
        .play{display:inline-flex;align-items:center;gap:8px;min-height:38px;background:rgba(255,255,255,.12);color:#fff;
          border:1px solid rgba(255,255,255,.55);border-radius:999px;padding:0 15px;font:600 13px/1 var(--body);cursor:pointer;transition:background .15s,transform .15s}
        .play:hover{background:rgba(255,255,255,.22)}
        .play:active{transform:scale(.97)}
        .is-playing .play{background:var(--accent);color:#17171C;border-color:var(--accent)}
        .ico{font-size:10px}
        .eq{display:inline-flex;align-items:flex-end;gap:2px;height:12px}
        .eq b{width:3px;height:30%;border-radius:2px;background:currentColor;animation:eq .8s ease-in-out infinite}
        .eq b:nth-child(2){animation-delay:-.2s}
        .eq b:nth-child(3){animation-delay:-.45s}
        .eq b:nth-child(4){animation-delay:-.6s}
        @keyframes eq{0%,100%{height:30%}50%{height:100%}}
        .play:focus-visible,.dots button:focus-visible{outline:3px solid var(--ink);outline-offset:3px}

        /* progress dots: the active one fills over one cycle, so the loop is readable */
        .dots{display:flex;justify-content:center;gap:4px;margin-top:8px}
        .dots button{position:relative;width:28px;height:24px;border:0;padding:0;background:none;cursor:pointer}
        .dots span{position:absolute;left:50%;top:50%;width:7px;height:7px;margin:-3.5px 0 0 -3.5px;border-radius:4px;background:#d6d2cc;overflow:hidden;transition:width .3s,margin .3s}
        .dots button.on span{width:26px;margin-left:-13px}
        .dots button.on span::after{content:'';position:absolute;inset:0;background:var(--crimson);transform-origin:left;animation:fill ${CYCLE_MS}ms linear forwards}
        .eh.paused .dots button.on span::after{animation:none;transform:none}
        @keyframes fill{from{transform:scaleX(0)}to{transform:scaleX(1)}}

        .eh.armed .rv{opacity:0}
        .eh.seen .rv{opacity:0;animation:fadeUp .7s cubic-bezier(.2,.8,.2,1) forwards;animation-delay:var(--d,0ms)}
        @keyframes fadeUp{from{opacity:0;transform:translateY(16px)}to{opacity:1;transform:none}}

        /* ── tablet: fixed-width covers, two in view ── */
        @media (min-width:600px){
          .eh{--gut:32px;padding:44px 0 32px}
          .eh-head{max-width:none}
          .eh-track{padding:4px var(--gut) 6px;scroll-padding:0 var(--gut);gap:16px}
          .slot{flex:0 0 320px}
        }

        /* ── desktop: editorial split, three covers on one grid ── */
        @media (min-width:900px){
          .eh{--gut:40px;padding:64px 0 64px}
          .eh-inner{gap:8px}
          .eh-kick{font-size:17px}
          .eh-head{font-size:clamp(32px,2.9vw,40px);max-width:11em}
          .eh-stat{margin-top:16px!important;font-size:clamp(56px,4.9vw,68px)}
          .eh-ctx{font-size:18px}
          .eh-src{margin-top:20px!important;font-size:13px}
          .eh-track{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:16px;overflow:visible;scroll-snap-type:none;margin:0;padding:28px 0 36px}
          .slot{flex:none;z-index:1}
          .slot:nth-child(2){top:-22px}
          .slot.on{z-index:2}
          /* continuous drift: each cover breathes on its own phase */
          .eh.seen .float{animation:drift 7s ease-in-out infinite;animation-delay:calc(var(--i) * -2.3s)}
          @keyframes drift{0%,100%{transform:translateY(0)}50%{transform:translateY(-9px)}}
          .card{aspect-ratio:3/4.4;transform:perspective(900px) rotateY(calc(var(--pmx) * 6deg)) rotateX(calc(var(--pmy) * -5deg))}
          .card.is-active{transform:perspective(900px) translateY(-10px) scale(1.03) rotateY(calc(var(--pmx) * 6deg)) rotateX(calc(var(--pmy) * -5deg));box-shadow:0 18px 40px rgba(23,23,28,.24)}
          .mast{left:14px;max-width:calc(100% - 28px);font-size:10.5px}
          .body{padding:0 16px 16px}
          .body h3{font-size:clamp(19px,1.6vw,22px)}
          .hook,.hook.ne{font-size:14px}
          .dots{display:none}
        }

        /* ── wide desktop: editorial split ── */
        @media (min-width:1180px){
          .eh{padding:72px 0 76px}
          .eh-inner{display:grid;grid-template-columns:minmax(0,4fr) minmax(0,8fr);align-items:center;gap:48px}
          .card{aspect-ratio:3/4.9}
        }

        @media (prefers-reduced-motion:reduce){
          .eh.armed .rv,.eh.seen .rv{animation:none;opacity:1}
          .card,.play,.media,.dots span{transition:none}
          .media{transform:none}
          .kb,.eh.seen .float,.eq b{animation:none}
          .sheen,.dots button.on span::after{display:none}
        }
      `}</style>
    </section>
  )
}
