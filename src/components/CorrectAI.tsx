import { Sparkles } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { ME } from '../data/cases'
import { Avatar, Button, cx } from './ui'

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

// Old text crossed out, new text right after it (like tracked changes in a document).
export function Tracked({ from, to }: { from: ReactNode; to: ReactNode }) {
  return (
    <>
      <del className="text-faint decoration-risk-high">{from}</del> <ins className="rounded-4 bg-safe-bg px-1 no-underline">{to}</ins>
    </>
  )
}

// Swap every corrected phrase inside a text for a tracked change.
export function trackedText(text: string, changes: { from: string; to: string }[]): ReactNode[] {
  const out: ReactNode[] = []
  let rest = text
  let key = 0
  for (;;) {
    const hits = changes.map((ch) => ({ ch, at: rest.indexOf(ch.from) })).filter((h) => h.at >= 0)
    if (!hits.length) break
    const { ch, at } = hits.sort((a, b) => a.at - b.at)[0]
    out.push(rest.slice(0, at), <Tracked key={key++} from={ch.from} to={ch.to} />)
    rest = rest.slice(at + ch.from.length)
  }
  out.push(rest)
  return out
}

export function CorrectButton({ onClick }: { onClick: () => void }) {
  return (
    <button onClick={onClick} className="flex h-6 items-center gap-1 rounded-4 border border-line-strong bg-white px-2 text-12 text-ink-2 shadow-sm hover:border-faint">
      <Sparkles className="size-3" />
      Correct
    </button>
  )
}

// Doc-style comment box: what is wrong, where the correction goes, Send.
export function Composer({ defaultText, onSend, onCancel }: { defaultText: string; onSend: (text: string, scope: Scope) => void; onCancel: () => void }) {
  const [text, setText] = useState(defaultText)
  const [scope, setScope] = useState<Scope>('case')
  return (
    <div className="mt-3 animate-fade-in rounded-8 border border-line-strong bg-white p-4 shadow-md">
      <div className="flex items-center gap-2">
        <Avatar size="xs" initials={ME.initials} name={ME.name} />
        <span className="font-medium">{ME.name}</span>
        <span className="text-muted">What is wrong here?</span>
      </div>
      <textarea
        autoFocus
        value={text}
        onChange={(e) => setText(e.target.value)}
        rows={2}
        placeholder="Tell the AI what it missed"
        className="mt-3 w-full resize-none rounded-8 border border-line-strong px-3 py-2 outline-none placeholder:text-faint focus:border-ink"
      />
      <div className="mt-3 flex items-center gap-2">
        {(
          [
            ['case', 'Only this case'],
            ['lesson', 'Also send to the AI team as a lesson'],
          ] as [Scope, string][]
        ).map(([k, label]) => (
          <button key={k} onClick={() => setScope(k)} className={cx('h-7 rounded-8 border px-3 text-12', scope === k ? 'border-ink bg-ink text-white' : 'border-line-strong text-ink-2 hover:border-faint')}>
            {label}
          </button>
        ))}
        <span className="ml-auto flex gap-2">
          <Button variant="ghost" size="sm" onClick={onCancel}>Cancel</Button>
          <Button variant="primary" size="sm" disabled={!text.trim()} onClick={() => onSend(text.trim(), scope)}>Send</Button>
        </span>
      </div>
      {scope === 'lesson' && <p className="mt-2 text-12 text-muted">People on the AI team check every lesson before the model learns from it.</p>}
    </div>
  )
}

// The reviewer's comment and the AI's answer under the corrected line.
export function Thread({ text, scope, reply, checking, onUndo }: { text: string; scope: Scope; reply?: string; checking?: boolean; onUndo?: () => void }) {
  return (
    <div className="mt-3 animate-fade-in space-y-3 rounded-8 border border-line bg-white p-4">
      <div className="flex gap-2">
        <Avatar size="xs" initials={ME.initials} name={ME.name} />
        <div className="min-w-0">
          <p>
            <span className="font-medium">{ME.name}</span>
            <span className="ml-2 text-12 text-muted">{scope === 'lesson' ? 'Also sent to the AI team' : 'Only this case'}</span>
          </p>
          <p className="text-ink-2">{text}</p>
        </div>
      </div>
      <div className="flex gap-2">
        <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-panel text-muted">
          <Sparkles className={cx('size-3', checking && 'animate-pulse')} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-medium">AI</p>
          {checking ? <p className="animate-pulse text-muted">AI is re-checking the case…</p> : <p className="text-ink-2">{reply}</p>}
        </div>
        {onUndo && !checking && (
          <button onClick={onUndo} className="self-start text-12 text-muted hover:text-ink">
            Undo
          </button>
        )}
      </div>
    </div>
  )
}
