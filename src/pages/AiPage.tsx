import { useEffect, useMemo, useRef, useState } from 'react'
import { AiBackdrop } from '../components/AiBackdrop'
import { MorphOrb, ORB_SHAPE_FNS, type OrbShapeFn } from '../components/MorphOrb'
import { Button } from '../components/ui'
import { AI_NAME, AI_ORB_COLORS } from '../lib/ai'
import { FeedbackModal } from '../components/FeedbackModal'

// The hero starts as the full page and, while scrolling, settles into a framed band at the top.
const FRAME_TOP = 16
const FRAME_H = 320
const SIDE = 16
const PAD = 32
const TITLE_Y = FRAME_TOP + FRAME_H + 32


// Only big, simple round forms: one circle, the dot with its arc, and a soft peanut where two circles stay joined.
// No small scattered pieces, stars or molecule shapes (bloom, galaxy, atom, ripple, orbiting circles and split mitosis were dropped).
const round: OrbShapeFn = (t, _e, put) => {
  put(0, 0, 0, 0.21 + 0.015 * Math.sin(t * 1.2), 1.5)
}
const peanut: OrbShapeFn = (t, _e, put) => {
  // two circles that sway around each other but never separate
  const d = 0.1 + 0.03 * Math.sin(t * 1.1)
  const x = Math.cos(t * 0.35) * d, y = Math.sin(t * 0.35) * d
  put(0, x, y, 0.19, 1)
  put(1, -x, -y, 0.17, 0.8)
}
const SHAPES = { eclipse: ORB_SHAPE_FNS.eclipse, round, peanut }
// The dot with its arc is the favourite, so it holds most of the time; the plain circle shows up only once in a while.
const LOOP: (keyof typeof SHAPES)[] = ['eclipse', 'eclipse', 'peanut', 'eclipse', 'eclipse', 'round']
const HOLD = 1.6
const FLOW = 3.4

function makeFlow(): OrbShapeFn {
  const a = new Float32Array(64)
  const b = new Float32Array(64)
  const grab = (out: Float32Array) => (i: number, x: number, y: number, r: number, w: number) => out.set([x, y, r, w], i * 4)
  const start = performance.now() / 1000
  return (t, _e, put) => {
    const now = performance.now() / 1000
    const cycle = HOLD + FLOW
    const k = (now - start) / cycle
    const n = Math.floor(k)
    const f = Math.min(1, Math.max(0, ((k - n) * cycle - HOLD) / FLOW))
    const m = f * f * f * (f * (f * 6 - 15) + 10)
    // energy swells and settles: the trail opens into a full ring, then draws back into a comma
    const e = 0.5 + 0.5 * Math.sin(now * 0.55)
    a.fill(0)
    b.fill(0)
    SHAPES[LOOP[n % LOOP.length]](t, e, grab(a))
    SHAPES[LOOP[(n + 1) % LOOP.length]](t, e, grab(b))
    for (let i = 0; i < 16; i++) {
      const j = i * 4
      // a blob missing from one shape grows out of (or shrinks into) its place in the other
      const fromX = a[j + 3] > 0 ? a[j] : b[j], fromY = a[j + 3] > 0 ? a[j + 1] : b[j + 1]
      const toX = b[j + 3] > 0 ? b[j] : a[j], toY = b[j + 3] > 0 ? b[j + 1] : a[j + 1]
      put(i, fromX + (toX - fromX) * m, fromY + (toY - fromY) * m, a[j + 2] + (b[j + 2] - a[j + 2]) * m || 0.001, a[j + 3] + (b[j + 3] - a[j + 3]) * m)
    }
  }
}

// The page opens as the full studio, then glides into its framed layout by itself.
const AUTO_AFTER = 1200
const AUTO_FOR = 1600
const morphLength = () => Math.max(window.innerHeight - (TITLE_Y + 144), 240)

const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x)
const lerp = (a: number, b: number, t: number) => a + (b - a) * t
const ease = (t: number) => t * t * (3 - 2 * t)

const ABOUT = [
  ['Scores the risk', 'Gives every flagged case a risk score and shows how sure it is.'],
  ['Explains each case', 'Reads the activity and writes a short summary in plain words.'],
  ['Suggests a next step', 'Points to approve, reject, escalate or ask for more data, and says why.'],
  ['Learns from corrections', 'Reviewer feedback goes to the AI team, who check it before the model changes.'],
]

