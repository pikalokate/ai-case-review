import { ArrowUpRight, CheckCheck, Clock3, MessageSquareReply, ShieldAlert, UserPlus } from 'lucide-react'
import { useEffect, type ReactNode } from 'react'
import { go, useStore, type Route, setCaseScope } from '../lib/store'
import { markAllRead, markRead, NOTIFICATIONS, useRead, type Notification } from '../lib/notifications'
import { Avatar, RiskBadge, StatusLabel, cx, initialsOf } from '../components/ui'

// Notifications as a page, like an inbox: the list on the left, the chosen one on the right.
const ICON: Record<Notification['kind'], ReactNode> = {
  urgent: <ShieldAlert className="size-4 text-risk-high" />,
  time: <Clock3 className="size-4 text-risk-high" />,
  reply: <MessageSquareReply className="size-4 text-violet" />,
  assigned: <UserPlus className="size-4 text-muted" />,
}

export function Inbox({ route }: { route: Route }) {
  const { cases } = useStore()
  const read = useRead()
  const chosen = NOTIFICATIONS.find((n) => n.id === route.query.get('n')) ?? NOTIFICATIONS[0]
  const pick = (n: Notification) => { markRead(n.id); go(`/notifications?n=${n.id}`) }
  // on desktop the open one counts as read, like in an inbox
  useEffect(() => { if (window.matchMedia('(min-width: 1024px)').matches) markRead(chosen.id) }, [chosen.id])

  return (
    <div className="flex h-screen max-lg:h-auto max-lg:flex-col">
      <section className="flex w-96 shrink-0 flex-col border-r border-line max-lg:w-full max-lg:border-r-0">
        <div className="flex h-14 items-center justify-between border-b border-line px-5">
          <h1 className="text-16 font-medium">Notifications</h1>
          <button onClick={markAllRead} className="flex items-center gap-2 text-12 text-muted hover:text-ink"><CheckCheck className="size-4" />Mark all as read</button>
        </div>
        <ul className="flex-1 overflow-y-auto">
          {NOTIFICATIONS.map((n) => {
            const c = cases.find((x) => x.id === n.caseId)
            const unread = !read.has(n.id)
            return (
              <li key={n.id}>
                <button
                  onClick={() => (window.matchMedia('(max-width: 1023px)').matches ? (markRead(n.id), (setCaseScope('all'), go(`/case/${n.caseId}`))) : pick(n))}
                  className={cx('flex w-full gap-3 border-b border-line px-5 py-4 text-left', n.id === chosen.id ? 'bg-subtle max-lg:bg-transparent' : 'hover:bg-subtle')}
                >
                  <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full bg-panel">{ICON[n.kind]}</span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-baseline justify-between gap-2">
                      <span className={cx('truncate text-14', unread ? 'font-medium text-ink' : 'text-ink-2')}>{n.title}</span>
                      <span className="shrink-0 text-12 text-muted">{n.time}</span>
                    </span>
                    <span className="mt-0.5 block truncate text-14 text-muted">{n.caseId} · {c?.user.name} · {c?.reason}</span>
                  </span>
                  <span className={cx('mt-2 size-2 shrink-0 rounded-full', unread ? 'bg-violet' : 'bg-transparent')} />
                </button>
              </li>
            )
          })}
        </ul>
      </section>

      {/* the chosen notification, with its case at a glance (desktop only) */}
      <Detail n={chosen} />
    </div>
  )
}

function Detail({ n }: { n: Notification }) {
  const { cases } = useStore()
  const c = cases.find((x) => x.id === n.caseId)
  if (!c) return null
  return (
    <section className="min-w-0 flex-1 overflow-y-auto max-lg:hidden">
      <div className="flex h-14 items-center gap-2 border-b border-line px-8 text-14 text-muted">
        {ICON[n.kind]}<span className="text-ink">{n.title}</span><span>· {n.time}</span>
      </div>
      <div className="max-w-180 px-8 py-8">
        <p className="text-14 text-ink-2">{n.text}</p>

        <div className="mt-6 rounded-8 border border-line">
          <div className="flex items-center gap-3 border-b border-line px-5 py-4">
            <Avatar size="lg" initials={c.user.initials} />
            <div className="min-w-0 flex-1">
              <p className="text-16 font-medium">{c.user.name}</p>
              <p className="text-14 text-muted">{c.id} · {c.reason}</p>
            </div>
            <StatusLabel status={c.status} />
          </div>
          <dl className="grid grid-cols-3 divide-x divide-line border-b border-line text-14">
            <div className="px-5 py-3"><dt className="text-muted">Risk score</dt><dd className="mt-1"><RiskBadge risk={c.risk} /></dd></div>
            <div className="px-5 py-3"><dt className="text-muted">At risk</dt><dd className="tnum mt-1">€{c.amountAtRisk.toLocaleString('en')}</dd></div>
            <div className="px-5 py-3">
              <dt className="text-muted">Assigned to</dt>
              <dd className="mt-1 flex items-center gap-2">{c.assignee ? <><Avatar size="xs" initials={initialsOf(c.assignee)} name={c.assignee} />{c.assignee}</> : 'Unassigned'}</dd>
            </div>
          </dl>
          <p className="px-5 py-4 text-14 text-ink-2">{c.summary}</p>
        </div>

        <button onClick={() => { markRead(n.id); setCaseScope('all'); go(`/case/${c.id}`) }} className="mt-6 flex items-center gap-2 rounded-8 bg-ink px-4 py-2 text-14 text-canvas hover:bg-ink-2">
          Open case <ArrowUpRight className="size-4" />
        </button>
      </div>
    </section>
  )
}
