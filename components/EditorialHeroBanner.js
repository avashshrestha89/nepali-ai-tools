import { useCallback, useEffect, useRef, useState } from 'react'
import Image from 'next/image'

/* ─────────────────────────────────────────────────────────────
   EDIT HERE. Swap images, copy and voices without touching the rest.

   image      : path under /public (e.g. '/editorial/ads.webp') or null for the
                built-in gradient placeholder. Aim for portrait 3:4 or 4:5,
                WebP/AVIF, under 200 KB. Original artwork only.
   voiceId    : plays /public/previews/{voiceId}.mp3
   Text is always live HTML. Never bake text into the images.
   ───────────────────────────────────────────────────────────── */
export const MAGAZINE_CARDS = [
  {
    id: 'ads',
    issue: 'ISSUE 01 • BUSINESS ADS',
    title: 'Bold Ads & Reels',
    hookEn: 'Make your small business the one everyone talks about.',
    hookNe: 'तपाईंको व्यवसाय, सबैको कुरामा।',
    voiceId: 'e6h2ged6ThVk1jTnIwnC', // Ridhi, Elegant Ad Narration
    voiceName: 'Ridhi',
    image: '/editorial/ads.webp',
    imageAlt: 'Fictional Nepali boutique owner laughing while filming on a phone gimbal, holding shopping bags',
    theme: { from: '#DC143C', to: '#2a0a14', accent: '#FFB3C1' },
  },
  {
    id: 'news',
    issue: 'ISSUE 02 • NEWS & DOCS',
    title: 'News & Documentaries',
    hookEn: 'Give every story the voice it deserves.',
    hookNe: 'हरेक कथालाई उपयुक्त आवाज।',
    voiceId: 'TmPeb2hSxdVrThJLywkg', // Vanishree, Professional News Anchor
    voiceName: 'Vanishree',
    image: '/editorial/news.webp',
    imageAlt: 'Fictional Nepali news presenter holding a microphone and clipboard',
    theme: { from: '#1f4f8f', to: '#0a1226', accent: '#A9D0FF' },
  },
  {
    id: 'faceless',
    issue: 'ISSUE 03 • FACELESS',
    title: 'Faceless Creators',
    hookEn: 'Build an audience without ever showing your face.',
    hookNe: 'अनुहार नदेखाई, आफ्नै पहिचान।',
    voiceId: 'WdZjiN0nNcik2LBjOHiv', // Bishnu, Wise Documentary Narrator
    voiceName: 'Bishnu',
    image: '/editorial/faceless.webp',
    imageAlt: 'Fictional hooded creator seen from behind, wearing headphones and editing an audio waveform',
    theme: { from: '#6b36b8', to: '#150a28', accent: '#E0C9FF' },
  },
]

const CYCLE_MS = 6000
const STAT_TARGET = 3.53 // Rs billion, Nepal Rastra Bank, FY 2024/25

