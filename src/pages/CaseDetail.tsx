import { ArrowLeft, CalendarClock, CalendarDays, ChevronDown, ChevronUp, CircleAlert, Clock3, CreditCard, Globe, Hash, LogIn, MapPin, Monitor, Settings, ShieldCheck, ShieldX, Sparkles, UserRound, Wallet } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { byPriority, cardOf, eur, flaggedAt, fmtMin, isOpen, isUrgent, riskLevel, timeIsShort, timeLeft, type ActivityItem, type Case } from '../data/cases'
import { freshCorrection } from '../lib/ai'
import { go, useStore, type Route } from '../lib/store'
import { Block, DecisionBar, DecisionDrawer, type Action } from '../components/DecisionPanel'
import { CorrectButton, CorrectChat, Tracked, trackedText, useCountTo } from '../components/CorrectAI'
import { AiRating } from '../components/AiRating'
import { AiSparkle } from '../components/AiSparkle'
import { AssigneePicker, Avatar, CardIcon, cx, RiskBars, StatusLabel } from '../components/ui'

const groupOf = (s: Case['status']) =>
  s === 'waiting' || s === 'escalated' ? { key: 'waiting', label: 'Waiting' } : s === 'approved' || s === 'rejected' ? { key: 'closed', label: 'Closed' } : { key: 'open', label: 'Open' }

type Tab = 'overview' | 'transactions' | 'activity' | 'cluster' | 'history'

export function CaseDetail({ route }: { route: Route }) {
  const { cases, claim } = useStore()
  const c = cases.find((x) => x.id === route.path[1])
  const id = c?.id
  useEffect(() => {
    if (id) claim(id)
  }, [id, claim])
  if (!c) return <p className="p-8 text-muted">Case not found.</p>

  const panel = (route.query.get('panel') as Action | null) ?? null
  const group = groupOf(c.status)
  const list = cases.filter((x) => groupOf(x.status).key === group.key || x.id === c.id).sort(byPriority)
  const idx = list.findIndex((x) => x.id === c.id)
  const prev = list[idx - 1]
  const next = list[idx + 1]

  const tabs: [Tab, string, number?][] = [
    ['overview', 'Overview'],
    ['transactions', 'Transactions', c.transactions.length],
    ['activity', 'Customer activity', c.activity.length],
    ...(c.cluster ? [['cluster', `Fraud cluster ${c.cluster.id}`] as [Tab, string]] : []),
    ['history', 'Case log', c.history.length],
  ]
  const asked = route.query.get('tab') as Tab | null
  const tab = tabs.some(([k]) => k === asked) ? asked! : 'overview'

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-20 flex h-14 items-center gap-3 border-b border-line bg-header px-8 backdrop-blur max-lg:top-14 max-lg:h-12 max-lg:px-4">
        <button onClick={() => go(`/queue?view=${group.key}`)} className="flex items-center gap-2 text-muted hover:text-ink">
          <ArrowLeft className="size-4" />
          Cases
        </button>
        <span className="text-faint">/</span>
        <span className="font-medium">{c.id}</span>
        <div className="ml-auto flex items-center gap-1 text-12 text-muted">
          <span className="tnum mr-1">{idx + 1} of {list.length}</span>
          <NavBtn disabled={!prev} onClick={() => prev && go(`/case/${prev.id}`)} label="Previous case"><ChevronUp className="size-4" /></NavBtn>
          <NavBtn disabled={!next} onClick={() => next && go(`/case/${next.id}`)} label="Next case"><ChevronDown className="size-4" /></NavBtn>
        </div>
      </header>

      <div className="grid grid-case items-start px-8 pt-8 pb-20 max-lg:grid-cols-1 max-lg:px-4 max-lg:pt-5 max-lg:pb-40">
        <div className="min-w-0">
        <div className="flex items-center gap-4">
          <Avatar initials={c.user.initials} size="lg" />
          <div className="min-w-0">
            <div className="flex items-center gap-3">
              <h1 className="text-24 font-medium max-lg:text-20">{c.user.name}</h1>
            </div>
            <p className="text-14 text-ink-2">{c.reason}</p>
          </div>
        </div>

        <DecisionBar c={c} />

        <nav className="mt-8 flex gap-6 border-b border-line max-lg:-mx-4 max-lg:mt-6 max-lg:overflow-x-auto max-lg:px-4 max-lg:[scrollbar-width:none]">
          {tabs.map(([k, label, n]) => (
            <button key={k} onClick={() => go(`/case/${c.id}?tab=${k}`)} className={cx('-mb-px flex h-10 items-center gap-2 border-b text-14 max-lg:shrink-0 max-lg:whitespace-nowrap', tab === k ? 'border-ink font-medium text-ink' : 'border-transparent text-muted hover:text-ink')}>
              {label}
              {n !== undefined && <span className="tnum rounded-4 bg-panel px-1 text-12 font-normal text-muted">{n}</span>}
            </button>
          ))}
        </nav>

        <div className="mt-6 space-y-8">
            {tab === 'overview' && <Overview key={['correct', 'corrected'].map((k) => route.query.get(k)).join('|') + c.id} c={c} route={route} />}
            {tab === 'transactions' && <Transactions c={c} />}
            {tab === 'activity' && <Activity items={c.activity} />}
            {tab === 'cluster' && c.cluster && <Cluster c={c} />}
            {tab === 'history' && <History c={c} />}
        </div>
        </div>
        <Details c={c} />
      </div>

      <DecisionDrawer c={c} panel={panel} />
    </div>
  )
}

