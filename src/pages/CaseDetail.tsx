import { ArrowLeft, ArrowLeftRight, CalendarClock, Camera, CircleCheck, FileText, IdCard, TriangleAlert, CalendarDays, ChevronLeft, ChevronRight, Clock3, CreditCard, Globe, Hash, LogIn, MapPin, Monitor, Network, Package, Settings, ShieldCheck, ShieldX, Smartphone, Sparkles, UserRound, Wallet } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { byPriority, cardOf, eur, flaggedAt, fmtMin, isOpen, isUrgent, ME, riskLevel, timeIsShort, timeLeft, type ActivityItem, type Case, type Signal } from '../data/cases'
import { freshCorrection } from '../lib/ai'
import { getCaseScope, go, NOT_IN_PROTOTYPE, useStore, type Route } from '../lib/store'
import { Block, DecisionBar, DecisionDrawer, type Action } from '../components/DecisionPanel'
import { CorrectButton, CorrectChat, Tracked, trackedText, useCountTo } from '../components/CorrectAI'
import { AiRating } from '../components/AiRating'
import { AiSparkle } from '../components/AiSparkle'
import { AssigneePicker, Avatar, CardIcon, cx, RiskBars, StatusLabel, Tooltip } from '../components/ui'

const groupOf = (s: Case['status']) =>
  s === 'waiting' || s === 'escalated' ? { key: 'waiting', label: 'Waiting' } : s === 'approved' || s === 'rejected' ? { key: 'closed', label: 'Closed' } : { key: 'open', label: 'Open' }

type Tab = 'overview' | 'transactions' | 'activity' | 'documents' | 'cluster' | 'history'