export function AiPage() {
  const [feedback, setFeedback] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  const frame = useRef<HTMLDivElement>(null)
  const title = useRef<HTMLDivElement>(null)
  const btn = useRef<HTMLDivElement>(null)
  const desc = useRef<HTMLParagraphElement>(null)
  const orb = useRef<HTMLDivElement>(null)
  const settled = useRef(0)
  const flow = useMemo(makeFlow, [])
  // Auto-scroll after a moment, unless the reviewer already scrolled or touched the page.
  useEffect(() => {
    window.scrollTo(0, 0)
    let raf = 0
    let stopped = false
    const stop = () => { stopped = true; cancelAnimationFrame(raf) }
    const events = ['wheel', 'touchstart', 'keydown', 'mousedown'] as const
    events.forEach((e) => window.addEventListener(e, stop, { passive: true }))
    const timer = setTimeout(() => {
      if (stopped || window.scrollY > 0) return
      const to = morphLength()
      const start = performance.now()
      const step = (now: number) => {
        const k = clamp01((now - start) / AUTO_FOR)
        window.scrollTo(0, to * (0.5 - 0.5 * Math.cos(Math.PI * k))) // gentle sine ease, no sudden start or stop
        if (k < 1 && !stopped) raf = requestAnimationFrame(step)
      }
      raf = requestAnimationFrame(step)
    }, AUTO_AFTER)
    return () => {
      clearTimeout(timer)
      stop()
      events.forEach((e) => window.removeEventListener(e, stop))
    }
  }, [])

  const head = useRef<HTMLDivElement>(null)
  useEffect(() => {
    let locked = false
    const draw = () => {
      const el = root.current
      if (!el || !frame.current || !title.current || !btn.current || !desc.current) return
      const w = el.clientWidth
      const vh = window.innerHeight
      const total = morphLength()
      // The big studio is only the entrance: once the page has settled into the band, it stays there.
      // The space above is removed and the scroll jumps back by the same amount, so nothing moves on screen.
      if (!locked && window.scrollY >= total && head.current) {
        locked = true
        head.current.style.height = `${TITLE_Y + 144}px`
        window.scrollTo(0, window.scrollY - total)
      }
      const y = window.scrollY
      const p = locked ? 1 : ease(clamp01(y / total))
      const away = locked ? y : Math.max(0, y - total)
      settled.current = p
      const inset = lerp(0, SIDE, p)
      const top = lerp(0, FRAME_TOP, p)
      const h = lerp(vh, FRAME_H, p)
      const f = frame.current.style
      f.transform = `translate3d(${inset}px,${top - away}px,0)`
      f.width = `${w - inset * 2}px`
      f.height = `${h}px`
      if (orb.current) orb.current.style.transform = `scale(${lerp(1, 0.4, p)})`
      f.borderRadius = `${lerp(0, 8, p)}px`
      const left = lerp(PAD + 8, SIDE + 8, p)
      const ty = lerp(PAD, TITLE_Y, p) - away
      title.current.style.transform = `translate3d(${left}px,${ty}px,0)`
      desc.current.style.transform = `translate3d(${left}px,${TITLE_Y + 44 - away + (1 - p) * 8}px,0)`
      desc.current.style.opacity = String(clamp01((p - 0.85) / 0.15))
      btn.current.style.transform = `translate3d(${w - 8 - left - 148}px,${lerp(PAD, TITLE_Y, p) - away}px,0)`
    }
    let raf = 0
    const on = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(draw) }
    draw()
    window.addEventListener('scroll', on, { passive: true })
    window.addEventListener('resize', on)
    return () => { cancelAnimationFrame(raf); window.removeEventListener('scroll', on); window.removeEventListener('resize', on) }
  }, [])

  return (
    <div ref={root} className="relative">
      <div ref={head} className="pointer-events-none sticky top-0 h-screen">
        <div ref={frame} className="ai-surface absolute top-0 left-0 flex items-center justify-center overflow-hidden">
          <AiBackdrop className="absolute inset-0 size-full" settled={settled} />
          <div ref={orb} className="relative shrink-0"><MorphOrb shape={flow} colors={AI_ORB_COLORS} size={760} speed={0.7} glow={0.85} grain={0.12} /></div>
        </div>
        <div ref={title} className="absolute top-0 left-0 text-32 font-medium">{AI_NAME}</div>
        <p ref={desc} className="absolute top-0 left-0 w-[520px] text-14 text-ink-2" style={{ opacity: 0 }}>
          The AI behind the platform. It scores the risk of every case, explains what it found and suggests a next step. You always make the final decision.
        </p>
        <div ref={btn} className="pointer-events-auto absolute top-0 left-0">
          <Button variant="primary" size="lg" className="w-36" onClick={() => setFeedback(true)}>Give feedback</Button>
        </div>
      </div>

      {/* Exactly one screen of room below the hero, so the page stops scrolling once the band has settled and stays in view. */}
      <section className="relative bg-canvas px-6 pt-8 pb-16" style={{ minHeight: `max(240px, calc(100vh - ${TITLE_Y + 144}px))` }}>
        <h2 className="mb-4 text-16 font-medium">What it does</h2>
        <div className="grid max-w-3xl divide-y divide-line border-y border-line">
          {ABOUT.map(([t, d]) => (
            <div key={t} className="py-4">
              <p className="text-14 font-medium">{t}</p>
              <p className="text-13 text-ink-2">{d}</p>
            </div>
          ))}
        </div>
      </section>
      {feedback && <FeedbackModal onClose={() => setFeedback(false)} />}
    </div>
  )
}
