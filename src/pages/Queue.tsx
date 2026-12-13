import { ArrowDownWideNarrow, Check, ChevronDown, CircleCheck, CircleDashed, Clock3, Hourglass, Layers, ListFilter, Plus, Search, X } from 'lucide-react'
import { useMemo, useState, type ReactNode } from 'react'
import { byPriority, eur, fmtMin, isOpen, isUrgent, ME, riskLevel, statusLabel, TEAM, timeIsShort, timeLeft, type Case } from '../data/cases'
import { go, setCaseScope, useStore, type Route } from '../lib/store'
import { AssigneePicker, Avatar, cx, initialsOf, RiskBadge, StatusLabel, Tooltip } from '../components/ui'

const views: Record<string, { title: string; icon: ReactNode; filter: (c: Case) => boolean; empty: string }> = {
  open: { title: 'Open', icon: <CircleDashed className="size-4 text-ink-2" />, filter: (c) => isOpen(c.status), empty: 'No open cases. New cases from the AI will show up here.' },
  waiting: { title: 'Waiting', icon: <Hourglass className="size-4 text-ink-2" />, filter: (c) => c.status === 'waiting' || c.status === 'escalated', empty: 'Nothing is waiting for the customer or a specialist.' },
  closed: { title: 'Closed', icon: <CircleCheck className="size-4 text-ink-2" />, filter: (c) => c.status === 'approved' || c.status === 'rejected', empty: 'No closed cases yet.' },
  all: { title: 'All', icon: <Layers className="size-4 text-ink-2" />, filter: () => true, empty: 'No cases yet.' },
}

const levels = ['High', 'Medium', 'Low'] as const

const statusOf = (c: Case) => statusLabel[c.status]
const statusOrder = ['Pending', 'In review', 'Waiting for data', 'Escalated', 'Marked safe', 'Fraud confirmed']

