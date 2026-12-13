import { Check, ChevronDown, TriangleAlert } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { BANDS, type AiMode } from '../lib/interpret'
import { useStore, type AiSettings as Settings } from '../lib/store'
import { cx } from './ui'

// How careful Risk AI is: moves the score where each suggestion starts. Like a risk setting, but the AI only suggests.
const MODES: { key: AiMode; title: string; text: string }[] = [
  { key: 'very-low', title: 'Very low', text: 'The fewest cases go to a specialist.' },
  { key: 'low', title: 'Low', text: 'Fewer cases go to a specialist.' },
  { key: 'medium', title: 'Medium', text: 'Good for most teams.' },
  { key: 'high', title: 'High', text: 'More cases go to a specialist.' },
  { key: 'very-high', title: 'Very high', text: 'Most cases get a closer look.' },
]

/**
 * Risk AI settings on the AI page. A plain settings list: what it is on the left, the control on the right.
 * "Your view" only changes the signed-in person's screen. "Team settings" apply to every reviewer; the team lead (Nina) can change them.
 * Kept to the few settings a team really needs.
 */
export function AiSettings() {
  const { settings, setSettings, notice } = useStore()
  // Personal and team changes save the same way; the message says who they apply to.
  const set = (patch: Partial<Settings>, team = false) => {
    setSettings({ ...settings, ...patch })
    notice(team ? 'Saved for your whole team.' : 'Saved. This only changes what you see.', 'success')
  }
  const b = BANDS[settings.mode]
  const mode = MODES.find((m) => m.key === settings.mode)!

  return (
    <div className="mt-12 max-w-3xl max-lg:mt-10">
      {/* No "Settings" title: each part is its own section, like "What it does" above. */}
      <Part title="Your preferences" text="Only changes what you see. Other reviewers are not affected.">
        <Row title="Thumbs up and down" text="Rate each AI answer. Ratings go to the AI team." toggle={<Switch on={settings.rating} onChange={(v) => set({ rating: v })} label="Thumbs up and down" />} />
      </Part>

      <Part title="Risk AI settings" text="Change how Risk AI works for all reviewers on your team. Only team leads can change these.">
        {/* The only thing Risk AI may do on its own: mark the clearest cases as safe. A warning stays on the row, and the score can't go above 20. */}
        <Row
          title="Mark very low-risk cases as safe automatically"
          text="Only cases with high AI confidence. Fraud is never confirmed automatically, and every case is saved in the Case log."
          toggle={<Switch on={settings.autoClose} onChange={(v) => set({ autoClose: v }, true)} label="Mark very low-risk cases as safe automatically" />}
        >
          {/* The icon lines up with the first line of the text, also when it wraps on a phone. */}
          <p className="flex items-start gap-1 text-12 text-ink-2">
            <TriangleAlert className="mt-px size-3.5 shrink-0 text-warning" />
            Be careful: these cases are closed without a person checking them.
          </p>
          <div className="mt-3">
            <Dropdown
              label="Risk score under"
              value={settings.autoCloseBelow ?? 10}
              options={AUTO_BELOW}
              format={(n) => `Under ${n}`}
              onChange={(n) => set({ autoCloseBelow: n }, true)}
            />
          </div>
        </Row>
        <Row title={<>How careful suggestions are <span className="text-muted">({mode.title})</span></>} text={`${mode.text} Confirm fraud is suggested from a score of ${b.reject}.`}>
          <ModeSlider value={settings.mode} onChange={(m) => set({ mode: m }, true)} />
        </Row>
      </Part>

      <ModelSection />
    </div>
  )
}

// Scores Risk AI may close by itself: never above 20, so only clearly safe cases.
const AUTO_BELOW = [20, 15, 10, 5]