export function CaseDetail({ route }: { route: Route }) {
  // Opening a case doesn't assign it. Only picking a person in the assignee menu does.
  const { cases, assign } = useStore()
  const c = cases.find((x) => x.id === route.path[1])
  if (!c) return <p className="p-8 text-muted">Case not found.</p>

  const panel = (route.query.get('panel') as Action | null) ?? null
  const group = groupOf(c.status)
  // Previous / next go through the same list the case was opened from (all cases, or only mine), most urgent first.
  const mine = getCaseScope() === 'mine'
  const list = cases.filter((x) => x.id === c.id || (groupOf(x.status).key === group.key && (!mine || x.assignee === ME.name))).sort(byPriority)
  const idx = list.findIndex((x) => x.id === c.id)
  const prev = list[idx - 1]
  const next = list[idx + 1]

  const tabs: [Tab, string, number?][] = [
    ['overview', 'Overview'],
    ['transactions', 'Transactions', c.transactions.length],
    ['activity', 'Customer activity', c.activity.length],
    ['documents', 'Documents', c.documents?.length ?? 0],
    ...(c.cluster ? [['cluster', `Fraud cluster ${c.cluster.id}`] as [Tab, string]] : []),
    ['history', 'Case log', c.history.length],
  ]
  const asked = route.query.get('tab') as Tab | null
  const tab = tabs.some(([k]) => k === asked) ? asked! : 'overview'

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-20 flex h-14 items-center gap-3 border-b border-line bg-header px-8 backdrop-blur max-lg:top-14 max-lg:h-10 max-lg:gap-2 max-lg:px-4 max-lg:text-13">
        <button onClick={() => go(`/queue?view=${group.key}${mine ? '&mine=1' : ''}`)} className="flex items-center gap-2 text-muted hover:text-ink">
          <ArrowLeft className="size-4" />
          {mine ? 'Assigned to me' : 'Cases'}
        </button>
        <span className="text-faint">/</span>
        <span className="font-medium">{c.id}</span>
        <div className="ml-auto flex items-center gap-1 text-12 text-muted">
          <span className="tnum mr-1">{idx + 1} of {list.length}</span>
          <NavBtn disabled={!prev} onClick={() => prev && go(`/case/${prev.id}`)} label="Previous case"><ChevronLeft className="size-4" /></NavBtn>
          <NavBtn disabled={!next} onClick={() => next && go(`/case/${next.id}`)} label="Next case"><ChevronRight className="size-4" /></NavBtn>
        </div>
      </header>

      <div className="grid grid-case items-start px-8 pt-8 pb-20 max-lg:grid-cols-1 max-lg:px-4 max-lg:pt-3 max-lg:pb-16">
        <div className="min-w-0">
        {/* Phones: status, priority and assignee on top of the case, like a page header. */}
        <div className="mb-2 flex items-center gap-3 text-12 lg:hidden">
          <StatusLabel small status={c.status} />
          {isOpen(c.status) && isUrgent(c) && <span className="flex items-center gap-2"><span className="size-2 rounded-full bg-risk-high" />Urgent</span>}
          {/* The assignee on the right; tap to reassign. */}
          <span className="ml-auto flex items-center"><AssigneePicker short who={c.assignee} disabled={!isOpen(c.status)} onChange={(w) => assign(c.id, w)} /></span>
        </div>
        <div className="flex items-center gap-4 max-lg:gap-3 max-lg:[&>span]:size-10 max-lg:[&>span]:text-14">
          <Avatar initials={c.user.initials} size="lg" />
          <div className="min-w-0">
            <div className="flex items-center gap-3">
              <h1 className="text-24 font-medium max-lg:text-16">{c.user.name}</h1>
            </div>
            <p className="text-14 text-ink-2">{c.reason}</p>
          </div>
          {/* Phones: priority and assignee move up here from the details at the bottom. */}
        </div>

        <DecisionBar c={c} />

        {/* Phones: the tabs scroll sideways only. The line sits on the wrapper, so the scroll box has no extra pixel to wobble up and down. */}
        <div className="mt-8 border-b border-line max-lg:-mx-4 max-lg:mt-4">
        <nav className="flex gap-6 max-lg:-mb-px max-lg:touch-pan-x max-lg:overflow-x-auto max-lg:overflow-y-hidden max-lg:overscroll-x-contain max-lg:px-4 max-lg:[scrollbar-width:none]">
          {tabs.map(([k, label, n]) => (
            <button key={k} onClick={() => go(`/case/${c.id}?tab=${k}`)} className={cx('-mb-px flex h-10 items-center gap-2 border-b text-14 max-lg:mb-0 max-lg:shrink-0 max-lg:whitespace-nowrap', tab === k ? 'border-ink font-medium text-ink' : 'border-transparent text-muted hover:text-ink')}>
              {label}
              {n !== undefined && <span className="tnum rounded-4 bg-panel px-1 text-12 font-normal text-muted">{n}</span>}
            </button>
          ))}
        </nav>
        </div>

        <div className="mt-6 space-y-8 max-lg:mt-4 max-lg:space-y-6">
            {tab === 'overview' && <Overview key={['correct', 'corrected'].map((k) => route.query.get(k)).join('|') + c.id} c={c} route={route} />}
            {tab === 'transactions' && <Transactions c={c} />}
            {tab === 'activity' && <Activity items={c.activity} />}
            {tab === 'documents' && <Documents c={c} />}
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
    <button onClick={onClick} disabled={disabled} aria-label={label} title={label} className="flex size-8 items-center justify-center rounded-8 border border-line-strong text-ink-2 hover:bg-hover disabled:opacity-40 max-lg:size-7">
      {children}
    </button>
  )
}



// High confidence is good news (unlike a high risk score), so it gets a green check; low gets a warning, medium a half-filled circle (half sure).
const confidenceIcon: Record<Case['confidence'], ReactNode> = {
  high: <CircleCheck className="size-5 text-safe" />,
  medium: (
    <svg viewBox="0 0 20 20" className="size-5 text-muted" aria-hidden="true">
      <circle cx="10" cy="10" r="7.5" fill="none" stroke="currentColor" strokeWidth="1.7" />
      <path d="M10 2.5a7.5 7.5 0 0 0 0 15Z" fill="currentColor" />
    </svg>
  ),
  low: <TriangleAlert className="size-5 text-risk-mid" />,
}
const confidenceHint: Record<Case['confidence'], string> = { high: 'The AI is sure about this case', medium: 'The AI is fairly sure', low: 'The AI is unsure. Check closely' }