export function Queue({ route }: { route: Route }) {
  const { cases } = useStore()
  const viewKey = route.query.get('view') ?? 'open'
  const view = views[viewKey] ?? views.open
  const forced = route.query.get('state') // empty | loading, for capturing states

  const [q, setQ] = useState('')
  // ?mine=1 = the "Assigned to me" page: the same table, already limited to my cases.
  const mine = route.query.get('mine') === '1'
  const [picked, setPicked] = useState<Picked>(noFilters)

  // In "All", open work comes first, then waiting, escalated and closed.
  const rank: Record<Case['status'], number> = { pending: 0, in_review: 0, waiting: 1, escalated: 2, approved: 3, rejected: 3 }
  const inView = useMemo(() => cases.filter((c) => view.filter(c) && (!mine || c.assignee === ME.name)).sort((a, b) => rank[a.status] - rank[b.status] || byPriority(a, b)), [cases, view, mine])
  const groups: FilterGroup[] = useMemo(
    () => [
      { key: 'status', label: 'Status', options: statusOrder.filter((st) => inView.some((c) => statusOf(c) === st)), value: statusOf },
      { key: 'priority', label: 'Priority', options: ['Urgent', 'Normal'], value: (c) => (isUrgent(c) ? 'Urgent' : 'Normal') },
      { key: 'risk', label: 'Risk level', options: [...levels], value: (c) => riskLevel(c.risk) },
      { key: 'reason', label: 'Reason', options: [...new Set(inView.map((c) => c.reason))].sort(), value: (c) => c.reason },
      ...(mine ? [] : [{ key: 'assignee', label: 'Assigned to', options: ['Unassigned', ...TEAM], value: (c: Case) => c.assignee ?? 'Unassigned' } as FilterGroup]),
      { key: 'confidence', label: 'AI confidence', options: ['High', 'Medium', 'Low'], value: (c) => c.confidence[0].toUpperCase() + c.confidence.slice(1) },
    ],
    [inView, mine],
  )
  const rows = forced === 'empty' ? [] : inView.filter(
    (c) =>
      groups.every((g) => !picked[g.key].length || picked[g.key].includes(g.value(c))) &&
      (!q || `${c.id} ${c.user.name} ${c.reason}`.toLowerCase().includes(q.toLowerCase())),
  )
  const active = groups.flatMap((g) => picked[g.key].map((v) => ({ g, v })))
  const filtered = active.length > 0 || q

  const open = (c: Case) => {
    setCaseScope(mine ? 'mine' : 'all')
    go(`/case/${c.id}`)
  }

  return (
    <div className="max-w-300 px-8 pt-7 pb-16 max-lg:max-w-none max-lg:px-4 max-lg:pt-5">
      <div className="flex items-end justify-between">
        <h1 className="text-24 font-medium">{mine ? 'Assigned to me' : 'Cases'}</h1>
        <span className="flex items-center gap-2 text-12 text-muted max-lg:hidden" title="Urgent first, then risk score, then time left to the target">
          <ArrowDownWideNarrow className="size-4" />
          Sorted by priority
        </span>
      </div>

      {/* Status cards: one table, filtered by status. */}
      <div className="mt-5 grid grid-cols-4 gap-3 max-lg:mt-4 max-lg:grid-cols-2 max-lg:gap-2">
        {Object.entries(views).map(([k, v]) => (
          <button key={k} onClick={() => go(`/queue?view=${k}${mine ? '&mine=1' : ''}`)} className={cx('flex h-12 items-center gap-3 rounded-8 border px-2 text-left transition-colors max-lg:h-10 max-lg:gap-2 max-lg:px-2', k === viewKey ? 'border-ink' : 'border-line-strong hover:border-faint')}>
            <span className="flex size-8 items-center justify-center rounded-4 bg-panel max-lg:size-7 max-lg:[&>svg]:size-3.5">{v.icon}</span>
            <span className="text-14 text-ink-2 max-lg:text-14">{v.title}</span>
            <span className="tnum text-14 font-medium max-lg:text-14">{cases.filter((c) => v.filter(c) && (!mine || c.assignee === ME.name)).length}</span>
          </button>
        ))}
      </div>

      <div className="mt-4 grid grid-cols-4 gap-3 max-lg:mt-3 max-lg:grid-cols-1 max-lg:gap-2">
        <FiltersMenu groups={groups} picked={picked} onChange={setPicked} />
        <label className="col-span-3 flex h-9 max-lg:col-span-1 items-center gap-2 rounded-8 border border-line-strong bg-white px-3 focus-within:border-ink">
          <Search className="size-4 text-muted" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search case or customer" className="w-full bg-transparent text-14 outline-none placeholder:text-faint" />
          {q && <X className="size-4 cursor-pointer text-muted" onClick={() => setQ('')} />}
        </label>
      </div>

      {active.length > 0 && (
        <div className="mt-3 flex flex-wrap items-center gap-2 max-lg:gap-1">
          {active.map(({ g, v }) => (
            <span key={g.key + v} className="flex h-7 items-center gap-1 rounded-8 bg-panel pr-1 pl-3 text-12 max-lg:h-6 max-lg:gap-0 max-lg:pl-2">
              <span className="text-muted">{g.label}:</span> {v}
              <button onClick={() => setPicked({ ...picked, [g.key]: picked[g.key].filter((x) => x !== v) })} className="flex size-5 max-lg:size-4 items-center justify-center rounded-4 text-muted hover:bg-hover hover:text-ink" aria-label={`Remove ${v}`}><X className="size-3" /></button>
            </span>
          ))}
          {active.length > 1 && <button onClick={() => setPicked(noFilters)} className="ml-1 text-12 text-muted hover:text-ink">Clear all</button>}
        </div>
      )}

      <div className="mt-4 grid h-10 grid-queue items-center rounded-8 bg-panel px-4 text-12 text-muted max-lg:hidden">
        <span />
        <span>Case</span>
        <span>Customer</span>
        <span>Status</span>
        <span>Risk score</span>
        <span>Reason</span>
        <span className="pr-6 text-right">At risk</span>
        <span className="pl-4" title="Turns red when less than 2 h are left">Time left</span>
        <span>Assigned to</span>
      </div>

      {forced === 'loading' ? (
        <Loading />
      ) : rows.length === 0 ? (
        <Empty text={filtered ? 'No cases match these filters.' : mine && viewKey === 'open' ? 'No more cases are assigned to you.' : view.empty} caughtUp={!filtered && viewKey === 'open'} />
      ) : (
        <div className="max-lg:mt-3 max-lg:border-t max-lg:border-line">{rows.map((c) => <Row key={c.id} c={c} onOpen={open} />)}</div>
      )}
    </div>
  )
}

