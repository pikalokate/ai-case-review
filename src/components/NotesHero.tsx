import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowUpRight, Link2, MapPin, Plus, type LucideIcon } from 'lucide-react'
import { AiBackdrop } from './AiBackdrop'
import { AiSparkle } from './AiSparkle'
import { MorphOrb, type OrbShapeFn } from './MorphOrb'
import { cx, toneFor } from './ui'
import { AI_NAME, AI_ORB_COLORS } from '../lib/ai'
import { makeFlow } from '../pages/AiPage'

// The opening of the design decisions page: Risk AI works on a case, finds the risks one by one,
// suggests a next step, and hands the final decision to a person. Then it starts again.
const FINDINGS: { title: string; detail: string; icon: LucideIcon }[] = [
  { title: 'Matches fraud cluster #F23', detail: '6 of 8 cluster traits match', icon: Link2 },
  { title: '3 different IP addresses', detail: 'Berlin, Amsterdam (hosting), Bucharest', icon: MapPin },
  { title: '€2,750 to a new payee', detail: 'Payee added 3 min earlier', icon: Plus },
  { title: '5 high-value payments in 24 h', detail: '€14,400, 34× the usual spending', icon: ArrowUpRight },
]
const SUGGEST = FINDINGS.length + 1
const DECIDE = SUGGEST + 1
// the reviewer's cursor comes in, then clicks
const MOVE = DECIDE + 1
const CLICK = MOVE + 1
const END = CLICK + 3
const STEP_MS = 1100
// What the AI is doing right before each finding appears, then while it scores the case.
const DOING = ['Comparing fraud clusters', 'Tracing IP addresses', 'Reviewing new payees', 'Scanning payments', 'Scoring the risk']
// The orb opens as a small circle that grows, rests as a full circle, then starts to change shape.
const GROW = 1.2
const REVIEWER = 'Nina Ross'

const pop = 'animate-[ai-pop_400ms_ease-out_both]'
const card = 'rounded-[12px] border border-line bg-canvas/90 shadow-sm backdrop-blur'

