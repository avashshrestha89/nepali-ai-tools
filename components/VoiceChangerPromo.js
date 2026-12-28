import Link from 'next/link'

// Bar heights (0-1). "Before" is uneven with a noisy dip, like a phone
// recording. "After" is fuller and even, like a studio voice.
const BEFORE = [0.28, 0.55, 0.2, 0.7, 0.35, 0.12, 0.5, 0.25, 0.62, 0.18, 0.4, 0.3]
const AFTER = [0.45, 0.7, 0.85, 0.6, 0.9, 0.75, 0.95, 0.7, 0.85, 0.6, 0.75, 0.5]

const STEPS = [
  { np: 'फोनमा आफ्नै आवाज रेकर्ड गर्नुहोस्', en: 'Record yourself, up to 1 minute' },
  { np: 'अपलोड गरी मनपर्ने आवाज छान्नुहोस्', en: 'Upload it and pick a voice' },
  { np: 'नयाँ अडियो डाउनलोड गर्नुहोस्', en: 'Download the new audio' },
]

function Wave({ bars, tone, animate }) {
  return (
    <div className="vcp-wave" aria-hidden="true">
      {bars.map((h, i) => (
        <span
          key={i}
          className={animate ? 'vcp-bar vcp-live' : 'vcp-bar'}
          style={{ height: `${Math.round(h * 100)}%`, background: tone, animationDelay: `${i * 0.11}s` }}
        />
      ))}
    </div>
  )
}

export default function VoiceChangerPromo({ canUse }) {
  return (
    <section className="vcp vo-o-120" aria-labelledby="vcp-title">
      <style>{`
        .vcp{background:#fff;border:1px solid #ECECF0;border-radius:16px;padding:18px;margin-bottom:12px}
        .vcp-head{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:14px}
        .vcp-title{font-family:Sora,sans-serif;font-size:15px;font-weight:800;color:#1d1d1f;margin:0;letter-spacing:-0.2px}
        .vcp-new{font-size:11px;font-weight:700;color:#DC143C;background:#FDECEF;border-radius:999px;padding:3px 10px;font-family:'Noto Sans Devanagari',sans-serif}

        .vcp-stage{background:#FDF3F5;border-radius:12px;padding:14px 12px 10px;display:grid;grid-template-columns:1fr 22px 1fr;align-items:center;gap:6px;margin-bottom:16px}
        .vcp-wave{height:44px;display:flex;align-items:center;gap:3px}
        .vcp-bar{flex:1;border-radius:3px;min-height:3px;transform-origin:center}
        .vcp-live{animation:vcpPulse 2.4s ease-in-out infinite}
        @keyframes vcpPulse{0%,100%{transform:scaleY(1)}50%{transform:scaleY(.72)}}
        .vcp-arrow{display:flex;justify-content:center;color:#DC143C}
        .vcp-cap{grid-column:span 1;font-size:11px;color:#6e6e73;margin-top:6px;line-height:1.35}
        .vcp-cap b{display:block;color:#1d1d1f;font-weight:700;font-family:'Noto Sans Devanagari',sans-serif;font-size:12px}
        .vcp-cap.after{grid-column:3}

        .vcp-lead{font-family:'Noto Sans Devanagari',sans-serif;font-size:17px;font-weight:700;line-height:1.45;color:#1d1d1f;margin:0 0 4px}
        .vcp-sub{font-size:13px;line-height:1.55;color:#6e6e73;margin:0 0 16px}

        .vcp-steps{list-style:none;margin:0 0 16px;padding:0;position:relative}
        .vcp-steps::before{content:'';position:absolute;left:11px;top:20px;bottom:24px;width:1px;background:#F3C3CD}
        .vcp-step{display:flex;gap:12px;align-items:flex-start;padding:6px 0;position:relative}
        .vcp-num{flex:0 0 23px;height:23px;border-radius:50%;background:#fff;border:1.5px solid #DC143C;color:#DC143C;font-size:12px;font-weight:800;display:flex;align-items:center;justify-content:center;font-family:Sora,sans-serif}
        .vcp-step-np{font-family:'Noto Sans Devanagari',sans-serif;font-size:14px;font-weight:600;color:#1d1d1f;line-height:1.4}
        .vcp-step-en{font-size:12px;color:#6e6e73;line-height:1.4}

        .vcp-terms{border-top:1px solid #ECECF0;padding-top:12px;margin-bottom:14px;font-size:12px;line-height:1.55;color:#6e6e73}
        .vcp-terms strong{color:#1d1d1f;font-weight:700}
        .vcp-terms .np{font-family:'Noto Sans Devanagari',sans-serif;display:block;margin-bottom:2px;color:#1d1d1f}

        .vcp-cta{display:flex;align-items:center;justify-content:center;min-height:46px;border-radius:12px;background:#DC143C;color:#fff;font-size:15px;font-weight:700;text-decoration:none;transition:background .15s}
        .vcp-cta:hover{background:#B8102F}
        .vcp-cta:focus-visible{outline:3px solid #1d1d1f;outline-offset:2px}

        @media (prefers-reduced-motion: reduce){.vcp-live{animation:none}}
      `}</style>

      <div className="vcp-head">
        <h3 id="vcp-title" className="vcp-title">Voice Changer</h3>
        <span className="vcp-new">नयाँ</span>
      </div>

      <div className="vcp-stage" role="img" aria-label="Your phone recording turns into a clean professional voice">
        <Wave bars={BEFORE} tone="#C7C7CC" />
        <div className="vcp-arrow" aria-hidden="true">
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M5 3l5 5-5 5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>
        </div>
        <Wave bars={AFTER} tone="#DC143C" animate />
        <div className="vcp-cap"><b>तपाईंको आवाज</b>Your recording</div>
        <div className="vcp-cap after"><b>प्रोफेसनल आवाज</b>Pro voice</div>
      </div>

      <p className="vcp-lead">तपाईं बोल्नुहोस्, आवाज हामी फेरिदिन्छौं</p>
      <p className="vcp-sub">Don&apos;t want to type? Speak instead. Your words and feeling stay the same. Only the voice changes.</p>

      <ol className="vcp-steps">
        {STEPS.map((s, i) => (
          <li key={i} className="vcp-step">
            <span className="vcp-num">{i + 1}</span>
            <div>
              <div className="vcp-step-np">{s.np}</div>
              <div className="vcp-step-en">{s.en}</div>
            </div>
          </li>
        ))}
      </ol>

      <div className="vcp-terms">
        <span className="np">Creator र Founders प्याकमा, कुनै थप शुल्क छैन।</span>
        Included in Creator and Founders packs. <strong>1 minute uses about 1,000 credits.</strong>
      </div>

      <Link href="/voice-changer" className="vcp-cta">
        {canUse ? 'Open Voice Changer' : 'See how it works · कसरी काम गर्छ'}
      </Link>
    </section>
  )
}
