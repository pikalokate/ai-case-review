import { BarChart3, Bell, ChevronDown, ChevronRight, CircleUser, Inbox, Menu, Settings, Layers, Users, X } from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'
import { isOpen, ME } from '../data/cases'
import { go, NOT_IN_PROTOTYPE, useStore, type Route } from '../lib/store'
import { AI_NAME } from '../lib/ai'
import { AiAvatar } from './AiAvatar'
import { TopTools } from './TopTools'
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

function Item({ icon, label, count, active, onClick, dot }: { icon: ReactNode; label: string; count?: number; active?: boolean; onClick: () => void; dot?: boolean }) {
  return (
    <button
      onClick={onClick}
      className={cx('flex h-7 w-full items-center gap-2 rounded-8 px-2 text-left text-14 transition-colors', active ? 'bg-line font-medium text-ink' : 'text-ink-2 hover:bg-hover')}
    >
      <span className={cx('flex size-4 items-center justify-center', active ? 'text-ink' : 'text-muted')}>{icon}</span>
      <span className="flex-1 truncate">{label}</span>
      {dot && <span className="size-2 rounded-full bg-violet" />}
      {count !== undefined && <span className="tnum text-12 text-muted">{count}</span>}
    </button>
  )
}

// `sheet`: the same sidebar, opened over the page from the phone top bar.
export function Sidebar({ route, sheet, onClose }: { route: Route; sheet?: boolean; onClose?: () => void }) {
  const { cases, notice } = useStore()
  const mine = route.query.get('mine') === '1'
  const count = (f: (s: (typeof cases)[number]) => boolean) => cases.filter(f).length
  const soon = () => notice(NOT_IN_PROTOTYPE)
  const i = 'size-4'

  return (
    <aside className={cx('flex shrink-0 flex-col border-r border-line bg-sidebar px-3 py-3', sheet ? 'fixed inset-y-0 left-0 z-50 h-dvh w-72 animate-sheet-in shadow-md' : 'sticky top-0 h-screen w-58 max-lg:hidden')}>
      <div className="flex h-8 items-center justify-between px-1">
        <Logo />
        {sheet ? (
          <button onClick={onClose} className="flex size-7 items-center justify-center rounded-8 text-muted hover:bg-hover" aria-label="Close menu">
            <X className={i} />
          </button>
        ) : (
          <TopTools />
        )}
      </div>

      <nav className="mt-4 space-y-1">
        {/* Notifications are not part of this prototype: no unread dot, and a click shows the notice. */}
        <Item icon={<Bell className={i} />} label="Notifications" onClick={soon} />
      </nav>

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
        <Item icon={<BarChart3 className={i} />} label="Insights" onClick={soon} />
        <Item icon={<Settings className={i} />} label="Settings" onClick={soon} />
      </nav>

      <button
        onClick={() => go('/ai')}
        className="ai-chip mt-auto mb-2 flex h-14 w-full items-center gap-2 rounded-8 px-2 text-left ring-1 ring-line outline-none"
      >
        <AiAvatar />
        <span className="min-w-0">
          <span className="block truncate text-14 font-medium">{AI_NAME}</span>
          <span className="block truncate text-12 text-muted">Scores every case</span>
        </span>
      </button>

      <button onClick={soon} className="flex h-8 w-full items-center gap-2 rounded-8 px-2 text-left hover:bg-hover">
        <Avatar size="xs" initials={ME.initials} name={ME.name} />
        <span className="truncate text-14 font-medium">{ME.name}</span>
        <ChevronDown className="ml-auto size-4 text-muted" />
      </button>
    </aside>
  )
}