// Priority as a red dot at the start of urgent cases only (no group rows, nothing for normal).
function PriorityDot({ c }: { c: Case }) {
  if (!isUrgent(c)) return <span />
  return (
    <Tooltip label="Urgent" side="right">
      {/* 16px hover area around the 8px dot, so the tooltip is easy to reach but sits close */}
      <span aria-label="Urgent" className="flex size-4 items-center justify-center">
        <span className="size-2 rounded-full bg-risk-high" />
      </span>
    </Tooltip>
  )
}

function TimeLeft({ c }: { c: Case }) {
  if (!isOpen(c.status)) return <span className="text-muted">—</span>
  const left = timeLeft(c)
  const tone = timeIsShort(left) ? 'text-risk-high' : 'text-muted'
  return (
    <span className={cx('tnum inline-flex items-center gap-1', tone)}>
      {/* clock is always light grey; only the number turns red under 2 hours */}
      <Clock3 strokeWidth={2.5} className="size-3 shrink-0 text-faint" />
      {left < 0 ? `${fmtMin(left)} over` : fmtMin(left)}
    </span>
  )
}

function Row({ c, onOpen }: { c: Case; onOpen: (c: Case) => void }) {
  const { assign } = useStore()
  return (
    <>
    <div role="button" tabIndex={0} onClick={() => onOpen(c)} onKeyDown={(e) => e.key === 'Enter' && onOpen(c)} className="grid h-12 w-full cursor-pointer grid-queue items-center border-b border-line px-4 text-left text-14 transition-colors hover:bg-row-hover max-lg:hidden">
      <PriorityDot c={c} />
      <span className="tnum text-muted">{c.id}</span>
      <span className="truncate">{c.user.name}</span>
      <span className="flex items-center"><StatusLabel status={c.status} /></span>
      <span className="flex items-center"><RiskBadge risk={c.risk} /></span>
      <span className="truncate text-ink-2">{c.reason}</span>
      <span className="tnum pr-6 text-right">{eur(c.amountAtRisk)}</span>
      <span className="pl-4"><TimeLeft c={c} /></span>
      <AssigneePicker who={c.assignee} disabled={!isOpen(c.status)} onChange={(who) => assign(c.id, who)} />
    </div>
    {/* Phones: the same row as a compact two-line card. */}
    <div role="button" tabIndex={0} onClick={() => onOpen(c)} onKeyDown={(e) => e.key === 'Enter' && onOpen(c)} className="cursor-pointer border-b border-line py-3 text-left text-14 active:bg-subtle lg:hidden">
      <div className="flex h-6 items-center gap-2">
        {isUrgent(c) && <span aria-label="Urgent" className="size-2 shrink-0 rounded-full bg-risk-high" />}
        <span className="tnum text-muted">{c.id}</span>
        <span className="min-w-0 truncate font-medium">{c.user.name}</span>
        <StatusLabel small status={c.status} />
        <span className="tnum ml-auto">{eur(c.amountAtRisk)}</span>
        <span className="ml-1 flex shrink-0 items-center"><AssigneePicker short who={c.assignee} disabled={!isOpen(c.status)} onChange={(who) => assign(c.id, who)} /></span>
      </div>
      <div className="flex h-6 items-center gap-3">
        <span className="shrink-0"><RiskBadge short risk={c.risk} /></span>
        <span className="min-w-0 flex-1 truncate text-ink-2">{c.reason}</span>
        <span className="shrink-0"><TimeLeft c={c} /></span>
      </div>
    </div>
    </>
  )
}

type FilterKey = 'status' | 'priority' | 'risk' | 'reason' | 'assignee' | 'confidence'
type Picked = Record<FilterKey, string[]>
type FilterGroup = { key: FilterKey; label: string; options: string[]; value: (c: Case) => string }
const noFilters: Picked = { status: [], priority: [], risk: [], reason: [], assignee: [], confidence: [] }

