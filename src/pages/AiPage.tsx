import { FileText, Gauge, GraduationCap, Signpost, type LucideIcon } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { AiBackdrop } from '../components/AiBackdrop'
import { MorphOrb, ORB_SHAPE_FNS, type OrbShapeFn } from '../components/MorphOrb'
import { Button, cx } from '../components/ui'
import { AI_NAME, AI_ORB_COLORS } from '../lib/ai'
import { FeedbackModal } from '../components/FeedbackModal'
import { AiSettings } from '../components/AiSettings'

// The hero starts as the full page and, while scrolling, settles into a framed band at the top.
const FRAME_TOP = 16
const FRAME_H = 320
const SIDE = 16
const PAD = 32
const TITLE_Y = FRAME_TOP + FRAME_H + 32
// Height of the settled top part (band, title, text): leaves the same 48px above "What it does" as between sections.
const HEAD_H = TITLE_Y + 132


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

// The page opens on the calm circle; the moving forms start after it.
const shapeAt = (n: number) => (n === 0 ? 'round' : LOOP[(n - 1) % LOOP.length])

/** `lead`: how far into its loop the flow starts (by default a quarter into the first change). */
export function makeFlow(lead = HOLD + FLOW * 0.25): OrbShapeFn {
  const a = new Float32Array(64)
  const b = new Float32Array(64)
  const grab = (out: Float32Array) => (i: number, x: number, y: number, r: number, w: number) => out.set([x, y, r, w], i * 4)
  // the opening circle starts to move right away, already a quarter into its first change
  const start = performance.now() / 1000 - lead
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
    SHAPES[shapeAt(n)](t, e, grab(a))
    SHAPES[shapeAt(n + 1)](t, e, grab(b))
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
const morphLength = () => Math.max(window.innerHeight - HEAD_H, 240)

const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x)
const lerp = (a: number, b: number, t: number) => a + (b - a) * t
const ease = (t: number) => t * t * (3 - 2 * t)

// Phones (below lg) skip the scroll morph and show the settled layout straight away.
const PHONE = '(width < 64rem)'
function usePhone() {
  const [phone, setPhone] = useState(() => window.matchMedia(PHONE).matches)
  useEffect(() => {
    const m = window.matchMedia(PHONE)
    const on = () => setPhone(m.matches)
    m.addEventListener('change', on)
    return () => m.removeEventListener('change', on)
  }, [])
  return phone
}

