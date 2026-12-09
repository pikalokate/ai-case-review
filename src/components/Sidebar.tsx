import { BarChart3, Bot, ChevronDown, CircleUser, Inbox, Search, Settings, Layers, Users } from 'lucide-react'
import type { ReactNode } from 'react'
import { isOpen, ME } from '../data/cases'
import { go, NOT_IN_PROTOTYPE, useStore, type Route } from '../lib/store'
import { AI_NAME } from '../lib/ai'
import { AiAvatar } from './AiAvatar'
import { Avatar, cx } from './ui'

export function Logo() {
  return (
    <div className="flex items-center gap-2">
      <span className="flex size-6 items-center justify-center rounded-8 bg-ink">
        <svg viewBox="0 0 32 32" className="size-6 text-white">
          <path d="M22.4 14.87A6.5 6.5 0 1 1 19.25 10.37" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
        </svg>
      </span>
      <span className="text-14 font-medium">Case Review</span>
    </div>
  )
}

function Item({ icon, label, count, active, onClick }: { icon: ReactNode; label: string; count?: number; active?: boolean; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className={cx('flex h-7 w-full items-center gap-2 rounded-8 px-2 text-left text-13 transition-colors', active ? 'bg-line font-medium text-ink' : 'text-ink-2 hover:bg-hover')}
    >
      <span className={cx('flex size-4 items-center justify-center', active ? 'text-ink' : 'text-muted')}>{icon}</span>
      <span className="flex-1 truncate">{label}</span>
      {count !== undefined && <span className="tnum text-12 text-muted">{count}</span>}
    </button>
  )
}

export function Sidebar({ route }: { route: Route }) {
  const { cases, notice } = useStore()
  const mine = route.query.get('mine') === '1'
  const count = (f: (s: (typeof cases)[number]) => boolean) => cases.filter(f).length
  const soon = () => notice(NOT_IN_PROTOTYPE)
  const i = 'size-4'

  return (
    <aside className="sticky top-0 flex h-screen w-58 shrink-0 flex-col border-r border-line bg-sidebar px-3 py-3">
      <div className="flex h-8 items-center justify-between px-1">
        <Logo />
        <button onClick={soon} className="flex size-7 items-center justify-center rounded-8 text-muted hover:bg-hover" aria-label="Search">
          <Search className={i} />
        </button>
      </div>

      <p className="mt-5 mb-1 px-2 text-12 text-muted">Review</p>
      <nav className="space-y-1">
        <Item icon={<Inbox className={i} />} label="Cases" count={count((c) => isOpen(c.status))} onClick={() => go('/queue?view=open')} active={(route.path[0] === 'queue' && !mine) || route.path[0] === 'case'} />
        <Item icon={<CircleUser className={i} />} label="Assigned to me" count={count((c) => isOpen(c.status) && c.assignee === ME.name)} onClick={() => go('/queue?view=open&mine=1')} active={route.path[0] === 'queue' && mine} />
      </nav>

      <p className="mt-5 mb-1 px-2 text-12 text-muted">Data</p>
      <nav className="space-y-1">
        <Item icon={<Users className={i} />} label="Customers" onClick={soon} />
        <Item icon={<Layers className={i} />} label="Fraud clusters" onClick={soon} />
      </nav>

      <p className="mt-5 mb-1 px-2 text-12 text-muted">Workspace</p>
      <nav className="space-y-1">
        <Item icon={<Bot className={i} />} label="AI model" onClick={soon} />
        <Item icon={<BarChart3 className={i} />} label="Insights" onClick={soon} />
        <Item icon={<Settings className={i} />} label="Settings" onClick={soon} />
      </nav>

      <button
        onClick={() => go('/ai')}
        className="ai-chip mt-auto mb-2 flex h-14 w-full items-center gap-2 rounded-8 px-2 text-left ring-1 ring-line outline-none"
      >
        <AiAvatar />
        <span className="min-w-0">
          <span className="block truncate text-13 font-medium">{AI_NAME}</span>
          <span className="block truncate text-12 text-muted">Scores every case</span>
        </span>
      </button>

      <button onClick={soon} className="flex h-8 w-full items-center gap-2 rounded-8 px-2 text-left hover:bg-hover">
        <Avatar size="xs" initials={ME.initials} name={ME.name} />
        <span className="truncate text-13 font-medium">{ME.name}</span>
        <ChevronDown className="size-4 text-muted" />
      </button>
    </aside>
  )
}
