import { X } from 'lucide-react'
import { useEffect, useLayoutEffect, useRef, useState, type MouseEvent as ReactMouseEvent, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import type { Case, Correction } from '../data/cases'
import { AI_NAME } from '../lib/ai'
import { useStore } from '../lib/store'
import { usePhoneModalSpot } from '../lib/viewport'
import { AiAvatar } from './AiAvatar'
import { AiSparkle } from './AiSparkle'
import { Checkbox } from './DecisionPanel'
import { cx } from './ui'

export type Scope = 'case' | 'lesson'

// Counts from the old number to the new one, so a score change is easy to notice.
export function useCountTo(value: number, ms = 700) {
  const [shown, setShown] = useState(value)
  const from = useRef(value)
  useEffect(() => {
    const start = performance.now()
    const a = from.current
    let raf = 0
    const tick = (t: number) => {
      const k = Math.min(1, (t - start) / ms)
      setShown(Math.round(a + (value - a) * (1 - (1 - k) ** 3)))
      if (k < 1) raf = requestAnimationFrame(tick)
      else from.current = value
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [value, ms])
  return shown
}

// A fresh correction: the old text gets a black line through it, the new text types itself in,
// and a moment later the old text goes away. Older corrections show only the new text.
export function Tracked({ from, to, animate }: { from: string; to: string; animate?: boolean }) {
  const [n, setN] = useState(animate ? 0 : to.length)
  const [gone, setGone] = useState(!animate)
  useEffect(() => {
    if (n < to.length) {
      // a short pause on the crossed-out text before typing starts
      const t = setTimeout(() => setN((x) => x + 1), n === 0 ? 600 : 55)
      return () => clearTimeout(t)
    }
    if (!gone) {
      const t = setTimeout(() => setGone(true), 1600)
      return () => clearTimeout(t)
    }
  }, [n, gone, to.length])
  return (
    <>
      {!gone && <><del className="decoration-ink">{from}</del> </>}
      {to.slice(0, n)}
    </>
  )
}

// Swap every corrected phrase inside a text for its correction.
export function trackedText(text: string, changes: { from: string; to: string; animate?: boolean }[]): ReactNode[] {
  const out: ReactNode[] = []
  let rest = text
  let key = 0
  for (;;) {
    const hits = changes.map((ch) => ({ ch, at: rest.indexOf(ch.from) })).filter((h) => h.at >= 0)
    if (!hits.length) break
    const { ch, at } = hits.sort((a, b) => a.at - b.at)[0]
    out.push(rest.slice(0, at), <Tracked key={key++} from={ch.from} to={ch.to} animate={ch.animate} />)
    rest = rest.slice(at + ch.from.length)
  }
  out.push(rest)
  return out
}

export function CorrectButton({ onClick }: { onClick: (e: ReactMouseEvent<HTMLButtonElement>) => void }) {
  return (
    // Phones: one line high (20px), so it sits level with the finding's title.
    <button onClick={onClick} className="ai-panel flex h-5 items-center gap-1 rounded-full pr-2.5 pl-1.5 text-12 font-medium text-ink-2 ring-1 ring-line transition-colors hover:text-ink hover:ring-line-strong max-lg:h-4 max-lg:gap-1 max-lg:pr-2 max-lg:pl-1">
      <AiSparkle className="size-3.5 max-lg:size-3" />
      Correct
    </button>
  )
}

const STEPS = ['Reading your note', 'Checking the activity', 'Updating the score']
const THINK_MS = 2100
const TYPE_MS = 16

type Msg = { id: number; from: 'me' | 'ai'; text: string; correction?: number }

// The AI's answer appears letter by letter.
function Typed({ text, onDone }: { text: string; onDone?: () => void }) {
  const [n, setN] = useState(0)
  const done = useRef(onDone)
  useEffect(() => {
    if (!text) return
    if (n >= text.length) { done.current?.(); return }
    const t = setTimeout(() => setN((x) => Math.min(text.length, x + 2)), TYPE_MS)
    return () => clearTimeout(t)
  }, [n, text])
  return <>{text.slice(0, n)}{n < text.length && <span className="ml-px inline-block h-3 w-px translate-y-px animate-pulse bg-ink" />}</>
}

function Thinking() {
  const [i, setI] = useState(0)
  useEffect(() => {
    const t = setInterval(() => setI((x) => Math.min(STEPS.length - 1, x + 1)), THINK_MS / STEPS.length)
    return () => clearInterval(t)
  }, [])
  return (
    <div className="flex items-center gap-2">
      <span className="flex gap-1">
        {[0, 1, 2].map((k) => <span key={k} className="size-1 animate-ai-dot rounded-full bg-muted" style={{ animationDelay: `${k * 150}ms` }} />)}
      </span>
      <span key={i} className="ai-shimmer animate-fade-in text-14">{STEPS[i]}…</span>
    </div>
  )
}

// What the correction changed on the page, as a short grey list under the AI's answer.
function Changes({ c, x }: { c: Case; x: Correction }) {
  const label: Record<Case['suggested'], string> = { approve: 'Mark as safe', reject: 'Confirm fraud', escalate: 'Send to specialist', request: 'Ask the customer' }
  const items: string[] = []
  if (x.oldSignal && x.newSignal && x.oldSignal.title !== x.newSignal.title) items.push(`${x.oldSignal.title} → ${x.newSignal.title}`)
  if (x.summary) items.push('Summary updated')
  if (x.newRisk !== x.oldRisk) items.push(`Risk ${x.oldRisk} → ${x.newRisk}`)
  if (x.before.suggested !== c.suggested) items.push(`Suggestion: ${label[x.before.suggested]} → ${label[c.suggested]}`)
  if (!items.length) return null
  return (
    <ul className="mt-2 animate-fade-in text-12 text-muted">
      {items.map((t) => (
        <li key={t} className="flex items-center gap-2"><span className="size-1 shrink-0 rounded-full bg-faint" />{t}</li>
      ))}
    </ul>
  )
}

/**
 * A small Risk AI chat that opens next to what the reviewer wants to correct. The reviewer writes what is wrong,
 * the orb works, the answer types itself out, and the page updates in place (signal, summary, score, suggestion).
 * The decision always stays with the reviewer.
 */
export function CorrectChat({ c, target, label, anchor, onClose }: { c: Case; target: string; label: string; anchor: HTMLElement; onClose: () => void }) {
  const { correct, restore } = useStore()
  const box = useRef<HTMLDivElement>(null)
  const list = useRef<HTMLDivElement>(null)
  const [pos, setPos] = useState({ left: 0, top: 0, up: false })
  // Phones: near the top of the part of the screen you can see, so the keyboard never covers it.
  const mid = usePhoneModalSpot()
  const left = useRef<number | null>(null)
  // Empty on purpose: the reviewer writes the correction in their own words.
  const [text, setText] = useState('')
  const [lesson, setLesson] = useState(false)
  const [msgs, setMsgs] = useState<Msg[]>([{ id: 0, from: 'ai', text: `What did I get wrong about “${label}”?` }])
  const [phase, setPhase] = useState<'idle' | 'thinking' | 'typing'>('idle')
  const busy = phase !== 'idle'

  // Stay attached to the line or signal while the page scrolls.
  useLayoutEffect(() => {
    const place = () => {
      // the page may redraw the line after a correction, so find it again by its target
      const el = anchor.isConnected ? anchor : document.querySelector<HTMLElement>(`[data-correct="${target}"]`)
      if (!el || window.innerWidth < 1024) return
      const r = el.getBoundingClientRect()
      const w = 360
      const up = r.bottom + 360 > window.innerHeight && r.top > 360
      // keep the side it opened on, so the window doesn't jump when the corrected text gets longer
      left.current ??= Math.max(16, Math.min(r.left, window.innerWidth - w - 16))
      setPos({ left: left.current, top: up ? r.top - 8 : r.bottom + 8, up })
    }
    place()
    window.addEventListener('scroll', place, true)
    window.addEventListener('resize', place)
    return () => { window.removeEventListener('scroll', place, true); window.removeEventListener('resize', place) }
  }, [anchor, target])

  useEffect(() => {
    const key = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    const down = (e: MouseEvent) => { if (!box.current?.contains(e.target as Node) && !anchor.contains(e.target as Node)) onClose() }
    window.addEventListener('keydown', key)
    window.addEventListener('mousedown', down)
    return () => { window.removeEventListener('keydown', key); window.removeEventListener('mousedown', down) }
  }, [anchor, onClose])

  useEffect(() => { list.current?.scrollTo({ top: list.current.scrollHeight, behavior: 'smooth' }) }, [msgs, phase])

  const send = () => {
    const note = text.trim()
    if (!note || busy) return
    const id = (c.corrections?.length ?? 0) + 1
    setMsgs((m) => [...m, { id: m.length, from: 'me', text: note }])
    setText('')
    setPhase('thinking')
    setTimeout(() => {
      correct(c.id, target, note, lesson ? 'lesson' : 'case')
      setMsgs((m) => [...m, { id: m.length, from: 'ai', text: '', correction: id }])
      setPhase('typing')
    }, THINK_MS)
  }

  const latest = c.corrections?.[c.corrections.length - 1]
  const undo = () => {
    if (!latest) return
    restore(latest.before)
    setMsgs((m) => [...m, { id: m.length, from: 'ai', text: 'Undone. The case is back to how it was before your note.' }])
  }

  return createPortal(
    <>
    {mid && <div className="fixed inset-0 z-40 animate-fade-in bg-overlay" />}
    <div
      ref={box}
      role="dialog"
      aria-label="Correct the AI"
      className={cx('fixed flex flex-col rounded-8 border border-line bg-white shadow-md', mid ? 'inset-x-4 z-50 animate-fade-in' : 'z-40 w-90 animate-ai-pop')}
      style={mid ?? { left: pos.left, top: pos.top, transform: pos.up ? 'translateY(-100%)' : undefined }}
    >
      <div className="flex items-center gap-2 border-b border-line px-4 py-3">
        <AiAvatar thinking={phase === 'thinking'} />
        <div className="min-w-0 flex-1">
          <p className="text-14 font-medium">{AI_NAME}</p>
          <p className="truncate text-12 text-muted">{phase === 'thinking' ? 'Working on it…' : `Correcting · ${label}`}</p>
        </div>
        <button onClick={onClose} aria-label="Close" className="flex size-7 items-center justify-center rounded-8 text-muted hover:bg-hover hover:text-ink">
          <X className="size-4" />
        </button>
      </div>

      <div ref={list} className="scroll-thin max-h-72 min-h-0 space-y-3 overflow-y-auto px-4 py-3">
        {msgs.map((m, i) => {
          // the AI's answer comes from the correction the store just made
          const reply = m.correction ? c.corrections?.find((y) => y.id === m.correction)?.reply ?? '' : m.text
          return m.from === 'me' ? (
            <p key={m.id} className="ml-8 animate-fade-in rounded-8 bg-panel px-3 py-2 text-ink">{m.text}</p>
          ) : (
            <div key={m.id} className="mr-4 animate-fade-in text-ink-2">
              {phase === 'typing' && i === msgs.length - 1 ? <Typed text={reply} onDone={() => setPhase('idle')} /> : reply}
              {m.correction && !(phase === 'typing' && i === msgs.length - 1) && (() => {
                const x = c.corrections?.find((y) => y.id === m.correction)
                return x ? (
                  <>
                    <Changes c={c} x={x} />
                    {x.id === latest?.id && <button onClick={undo} className="mt-2 block text-12 text-muted hover:text-ink max-lg:mt-0">Undo</button>}
                  </>
                ) : null
              })()}
            </div>
          )
        })}
        {phase === 'thinking' && <Thinking />}
      </div>

      <div className="border-t border-line px-3 py-3">
        <div className="flex items-end gap-2 rounded-8 border border-line-strong px-3 py-2 focus-within:border-ink">
          <textarea
            autoFocus
            rows={2}
            value={text}
            disabled={busy}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send() } }}
            placeholder="Tell the AI what it missed"
            className="min-w-0 flex-1 resize-none bg-transparent outline-none placeholder:text-faint disabled:opacity-40"
          />
          <button onClick={send} disabled={!text.trim() || busy} aria-label="Send" className="flex size-7 shrink-0 items-center justify-center rounded-full bg-ink text-white transition-opacity disabled:opacity-25">
            <svg viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M8 12.5V4M4.5 7.5 8 4l3.5 3.5" />
            </svg>
          </button>
        </div>
        <label className="mt-2 flex cursor-pointer items-center gap-2 px-1 text-12 text-muted">
          <input type="checkbox" checked={lesson} onChange={(e) => setLesson(e.target.checked)} className="peer sr-only" />
          <span className="rounded-4 peer-focus-visible:ring-2 peer-focus-visible:ring-line-strong"><Checkbox on={lesson} /></span>
          Also send to the AI team as a lesson
        </label>
      </div>
    </div>
    </>,
    document.body,
  )
}
