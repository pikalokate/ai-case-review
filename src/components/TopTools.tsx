import { Bell, CornerDownLeft, Search } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { go, useStore } from '../lib/store'
import { useUnread } from '../lib/notifications'
import { RiskBadge, StatusLabel, cx } from './ui'

// Search next to the logo in the sidebar, and the notifications bell in the phone top bar.

const iconBtn = 'relative flex size-7 items-center justify-center rounded-8 text-muted hover:bg-hover hover:text-ink'

export function TopTools({ big }: { big?: boolean }) {
  const [open, setOpen] = useState(false)
  const unread = useUnread()
  const size = big ? 'size-9' : 'size-7'
  const icon = big ? 'size-5' : 'size-4'

  // Cmd/Ctrl + K opens search from anywhere
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setOpen(true) }
    }
    window.addEventListener('keydown', on)
    return () => window.removeEventListener('keydown', on)
  }, [])

  return (
    <div className="relative flex items-center gap-0.5">
      {/* search sits next to the logo in the sidebar; the phone bar keeps only the bell (⌘K still works) */}
      {!big && (
        <button onClick={() => setOpen(true)} className={cx(iconBtn, size)} aria-label="Search">
          <Search className={icon} />
        </button>
      )}
      {/* phones only: on desktop, notifications live in the sidebar as their own page */}
      {big && (
        <button onClick={() => go('/notifications')} className={cx(iconBtn, size)} aria-label="Notifications">
          <Bell className={icon} />
          {unread > 0 && <span className="absolute top-2 right-2 size-2 rounded-full bg-violet ring-2 ring-white" />}
        </button>
      )}
      {/* in a portal: the phone bar's blur would otherwise trap the full-screen dialog inside the bar */}
      {open && createPortal(<SearchDialog onClose={() => setOpen(false)} />, document.body)}
    </div>
  )
}

function SearchDialog({ onClose }: { onClose: () => void }) {
  const { cases } = useStore()
  const [q, setQ] = useState('')
  const [at, setAt] = useState(0)
  const input = useRef<HTMLInputElement>(null)
  useEffect(() => input.current?.focus(), [])
  const found = useMemo(() => {
    const t = q.trim().toLowerCase()
    const list = t ? cases.filter((c) => [c.id, c.user.name, c.reason, c.assignee ?? ''].some((v) => v.toLowerCase().includes(t))) : cases
    return list.slice(0, 7)
  }, [cases, q])
  const open = (id: string) => { onClose(); go(`/case/${id}`) }

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center px-3 pt-[12vh]">
      <div className="absolute inset-0 animate-fade-in bg-overlay" onClick={onClose} />
      <div className="relative w-full max-w-130 animate-ai-pop overflow-hidden rounded-8 border border-line bg-white shadow-md">
        <label className="flex h-12 items-center gap-3 border-b border-line px-4">
          <Search className="size-4 text-muted" />
          <input
            ref={input}
            value={q}
            onChange={(e) => { setQ(e.target.value); setAt(0) }}
            onKeyDown={(e) => {
              if (e.key === 'Escape') onClose()
              if (e.key === 'ArrowDown') { e.preventDefault(); setAt((a) => Math.min(a + 1, found.length - 1)) }
              if (e.key === 'ArrowUp') { e.preventDefault(); setAt((a) => Math.max(a - 1, 0)) }
              if (e.key === 'Enter' && found[at]) open(found[at].id)
            }}
            placeholder="Search case, customer or reason"
            className="w-full bg-transparent text-14 outline-none placeholder:text-faint"
          />
          <kbd className="rounded-4 border border-line px-2 text-12 text-muted max-lg:hidden">Esc</kbd>
        </label>
        <p className="px-4 pt-3 pb-1 text-12 text-muted">{q.trim() ? 'Cases' : 'Recent cases'}</p>
        {found.length === 0 ? (
          <p className="px-4 pt-2 pb-6 text-14 text-muted">No cases match "{q}".</p>
        ) : (
          <ul className="pb-2">
            {found.map((c, i) => (
              <li key={c.id}>
                <button
                  onMouseEnter={() => setAt(i)}
                  onClick={() => open(c.id)}
                  className={cx('flex w-full items-center gap-3 px-4 py-2 text-left text-14', i === at && 'bg-subtle')}
                >
                  <span className="tnum w-10 shrink-0 text-muted">{c.id}</span>
                  <span className="min-w-0 flex-1 truncate">{c.user.name} <span className="text-muted">· {c.reason}</span></span>
                  <span className="max-lg:hidden"><StatusLabel status={c.status} /></span>
                  <RiskBadge risk={c.risk} />
                  {i === at && <CornerDownLeft className="size-3.5 text-muted max-lg:hidden" />}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}