// A small dropdown: a button with the value and a chevron, and a list that opens under it.
// Closes on a pick, a click outside or Escape; the arrow keys move through the list.
function Dropdown<T extends number>({ label, value, options, format, onChange }: { label: string; value: T; options: T[]; format: (v: T) => string; onChange: (v: T) => void }) {
  const [open, setOpen] = useState(false)
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const away = (e: MouseEvent) => !box.current?.contains(e.target as Node) && setOpen(false)
    const key = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('mousedown', away)
    window.addEventListener('keydown', key)
    return () => { document.removeEventListener('mousedown', away); window.removeEventListener('keydown', key) }
  }, [open])
  return (
    <div ref={box} className="relative inline-block">
      <button
        aria-label={label}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        onKeyDown={(e) => {
          const i = options.indexOf(value)
          if (e.key === 'ArrowDown' && i < options.length - 1) { e.preventDefault(); onChange(options[i + 1]) }
          if (e.key === 'ArrowUp' && i > 0) { e.preventDefault(); onChange(options[i - 1]) }
        }}
        className={cx('tnum flex h-8 w-32 items-center justify-between gap-2 rounded-8 border bg-white pr-2 pl-3 text-14 outline-none transition-colors focus-visible:ring-2 focus-visible:ring-line-strong', open ? 'border-line-strong' : 'border-line hover:border-line-strong')}
      >
        {format(value)}
        <ChevronDown className={cx('size-4 text-muted transition-transform', open && 'rotate-180')} />
      </button>
      {open && (
        <ul role="listbox" aria-label={label} className="absolute top-full left-0 z-30 mt-1 w-full min-w-32 animate-fade-in rounded-8 border border-line bg-white p-1 shadow-md">
          {options.map((o) => (
            <li key={o}>
              <button
                role="option"
                aria-selected={o === value}
                onClick={() => { onChange(o); setOpen(false) }}
                className="tnum flex h-8 w-full items-center justify-between gap-2 rounded-4 px-2 text-left text-14 whitespace-nowrap hover:bg-hover"
              >
                {format(o)}
                {o === value && <Check className="size-4 text-ink" />}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

// The model in use now, like the model details in fraud tools. Made-up data.
const MODEL = { status: 'In use', version: 'v3.2', learned: '18,400 reviewed cases', trained: '2 Dec 2026', live: '4 Dec 2026', how: 'Automatically' }

function ModelSection() {
  return (
    <Part title="How Risk AI learns" text="Risk AI learns only from cases a person has decided. Your corrections and ratings help train the next version." list={false}>
      {/* One block for the version in use: status and version on top, the details in a row under it. */}
      <div className="rounded-8 bg-panel p-4">
        <div className="flex items-center gap-2">
          <span className="text-16 font-medium">Risk AI {MODEL.version}</span>
          <span className="inline-flex items-center gap-1 rounded-full bg-white px-2 py-0.5 text-12 text-ink-2">
            <span className="size-1.5 rounded-full bg-safe" />
            {MODEL.status}
          </span>
        </div>
        <dl className="mt-3 grid grid-cols-4 gap-4 max-lg:grid-cols-2">
          {[
            ['Learned from', MODEL.learned],
            ['Trained', MODEL.trained],
            ['Went live', MODEL.live],
            ['How it was trained', MODEL.how],
          ].map(([k, v]) => (
            <div key={k} className="min-w-0">
              <dt className="text-12 text-muted">{k}</dt>
              <dd className="tnum text-14">{v}</dd>
            </div>
          ))}
        </dl>
      </div>
    </Part>
  )
}

// Each part is its own section: a clear name, one line on who it affects, then its settings in a list.
function Part({ title, text, children, list = true }: { title: string; text: string; children: ReactNode; list?: boolean }) {
  return (
    <section className="mt-12 first:mt-0 max-lg:mt-10">
      <h2 className="text-16 font-medium">{title}</h2>
      <p className="mt-1 text-14 text-ink-2">{text}</p>
      <div className={list ? 'mt-1' : 'mt-4'}>{children}</div>
    </section>
  )
}

// Like an effort control: a grey pill with one small dot per level and a black knob with a white ring on the chosen one, like the switches.
// Softer than black, but clearly set, not disabled; the dots before it are dark too.
// Left to right: from least to most careful. Click a dot or use the arrow keys; the knob slides.
const LEVELS: AiMode[] = MODES.map((m) => m.key)
const STEP = 24

function ModeSlider({ value, onChange }: { value: AiMode; onChange: (m: AiMode) => void }) {
  const i = LEVELS.indexOf(value)
  const pick = (n: number) => n >= 0 && n < LEVELS.length && n !== i && onChange(LEVELS[n])
  const title = (m: AiMode) => MODES.find((x) => x.key === m)!.title
  return (
    <div
      role="slider"
      tabIndex={0}
      aria-label="How careful suggestions are"
      aria-valuemin={0}
      aria-valuemax={LEVELS.length - 1}
      aria-valuenow={i}
      aria-valuetext={title(value)}
      onKeyDown={(e) => {
        if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') pick(i - 1)
        if (e.key === 'ArrowRight' || e.key === 'ArrowUp') pick(i + 1)
      }}
      className="relative inline-flex h-6 items-center rounded-full bg-hover px-1 outline-none focus-visible:ring-2 focus-visible:ring-line-strong"
    >
      {LEVELS.map((m, n) => (
        <button key={m} tabIndex={-1} title={title(m)} aria-label={title(m)} onClick={() => pick(n)} className="group flex h-6 w-6 items-center justify-center">
          <span className={cx('size-1 rounded-full', n < i ? 'bg-ink-2' : 'bg-faint group-hover:bg-muted')} />
        </button>
      ))}
      <span className="pointer-events-none absolute top-1/2 left-1 size-5 rounded-full border-2 border-white bg-ink shadow-md transition-transform duration-300 ease-out" style={{ transform: `translate(${i * STEP + 2}px, -50%)` }} />
    </div>
  )
}

// One setting: what it is on the left, its control on the right (under it on phones). A thin line between settings.
// One setting: the switch on the left (if it has one), then what it is, and any other control under the text.
// Rows without a switch start at the left edge.
function Row({ title, text, toggle, children }: { title: ReactNode; text: string; toggle?: ReactNode; children?: ReactNode }) {
  return (
    <div className="flex items-start gap-4 border-b border-line py-4 last:border-b-0 last:pb-0">
      {toggle && <div className="flex w-8 shrink-0 pt-0.5">{toggle}</div>}
      <div className="min-w-0 flex-1">
        <p className="text-14">{title}</p>
        <p className="text-12 text-muted">{text}</p>
        {children && <div className="mt-3">{children}</div>}
      </div>
    </div>
  )
}

// Black when on, the same as the primary buttons.
export function Switch({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      role="switch"
      aria-checked={on}
      aria-label={label}
      onClick={() => onChange(!on)}
      className={cx('relative h-5 w-8 shrink-0 rounded-full transition-colors duration-200', on ? 'bg-ink' : 'bg-line-strong')}
    >
      <span className={cx('absolute top-0.5 left-0.5 size-4 rounded-full bg-white shadow-sm transition-transform duration-200', on && 'translate-x-3')} />
    </button>
  )
}