export default function EditorialHeroBanner({ cards = MAGAZINE_CARDS }) {
  const [playingId, setPlayingId] = useState(null)
  const [activeIdx, setActiveIdx] = useState(0)
  const [hovered, setHovered] = useState(false)
  const [isDesktop, setIsDesktop] = useState(false)
  const [reduceMotion, setReduceMotion] = useState(false)
  const [slideIdx, setSlideIdx] = useState(0)
  const [announce, setAnnounce] = useState('')
  const [stat, setStat] = useState(STAT_TARGET)
  const statRef = useRef(null)
  const audioRef = useRef(null)
  const trackRef = useRef(null)
  const rafRef = useRef(0)
  const rootRef = useRef(null)
  const [phase, setPhase] = useState('ssr') // ssr (visible) -> armed (hidden) -> seen (animating)

  // Media queries live in JS only for behaviour. Layout is pure CSS, so SSR matches.
  useEffect(() => {
    const desk = window.matchMedia('(min-width: 900px)')
    const rm = window.matchMedia('(prefers-reduced-motion: reduce)')
    const sync = () => { setIsDesktop(desk.matches); setReduceMotion(rm.matches) }
    sync()
    desk.addEventListener('change', sync)
    rm.addEventListener('change', sync)
    return () => { desk.removeEventListener('change', sync); rm.removeEventListener('change', sync) }
  }, [])

  // Optional auto-highlight: desktop only, paused on hover or while audio plays.
  useEffect(() => {
    if (!isDesktop || reduceMotion || hovered || playingId) return undefined
    const t = setInterval(() => setActiveIdx(i => (i + 1) % cards.length), CYCLE_MS)
    return () => clearInterval(t)
  }, [isDesktop, reduceMotion, hovered, playingId, cards.length])

  // Hold the entrance until the banner is actually on screen.
  useEffect(() => {
    const el = rootRef.current
    if (!el || reduceMotion || typeof IntersectionObserver === 'undefined') { setPhase('ssr'); return undefined }
    setPhase('armed')
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { io.disconnect(); setPhase('seen') } }, { threshold: 0.25 })
    io.observe(el)
    return () => io.disconnect()
  }, [reduceMotion])

  // Count the headline number up once, when it scrolls into view.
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
        const k = Math.min(1, (now - t0) / 1800)
        setStat(STAT_TARGET * (1 - Math.pow(1 - k, 3)))
        if (k < 1) raf = requestAnimationFrame(tick)
      }
      raf = requestAnimationFrame(tick)
    }, { threshold: 0.4 })
    io.observe(el)
    return () => { io.disconnect(); if (raf) cancelAnimationFrame(raf) }
  }, [reduceMotion])

  const stopAudio = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause()
      audioRef.current = null
    }
    setPlayingId(null)
  }, [])

  useEffect(() => stopAudio, [stopAudio])

  const toggle = useCallback((card, idx) => {
    if (playingId === card.id) {
      stopAudio()
      setAnnounce(`Paused ${card.voiceName} sample`)
      return
    }
    if (audioRef.current) audioRef.current.pause() // one card at a time
    const audio = new Audio(`/previews/${card.voiceId}.mp3`)
    audioRef.current = audio
    setActiveIdx(idx)
    setPlayingId(card.id)
    audio.onended = () => { if (audioRef.current === audio) { audioRef.current = null; setPlayingId(null) } }
    audio.onerror = () => { if (audioRef.current === audio) { audioRef.current = null; setPlayingId(null) } }
    audio.play().then(
      () => setAnnounce(`Playing ${card.voiceName} sample`),
      () => { if (audioRef.current === audio) { audioRef.current = null; setPlayingId(null) } }
    )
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

  // On phones the swiped card becomes the active one, so its light sweep plays.
  useEffect(() => { if (!isDesktop) setActiveIdx(slideIdx) }, [slideIdx, isDesktop])

  const onTrackScroll = () => {
    const el = trackRef.current
    if (!el || !el.children.length) return
    const step = el.children[0].offsetWidth + 14
    setSlideIdx(Math.min(cards.length - 1, Math.max(0, Math.round(el.scrollLeft / step))))
  }

  const goToSlide = (i) => {
    const el = trackRef.current
    if (!el) return
    const step = el.children[0].offsetWidth + 14
    el.scrollTo({ left: i * step, behavior: reduceMotion ? 'auto' : 'smooth' })
  }

  return (
    <section className={`eh ${phase}`} ref={rootRef} aria-labelledby="eh-title">
      <div className="eh-inner">
        <div className="eh-copy">
          <div className="eh-eyebrow rv" style={{ '--d': '0ms' }}>The creator economy</div>
          <h2 id="eh-title" className="eh-title rv" style={{ '--d': '80ms' }}>
            Your story deserves <span>to be heard.</span>
          </h2>
          <p className="eh-ne rv" lang="ne" style={{ '--d': '160ms' }}>तपाईंको कथा, तपाईंको आवाज।</p>
          <p className="eh-sub rv" style={{ '--d': '220ms' }}>
            Every video starts with an idea and a voice. Nepal's creators are already turning theirs into a living.
          </p>
          <div className="eh-stat rv" ref={statRef} style={{ '--d': '300ms' }}>
            <div className="eh-num" aria-label="Rs 3.53 billion">Rs {stat.toFixed(2)}<small> billion</small></div>
            <div className="eh-cap">earned by Nepali creators from YouTube, TikTok and Facebook in one year.</div>
            <div className="eh-src">Source: Nepal Rastra Bank, FY 2024/25</div>
          </div>
        </div>

        <div className="eh-stage">
          <div
            className="eh-track"
            ref={trackRef}
            onScroll={onTrackScroll}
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
                <div className={`slot rv${active ? ' on' : ''}`} role="listitem" key={c.id} style={{ '--d': `${360 + i * 110}ms`, '--i': i }}>
                  <article
                    className={`card${active ? ' is-active' : ''}${playing ? ' is-playing' : ''}`}
                    style={{ '--from': c.theme.from, '--to': c.theme.to, '--accent': c.theme.accent }}
                    onMouseEnter={() => setActiveIdx(i)}
                    onFocus={() => setActiveIdx(i)}
                  >
                    <div className="media" aria-hidden={c.image ? undefined : 'true'}>
                      {c.image ? (
                        <div className="kb">
                          <Image
                            src={c.image}
                            alt={c.imageAlt}
                            fill
                            priority={i === 0}
                            sizes="(min-width: 900px) 245px, 72vw"
                            style={{ objectFit: 'cover' }}
                          />
                        </div>
                      ) : (
                        <div className="ph">
                          <span className="ph-num">0{i + 1}</span>
                          <span className="ph-rule" />
                        </div>
                      )}
                    </div>
                    <div className="scrim" />
                    <div className="sheen" aria-hidden="true" />
                    <div className="mast">{c.issue}</div>

                    <div className="body">
                      {playing && (
                        <div className="wave" aria-hidden="true">
                          {Array.from({ length: 16 }).map((_, k) => <i key={k} style={{ '--k': k }} />)}
                        </div>
                      )}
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
                        <span className="ico" aria-hidden="true">{playing ? '❚❚' : '▶'}</span>
                        {playing ? 'Pause' : 'Listen'}
                      </button>
                    </div>
                  </article>
                </div>
              )
            })}
          </div>

          <div className="dots" role="group" aria-label="Choose a cover">
            {cards.map((c, i) => (
              <button
                key={c.id}
                type="button"
                className={i === slideIdx ? 'on' : ''}
                aria-label={`Show cover ${i + 1} of ${cards.length}: ${c.title}`}
                aria-current={i === slideIdx ? 'true' : undefined}
                onClick={() => goToSlide(i)}
              />
            ))}
          </div>
        </div>
      </div>
      <div className="sr" aria-live="polite">{announce}</div>

      <style jsx>{`
        .eh{background:linear-gradient(180deg,#fff 0%,#fff5f7 100%);border-top:1px solid #f0f0f0;padding:36px 0 44px;overflow:hidden}
        .eh-inner{max-width:1160px;margin:0 auto;padding:0 16px;display:flex;flex-direction:column;gap:28px}
        .sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}

        .eh-eyebrow{display:inline-flex;background:rgba(220,20,60,.08);border:1px solid rgba(220,20,60,.2);color:#DC143C;border-radius:20px;padding:5px 14px;font:700 11px 'Sora',sans-serif;letter-spacing:.08em;text-transform:uppercase;margin-bottom:14px}
        .eh-title{font-family:'Sora',sans-serif;font-weight:800;font-size:clamp(28px,3.6vw,48px);line-height:1.12;letter-spacing:-1.2px;color:#1d1d1f;margin:0 0 14px}
        .eh-title span{color:#DC143C}
        .eh-sub{font-size:16px;line-height:1.65;color:#5a5a60;margin:0 0 22px;max-width:460px}
        .eh-ne{font-family:'Noto Sans Devanagari','Mukta',sans-serif;font-size:20px;color:#DC143C;font-weight:700;margin:0 0 12px}
        .eh-stat{border-left:4px solid #DC143C;padding:2px 0 2px 16px;max-width:430px}
        .eh-num{font:800 clamp(34px,4.4vw,52px)/1 'Sora',sans-serif;letter-spacing:-1.5px;color:#1d1d1f;font-variant-numeric:tabular-nums}
        .eh-num small{font-size:.42em;letter-spacing:0;font-weight:700;color:#6e6e73}
        .eh-cap{font-size:14px;line-height:1.5;color:#3a3a3f;margin-top:8px}
        .eh-src{font-size:11px;color:#8a8a90;margin-top:6px;font-weight:600;letter-spacing:.02em}
        .play:focus-visible,.dots button:focus-visible{outline:3px solid #1d1d1f;outline-offset:3px}

        /* ── mobile first: copy first, covers in a snap carousel ── */
        .eh-track{display:flex;gap:14px;overflow-x:auto;scroll-snap-type:x mandatory;padding:6px 16px 14px;margin:0 -16px;-webkit-overflow-scrolling:touch;scrollbar-width:none}
        .eh-track::-webkit-scrollbar{display:none}
        .slot{flex:0 0 72%;max-width:280px;scroll-snap-align:center;position:relative}
        .dots{display:flex;justify-content:center;gap:8px;margin-top:4px}
        .dots button{width:9px;height:9px;border-radius:50%;border:0;padding:0;background:#d8d8de;cursor:pointer;transition:all .25s}
        .dots button.on{width:26px;border-radius:6px;background:#DC143C}

                .eh-track{--pmx:0;--pmy:0}
        .card{position:relative;aspect-ratio:3/4;border-radius:20px;overflow:hidden;color:#fff;background:#111;box-shadow:0 10px 30px rgba(20,10,30,.22);transition:transform .4s cubic-bezier(.2,.8,.2,1),box-shadow .5s}
        .media{position:absolute;inset:-6%;transform:translate3d(calc(var(--pmx) * -14px),calc(var(--pmy) * -10px),0);transition:transform .45s ease-out}
        .ph{position:absolute;inset:0}
        .kb{position:absolute;inset:0;animation:kb 18s ease-in-out infinite alternate;animation-delay:calc(var(--i) * -5s)}
        @keyframes kb{from{transform:scale(1) translate(0,0)}to{transform:scale(1.09) translate(-1.6%,-1.2%)}}
        .sheen{position:absolute;inset:0;pointer-events:none;background:linear-gradient(105deg,transparent 38%,rgba(255,255,255,.26) 50%,transparent 62%);transform:translateX(-130%);opacity:0}
        .eh.seen .card.is-active .sheen{animation:sheen 1.3s ease-out .15s}
        @keyframes sheen{0%{transform:translateX(-130%);opacity:1}100%{transform:translateX(130%);opacity:1}}
        .ph{background:radial-gradient(120% 80% at 80% 0%,var(--from) 0%,transparent 60%),linear-gradient(160deg,var(--from) 0%,var(--to) 80%);overflow:hidden}
        .ph::before{content:'';position:absolute;inset:0;background-image:linear-gradient(rgba(255,255,255,.07) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.07) 1px,transparent 1px);background-size:28px 28px;mask-image:linear-gradient(180deg,#000,transparent 75%)}
        .ph-num{position:absolute;top:14%;right:-6%;font:800 150px/1 'Sora',sans-serif;color:transparent;-webkit-text-stroke:2px rgba(255,255,255,.28)}
        .ph-rule{position:absolute;left:16px;top:22%;width:44px;height:4px;border-radius:2px;background:var(--accent)}
        .scrim{position:absolute;inset:0;background:linear-gradient(to top,rgba(8,10,25,.96) 0%,rgba(8,10,25,.82) 36%,rgba(8,10,25,.0) 72%)}
        .mast{position:absolute;top:12px;left:var(--mx,12px);right:12px;display:inline-block;width:fit-content;max-width:calc(100% - 24px);background:rgba(0,0,0,.62);border:1px solid rgba(255,255,255,.2);color:#fff;border-radius:999px;padding:5px 11px;font:700 10px 'Sora',sans-serif;letter-spacing:.09em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
        .body{position:absolute;left:0;right:0;bottom:0;padding:16px var(--px,16px)}
        .body h3{font:800 20px/1.15 'Sora',sans-serif;letter-spacing:-.5px;margin:0 0 8px;color:#fff}
        .hook{font-size:12.5px;line-height:1.45;color:rgba(255,255,255,.92);margin:0 0 4px}
        .hook.ne{font-family:'Noto Sans Devanagari','Mukta',sans-serif;color:var(--accent);margin-bottom:12px}
        .play{display:inline-flex;align-items:center;gap:8px;background:rgba(255,255,255,.16);backdrop-filter:blur(6px);color:#fff;border:1px solid rgba(255,255,255,.55);border-radius:999px;padding:8px 15px;font:700 12px 'Sora',sans-serif;cursor:pointer;transition:transform .15s,background .15s}
        .play:hover{transform:scale(1.04)}
        .is-playing .play{background:var(--accent);color:#1d1d1f;border-color:var(--accent)}
        .ico{font-size:10px}

        .wave{display:flex;align-items:flex-end;gap:3px;height:22px;margin-bottom:10px}
        .wave i{flex:1;max-width:6px;border-radius:3px;background:var(--accent);height:30%;animation:eq .9s ease-in-out infinite;animation-delay:calc(var(--k) * 70ms)}
        @keyframes eq{0%,100%{height:22%}50%{height:100%}}

        .eh.armed .rv{opacity:0}
        .eh.seen .rv{opacity:0;animation:fadeUp .7s cubic-bezier(.2,.8,.2,1) forwards;animation-delay:var(--d,0ms)}
        @keyframes fadeUp{from{opacity:0;transform:translate(var(--fx,0px),var(--fy,22px)) rotate(var(--fr,0deg)) scale(var(--fs,1))}to{opacity:1;transform:none}}

        /* ── desktop: split layout, fanned overlapping covers ── */
        @media (min-width:900px){
          .eh{padding:56px 0 64px}
          .eh-inner{flex-direction:row;align-items:center;gap:32px;padding:0 48px}
          .eh-copy{flex:0 0 38%}
          .eh-stage{flex:1;min-width:0}
          .eh-track{overflow:visible;scroll-snap-type:none;justify-content:center;padding:40px 0;margin:0}
          .slot{flex:0 0 auto;width:clamp(190px,17.5vw,245px);max-width:none}
          .slot + .slot{margin-left:-16px}
          .slot{--px:30px;--mx:30px;z-index:1;perspective:900px;animation-duration:.95s}
          .slot:nth-child(1){--r:-3.5deg;--y:26px;--fx:-170px;--fy:30px;--fr:-12deg;--fs:.9}
          .slot:nth-child(2){--r:0deg;--y:-14px;z-index:2;--fx:0px;--fy:110px;--fr:0deg;--fs:.92}
          .slot:nth-child(3){--r:3.5deg;--y:34px;--fx:170px;--fy:30px;--fr:12deg;--fs:.9}
          .slot.on{z-index:3}
          .card{transform:translateY(var(--y)) rotate(var(--r)) rotateY(calc(var(--pmx) * 8deg)) rotateX(calc(var(--pmy) * -6deg))}
          .card.is-active{transform:translateY(calc(var(--y) - 16px)) rotate(0deg) rotateY(calc(var(--pmx) * 8deg)) rotateX(calc(var(--pmy) * -6deg)) scale(1.04);box-shadow:0 26px 54px rgba(20,10,30,.34)}
          .dots{display:none}
        }

        @media (prefers-reduced-motion:reduce){
          .eh.armed .rv,.eh.seen .rv{animation:none;opacity:1}
          .card,.play,.dots button,.media{transition:none}
          .media{transform:none}
          .kb{animation:none}
          .sheen{display:none}
          .wave i{animation:none;height:60%}
          .wave i:nth-child(3n){height:35%}
          .wave i:nth-child(4n){height:85%}
        }
      `}</style>
    </section>
  )
}