// One "Filters" button; each filter is a section with checkboxes (several values allowed).
function FiltersMenu({ groups, picked, onChange }: { groups: FilterGroup[]; picked: Picked; onChange: (p: Picked) => void }) {
  const [open, setOpen] = useState(false)
  const [section, setSection] = useState<FilterKey | null>(null)
  // Every time the panel opens or closes, all sections start closed.
  const toggleMenu = (next: boolean) => {
    setOpen(next)
    setSection(null)
  }
  const toggle = (k: FilterKey, v: string) => onChange({ ...picked, [k]: picked[k].includes(v) ? picked[k].filter((x) => x !== v) : [...picked[k], v] })
  return (
    <div className="relative">
      <button onClick={() => toggleMenu(!open)} className={cx('relative z-20 flex h-9 w-full items-center gap-2 rounded-8 border bg-white px-3 text-left text-14', open ? 'border-faint' : 'border-line-strong hover:border-faint')}>
        <ListFilter className="size-4 text-muted" />
        <span className="flex-1">Filters</span>
        <Plus className={cx('size-4 text-muted transition-transform', open && 'rotate-45')} />
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-10" onClick={() => toggleMenu(false)} />
          <div className="absolute top-10 left-0 z-20 w-full overflow-hidden rounded-8 border border-line bg-white shadow-md animate-fade-in">
            {groups.map((g) => {
              const isOpen = section === g.key
              const n = picked[g.key].length
              return (
                <div key={g.key} className="border-b border-line last:border-0">
                  <button onClick={() => setSection(isOpen ? null : g.key)} className="flex h-10 w-full items-center gap-2 px-3 text-left text-14 hover:bg-subtle">
                    <span className="font-medium">{g.label}</span>
                    {n > 0 && <span className="text-muted">{n} selected</span>}
                    <ChevronDown className={cx('ml-auto size-4 text-muted transition-transform', isOpen && 'rotate-180')} />
                  </button>
                  {isOpen && (
                    // Long lists (like Reason) show about 5 options, then scroll.
                    <div className="scroll-thin max-h-44 overflow-y-auto px-2 pb-2">
                      {g.options.map((o) => {
                        const on = picked[g.key].includes(o)
                        return (
                          <button key={o} onClick={() => toggle(g.key, o)} className="flex h-8 w-full items-center gap-2 rounded-8 px-2 text-left text-14 hover:bg-hover">
                            <span className={cx('flex size-4 shrink-0 items-center justify-center rounded-4 border max-lg:size-4.5', on ? 'border-ink bg-ink text-white' : 'border-line-strong bg-white')}>
                              {on && <Check className="size-3" strokeWidth={3} />}
                            </span>
                            {g.key === 'assignee' && (o === 'Unassigned' ? <span className="size-5 shrink-0 rounded-full border border-dashed border-faint" /> : <Avatar size="xs" initials={initialsOf(o)} name={o} />)}
                            <span className="flex-1 truncate">{o}</span>
                          </button>
                        )
                      })}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </>
      )}
    </div>
  )
}

function Empty({ text, caughtUp }: { text: string; caughtUp?: boolean }) {
  return (
    // Close under the table header; the check sits next to the title, not above it.
    <div className="flex flex-col items-center gap-1 pt-12 pb-16 text-center">
      <p className="flex items-center gap-2 text-14 font-medium">
        <span className="flex size-5 items-center justify-center rounded-full bg-subtle"><Check className="size-3 text-muted" strokeWidth={2.5} /></span>
        {caughtUp ? 'All caught up' : 'Nothing here'}
      </p>
      <p className="max-w-80 text-muted">{text}</p>
    </div>
  )
}

function Loading() {
  return (
    <>
      {Array.from({ length: 8 }).map((_, i) => (
        <div key={i} className="flex h-12 items-center gap-6 border-b border-line px-4">
          {['w-10', 'w-40', 'w-18', 'w-30', 'w-28', 'w-15', 'w-12', 'w-22'].map((w) => (
            <span key={w} className={cx('h-3 animate-pulse rounded-4 bg-hover', w)} />
          ))}
        </div>
      ))}
    </>
  )
}
