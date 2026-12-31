import { useState } from 'react'
import Link from 'next/link'
import { track } from '../lib/track'

/* ────────────────────────────────────────────────────────────
   Three real examples, shown side by side.
   Files live in /public/videos (compressed, 540x960, under 5 MB each).
   To swap a video: replace the mp4 and jpg with the same name, or edit this list.
   Nothing is downloaded until a visitor taps play (poster only).
   ──────────────────────────────────────────────────────────── */
export const USE_CASES = [
  {
    id: 'news-tribute',
    title: 'News & tributes',
    ne: 'समाचार र श्रद्धाञ्जली',
    line: 'A life story told in a calm, clear voice.',
    video: '/videos/news-tribute.mp4',
    poster: '/videos/news-tribute.jpg',
    alt: 'Video about the life of Nirmal Purja with old family photos',
  },
  {
    id: 'kumari-story',
    title: 'History & culture',
    ne: 'इतिहास र संस्कृति',
    line: 'An old Nepali story that people want to finish watching.',
    video: '/videos/kumari-story.mp4',
    poster: '/videos/kumari-story.jpg',
    alt: 'Video about a king and the living goddess Kumari',
  },
  {
    id: 'dog-awareness',
    title: 'Awareness & nonprofits',
    ne: 'सचेतना र संस्था',
    line: 'A rescue story that makes people care and act.',
    video: '/videos/dog-awareness.mp4',
    poster: '/videos/dog-awareness.jpg',
    alt: 'Video about a rescued dog travelling from Nepal to America',
  },
]

export default function UseCaseVideos({ ctaHref = null, ctaLabel = 'Make your own voiceover', background = '#fff' }) {
  const [playing, setPlaying] = useState(null)

  function play(id) {
    setPlaying(id)
    track('use_case_video_play', { video_id: id })
  }

  return (
    <section aria-labelledby="ucv-h" className="ucv-section" style={{ background }}>
      <style>{`
        .ucv-section{padding:64px 24px;border-top:1px solid #f0f0f0}
        .ucv-wrap{max-width:1100px;margin:0 auto}
        .ucv-head{text-align:center;margin-bottom:32px}
        .ucv-h{font-family:'Sora',sans-serif;font-size:28px;font-weight:800;color:#1d1d1f;letter-spacing:-0.5px;line-height:1.25;margin:0}
        .ucv-sub{font-size:15px;color:#6e6e73;margin:8px 0 0;line-height:1.6}
        .ucv-sub-ne{font-family:'Noto Sans Devanagari','Manrope',sans-serif;font-size:15px;color:#1d1d1f;margin:6px 0 0;line-height:1.8}
        .ucv-row{display:grid;grid-template-columns:repeat(3,1fr);gap:24px;list-style:none;margin:0;padding:0}
        .ucv-card{display:flex;flex-direction:column;min-width:0}
        .ucv-frame{position:relative;width:100%;aspect-ratio:9/16;border-radius:16px;overflow:hidden;background:#111;border:2px solid #1d1d1f;box-shadow:4px 4px 0 #1d1d1f}
        .ucv-frame img,.ucv-frame video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:block}
        .ucv-play{position:absolute;inset:0;width:100%;border:0;background:transparent;cursor:pointer;display:flex;align-items:center;justify-content:center;padding:0}
        .ucv-play-dot{width:64px;height:64px;border-radius:50%;background:#DC143C;border:3px solid #fff;display:flex;align-items:center;justify-content:center;box-shadow:0 4px 14px rgba(0,0,0,.35);transition:transform .15s}
        .ucv-play:hover .ucv-play-dot{transform:scale(1.07)}
        .ucv-play:focus-visible{outline:3px solid #1976D2;outline-offset:-3px}
        .ucv-play-dot svg{margin-left:4px}
        .ucv-t{font-family:'Sora',sans-serif;font-size:17px;font-weight:800;color:#1d1d1f;margin:16px 0 0;line-height:1.3}
        .ucv-ne{font-family:'Noto Sans Devanagari','Manrope',sans-serif;font-size:14px;color:#DC143C;font-weight:700;margin:2px 0 0;line-height:1.7}
        .ucv-l{font-size:14px;color:#6e6e73;margin:4px 0 0;line-height:1.6}
        .ucv-cta{text-align:center;margin-top:36px}
        .ucv-btn{display:inline-block;background:#DC143C;color:#fff;font-weight:800;font-size:15px;padding:13px 28px;border-radius:12px;border:2px solid #1d1d1f;box-shadow:3px 3px 0 #1d1d1f;text-decoration:none;font-family:'Sora',sans-serif}
        .ucv-btn:focus-visible{outline:3px solid #1976D2;outline-offset:2px}
        @media (max-width:760px){
          .ucv-section{padding:44px 0}
          .ucv-head{padding:0 16px;margin-bottom:22px}
          .ucv-h{font-size:22px}
          .ucv-row{display:flex;gap:14px;overflow-x:auto;scroll-snap-type:x mandatory;padding:4px 16px 14px;-webkit-overflow-scrolling:touch}
          .ucv-card{flex:0 0 72%;scroll-snap-align:center}
          .ucv-frame{box-shadow:3px 3px 0 #1d1d1f}
          .ucv-cta{padding:0 16px}
        }
      `}</style>
      <div className="ucv-wrap">
        <div className="ucv-head">
          <h2 id="ucv-h" className="ucv-h">Real voiceovers, real videos</h2>
          <p className="ucv-sub-ne">तीनवटा उदाहरण हेर्नुहोस्। नेपाली आवाजले भिडियो कस्तो बन्छ।</p>
          <p className="ucv-sub">See three examples of what a Nepali AI voice can do for your videos.</p>
        </div>

        <ul className="ucv-row">
          {USE_CASES.map(c => (
            <li key={c.id} className="ucv-card">
              <div className="ucv-frame">
                {playing === c.id ? (
                  <video src={c.video} poster={c.poster} controls autoPlay playsInline preload="auto" aria-label={c.alt} />
                ) : (
                  <>
                    <img src={c.poster} alt={c.alt} width="540" height="960" loading="lazy" decoding="async" />
                    <button type="button" className="ucv-play" onClick={() => play(c.id)} aria-label={`Play video: ${c.title}`}>
                      <span className="ucv-play-dot" aria-hidden="true">
                        <svg width="22" height="22" viewBox="0 0 24 24" fill="#fff"><path d="M6 4l14 8-14 8z" /></svg>
                      </span>
                    </button>
                  </>
                )}
              </div>
              <h3 className="ucv-t">{c.title}</h3>
              <p className="ucv-ne">{c.ne}</p>
              <p className="ucv-l">{c.line}</p>
            </li>
          ))}
        </ul>

        {ctaHref && (
          <div className="ucv-cta">
            <Link href={ctaHref} className="ucv-btn">{ctaLabel}</Link>
          </div>
        )}
      </div>
    </section>
  )
}
