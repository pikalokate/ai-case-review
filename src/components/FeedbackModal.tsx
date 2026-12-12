import { Paperclip, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { AI_NAME } from '../lib/ai'
import { AiAvatar } from './AiAvatar'
import { Button, cx } from './ui'
import { usePhoneModalSpot } from '../lib/viewport'

/** "Give feedback" on the AI page: one open question about the AI as a whole, then an animated thank-you. */
export function FeedbackModal({ onClose }: { onClose: () => void }) {
  const spot = usePhoneModalSpot()
  const [text, setText] = useState('')
  const [sent, setSent] = useState(false)
  // Screenshots or photos: the picker opens the computer's files, or the photo library and camera on a phone.
  const [files, setFiles] = useState<{ name: string; url: string }[]>([])
  const picker = useRef<HTMLInputElement>(null)
  const add = (list: FileList | null) => {
    if (!list) return
    const picked = [...list].map((f) => ({ name: f.name, url: URL.createObjectURL(f) }))
    setFiles((all) => [...all, ...picked])
  }
  const remove = (url: string) => {
    URL.revokeObjectURL(url)
    setFiles((all) => all.filter((f) => f.url !== url))
  }
  useEffect(() => {
    const key = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [onClose])

  const submit = () => {
    if (!text.trim()) return
    setSent(true)
  }

  return (
    <div className="fixed inset-0 z-50 flex animate-fade-in items-center justify-center bg-overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      {/* Phones: near the top of the visible screen, so the keyboard never covers it. */}
      <div role="dialog" aria-modal="true" aria-labelledby="feedback-title" style={spot ?? undefined} className={cx('w-120 rounded-8 bg-white p-6 shadow-md', spot ? 'fixed inset-x-4 w-auto overflow-y-auto' : 'animate-ai-pop')}>
        {sent ? (
          <div className="flex animate-fade-in flex-col items-center py-4 text-center">
            {/* success mark: light green circle, green circle inside, white check that draws itself */}
            <span className="flex size-18 animate-ai-pop items-center justify-center rounded-full bg-safe-bg">
              <span className="flex size-9 items-center justify-center rounded-full bg-safe text-white">
                <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M6.5 12.5 10.5 16.5 17.5 8.5" className="animate-ai-check" style={{ strokeDasharray: 24 }} />
                </svg>
              </span>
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
            {files.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-2">
                {files.map((f) => (
                  <div key={f.url} className="group relative size-16 animate-ai-pop overflow-hidden rounded-8 border border-line">
                    <img src={f.url} alt={f.name} className="size-full object-cover" />
                    <button
                      onClick={() => remove(f.url)}
                      aria-label={`Remove ${f.name}`}
                      className="absolute top-1 right-1 flex size-5 items-center justify-center rounded-full bg-white text-ink-2 shadow-md hover:text-ink"
                    >
                      <X className="size-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}
            <div className="mt-4 flex items-center gap-2">
              <input ref={picker} type="file" accept="image/*" multiple hidden onChange={(e) => { add(e.target.files); e.target.value = '' }} />
              {/* a text button: no padding, so it lines up with the text field; hover darkens the text, no background */}
              <button onClick={() => picker.current?.click()} className="flex h-8 items-center gap-2 text-14 font-medium text-muted transition-colors hover:text-ink">
                <Paperclip className="size-4" />
                Attach file
              </button>
              <span className="flex-1" />
              <Button variant="ghost" onClick={onClose}>Cancel</Button>
              <Button variant="primary" disabled={!text.trim()} onClick={submit}>Submit</Button>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
