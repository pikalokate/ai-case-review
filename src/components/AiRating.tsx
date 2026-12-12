import { ThumbsDown, ThumbsUp, X } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import type { Case } from '../data/cases'
import { useStore } from '../lib/store'
import { usePhoneModalSpot } from '../lib/viewport'
import { AiAvatar } from './AiAvatar'
import { Button, cx } from './ui'

// Quick reasons for a thumbs down, in the words of a fraud reviewer.
const REASONS = ['Wrong facts or numbers', 'Wrong suggested action', 'Hard to understand', 'Other']

/**
 * Thumbs up / down on an AI answer. The chosen thumb darkens with a light fill and pops (press again to undo). Up is saved at once with a short thank-you.
 * Down asks what was wrong (quick reasons, an optional note); closing it still keeps the thumbs down.
 */
export function AiRating({ c, part }: { c: Case; part: 'suggestion' | 'summary' }) {
  const { rate, notice, settings } = useStore()
  const rating = c.ratings?.[part]
  const [asking, setAsking] = useState(false)
  const [reasons, setReasons] = useState<string[]>([])
  const [note, setNote] = useState('')
  const box = useRef<HTMLDivElement>(null)
  // Phones: a normal modal near the top of the visible screen, so the keyboard never covers it.
  const mid = usePhoneModalSpot(asking)

  const up = () => {
    if (rating === 'up') return rate(c.id, part, null)
    rate(c.id, part, 'up')
    notice('Thanks! Glad this helped.', 'success')
  }
  const down = () => {
    if (rating === 'down') return rate(c.id, part, null)
    setReasons([])
    setNote('')
    setAsking(true)
  }
  const finish = (withDetail: boolean) => {
    const detail = withDetail ? [reasons.join(', '), note.trim() && `“${note.trim()}”`].filter(Boolean).join(' · ') : ''
    rate(c.id, part, 'down', detail || undefined)
    setAsking(false)
    notice(withDetail ? 'Thanks. The AI team will look at this.' : 'Thanks for your feedback.', 'success')
  }

  useEffect(() => {
    if (!asking) return
    const key = (e: KeyboardEvent) => e.key === 'Escape' && finish(false)
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  })

  // The team lead can switch thumbs off on the AI page.
  if (!settings.rating) return null
  const btn ='flex h-5 w-4 items-center justify-center outline-none transition-[color,opacity] duration-300'
  return (
    <span className="relative flex shrink-0 items-center">
      <button onClick={up} aria-label="Helpful" aria-pressed={rating === 'up'} title="Helpful" className={cx(btn, rating === 'up' ? 'text-ink' : 'text-muted hover:text-ink')}>
        <ThumbsUp key={rating === 'up' ? 'on' : 'off'} className={cx('size-3', rating === 'up' && 'animate-ai-thumb')} strokeWidth={2.25} fill={rating === 'up' ? 'currentColor' : 'none'} fillOpacity={0.35} />
      </button>
      <button onClick={down} aria-label="Not helpful" aria-pressed={rating === 'down' || asking} title="Not helpful" className={cx(btn, rating === 'down' || asking ? 'text-ink' : 'text-muted hover:text-ink')}>
        <ThumbsDown key={rating === 'down' || asking ? 'on' : 'off'} className={cx('size-3', (rating === 'down' || asking) && 'animate-ai-thumb')} strokeWidth={2.25} fill={rating === 'down' || asking ? 'currentColor' : 'none'} fillOpacity={0.35} />
      </button>

      {/* Desktop: under the thumbs. Phones: a centred modal over a dimmed page. */}
      {asking && mid && createPortal(<div className="fixed inset-0 z-40 animate-fade-in bg-overlay" onClick={() => finish(false)} />, document.body)}
      {asking && (mid ? (d: ReactNode) => createPortal(d, document.body) : (d: ReactNode) => d)(
        <div ref={box} role="dialog" aria-label="What was the issue?" style={mid ?? undefined} className={cx('z-40 rounded-8 border border-line bg-white p-4 text-left text-14 font-normal shadow-md', mid ? 'fixed inset-x-4 z-50 animate-fade-in overflow-y-auto' : 'absolute top-full right-0 mt-2 w-96 animate-ai-pop')}>
          <div className="flex items-center gap-2">
            <AiAvatar size="sm" />
            <p className="flex-1 text-14 font-medium text-ink">What was the issue?</p>
            <button onClick={() => finish(false)} aria-label="Close" className="flex size-7 items-center justify-center rounded-8 text-muted hover:bg-hover hover:text-ink">
              <X className="size-4" />
            </button>
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            {REASONS.map((r) => {
              const on = reasons.includes(r)
              return (
                <button key={r} onClick={() => setReasons((x) => (on ? x.filter((y) => y !== r) : [...x, r]))} className={cx('h-7 rounded-full border px-3 text-12 whitespace-nowrap transition-colors', on ? 'border-ink bg-ink text-white' : 'border-line-strong text-ink-2 hover:border-faint')}>
                  {r}
                </button>
              )
            })}
          </div>
          <textarea
            rows={2}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Additional feedback (optional)"
            className="mt-3 w-full resize-none rounded-8 border border-line-strong px-3 py-2 text-ink outline-none placeholder:text-faint focus:border-ink"
          />
          <div className="mt-3 flex justify-end">
            <Button variant="primary" size="sm" disabled={!reasons.length && !note.trim()} onClick={() => finish(true)}>Submit</Button>
          </div>
        </div>
      )}
    </span>
  )
}