// Each point gets a violet line icon, the AI's colour.
const ABOUT: [string, string, LucideIcon][] = [
  ['Scores the risk', 'Gives every flagged case a risk score and shows how sure it is.', Gauge],
  ['Explains each case', 'Reads the activity and writes a short summary in plain words.', FileText],
  ['Suggests a next step', 'Points to approve, reject, escalate or ask for more data, and says why.', Signpost],
  ['Learns from corrections', 'Reviewer feedback goes to the AI team, who check it before the model changes.', GraduationCap],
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
  const locked = useRef(false)
  const flow = useMemo(makeFlow, [])
  const phone = usePhone()
  // Phones: the page opens as the full studio too, then shrinks into its band by itself (no scroll morph).
  const [full, setFull] = useState(phone)
  useEffect(() => {
    if (!phone) return setFull(false)
    setFull(true)
    const t = setTimeout(() => setFull(false), AUTO_AFTER)
    return () => clearTimeout(t)
  }, [phone])
  // Auto-scroll after a moment, unless the reviewer already scrolled or touched the page.
  useEffect(() => {
    window.scrollTo(0, 0)
    if (phone) return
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
        // once the band has locked, the page is already in place: one more scroll step would push it down
        if (locked.current) return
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
  }, [phone])

  const head = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (phone) {
      // drop the morph's inline styles, so the phone classes lay the page out
      for (const r of [head, frame, title, desc, btn, orb]) r.current?.removeAttribute('style')
      settled.current = 1
      return
    }
    const draw = () => {
      const el = root.current
      if (!el || !frame.current || !title.current || !btn.current || !desc.current) return
      const w = el.clientWidth
      const vh = window.innerHeight
      const total = morphLength()
      // The big studio is only the entrance: once the page has settled into the band, it stays there.
      // The space above is removed and the scroll jumps back by the same amount, so nothing moves on screen.
      // The head keeps the height the section saw at that moment (vh - total), so the section doesn't shift either.
      if (!locked.current && window.scrollY >= total && head.current) {
        locked.current = true
        head.current.style.height = `${vh - total}px`
        // From here the head scrolls with the page like any section, so nothing is moved by script while scrolling
        // (script runs a frame behind the scroll, which made the gap above "What it does" jump).
        head.current.style.position = 'relative'
        window.scrollTo(0, window.scrollY - total)
      }
      const y = window.scrollY
      const p = locked.current ? 1 : ease(clamp01(y / total))
      const away = locked.current ? 0 : Math.max(0, y - total)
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
      // While it fades in, the text rides 48px above "What it does" as that section rises, so the gap never changes.
      const descTop = locked.current ? TITLE_Y + 44 : Math.max(TITLE_Y + 44, vh - y - 48 - desc.current.offsetHeight)
      desc.current.style.transform = `translate3d(${left}px,${descTop - away}px,0)`
      desc.current.style.opacity = String(clamp01((p - 0.85) / 0.15))
      btn.current.style.transform = `translate3d(${w - 8 - left - 148}px,${lerp(PAD, TITLE_Y, p) - away}px,0)`
    }
    let raf = 0
    const on = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(draw) }
    draw()
    window.addEventListener('scroll', on, { passive: true })
    window.addEventListener('resize', on)
    return () => { cancelAnimationFrame(raf); window.removeEventListener('scroll', on); window.removeEventListener('resize', on) }
  }, [phone])

  return (
    <div ref={root} className="relative">
      <div ref={head} className={cx('pointer-events-none sticky top-0 h-screen max-lg:static max-lg:flex max-lg:h-auto max-lg:flex-wrap max-lg:items-center max-lg:phone-intro', full ? 'max-lg:p-0' : 'max-lg:px-4 max-lg:pt-4')}>
        <div ref={frame} className={cx('ai-surface absolute top-0 left-0 flex items-center justify-center overflow-hidden max-lg:relative max-lg:w-full max-lg:phone-intro', full ? 'max-lg:h-phone-full max-lg:rounded-none' : 'max-lg:h-40 max-lg:rounded-8')}>
          <AiBackdrop className="absolute inset-0 size-full" settled={settled} />
          <div ref={orb} className={cx('relative shrink-0 max-lg:phone-intro', full ? 'max-lg:scale-75' : 'max-lg:scale-20')}><MorphOrb shape={flow} colors={AI_ORB_COLORS} size={760} speed={0.7} glow={0.85} grain={0.12} /></div>
        </div>
        <div ref={title} className={cx('absolute top-0 left-0 text-32 font-medium max-lg:static max-lg:mt-4 max-lg:flex-1 max-lg:text-20 max-lg:phone-intro', full && 'max-lg:opacity-0')}>{AI_NAME}</div>
        <p ref={desc} className={cx('absolute top-0 left-0 w-[520px] text-14 text-ink-2 max-lg:static max-lg:order-1 max-lg:mt-2 max-lg:w-full max-lg:phone-intro', full && 'max-lg:opacity-0')} style={phone ? undefined : { opacity: 0 }}>
          The AI behind the platform. It scores the risk of every case, explains what it found and suggests a next step. You always make the final decision.
        </p>
        {/* Phones: the button comes last, under the title and the text. */}
        <div ref={btn} className={cx('pointer-events-auto absolute top-0 left-0 max-lg:static max-lg:order-2 max-lg:mt-4 max-lg:phone-intro', full && 'max-lg:opacity-0')}>
          <Button variant="primary" size="lg" className="w-36 max-lg:h-7 max-lg:w-auto max-lg:px-3 max-lg:text-12" onClick={() => setFeedback(true)}>Give feedback</Button>
        </div>
      </div>

      {/* Exactly one screen of room below the hero, so the page stops scrolling once the band has settled and stays in view. */}
      <section className="relative bg-canvas px-6 pt-0 pb-16 max-lg:px-4 max-lg:pt-10" style={phone ? undefined : { minHeight: `max(240px, calc(100vh - ${HEAD_H}px))` }}>
        <h2 className="mb-3 text-16 font-medium">What it does</h2>
        <div className="grid max-w-3xl divide-y divide-line border-y border-line">
          {ABOUT.map(([t, d, Icon]) => (
            <div key={t} className="py-3 max-lg:py-2">
              <p className="flex items-center gap-3 text-14 font-medium max-lg:gap-2"><Icon className="size-5 text-violet max-lg:size-4" />{t}</p>
              <p className="pl-8 text-14 text-ink-2 max-lg:pl-6">{d}</p>
            </div>
          ))}
        </div>
        <AiSettings />
      </section>
      {feedback && <FeedbackModal onClose={() => setFeedback(false)} />}
    </div>
  )
}
