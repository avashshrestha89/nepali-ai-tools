import Link from 'next/link'

// Before: uneven phone recording. After: full, even studio voice.
const BEFORE = [0.3, 0.55, 0.18, 0.72, 0.36, 0.1, 0.5, 0.24, 0.64, 0.16, 0.42, 0.28, 0.6, 0.2, 0.46, 0.14]
const AFTER = [0.5, 0.72, 0.88, 0.64, 0.94, 0.78, 0.98, 0.7, 0.9, 0.66, 0.84, 0.6, 0.92, 0.74, 0.86, 0.56]

const STEPS = [
  { np: 'फोनमा आफ्नै आवाज रेकर्ड गर्नुहोस्', en: 'Record yourself, up to 1 minute' },
  { np: 'अपलोड गरी मनपर्ने आवाज छान्नुहोस्', en: 'Upload it and pick a voice' },
  { np: 'नयाँ अडियो डाउनलोड गर्नुहोस्', en: 'Download the new audio' },
]

function Wave({ bars, tone, live }) {
  return (
    <div className="vcs-wave" aria-hidden="true">
      {bars.map((h, i) => (
        <span key={i} className={live ? 'vcs-bar vcs-live' : 'vcs-bar'}
          style={{ height: `${Math.round(h * 100)}%`, background: tone, animationDelay: `${i * 0.09}s` }} />
      ))}
    </div>
  )
}

