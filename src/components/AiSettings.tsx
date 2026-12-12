import { type ReactNode } from 'react'
import { TEAM } from '../data/cases'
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

// "Ask for a reason" in one control: off, or the score it starts from.
const REASON_FROM = [40, 60, 80]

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
    <div className="mt-12 max-w-3xl max-lg:mt-8">
      {/* No "Settings" title: each part is its own section, like "What it does" above. */}
      <Part title="Your preferences" text="Only changes what you see. Other reviewers are not affected.">
        <Row title="Thumbs up and down" text="Rate each AI answer. Ratings go to the AI team.">
          <Switch on={settings.rating} onChange={(v) => set({ rating: v })} label="Thumbs up and down" />
        </Row>
      </Part>

      <Part title="Team rules" text={`Change how Risk AI works for all ${TEAM.length} reviewers on your team. Only team leads can change these.`}>
        <Row title={<>How careful suggestions are <span className="text-muted">({MODES.find((m) => m.key === settings.mode)!.title})</span></>} text={`${mode.text} Confirm fraud is suggested from a score of ${b.reject}.`}>
          <ModeSlider value={settings.mode} onChange={(m) => set({ mode: m }, true)} />
        </Row>
        <Row title="Suggested next step" text="The AI suggestion above the decision buttons. Turn it off so new reviewers decide on their own first.">
          <Switch on={settings.suggestion} onChange={(v) => set({ suggestion: v }, true)} label="Suggested next step" />
        </Row>
        <Row title="Reason to mark a risky case as safe" text="When a reviewer goes against a high score, they pick a reason first. Choose the score it starts from.">
          <select
            aria-label="Reason to mark a risky case as safe"
            value={settings.reason ? settings.reasonFrom : 0}
            onChange={(e) => {
              const n = Number(e.target.value)
              set(n ? { reason: true, reasonFrom: n } : { reason: false }, true)
            }}
            className="tnum h-7 w-20 rounded-8 border border-line bg-white px-2 text-14 text-ink outline-none focus:border-line-strong"
          >
            {REASON_FROM.map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
            <option value={0}>Off</option>
          </select>
        </Row>
        {/* The only thing Risk AI may do on its own, and only on the clearest cases. Fraud is never confirmed automatically. */}
        <Row title="Close very low-risk cases automatically" text="Score under 10 and high AI confidence. Fraud is never confirmed automatically.">
          <Switch on={settings.autoClose} onChange={(v) => set({ autoClose: v }, true)} label="Close very low-risk cases automatically" />
        </Row>
      </Part>

      <ModelSection />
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
    <section className="mt-10 first:mt-0 max-lg:mt-8">
      <h2 className="text-16 font-medium">{title}</h2>
      <p className="mt-1 text-14 text-ink-2">{text}</p>
      <div className={list ? 'mt-3 border-t border-line' : 'mt-4'}>{children}</div>
    </section>
  )
}

// Like an effort control: a grey pill with one small dot per level and a white knob on the chosen one.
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
      className="relative flex h-7 items-center rounded-full bg-hover px-1 outline-none focus-visible:ring-2 focus-visible:ring-line-strong"
    >
      {LEVELS.map((m, n) => (
        <button key={m} tabIndex={-1} title={title(m)} aria-label={title(m)} onClick={() => pick(n)} className="group flex h-7 w-6 items-center justify-center">
          <span className="size-1 rounded-full bg-faint group-hover:bg-muted" />
        </button>
      ))}
      <span className="pointer-events-none absolute top-1/2 left-1 size-5 rounded-full bg-white shadow-sm ring-1 ring-line transition-transform duration-300 ease-out" style={{ transform: `translate(${i * STEP + 2}px, -50%)` }} />
    </div>
  )
}

// One setting: what it is on the left, its control on the right (under it on phones). A thin line between settings.
function Row({ title, text, children }: { title: ReactNode; text: string; children: ReactNode }) {
  return (
    <div className="flex items-center gap-6 border-b border-line py-4 max-lg:flex-col max-lg:items-start max-lg:gap-3">
      <div className="min-w-0 flex-1">
        <p className="text-14">{title}</p>
        <p className="text-12 text-muted">{text}</p>
      </div>
      <div className="flex shrink-0 justify-end">{children}</div>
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