export function NotesHero() {
  const [step, setStep] = useState(0)
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { setStep(DECIDE); return }
    const timer = setInterval(() => setStep((s) => (s >= END ? 0 : s + 1)), STEP_MS)
    return () => clearInterval(timer)
  }, [])
  const leaving = step === END
  const born = useRef(performance.now() / 1000)
  const flow = useRef<OrbShapeFn | null>(null)
  useEffect(() => {
    if (step === 0) { born.current = performance.now() / 1000; flow.current = null }
  }, [step])
  const orb = useMemo<OrbShapeFn>(() => (t, e, put) => {
    const k = (performance.now() / 1000 - born.current) / GROW
    if (k < 1) { put(0, 0, 0, 0.03 + 0.18 * (1 - (1 - k) ** 3), 1.5); return }
    flow.current ??= makeFlow(0)
    flow.current(t, e, put)
  }, [])

  // On phones the orb is smaller, the findings come one at a time, and they make room for the decision.
  const phone = usePhone()

  return (
    <section className="relative h-svh min-h-[720px] overflow-hidden bg-canvas max-lg:h-[580px] max-lg:min-h-0">
      {/* The Risk AI studio, grey in the corner and melting into the white page. */}
      <div className="notes-hero-glow pointer-events-none absolute top-0 left-0 h-full w-[85%] max-lg:h-[70%] max-lg:w-full">
        <AiBackdrop className="size-full" pace={0.15} />
      </div>

      <div className={cx('absolute top-10 left-[5vw] flex items-start gap-6 transition-opacity duration-500 max-lg:inset-x-5 max-lg:top-4 max-lg:flex-col max-lg:items-center max-lg:gap-0', leaving && 'opacity-0')}>
        <div className="relative -mt-8 -ml-8 shrink-0 max-lg:m-0">
          <MorphOrb shape={orb} colors={AI_ORB_COLORS} size={phone ? 190 : 300} speed={0.7} glow={0.85} grain={0.12} />
          <p key={step < SUGGEST ? step : 'done'} className="absolute inset-x-0 bottom-6 flex animate-fade-in max-lg:bottom-2 items-center justify-center gap-2 text-13 text-ink-2">
            {step < SUGGEST ? <><Dots />{DOING[step]}</> : `Found ${FINDINGS.length} risks`}
          </p>
        </div>

        {/* What the AI finds, one by one */}
        <div className={cx('mt-6 w-68 space-y-1.5 max-lg:mt-2 max-lg:w-full max-lg:max-w-80', step >= SUGGEST && 'max-lg:hidden')}>
          {FINDINGS.map((f, i) => step > i && (!phone || i === step - 1) && (
            <div key={f.title} className={cx('flex items-center gap-2.5 px-2.5 py-2', card, pop)}>
              <span className="flex size-5.5 shrink-0 items-center justify-center rounded-full bg-[#f1a7a7] text-canvas">
                <f.icon className="size-3" strokeWidth={3} />
              </span>
              <div className="min-w-0">
                <p className="truncate text-12 font-medium">{f.title}</p>
                <p className="truncate text-12 text-muted">{f.detail}</p>
              </div>
            </div>
          ))}
        </div>

        {/* The AI only suggests; the person decides */}
        <div className="mt-6 w-88 space-y-1.5 max-lg:mt-2 max-lg:w-full max-lg:max-w-84">
          {step >= SUGGEST && (
            <div className={cx('px-3 py-2.5 max-lg:px-2.5 max-lg:py-1.5', card, pop)}>
              <p className="flex items-center gap-1.5 text-12 text-muted"><AiSparkle className="size-3.5 max-lg:size-3" />{AI_NAME} suggests</p>
              <p className="mt-0.5 text-13 font-medium max-lg:text-12">Confirm fraud</p>
            </div>
          )}
          {step >= DECIDE && (
            <div className={cx('px-3 py-3 max-lg:px-2.5 max-lg:py-2', card, pop)}>
              <div className="flex items-center gap-2.5 max-lg:gap-2">
                <span className={cx('flex size-9 shrink-0 items-center justify-center rounded-full text-13 font-medium max-lg:size-8 max-lg:text-12', toneFor(REVIEWER))}>NR</span>
                <div>
                  <p className="text-13 font-medium max-lg:text-12">{REVIEWER}</p>
                  <p className="text-12 text-muted">Only a person decides</p>
                </div>
              </div>
              <div className="mt-3 flex gap-1.5 max-lg:mt-2 max-lg:gap-1">
                {['Mark as safe', 'Send to specialist', 'Confirm fraud'].map((b, i) => {
                  const picked = i === 2 && step >= CLICK
                  return (
                    <span key={b} className={cx('relative flex items-center rounded-8 border px-2 py-1 text-12 whitespace-nowrap transition-colors duration-200 max-lg:py-0.5', picked ? 'border-ink bg-ink text-canvas' : 'border-line bg-canvas text-ink-2')}>
                      {b}
                      {i === 2 && <Cursor at={step >= MOVE} down={step === CLICK} />}
                    </span>
                  )
                })}
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="absolute inset-x-0 top-[58%] -translate-y-1/2 px-8 text-center max-lg:top-[460px] max-lg:px-5">
        <h1 className="text-[72px] leading-[1.05] font-medium tracking-[-0.025em] max-lg:text-[36px]">AI Case Review Platform</h1>
        <p className="mt-4 text-20 text-ink-2 max-lg:mt-3 max-lg:text-16">AI finds the risk. A person makes the decision.</p>
      </div>

      <p className="absolute inset-x-0 bottom-[17%] text-center text-14 text-muted max-lg:top-[540px] max-lg:bottom-auto max-lg:text-13">
        <span className="text-ink">Kate Pikalo</span> · Lead Product Designer
      </p>
    </section>
  )
}

function Dots() {
  return (
    <span className="inline-flex items-center gap-1">
      {[0, 1, 2].map((i) => <span key={i} className="inline-block size-1 rounded-full bg-ink-2 animate-[ai-dot_1.2s_ease-in-out_infinite]" style={{ animationDelay: `${i * 0.15}s` }} />)}
    </span>
  )
}

// The reviewer's pointer: glides in from below, then presses the button.
function Cursor({ at, down }: { at: boolean; down: boolean }) {
  return (
    <svg
      viewBox="0 0 16 16"
      aria-hidden="true"
      className="pointer-events-none absolute top-1/2 left-1/2 size-4.5 drop-shadow-[0_1px_2px_rgb(0_0_0/0.25)] transition-[translate,scale,opacity] duration-[900ms] ease-[cubic-bezier(0.3,0.7,0.2,1)]"
      style={{ translate: at ? '0 0' : '64px 72px', opacity: at ? 1 : 0, scale: down ? '0.85' : '1' }}
    >
      <path d="M2 1.5v12l3.4-3.1 2.2 4.6 2-1-2.2-4.5H12z" fill="#17171a" stroke="#fff" strokeWidth="1.2" strokeLinejoin="round" />
    </svg>
  )
}

function usePhone() {
  const query = '(max-width: 1023px)'
  const [phone, setPhone] = useState(() => window.matchMedia(query).matches)
  useEffect(() => {
    const m = window.matchMedia(query)
    const on = () => setPhone(m.matches)
    m.addEventListener('change', on)
    return () => m.removeEventListener('change', on)
  }, [])
  return phone
}