// Phones (below lg): a top bar with the user on the left (not part of the prototype), and search, notifications and the page menu on the right.
// The page menu is a full-screen list of every page under the bar, not a side sheet.
export function MobileBar({ route }: { route: Route }) {
  const { cases, notice } = useStore()
  const [menu, setMenu] = useState<'pages' | null>(null)
  useEffect(() => setMenu(null), [route])
  // the page under the full-screen menu should not scroll
  useEffect(() => {
    document.body.style.overflow = menu === 'pages' ? 'hidden' : ''
    return () => { document.body.style.overflow = '' }
  }, [menu])
  const mine = route.query.get('mine') === '1'
  const count = (f: (s: (typeof cases)[number]) => boolean) => cases.filter(f).length
  const soon = () => { setMenu(null); notice(NOT_IN_PROTOTYPE) }
  // Tapping the page you're already on still closes the menu and goes back to its top, so the tap always does something.
  const open = (path: string) => { setMenu(null); window.scrollTo({ top: 0, behavior: 'smooth' }); go(path) }
  const i = 'size-5'

  return (
    <>
      <header className="sticky top-0 z-40 flex h-14 items-center gap-1 border-b border-line bg-white px-3 lg:hidden">
        <button onClick={soon} className="flex min-w-0 items-center gap-2 rounded-8 py-2 pr-2 pl-1" aria-label="Account">
          <Avatar size="sm" initials={ME.initials} name={ME.name} />
          <span className="truncate text-14 font-medium">{ME.name}</span>
          <ChevronDown className="size-4 text-muted" />
        </button>
        <span className="mr-2 ml-auto"><TopTools big /></span>
        <button onClick={() => setMenu(menu === 'pages' ? null : 'pages')} className="flex size-9 items-center justify-center rounded-8 text-ink-2" aria-label={menu === 'pages' ? 'Close menu' : 'Open menu'} aria-expanded={menu === 'pages'}>
          {menu === 'pages' ? <X className={i} /> : <Menu className={i} />}
        </button>
      </header>

      {menu === 'pages' && (
        <nav className="fixed inset-x-0 top-14 bottom-0 z-30 flex animate-fade-in flex-col overflow-y-auto bg-white px-3 pt-1 pb-4 lg:hidden">
          <PageGroup title="Review">
            <PageRow icon={<Inbox className={i} />} label="Cases" count={count((c) => isOpen(c.status))} active={(route.path[0] === 'queue' && !mine) || route.path[0] === 'case'} onClick={() => open('/queue?view=open')} />
            <PageRow icon={<CircleUser className={i} />} label="Assigned to me" count={count((c) => isOpen(c.status) && c.assignee === ME.name)} active={route.path[0] === 'queue' && mine} onClick={() => open('/queue?view=open&mine=1')} />
          </PageGroup>
          <PageGroup title="Data">
            <PageRow icon={<Users className={i} />} label="Customers" onClick={soon} />
            <PageRow icon={<Layers className={i} />} label="Fraud clusters" onClick={soon} />
          </PageGroup>
          <PageGroup title="Workspace">
            <PageRow icon={<BarChart3 className={i} />} label="Insights" onClick={soon} />
            <PageRow icon={<Settings className={i} />} label="Settings" onClick={soon} />
          </PageGroup>
          {/* Risk AI at the very bottom, in its own soft box like the desktop sidebar */}
          <button onClick={() => open('/ai')} className="ai-chip mt-auto flex h-16 w-full shrink-0 items-center gap-3 rounded-8 px-3 text-left ring-1 ring-line outline-none">
            <AiAvatar />
            <span className="min-w-0 flex-1">
              <span className="block text-14 font-medium">{AI_NAME}</span>
              <span className="block text-12 text-muted">Scores every case</span>
            </span>
            <ChevronRight className="size-4 text-faint" />
          </button>
        </nav>
      )}

    </>
  )
}

function PageGroup({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="mt-3 first:mt-2">
      <p className="mb-1 px-3 text-12 text-muted">{title}</p>
      {children}
    </div>
  )
}

function PageRow({ icon, label, count, active, onClick, dot }: { icon: ReactNode; label: string; count?: number; active?: boolean; onClick: () => void; dot?: boolean }) {
  return (
    <button onClick={onClick} className={cx('flex h-10 w-full items-center gap-3 rounded-8 px-3 text-left text-14', active ? 'bg-sidebar font-medium text-ink' : 'text-ink-2')}>
      <span className={cx('flex size-6 items-center justify-center', active ? 'text-ink' : 'text-muted')}>{icon}</span>
      <span className="flex-1">{label}</span>
      {dot && <span className="size-2 rounded-full bg-violet" />}
      {count !== undefined && <span className="tnum text-14 text-muted">{count}</span>}
      <ChevronRight className="size-4 text-faint" />
    </button>
  )
}
