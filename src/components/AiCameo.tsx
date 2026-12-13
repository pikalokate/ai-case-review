import { useEffect, useRef, useState } from 'react'
import { AiAvatar } from './AiAvatar'
import { cx } from './ui'
import { AI_NAME } from '../lib/ai'

// A small surprise before the design decisions: Risk AI's window opens, thinks for a moment and types a note.
// It plays again every time the block comes back into view.
const MESSAGE = "Hi, I'm Risk AI. I help reviewers find the risk in every case. But all the UX decisions in this case study were made by Kate, not by me."
const THINK_MS = 1400
const TYPE_MS = 28

export function AiCameo() {
  const root = useRef<HTMLDivElement>(null)
  const [phase, setPhase] = useState<'hidden' | 'thinking' | 'typing'>('hidden')
  const [n, setN] = useState(0)

  useEffect(() => {
    const el = root.current
    if (!el) return
    let timer = 0
    const io = new IntersectionObserver(([e]) => {
      clearTimeout(timer)
      if (!e.isIntersecting) { setPhase('hidden'); setN(0); return }
      setPhase('thinking')
      timer = window.setTimeout(() => setPhase('typing'), THINK_MS)
    }, { threshold: 0.6 })
    io.observe(el)
    return () => { clearTimeout(timer); io.disconnect() }
  }, [])

  useEffect(() => {
    if (phase !== 'typing' || n >= MESSAGE.length) return
    const t = setTimeout(() => setN((x) => x + 1), TYPE_MS)
    return () => clearTimeout(t)
  }, [phase, n])

  return (
    <div ref={root} className="relative h-48 w-72 shrink-0 max-lg:self-end">
      {phase !== 'hidden' && (
        <div className="absolute top-4 left-0 w-72 animate-ai-pop rounded-8 border border-line bg-white shadow-md">
          <div className="flex items-center gap-2 border-b border-line px-4 py-3">
            <AiAvatar thinking={phase === 'thinking' || n < MESSAGE.length} />
            <div>
              <p className="text-14 font-medium">{AI_NAME}</p>
              <p className="text-12 text-muted">{phase === 'thinking' ? 'Working on it…' : 'A short note'}</p>
            </div>
          </div>
          <div className="min-h-24 px-4 py-3 text-14 text-ink-2">
            {phase === 'thinking' ? (
              <span className="flex gap-1 pt-2">
                {[0, 1, 2].map((k) => <span key={k} className="size-1 animate-ai-dot rounded-full bg-muted" style={{ animationDelay: `${k * 150}ms` }} />)}
              </span>
            ) : (
              <p><Typed n={n} />{n < MESSAGE.length && <span className="ml-px inline-block h-3 w-px translate-y-px animate-pulse bg-ink" />}</p>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

// Once the note is fully typed, "Kate" gets a violet highlight like text selected with the mouse; the letters stay black.
const NAME = 'Kate'
function Typed({ n }: { n: number }) {
  const at = MESSAGE.indexOf(NAME)
  const done = n >= MESSAGE.length
  if (n <= at) return <>{MESSAGE.slice(0, n)}</>
  return (
    <>
      {MESSAGE.slice(0, at)}
      <span className={cx('-mx-1 rounded-4 px-1 transition-colors duration-500', done && 'bg-[#ebe5fb] text-ink')}>{MESSAGE.slice(at, Math.min(n, at + NAME.length))}</span>
      {MESSAGE.slice(at + NAME.length, n)}
    </>
  )
}