function Stats({ c }: { c: Case }) {
  const left = timeLeft(c)
  const risk = useCountTo(c.risk)
  const tiles: [string, ReactNode, ReactNode?][] = [
    // Same rule as the table: icons stay neutral grey, only the number turns red.
    ['Risk score', <span className="inline-flex items-center gap-2"><span className="text-muted" title={`${riskLevel(c.risk)} risk`}><RiskBars risk={c.risk} size="lg" /></span><span className={cx(c.risk >= 80 && 'text-risk-high')}>{risk}%</span></span>],
    // Text always black; the icon shows whether this level is good news, hover explains it.
    ['AI confidence', <span className="inline-flex items-center gap-2" title={confidenceHint[c.confidence]}>{confidenceIcon[c.confidence]}<span className="capitalize">{c.confidence}</span></span>],
    ['At risk', eur(c.amountAtRisk)],
    isOpen(c.status)
      ? ['Time left', <span className="inline-flex items-center gap-1"><Clock3 className="size-5 text-muted" /><span className={cx(timeIsShort(left) && 'text-risk-high')} aria-label={timeIsShort(left) ? 'Less than 2 h left' : undefined}>{fmtMin(left)}</span></span>, `of ${fmtMin(c.slaMin)}`]
      : ['Decided', c.history[c.history.length - 1]?.time ?? '—'],
  ]
  return (
    <div className="grid grid-cols-4 gap-3 max-lg:grid-cols-2 max-lg:gap-2">
      {tiles.map(([label, value, sub]) => (
        <div key={label} className="rounded-8 border border-line px-5 py-4 max-lg:px-3 max-lg:py-2">
          <p className="text-12 text-muted">{label}</p>
          <p className="tnum mt-1 text-20 font-medium whitespace-nowrap max-lg:mt-0 max-lg:text-16 [&_svg]:size-4">
            {value}
            {sub && <span className="ml-2 text-14 font-normal text-muted max-lg:ml-1 max-lg:text-12">{sub}</span>}
          </p>
        </div>
      ))}
    </div>
  )
}

// Overview tab, with "Correct the AI": click a summary line or a signal's Correct button, and a small Risk AI chat opens next to it.
// URL states for screenshots: ?correct=s3 (chat open on that signal), ?corrected=s3,s2 (corrections already made).
function Overview({ c, route }: { c: Case; route: Route }) {
  const { correct, settings } = useStore()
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
      {settings.summary && <AiReasoning {...p} />}
      <Signals {...p} />
      {chat && <CorrectChat key={chat.target} c={c} target={chat.target} label={label(chat.target)} anchor={chat.el} onClose={() => setChat(null)} />}
    </>
  )
}

type CorrectProps = { c: Case; open: string | null; onCorrect: (target: string, el: HTMLElement) => void; editable: boolean }

function AiReasoning(props: CorrectProps) {
  const { c, open, onCorrect, editable } = props
  const sentences = c.summary.split(/(?<=\.)\s+/)
  // Only the correction just made animates; older ones show the corrected text only.
  const fresh = freshCorrection(c)
  const changes = (c.corrections ?? []).flatMap((x) => (x.summary ? [{ ...x.summary, animate: x === fresh }] : []))
  return (
    <Block ai title={<span className="flex items-center gap-1"><AiSparkle />Why the AI flagged this<span className="ml-auto lg:hidden"><AiRating c={c} part="summary" /></span></span>} aside={<span className="flex items-center gap-3">{/* The reminder always shows; the correct hint is added while the case is open. */}
      <span>
        AI can be wrong. Check the evidence.
        {editable && <><span className="max-lg:hidden"> · Click to correct</span><span className="lg:hidden"> Tap a line to correct it.</span></>}
      </span><span className="max-lg:hidden"><AiRating c={c} part="summary" /></span></span>}>
      <p className="text-16 max-lg:text-14">
        {sentences.map((line, i) => (
          <span key={i}>
            <span
              data-correct={`summary:${i}`}
              onClick={editable ? (e) => onCorrect(`summary:${i}`, e.currentTarget) : undefined}
              title={editable ? 'Correct this line' : undefined}
              className={cx('rounded-4', editable && 'cursor-pointer hover:bg-hover', open === `summary:${i}` && 'bg-hover')}
            >
              {trackedText(line, changes)}
            </span>
            {i < sentences.length - 1 && ' '}
          </span>
        ))}
      </p>
    </Block>
  )
}

// What the AI found: each signal behind the score, with an icon for what it is about and whether it raises or lowers the risk.
// Points as a signed number: +36 adds risk, −4 lowers it.
const pts = (n: number) => (n > 0 ? `+${n}` : n < 0 ? `−${Math.abs(n)}` : '0')