function NavBtn({ children, onClick, disabled, label }: { children: ReactNode; onClick: () => void; disabled?: boolean; label: string }) {
  return (
    <button onClick={onClick} disabled={disabled} aria-label={label} title={label} className="flex size-8 items-center justify-center rounded-8 border border-line-strong text-ink-2 hover:bg-hover disabled:opacity-40">
      {children}
    </button>
  )
}



function Stats({ c }: { c: Case }) {
  const left = timeLeft(c)
  const risk = useCountTo(c.risk)
  const changes = (c.corrections ?? []).filter((x) => x.newRisk !== x.oldRisk)
  const why = changes.length ? `${changes[0].oldRisk} → ${c.risk} · ${changes[changes.length - 1].why}` : null
  const fresh = freshCorrection(c)
  const scoreMoved = fresh && fresh.newRisk !== fresh.oldRisk
  const tiles: [string, ReactNode, ReactNode?, ReactNode?][] = [
    // Same rule as the table: icons stay neutral grey, only the number turns red.
    ['Risk score', <span className="inline-flex items-center gap-2"><span className="text-muted" title={`${riskLevel(c.risk)} risk`}><RiskBars risk={c.risk} size="lg" /></span><span className={cx(c.risk >= 80 && 'text-risk-high')}>{risk}%</span></span>, undefined, why],
    ['AI confidence', <span className={cx('capitalize', c.confidence === 'low' && 'text-risk-mid')}>{c.confidence}</span>],
    ['At risk', eur(c.amountAtRisk)],
    isOpen(c.status)
      ? ['Time left', <span className="inline-flex items-center gap-1"><Clock3 className="size-5 text-muted" /><span className={cx(timeIsShort(left) && 'text-risk-high')} aria-label={timeIsShort(left) ? 'Less than 2 h left' : undefined}>{fmtMin(left)}</span></span>, `of ${fmtMin(c.slaMin)}`]
      : ['Decided', c.history[c.history.length - 1]?.time ?? '—'],
  ]
  return (
    <div className="grid grid-cols-4 gap-3 max-lg:grid-cols-2 max-lg:gap-2">
      {tiles.map(([label, value, sub, note]) => (
        <div key={label + (label === 'Risk score' && scoreMoved ? `-${fresh.id}` : '')} className={cx('rounded-8 border border-line px-5 py-4 max-lg:px-3 max-lg:py-3', label === 'Risk score' && scoreMoved && 'animate-ai-flash')}>
          <p className="text-12 text-muted">{label}</p>
          <p className="tnum mt-1 text-24 font-medium whitespace-nowrap max-lg:text-20">
            {value}
            {sub && <span className="ml-2 text-14 font-normal text-muted">{sub}</span>}
          </p>
          {note && <p className="mt-1 animate-fade-in text-12 text-ink-2">{note}</p>}
        </div>
      ))}
    </div>
  )
}

