import { useEffect, useState } from 'react'
import { track } from '../lib/track'

/* Small pill, bottom left, that jumps to the voice library (#voices).
   Shows after the first screen, hides while the voice section is on screen,
   and can be closed. The chat button owns the bottom right corner. */
export default function FloatingVoicesButton({ targetId = 'voices' }) {
  const [pastHero, setPastHero] = useState(false)
  const [targetVisible, setTargetVisible] = useState(false)
  const [closed, setClosed] = useState(false)

  useEffect(() => {
    const onScroll = () => setPastHero(window.scrollY > 520)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    const el = document.getElementById(targetId)
    if (!el || typeof IntersectionObserver === 'undefined') return
    const io = new IntersectionObserver(([e]) => setTargetVisible(e.isIntersecting), { threshold: 0.15 })
    io.observe(el)
    return () => io.disconnect()
  }, [targetId])

  const show = pastHero && !targetVisible && !closed

  return (
    <div className={'fvb' + (show ? ' fvb-on' : '')} aria-hidden={!show}>
      <style>{`
        .fvb{position:fixed;left:12px;bottom:calc(16px + env(safe-area-inset-bottom));z-index:8900;display:flex;align-items:center;gap:4px;opacity:0;transform:translateY(16px);pointer-events:none;transition:opacity .25s,transform .25s}
        .fvb-on{opacity:1;transform:none;pointer-events:auto}
        .fvb-go{display:inline-flex;align-items:center;gap:8px;min-height:48px;padding:0 18px;border-radius:999px;background:#DC143C;color:#fff;border:2px solid #1d1d1f;box-shadow:3px 3px 0 #1d1d1f;font-family:'Sora',sans-serif;font-size:14px;font-weight:800;text-decoration:none;white-space:nowrap}
        .fvb-go:focus-visible,.fvb-x:focus-visible{outline:3px solid #1976D2;outline-offset:2px}
        .fvb-x{width:32px;height:32px;border-radius:50%;border:1.5px solid #1d1d1f;background:#fff;color:#1d1d1f;font-size:15px;line-height:1;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;padding:0}
        @media (max-width:760px){.fvb{left:10px;bottom:calc(14px + env(safe-area-inset-bottom))}.fvb-go{font-size:13px;padding:0 14px}}
        @media (prefers-reduced-motion:reduce){.fvb{transition:none}}
      `}</style>
      <a
        className="fvb-go"
        href={`#${targetId}`}
        tabIndex={show ? 0 : -1}
        onClick={() => track('floating_voices_click')}
      >
        <span aria-hidden="true">🎧</span> Test all voices
      </a>
      <button type="button" className="fvb-x" tabIndex={show ? 0 : -1} aria-label="Hide this button" onClick={() => setClosed(true)}>✕</button>
    </div>
  )
}