export default function VoiceChangerSection({ isMobile }) {
  return (
    <section id="voice-changer" className="vcs" aria-labelledby="vcs-title">
      <style>{`
        .vcs{background:#FDF3F5;padding:${isMobile ? '48px 16px' : '96px 48px'};border-top:1px solid #F6DCE2;border-bottom:1px solid #F6DCE2}
        .vcs-in{max-width:1100px;margin:0 auto;display:grid;grid-template-columns:${isMobile ? 'minmax(0,1fr)' : 'minmax(0,1fr) minmax(0,1fr)'};gap:${isMobile ? '28px' : '64px'};align-items:center}
        .vcs-new{display:inline-block;font-family:'Noto Sans Devanagari',sans-serif;font-size:13px;font-weight:700;color:#fff;background:#DC143C;border-radius:999px;padding:4px 12px;margin-bottom:14px}
        .vcs-h{font-family:Sora,sans-serif;font-size:${isMobile ? '30px' : 'clamp(34px,3.6vw,48px)'};font-weight:800;letter-spacing:-1px;line-height:1.08;color:#1d1d1f;margin:0 0 12px}
        .vcs-np{font-family:'Noto Sans Devanagari',sans-serif;font-size:${isMobile ? '20px' : '24px'};font-weight:700;line-height:1.4;color:#DC143C;margin:0 0 12px}
        .vcs-sub{font-size:16px;line-height:1.65;color:#55555a;margin:0 0 24px;max-width:46ch}

        .vcs-stage{background:#fff;border:1px solid #F1D3DA;border-radius:24px;padding:${isMobile ? '22px 18px' : '36px 32px'};box-shadow:0 20px 50px rgba(220,20,60,.08)}
        .vcs-row{display:grid;grid-template-columns:1fr;gap:14px}
        .vcs-lane{display:grid;grid-template-columns:${isMobile ? '92px' : '120px'} 1fr;align-items:center;gap:14px}
        .vcs-tag{font-size:12px;color:#6e6e73;line-height:1.35}
        .vcs-tag b{display:block;font-family:'Noto Sans Devanagari',sans-serif;font-size:${isMobile ? '14px' : '15px'};color:#1d1d1f}
        .vcs-wave{height:${isMobile ? '52px' : '68px'};display:flex;align-items:center;gap:4px}
        .vcs-bar{flex:1;min-height:4px;border-radius:4px;transform-origin:center}
        .vcs-live{animation:vcsPulse 2.4s ease-in-out infinite}
        @keyframes vcsPulse{0%,100%{transform:scaleY(1)}50%{transform:scaleY(.7)}}
        .vcs-mid{display:flex;align-items:center;gap:10px;padding-left:${isMobile ? '106px' : '134px'};color:#DC143C;font-size:12px;font-weight:700}
        .vcs-mid:before,.vcs-mid:after{content:'';height:1px;background:#F3C3CD;flex:1}
        .vcs-keep{margin-top:20px;padding-top:16px;border-top:1px solid #F4E3E7;display:flex;flex-wrap:wrap;gap:8px 18px;font-size:13px;color:#1d1d1f}
        .vcs-keep span:before{content:'✓ ';color:#DC143C;font-weight:700}

        .vcs-steps{list-style:none;margin:0 0 24px;padding:0;position:relative}
        .vcs-steps:before{content:'';position:absolute;left:13px;top:22px;bottom:26px;width:1px;background:#F0B9C5}
        .vcs-step{display:flex;gap:14px;align-items:flex-start;padding:7px 0;position:relative}
        .vcs-num{flex:0 0 27px;height:27px;border-radius:50%;background:#fff;border:1.5px solid #DC143C;color:#DC143C;font:800 13px Sora,sans-serif;display:flex;align-items:center;justify-content:center}
        .vcs-sn{font-family:'Noto Sans Devanagari',sans-serif;font-size:15px;font-weight:600;color:#1d1d1f;line-height:1.4}
        .vcs-se{font-size:13px;color:#6e6e73;line-height:1.4}

        .vcs-terms{font-size:14px;line-height:1.6;color:#55555a;margin:0 0 20px}
        .vcs-terms strong{color:#1d1d1f}
        .vcs-cta{display:flex;flex-wrap:wrap;gap:12px;align-items:center}
        .vcs-btn{display:inline-flex;align-items:center;justify-content:center;min-height:50px;padding:0 26px;border-radius:12px;background:#DC143C;color:#fff;font-size:15px;font-weight:700;text-decoration:none;transition:background .15s}
        .vcs-btn:hover{background:#B8102F}
        .vcs-link{font-size:15px;font-weight:700;color:#1d1d1f;text-decoration:underline;text-underline-offset:3px}
        .vcs-btn:focus-visible,.vcs-link:focus-visible{outline:3px solid #1d1d1f;outline-offset:3px}
        ${isMobile ? '.vcs-btn{width:100%}' : ''}
        @media (prefers-reduced-motion: reduce){.vcs-live{animation:none}}
      `}</style>

      <div className="vcs-in">
        <div>
          <span className="vcs-new">नयाँ</span>
          <h2 id="vcs-title" className="vcs-h">Voice Changer</h2>
          <p className="vcs-np" lang="ne">तपाईं बोल्नुहोस्, आवाज हामी फेरिदिन्छौं।</p>
          <p className="vcs-sub">Don&apos;t want to type? Record yourself on your phone, upload it, and pick a professional voice. Your words and feeling stay the same. Only the voice changes.</p>

          {isMobile && <Stage isMobile />}

          <ol className="vcs-steps" style={isMobile ? { marginTop: 24 } : undefined}>
            {STEPS.map((s, i) => (
              <li key={i} className="vcs-step">
                <span className="vcs-num">{i + 1}</span>
                <div><div className="vcs-sn">{s.np}</div><div className="vcs-se">{s.en}</div></div>
              </li>
            ))}
          </ol>

          <p className="vcs-terms">
            <span lang="ne" style={{ fontFamily: 'Noto Sans Devanagari, sans-serif', display: 'block', color: '#1d1d1f' }}>Creator र Founders प्याकमा समावेश, कुनै थप शुल्क छैन।</span>
            Included in Creator and Founders packs. <strong>1 minute uses about 1,000 credits.</strong>
          </p>

          <div className="vcs-cta">
            <Link href="/voice-changer" className="vcs-btn">Try Voice Changer</Link>
            <a href="#pricing" className="vcs-link">See Creator and Founders packs</a>
          </div>
        </div>

        {!isMobile && <Stage />}
      </div>
    </section>
  )
}

function Stage({ isMobile }) {
  return (
    <div className="vcs-stage" role="img" aria-label="Your phone recording turns into a clean professional voice, with the same words and feeling">
      <div className="vcs-row">
        <div className="vcs-lane">
          <div className="vcs-tag"><b>तपाईंको आवाज</b>Your phone recording</div>
          <Wave bars={BEFORE} tone="#C7C7CC" />
        </div>
        <div className="vcs-mid">Voice Changer</div>
        <div className="vcs-lane">
          <div className="vcs-tag"><b>प्रोफेसनल आवाज</b>Pro voice</div>
          <Wave bars={AFTER} tone="#DC143C" live />
        </div>
      </div>
      <div className="vcs-keep">
        <span>Same words</span><span>Same feeling</span><span>New voice</span>
      </div>
    </div>
  )
}