// Overview tab, with "Correct the AI": click a summary line or a signal's Correct button, and a small Risk AI chat opens next to it.
// URL states for screenshots: ?correct=s3 (chat open on that signal), ?corrected=s3,s2 (corrections already made).
function Overview({ c, route }: { c: Case; route: Route }) {
  const { correct } = useStore()
  const [chat, setChat] = useState<{ target: string; el: HTMLElement } | null>(null)
  const applied = useRef(false)
  useEffect(() => {
    if (applied.current) return
    applied.current = true
    for (const t of route.query.get('corrected')?.split(',') ?? []) {
      if (!c.corrections?.some((x) => x.target === t)) correct(c.id, t, c.fixes?.find((f) => f.target === t)?.example ?? '', 'case')
    }
    const t = route.query.get('correct')
    const el = t && document.querySelector<HTMLElement>(`[data-correct="${t}"]`)
    if (t && el) setChat({ target: t, el })
  }, [c, correct, route])

  const label = (t: string) => (t.startsWith('summary') ? 'this line of the summary' : c.signals.find((s) => s.id === t)?.title ?? 'this signal')
  const p = { c, open: chat?.target ?? null, onCorrect: (target: string, el: HTMLElement) => setChat({ target, el }), editable: isOpen(c.status) }
  return (
    <>
      <Stats c={c} />
      <AiReasoning {...p} />
      <Signals {...p} />
      {chat && <CorrectChat key={chat.target} c={c} target={chat.target} label={label(chat.target)} anchor={chat.el} onClose={() => setChat(null)} />}
    </>
  )
}

type CorrectProps = { c: Case; open: string | null; onCorrect: (target: string, el: HTMLElement) => void; editable: boolean }

function AiReasoning(props: CorrectProps) {
  const { c, open, onCorrect, editable } = props
  const sentences = c.summary.split(/(?<=\.)\s+/)
  const changes = (c.corrections ?? []).flatMap((x) => (x.summary ? [x.summary] : []))
  const fresh = freshCorrection(c)
  return (
    <Block ai title={<span className="flex items-center gap-1"><AiSparkle />Why the AI flagged this</span>} aside={<span className="flex items-center gap-3">{editable ? 'AI can be wrong. Click a line to correct it.' : 'AI can be wrong. Check the evidence.'}<AiRating c={c} part="summary" /></span>}>
      <p className="max-w-195 text-16 max-lg:text-14">
        {sentences.map((line, i) => (
          <span key={i}>
            <span
              data-correct={`summary:${i}`}
              onClick={editable ? (e) => onCorrect(`summary:${i}`, e.currentTarget) : undefined}
              title={editable ? 'Correct this line' : undefined}
              className={cx('rounded-4', editable && 'cursor-pointer hover:bg-hover', open === `summary:${i}` && 'bg-hover', fresh?.summary && line.includes(fresh.summary.from) && 'animate-ai-flash')}
            >
              {trackedText(line, changes)}
            </span>
            {i < sentences.length - 1 && ' '}
          </span>
        ))}
      </p>
      {c.missing && (
        <div className="mt-4 flex gap-3 rounded-8 bg-white px-4 py-3">
          <CircleAlert className="size-5 shrink-0 text-risk-mid" />
          <div>
            <p className="font-medium">What the AI doesn't know</p>
            <ul className="mt-1 text-ink-2">
              {c.missing.map((m) => <li key={m}>{m}</li>)}
            </ul>
          </div>
        </div>
      )}
    </Block>
  )
}