function Signals(props: CorrectProps) {
  const { c, open, onCorrect, editable } = props
  const fresh = freshCorrection(c)
  // The value a signal had before any correction.
  const original = (id: string) => (c.corrections ?? []).find((x) => x.oldSignal?.id === id)?.oldSignal
  return (
    <section>
      <SectionTitle aside="Points add up to the risk score">What the AI found</SectionTitle>
      <ul className="divide-y divide-line border-y border-line">
        {c.signals.map((s) => {
          const was = original(s.id)
          const raises = s.direction === 'risk'
          return (
            <li key={s.id} className="group relative flex items-start gap-4 py-3">
              <span title={raises ? 'Raises risk' : 'Lowers risk'} className={cx('flex size-8 shrink-0 items-center justify-center rounded-8', raises ? 'bg-risk-high-soft text-ink' : 'bg-line text-ink')}>{signalIcon(s)}</span>
              <div className="min-w-0 flex-1">
                <p className="flex items-center gap-2 text-14 max-lg:items-start max-lg:pr-20">
                  <span className="font-medium max-lg:flex-1">{was && was.title !== s.title ? <Tracked from={was.title} to={s.title} animate={fresh?.newSignal?.id === s.id} /> : s.title}</span>
                  {editable && (
                    // Phones have no hover, so the button is always there, at the right edge of the row.
                    <span data-correct={s.id} className={cx('transition-opacity group-hover:opacity-100 max-lg:absolute max-lg:top-3 max-lg:right-0 max-lg:flex max-lg:h-5 max-lg:items-center max-lg:opacity-100', open === s.id ? 'opacity-100' : 'opacity-0')}>
                      <CorrectButton onClick={(e) => onCorrect(s.id, e.currentTarget)} />
                    </span>
                  )}
                </p>
                <p className="text-muted">{s.meaning}</p>
                {/* The evidence behind it: the real data, in black after a small dot, a little apart from the explanation */}
                <p className="mt-1.5 flex items-center gap-2 text-14 text-ink-2">
                  <span className="size-1 shrink-0 rounded-full bg-muted" />
                  {s.detail}
                </p>
              </div>
              {/* How much the finding adds to the score, on the last line */}
              <span className={cx('tnum shrink-0 self-end text-12 font-medium', raises ? 'text-risk-high' : 'text-safe')}>
                {was && was.points !== s.points && <del className="mr-1 font-normal text-faint">{pts(was.points)}</del>}
                {pts(s.points)}
              </span>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

// An icon for what a finding is about: read from its title first, then from its detail.
const iconRules: [RegExp, typeof Globe][] = [
  [/cluster/i, Network],
  [/\bIP\b/, Globe],
  [/identity|\bID\b/i, ShieldCheck],
  [/abroad|away|country|city|places|asia/i, MapPin],
  [/login|password|2-step/i, LogIn],
  [/phone|device/i, Smartphone],
  [/night/i, Clock3],
  [/dispute|deliver/i, Package],
  [/payee|transfer|deposit|money from|salary|invoice/i, ArrowLeftRight],
  [/€|shop|spend|payment|large for|pattern/i, CreditCard],
  [/history|account/i, UserRound],
]
const signalIcon = (s: Signal) => {
  const Icon = iconRules.find(([re]) => re.test(s.title))?.[1] ?? iconRules.find(([re]) => re.test(s.detail))?.[1] ?? CreditCard
  return <Icon className="size-4" />
}

function SectionTitle({ children, aside }: { children: ReactNode; aside?: ReactNode }) {
  return (
    <div className="mb-3 flex items-baseline gap-2">
      <h2 className="text-16 font-medium max-lg:text-14">{children}</h2>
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
    <>
    <table className="w-full table-fixed max-lg:hidden">
      <colgroup>
        <col className="w-40" />
        <col className="w-46" />
        <col className="w-30" />
        <col className="w-26" />
        <col className="w-36" />
        {/* the last column takes the extra width, so wide screens don't open a gap after Merchant */}
        <col />
      </colgroup>
      <thead>
        <tr className="h-10 bg-panel text-left text-12 text-muted">
          <th className="rounded-l-8 pr-10 pl-4 font-normal">Time</th>
          <th className="pr-10 font-normal">Merchant</th>
          <th className="pr-10 font-normal">Status</th>
          <th className="pr-10 text-right font-normal">Amount</th>
          <th className="pr-10 font-normal">Payment method</th>
          <th className="rounded-r-8 pr-4 font-normal">Location</th>
        </tr>
      </thead>
      <tbody>
        {c.transactions.map((t) => (
          <tr key={t.id} className="h-12 border-b border-line">
            <td className="pr-10 pl-4 whitespace-nowrap text-ink-2">
              <span className="flex items-center gap-2">
                {t.flagged ? (
                  <Tooltip label="Flagged by the AI" side="right">
                    <span aria-label="Flagged by the AI" className="flex size-4 items-center justify-center"><span className="size-2 rounded-full bg-risk-high" /></span>
                  </Tooltip>
                ) : (
                  <span className="size-4 shrink-0" />
                )}
                {/* dates instead of "Yesterday", like "3 Dec", so the column stays short */}
                {t.time.replace('Yesterday', '7 Dec')}
              </span>
            </td>
            <td className="truncate pr-10">{t.merchant}</td>
            <td className="pr-10">
              <span className={cx('inline-flex h-6 items-center rounded-4 px-2 text-12 text-ink', txnTone[t.status])}>{t.status === 'Pending' ? 'On hold' : t.status}</span>
            </td>
            <td className="tnum pr-10 text-right font-medium">{t.amount ? eur(t.amount) : '—'}</td>
            <td className="pr-10 whitespace-nowrap">
              {isCard(t.category) ? (
                <span className="tnum">Visa •••• {card.last4}</span>
              ) : (
                <span className="text-ink-2">{t.category === 'Login' ? '—' : 'Bank transfer'}</span>
              )}
            </td>
            <td className="pr-4 text-ink-2">
              {/* City in the row; network, IP and device on hover, so the row stays one line */}
              <Tooltip side="top-end" label={[t.location, t.ip !== '—' && `IP ${t.ip}`, t.device].filter(Boolean).join(' · ')}>
                <span className="truncate">{t.location.split(' · ')[0]}</span>
              </Tooltip>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
    {/* Phones: no wide table, just what matters per payment (merchant, amount, time, status). Location and card stay on desktop. */}
    <ul className="-mt-3 lg:hidden">
      {c.transactions.map((t) => (
        <li key={t.id} className="flex h-12 items-center gap-3 border-b border-line">
          {/* The flag dot first; it keeps its place on every row, so the columns line up. */}
          <span aria-label={t.flagged ? 'Flagged by the AI' : undefined} className={cx('-mr-1 size-1.5 shrink-0 rounded-full', t.flagged && 'bg-risk-high')} />
          {/* Today shows just the hour, older days just the date, so the time stays short. */}
          <span className="tnum w-12 shrink-0 text-13 text-muted">{t.time.startsWith('Today') ? t.time.slice(6) : t.time.replace('Yesterday', '7 Dec').split(' ').slice(0, 2).join(' ')}</span>
          <span className="min-w-0 flex-1 truncate">{t.merchant}</span>
          <span className={cx('inline-flex h-5 shrink-0 items-center rounded-4 px-2 text-12 text-ink', txnTone[t.status])}>{t.status === 'Pending' ? 'On hold' : t.status}</span>
          <span className="tnum w-16 shrink-0 text-right font-medium">{t.amount ? eur(t.amount) : '—'}</span>
        </li>
      ))}
    </ul>
    </>
  )
}

const kindIcon: Record<ActivityItem['kind'], ReactNode> = {
  login: <LogIn className="size-3" />,
  payment: <CreditCard className="size-3" />,
  ip: <Globe className="size-3" />,
  device: <Monitor className="size-3" />,
  account: <UserRound className="size-3" />,
  ai: <Sparkles className="size-3" />,
}

// sub: grey detail. Desktop: after the text. Phones: on its own grey line under the black text. Time always on the right.
function Timeline({ items }: { items: { key: string; icon: ReactNode; flagged?: boolean; text: ReactNode; sub?: string; time: string }[] }) {
  return (
    <ol>
      {items.map((a, i) => (
        <li key={a.key} className="relative flex items-center gap-3 py-2 max-lg:items-start max-lg:py-1">
          {i < items.length - 1 && <span className="absolute top-9 -bottom-2 left-4 w-px bg-line max-lg:top-8 max-lg:-bottom-1" />}
          {/* 28px circle centred in a 32px slot, so the connecting line runs through its middle */}
          <span className="z-1 flex w-8 shrink-0 justify-center"><span className={cx('flex size-7 items-center justify-center rounded-full', a.flagged ? 'bg-risk-high-soft text-ink' : 'bg-line text-ink')}>{a.icon}</span></span>
          {/* Phones: text wraps, so the circle lines up with the first line (4px down = centre of a 20px line in a 28px circle). */}
          <div className="flex-1 text-14 max-lg:py-1">
            <p>{a.text}{a.sub && <span className="text-muted max-lg:hidden"> · {a.sub}</span>}</p>
            {a.sub && <p className="text-13 text-muted lg:hidden">{a.sub}</p>}
          </div>
          <span className="text-12 whitespace-nowrap text-muted max-lg:mb-1 max-lg:flex max-lg:h-5 max-lg:items-center max-lg:self-end">{a.time}</span>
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
        text: a.text,
        sub: a.meta,
        time: a.time,
      }))}
    />
  )
}

// Documents the customer already sent: what, when and why. "Ask the customer" uses this list, so nobody asks for them twice.
function Documents({ c }: { c: Case }) {
  const { notice } = useStore()
  const docs = c.documents ?? []
  if (!docs.length) return <p className="py-8 text-center text-muted">The customer hasn't sent any documents yet.</p>
  const icon = { id: <IdCard className="size-4" />, photo: <Camera className="size-4" />, file: <FileText className="size-4" /> }
  return (
    <ul className="divide-y divide-line border-y border-line">
      {docs.map((d) => (
        <li key={d.name} className="flex items-center gap-4 py-3">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-8 bg-line text-ink">{icon[d.kind]}</span>
          <div className="min-w-0 flex-1">
            <p className="text-14 font-medium">{d.name}</p>
            <p className="text-14 text-muted">
              Sent {d.sent} · {d.why}
            </p>
          </div>
          {d.checked && (
            <span className="flex shrink-0 items-center gap-1 text-12 text-ink-2">
              <CircleCheck className="size-3.5 text-safe" />
              Checked
            </span>
          )}
          <button onClick={() => notice(NOT_IN_PROTOTYPE)} className="h-7 shrink-0 rounded-8 border border-line-strong px-3 text-12 text-ink-2 hover:bg-hover">
            View
          </button>
        </li>
      ))}
    </ul>
  )
}

// Audit log: who did what, and when.
function History({ c }: { c: Case }) {
  const iconFor = (who: string) =>
    who.startsWith('AI') ? <Sparkles className="size-3" /> : who === 'System' ? <Settings className="size-3" /> : <span className="text-12 font-medium">{who[0]}</span>
  return (
    <Timeline
      items={[...c.history].reverse().map((h, i) => ({
        key: String(i),
        icon: iconFor(h.who),
        text: <><span className="font-medium">{h.who}</span> <span className="text-ink-2 max-lg:text-ink">{h.text[0].toLowerCase() + h.text.slice(1)}</span></>,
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
      <div className="grid grid-cluster gap-10 border-t border-line pt-5 max-lg:grid-cols-1 max-lg:gap-4 max-lg:pt-3">
        <div>
          <p className="tnum text-32 font-medium text-risk-high">{pct}%</p>
          <p className="mt-2 text-ink-2 max-lg:mt-1">{k.confirmed} of {k.accounts} accounts in this cluster were confirmed as fraud.</p>
          <p className="mt-3 text-12 text-muted max-lg:mt-1">{k.name}</p>
        </div>
        <div>
          <p className="mb-2 text-muted">This account shares {k.shared.length} of {k.shared.length + k.notShared.length} traits</p>
          <ul className="space-y-2 max-lg:space-y-1">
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
        ...(isOpen(c.status) ? [['Priority', null, <span className="flex items-center gap-2"><span className={cx('size-2 rounded-full', isUrgent(c) ? 'bg-risk-high' : 'bg-line-strong')} />{isUrgent(c) ? 'Urgent' : 'Normal'}</span>] as [string, ReactNode, ReactNode]] : []),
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
        // Grey like every other detail icon; the text (and the shield's shape) says verified or not.
        ['Identity', /not/i.test(u.kyc) ? <ShieldX className={i} /> : <ShieldCheck className={i} />, u.kyc],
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
    <aside className="self-stretch border-l border-line pl-8 max-lg:mt-6 max-lg:border-t max-lg:border-l-0 max-lg:pt-4 max-lg:pl-0">
      <div className="sticky top-20 space-y-6 max-lg:static max-lg:space-y-4">
        {sections.map(([title, rows]) => (
          <section key={title}>
            <h2 className="mb-2 text-14 text-muted max-lg:mb-1">{title}</h2>
            <ul>
              {rows.map(([label, icon, value]) => (
                <li key={label} title={label} className={cx('flex h-8 items-center gap-3 max-lg:h-6', ['Status', 'Priority', 'Assigned to'].includes(label) && 'max-lg:hidden')}>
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
