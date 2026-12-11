import { X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { AI_NAME } from '../lib/ai'
import { AiAvatar } from './AiAvatar'
import { Button } from './ui'

/** "Give feedback" on the AI page: one open question about the AI as a whole, then an animated thank-you. */
export function FeedbackModal({ onClose }: { onClose: () => void }) {
  const [text, setText] = useState('')
  const [sent, setSent] = useState(false)
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    const key = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [onClose])

  const submit = () => {
    if (!text.trim()) return
    setSent(true)
    // the sphere swirls for a moment, as if taking the note in, then settles
    setBusy(true)
    setTimeout(() => setBusy(false), 1400)
  }

  return (
    <div className="fixed inset-0 z-50 flex animate-fade-in items-center justify-center bg-overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div role="dialog" aria-modal="true" aria-labelledby="feedback-title" className="w-120 animate-ai-pop rounded-8 bg-white p-6 shadow-md max-lg:w-[calc(100%-32px)]">
        {sent ? (
          <div className="flex animate-fade-in flex-col items-center py-4 text-center">
            <span className="relative flex size-12 items-center justify-center">
              <span className="absolute inset-0 animate-ai-ring rounded-full bg-violet-bg" />
              <AiAvatar size="lg" thinking={busy} />
              {/* a glassy check: soft dark edge underneath, see-through white body, bright highlight on top */}
              <svg viewBox="0 0 24 24" className="absolute size-7" fill="none" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M6.5 12.5 10.5 16.5 17.5 8.5" strokeWidth="4.5" className="animate-ai-check stroke-ai-orb-shade/50" style={{ strokeDasharray: 24, transform: 'translate(0.5px, 1px)' }} />
                <path d="M6.5 12.5 10.5 16.5 17.5 8.5" strokeWidth="4" className="animate-ai-check stroke-ai-chip-light/85" style={{ strokeDasharray: 24 }} />
                <path d="M6.5 12.5 10.5 16.5 17.5 8.5" strokeWidth="1.25" className="animate-ai-check stroke-ai-chip-light" style={{ strokeDasharray: 24, transform: 'translate(-0.4px, -0.6px)' }} />
              </svg>
            </span>
            <h2 id="feedback-title" className="mt-5 text-16 font-medium">Thank you!</h2>
            <p className="mt-1 max-w-80 text-ink-2">Your note goes to the AI team. They read every one and use it to make {AI_NAME} better.</p>
            <Button variant="primary" className="mt-6" onClick={onClose}>Done</Button>
          </div>
        ) : (
          <>
            <div className="flex items-center gap-2">
              <AiAvatar size="sm" />
              <h2 id="feedback-title" className="flex-1 text-16 font-medium">How can we improve {AI_NAME}?</h2>
              <button onClick={onClose} aria-label="Close" className="flex size-7 items-center justify-center rounded-8 text-muted hover:bg-hover hover:text-ink">
                <X className="size-4" />
              </button>
            </div>
            <textarea
              autoFocus
              rows={5}
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Type your answer here"
              className="mt-4 w-full resize-none rounded-8 border border-line-strong px-3 py-2 outline-none placeholder:text-faint focus:border-ink"
            />
            <div className="mt-4 flex justify-end gap-2">
              <Button variant="ghost" onClick={onClose}>Cancel</Button>
              <Button variant="primary" disabled={!text.trim()} onClick={submit}>Submit</Button>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