// The score taken apart: each signal, and how much it adds or takes away.
function Signals(props: CorrectProps) {
  const { c, open, onCorrect, editable } = props
  const fresh = freshCorrection(c)
  const max = Math.max(...c.signals.map((s) => Math.abs(s.points)))
  // The first value a signal had before any correction, to show as crossed out.
  const original = (id: string) => (c.corrections ?? []).find((x) => x.oldSignal?.id === id)?.oldSignal
  const pts = (n: number) => (n > 0 ? `+${n}` : String(n))
  return (
    <section>
      <SectionTitle aside={`${c.signals.length} signals · total ${c.risk}`}>How the score adds up</SectionTitle>
      <ul className="divide-y divide-line border-y border-line">
        {c.signals.map((s) => {
          const was = original(s.id)
          return (
            <li key={s.id} className={cx('group rounded-4 py-3', fresh?.newSignal?.id === s.id && 'animate-ai-flash')}>
              <div className="grid grid-signal items-center gap-8 max-lg:grid-cols-1 max-lg:gap-2">
                <div className="min-w-0">
                  <p className="flex items-center gap-2 text-14">
                    <span>{was && was.title !== s.title ? <Tracked from={was.title} to={s.title} /> : s.title}</span>
                    {editable && (
                      <span data-correct={s.id} className={cx('transition-opacity group-hover:opacity-100', open === s.id ? 'opacity-100' : 'opacity-0')}>
                        <CorrectButton onClick={(e) => onCorrect(s.id, e.currentTarget)} />
                      </span>
                    )}
                  </p>
                  <p className="text-muted">{s.meaning}</p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="h-1 flex-1 rounded-full bg-hover">
                    <span className={cx('block h-full rounded-full transition-all duration-700', s.direction === 'risk' ? 'bg-risk-high' : 'bg-safe')} style={{ width: `${(Math.abs(s.points) / max) * 100}%` }} />
                  </span>
                  <span className={cx('tnum flex w-16 justify-end gap-1 text-14 font-medium', s.direction === 'risk' ? 'text-risk-high' : 'text-safe')}>
                    {was && was.points !== s.points && <del className="font-normal text-faint">{pts(was.points)}</del>}
                    {pts(s.points)}
                  </span>
                </div>
              </div>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

function SectionTitle({ children, aside }: { children: ReactNode; aside?: ReactNode }) {
  return (
    <div className="mb-3 flex items-baseline gap-2">
      <h2 className="text-16 font-medium">{children}</h2>
      {aside && <span className="ml-auto text-12 text-muted">{aside}</span>}
    </div>
  )
}

// Same badge style for every status; only the background changes.
const txnTone: Record<string, string> = { Completed: 'bg-safe-bg', Pending: 'bg-risk-mid-bg', Declined: 'bg-risk-high-bg' }

const isCard = (category: string) => !['Bank transfer', 'Deposit', 'Login'].includes(category)

function Transactions({ c }: { c: Case }) {
  const card = cardOf(c)
  return (
    <div className="max-lg:-mx-4 max-lg:overflow-x-auto max-lg:px-4">
    <table className="w-full table-fixed max-lg:min-w-220">
      <colgroup>
        <col className="w-36" />
        <col />
        <col className="w-24" />
        <col className="w-32" />
        <col className="w-44" />
        <col className="w-24" />
      </colgroup>
      <thead>
        <tr className="h-10 bg-panel text-left text-12 text-muted">
          <th className="rounded-l-8 pl-4 font-normal">Time</th>
          <th className="font-normal">Merchant or payee</th>
          <th className="pr-4 text-right font-normal">Amount</th>
          <th className="font-normal">Payment method</th>
          <th className="font-normal">Where</th>
          <th className="rounded-r-8 font-normal">Status</th>
        </tr>
      </thead>
      <tbody>
        {c.transactions.map((t) => (
          <tr key={t.id} className="h-12 border-b border-line">
            <td className="pl-4 whitespace-nowrap text-ink-2">
              <span className="flex items-center gap-2">
                <span className={cx('size-2 shrink-0 rounded-full', t.flagged ? 'bg-risk-high' : 'bg-transparent')} title={t.flagged ? 'Flagged' : undefined} />
                {t.time}
              </span>
            </td>
            <td className="truncate">
              {t.merchant}
              <span className="block text-12 text-muted">{t.category}</span>
            </td>
            <td className="tnum pr-4 text-right font-medium">{t.amount ? eur(t.amount) : '—'}</td>
            <td>
              {isCard(t.category) ? (
                <span className="tnum">Visa •••• {card.last4}</span>
              ) : (
                <span className="text-ink-2">{t.category === 'Login' ? '—' : 'Bank transfer'}</span>
              )}
            </td>
            <td className="truncate text-ink-2">
              {t.location}
              <span className="tnum block truncate text-12 text-muted">{t.ip !== '—' ? `${t.ip} · ` : ''}{t.device}</span>
            </td>
            <td>
              <span className={cx('inline-flex h-6 items-center rounded-4 px-2 text-12 text-ink', txnTone[t.status])}>{t.status === 'Pending' ? 'On hold' : t.status}</span>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
    </div>
  )
}

const kindIcon: Record<ActivityItem['kind'], ReactNode> = {
  login: <LogIn className="size-4" />,
  payment: <CreditCard className="size-4" />,
  ip: <Globe className="size-4" />,
  device: <Monitor className="size-4" />,
  account: <UserRound className="size-4" />,
  ai: <Sparkles className="size-4" />,
}

function Timeline({ items }: { items: { key: string; icon: ReactNode; flagged?: boolean; text: ReactNode; time: string }[] }) {
  return (
    <ol>
      {items.map((a, i) => (
        <li key={a.key} className="relative flex items-center gap-4 py-3">
          {i < items.length - 1 && <span className="absolute top-11 -bottom-3 left-4 w-px bg-line" />}
          <span className={cx('z-1 flex size-8 shrink-0 items-center justify-center rounded-full', a.flagged ? 'bg-risk-high-bg text-risk-high' : 'bg-panel text-muted')}>{a.icon}</span>
          <p className="flex-1 text-14">{a.text}</p>
          <span className="text-12 whitespace-nowrap text-muted">{a.time}</span>
        </li>
      ))}
    </ol>
  )
}

function Activity({ items }: { items: ActivityItem[] }) {
  return (
    <Timeline
      items={items.map((a, i) => ({
        key: String(i),
        icon: kindIcon[a.kind],
        flagged: a.flagged,
        text: <>{a.text}{a.meta && <span className="text-muted"> · {a.meta}</span>}</>,
        time: a.time,
      }))}
    />
  )
}

// Audit log: who did what, and when.
function History({ c }: { c: Case }) {
  const iconFor = (who: string) =>
    who.startsWith('AI') ? <Sparkles className="size-4" /> : who === 'System' ? <Settings className="size-4" /> : <span className="text-12 font-medium text-ink-2">{who.split(' ').map((w) => w[0]).join('').slice(0, 2)}</span>
  return (
    <Timeline
      items={[...c.history].reverse().map((h, i) => ({
        key: String(i),
        icon: iconFor(h.who),
        text: <><span className="font-medium">{h.who}</span> <span className="text-ink-2">{h.text[0].toLowerCase() + h.text.slice(1)}</span></>,
        time: h.time,
      }))}
    />
  )
}

function Cluster({ c }: { c: Case }) {
  const k = c.cluster!
  const pct = Math.round((k.confirmed / k.accounts) * 100)
  return (
    <section>
      <SectionTitle aside={`First seen ${k.firstSeen}`}>Fraud cluster {k.id}</SectionTitle>
      <div className="grid grid-cluster gap-10 border-t border-line pt-5 max-lg:grid-cols-1 max-lg:gap-6">
        <div>
          <p className="tnum text-32 font-medium text-risk-high">{pct}%</p>
          <p className="mt-2 text-ink-2">{k.confirmed} of {k.accounts} accounts in this cluster were confirmed as fraud.</p>
          <p className="mt-3 text-12 text-muted">{k.name}</p>
        </div>
        <div>
          <p className="mb-2 text-muted">This account shares {k.shared.length} of {k.shared.length + k.notShared.length} traits</p>
          <ul className="space-y-2">
            {k.shared.map((t) => (
              <li key={t} className="flex items-center gap-3"><span className="size-2 rounded-full bg-risk-high" />{t}</li>
            ))}
            {k.notShared.map((t) => (
              <li key={t} className="flex items-center gap-3 text-muted"><span className="size-2 rounded-full border border-faint" />{t} <span className="text-12">(not shared)</span></li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  )
}

// Facts that stay the same on every tab: one property per line, icon + value (like Linear).
function Details({ c }: { c: Case }) {
  const { assign } = useStore()
  const u = c.user
  const card = cardOf(c)
  const who = c.assignee
  const i = 'size-4 text-muted'
  const sections: [string, [string, ReactNode, ReactNode][]][] = [
    [
      'Case',
      [
        ['Status', null, <StatusLabel status={c.status} />],
        ...(isOpen(c.status) ? [['Priority', null, <span className="flex items-center gap-2"><span className={cx('size-2 rounded-full', isUrgent(c) ? 'bg-risk-high' : 'border border-faint')} />{isUrgent(c) ? 'Urgent' : 'Normal'}</span>] as [string, ReactNode, ReactNode]] : []),
        ['Assigned to', null, <AssigneePicker who={who} disabled={!isOpen(c.status)} onChange={(w) => assign(c.id, w)} />],
        ['Flagged', <CalendarClock className={i} />, `Flagged ${flaggedAt(c)}`],
        ['Case ID', <Hash className={i} />, <span className="tnum">{c.id}</span>],
      ],
    ],
    [
      'Customer',
      [
        ['Name', <UserRound className={i} />, u.name],
        ['Customer ID', <Hash className={i} />, <span className="tnum">{u.id}</span>],
        ['Country', <MapPin className={i} />, `${u.country}${u.city !== '—' ? `, ${u.city}` : ''}`],
        ['Account opened', <CalendarDays className={i} />, `Opened ${u.opened !== '—' ? u.opened : `${u.accountAge} ago`}`],
        ['Identity', /not/i.test(u.kyc) ? <ShieldX className="size-4 text-risk-high" /> : <ShieldCheck className="size-4 text-safe" />, u.kyc],
      ],
    ],
    [
      'Payments',
      [
        ['Card', <CardIcon />, <span className="tnum">•••• {card.last4} <span className="text-muted">· Expires {card.expires}</span></span>],
        ['Usual spending', <Wallet className={i} />, `Spends about ${u.usualSpend}`],
      ],
    ],
  ]
  return (
    <aside className="self-stretch border-l border-line pl-8 max-lg:mt-10 max-lg:border-t max-lg:border-l-0 max-lg:pt-6 max-lg:pl-0">
      <div className="sticky top-20 space-y-6 max-lg:static">
        {sections.map(([title, rows]) => (
          <section key={title}>
            <h2 className="mb-2 text-14 text-muted">{title}</h2>
            <ul>
              {rows.map(([label, icon, value]) => (
                <li key={label} title={label} className="flex h-8 items-center gap-3">
                  {icon ? (
                    <>
                      <span className="flex w-6 shrink-0 justify-center">{icon}</span>
                      <span className="truncate">{value}</span>
                    </>
                  ) : (
                    <span className="pl-1">{value}</span>
                  )}
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </aside>
  )
}
