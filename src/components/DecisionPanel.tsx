import { ArrowLeft, ArrowUpRight, Check, ChevronDown, CircleHelp, Lock, ShieldX, Sparkles, TriangleAlert } from 'lucide-react'
import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { byPriority, eur, ME, type Case, type CaseDocument, type Status } from '../data/cases'
import { getCaseScope, go, useStore } from '../lib/store'
import { AiRating } from './AiRating'
import { AiSparkle } from './AiSparkle'
import { Button, cx } from './ui'

// How many collected documents the ask form shows before "Show all".
const DOCS_SHOWN = 2

export type Action = 'approve' | 'reject' | 'escalate' | 'request'

// Fixed order, so the buttons never move between cases.
export const actions: { key: Action; label: string; short: string; hint: string; icon: ReactNode }[] = [
  { key: 'approve', label: 'Mark as safe', short: 'Mark as safe', hint: 'Not fraud, no issue found', icon: <Check className="size-4" /> },
  { key: 'reject', label: 'Confirm fraud', short: 'Confirm fraud', hint: 'Block the account', icon: <ShieldX className="size-4" /> },
  { key: 'escalate', label: 'Send to specialist', short: 'Escalate', hint: 'Send to a specialist team', icon: <ArrowUpRight className="size-4" /> },
  { key: 'request', label: 'Ask the customer', short: 'Ask customer', hint: 'Request more information', icon: <CircleHelp className="size-4" /> },
]

const suggestedLabel: Record<Case['suggested'], string> = { approve: 'Mark as safe', reject: 'Confirm fraud', escalate: 'Send to specialist', request: 'Ask the customer' }

// The three most common reasons, then "Other" with an optional line of text.
const approveReasons: { key: string; text?: string }[] = [
  { key: 'The customer confirmed it', text: 'They told us they made the payment themselves.' },
  { key: 'The customer is travelling or moved', text: 'The new country or city fits a trip or a move we know about.' },
  { key: 'An expected large payment', text: 'For example a salary, a property sale or savings.' },
  { key: 'Other' },
]
const teams = [
  { key: 'Fraud specialists', text: 'Complex fraud, clusters, linked accounts' },
  { key: 'Account security', text: 'Takeover, lost or stolen cards and phones' },
  { key: 'Financial crime (AML)', text: 'Money laundering, source of funds' },
]
// What each question means for the customer, with examples. Matched by its first two words, so "Source of the €19,000 deposit" uses "Source of".
const EXPLAIN: [string, string][] = [
  ['Purpose of the transfer', 'What the transfer was for, in a sentence or two. For example rent, a purchase or paying back a loan.'],
  ['Source of the funds', 'Where the money came from, with a document that shows it. For example a payslip, a bank statement or a sale contract.'],
  ['Relationship to the payee', 'How you know the person or company you paid. For example family, a friend, your landlord or your employer.'],
  ['Proof of travel', 'A document that shows you were travelling. For example a plane or train ticket, a boarding pass or a hotel booking.'],
  ['Photo of the card', 'A clear photo of the front of your card. Please cover the middle numbers; we only need the first 6 and last 4.'],
  ['Confirm recent payments were you', 'Whether you made the recent payments on your card yourself. A short yes or no is enough.'],
  ['Whether you have a new phone', 'Whether you started using a new phone, and when.'],
  ['Why your phone is linked to other accounts', 'Why your phone is used for other accounts too. For example a family member uses it.'],
  ['Proof the supplier changed its bank account', "A document from the supplier that shows their new bank details. For example a letter or email from them, on their company paper."],
  ['Who sent you the invoice', 'Who sent you the invoice and how. For example the name and email address of the sender.'],
]

const asks = ['Purpose of the transfer', 'Source of the funds', 'Relationship to the payee', 'Proof of travel', 'Photo of the card', 'Confirm recent payments were you']
const tagsFor: Record<'right' | 'partly' | 'wrong', string[]> = {
  right: ['Clear pattern', 'Cluster match was useful', 'Good summary'],
  partly: ['Right risk, wrong reason', 'Missed a safe signal', 'Score too high', 'Score too low'],
  wrong: ['Travel', 'Salary or bonus', 'Known merchant', 'Family payment', 'Data error'],
}

export const canDecide = (c: Case) => c.status === 'pending' || (c.status === 'in_review' && c.assignee === ME.name)

// Decision row at the top of the case: AI suggestion, then the four actions in a fixed order.
export function DecisionBar({ c }: { c: Case }) {
  const { settings } = useStore()
  // The team lead can switch the suggested step off on the AI page; then all four actions look the same.
  const suggested = settings.suggestion ? c.suggested : null
  if (c.status === 'in_review' && !canDecide(c))
    return (
      <div className="mt-6 flex items-center gap-4 max-lg:mt-4 max-lg:flex-col max-lg:items-start max-lg:gap-1">
        {/* The lock sits in a line-high box, so it lines up with the first line when the text wraps. */}
        <p className="flex items-start gap-2 text-14"><span className="flex h-5 shrink-0 items-center"><Lock className="size-4 text-muted" /></span>{c.assignee} is reviewing this case. Reassign it to you to decide.</p>
      </div>
    )
  if (!canDecide(c)) {
    const last = c.history[c.history.length - 1]
    return (
      <div className="mt-6 rounded-8 bg-panel px-5 py-4">
        <p className="text-14 font-medium">{closedTitle[c.status]}</p>
        <p className="mt-1 text-ink-2">{last?.text}</p>
        <p className="mt-1 text-12 text-muted">{last?.who} · {last?.time}</p>
      </div>
    )
  }
  return (
    <div className="mt-6 max-lg:mt-4">
      {/* One AI note: the suggested step, then what is worth asking the customer (pre-ticked in Ask the customer). */}
      {(suggested || c.missing) && (
        <div className="ai-panel mb-3 flex items-start gap-2 rounded-8 px-4 py-2 text-14 max-lg:mb-2 max-lg:px-3 max-lg:text-13">
          <AiSparkle className="size-5 shrink-0" />
          <div className="min-w-0 flex-1">
            {suggested && (
              <p>
                <span className="font-medium">AI suggests: {suggestedLabel[suggested]}</span>
                <span className="text-ink-2"> · {c.suggestedWhy}</span>
              </p>
            )}
            {c.missing && (
              <div className={cx(!!suggested && 'mt-2', 'pb-1')}>
                <p className="font-medium">What to ask</p>
                <ul className="mt-1 text-ink-2">
                  {c.missing.map((m) => (
                    <li key={m} className="flex items-center gap-2"><span className="size-1 shrink-0 rounded-full bg-muted" />{m}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
          {suggested && <AiRating c={c} part="suggestion" />}
        </div>
      )}
      {/* Phones: the four actions stay under the AI note, as on desktop, in a 2×2 grid. */}
      <div className="flex items-center gap-3 max-lg:grid max-lg:grid-cols-2 max-lg:gap-2">
        {actions.map((a) => (
          <Button key={a.key} size="lg" className="max-lg:h-9 max-lg:text-13" variant={a.key === suggested ? 'primary' : 'secondary'} onClick={() => go(`/case/${c.id}?panel=${a.key}`)} title={a.key === suggested ? 'Suggested by Risk AI' : undefined}>
            {a.key === suggested && <AiSparkle light className="size-4" />}
            {a.label}
          </Button>
        ))}
      </div>
    </div>
  )
}

export function Block({ title, aside, children, className, ai }: { title?: ReactNode; aside?: ReactNode; children: ReactNode; className?: string; ai?: boolean }) {
  return (
    <section className={cx('rounded-8', ai ? 'ai-panel p-4' : 'bg-panel p-5', className)}>
      {title && (
        <div className={cx('flex items-center gap-2 max-lg:flex-wrap', ai ? 'mb-2' : 'mb-3')}>
          <h2 className="text-14 font-medium max-lg:min-w-0 max-lg:flex-1">{title}</h2>
          {aside && <span className="ml-auto text-12 text-muted max-lg:ml-0 max-lg:basis-full">{aside}</span>}
        </div>
      )}
      {children}
    </section>
  )
}

export function DecisionDrawer({ c, panel }: { c: Case; panel: Action | null }) {
  if (!panel || !canDecide(c)) return null
  return (
    <>
      <div className="fixed inset-0 z-30 animate-fade-in bg-overlay max-lg:hidden" onClick={() => go(`/case/${c.id}`)} />
      <aside className="fixed top-0 right-0 bottom-0 z-40 w-124 border-l border-line bg-white shadow-lg max-lg:w-full max-lg:border-l-0 max-lg:shadow-none">
        <DecisionForm key={panel} c={c} action={panel} />
      </aside>
    </>
  )
}

export { suggestedLabel }

function DecisionForm({ c, action }: { c: Case; action: Action }) {
  const { cases, decide, restore, showToast, settings } = useStore()
  const meta = actions.find((a) => a.key === action)!
  const pending = c.transactions.find((t) => t.status === 'Pending')

  const [reason, setReason] = useState<string | null>(null)
  const [otherReason, setOtherReason] = useState('')
  const [note, setNote] = useState('')
  // Risk AI's team is picked already when it is clear which team fits; marked with the AI star like its questions.
  const [team, setTeam] = useState<string | null>(c.team ?? null)
  // The AI's points come first and are already ticked; the usual questions follow.
  const start = (t: string) => t.split(' ').slice(0, 2).join(' ')
  // A question the customer already sent a document for isn't suggested again, unless the AI still needs it (for example a different trip).
  // Those documents are listed under "Already collected", with "Ask again" for when a newer or clearer one is really needed.
  const sentFor = (a: string) => c.documents?.find((d) => d.covers && start(d.covers) === start(a))
  const askFor = (d: CaseDocument) => d.covers ?? `A new ${d.name.toLowerCase()}`
  const [again, setAgain] = useState<string[]>([])
  const [showAllDocs, setShowAllDocs] = useState(false)
  const options = [
    ...(c.missing ?? []),
    ...asks.filter((a) => !c.missing?.some((m) => start(m) === start(a)) && !sentFor(a)),
    ...again.filter((a) => !c.missing?.includes(a)),
  ]
  const [asked, setAsked] = useState<string[]>(c.missing ?? [])
  const askAgain = (d: CaseDocument) => {
    const a = askFor(d)
    if (!again.includes(a)) setAgain([...again, a])
    if (!asked.includes(a)) setAsked([...asked, a])
  }
  const [deadline, setDeadline] = useState('48 hours')
  // "Ready-made messages" (Your view on the AI page): Risk AI writes the message to the customer and keeps it in step
  // with the ticked questions, until the reviewer edits it. Without it, the reviewer writes the message.
  // Each question in the customer's words, with examples of what they can send.
  const line = (a: string) => {
    const known = EXPLAIN.find(([k]) => start(k) === start(a))?.[1]
    const again_ = again.includes(a) && (sentFor(a) || c.documents?.some((d) => askFor(d) === a)) ? ' Please send a newer or clearer copy than the one you sent before.' : ''
    return `• ${known ?? a}${again_}`
  }
  const draft = asked.length
    ? `Hi ${c.user.name.split(' ')[0]},\n\nI'm ${ME.name.split(' ')[0]} from the account security team. To keep your account safe, we need a bit more information about your recent payments:\n\n${asked.map(line).join('\n')}\n\nYou can reply and upload files in the chat in the app. Please answer within ${deadline}.\n\nThank you,\n${ME.name}\nAccount security team`
    : ''
  // Send to specialist: Risk AI also writes the message, from the strongest signals. Only about the case:
  // the case, sender and team travel with it, so no greeting or sign-off.
  const top = [...c.signals].sort((a, b) => b.points - a.points).slice(0, 3)
  const escDraft = team
    ? `What stands out:\n${top.map((x) => `• ${x.title}`).join('\n')}\n\nRisk score ${c.risk}%. It needs a closer look than I can give it in the queue.`
    : ''
  const [message, setMessage] = useState<string | null>(null)
  const [msgOpen, setMsgOpen] = useState(false)
  const text = message ?? (settings.drafts ? (action === 'escalate' ? escDraft : draft) : '')
  // No default: blocking isn't always right, so the reviewer picks what happens to the account.
  const [block, setBlock] = useState<boolean | null>(null)
  const [aiRight, setAiRight] = useState<'right' | 'partly' | 'wrong' | null>(null)
  const [tags, setTags] = useState<string[]>([])
  const [confirming, setConfirming] = useState(false)

  // Going against a high score needs a written reason (the team lead sets from which score on the AI page).
  const againstAi = settings.reason && action === 'approve' && c.risk >= settings.reasonFrom
  const valid =
    (action === 'approve' && (!againstAi || reason)) ||
    (action === 'reject' && block !== null) ||
    (action === 'escalate' && team && text.trim()) ||
    (action === 'request' && asked.length > 0 && text.trim())

  const consequence: Record<Action, string> = {
    reject: `Closes the case as fraud${pending ? ` and cancels the pending ${eur(pending.amount)} payment` : ''}. The customer gets a message to contact support.`,
    approve: `Closes the case${pending ? ` and releases the held ${eur(pending.amount)} payment` : ''}. The customer is not told about the review.`,
    escalate: 'The case moves to the specialist queue with your message. It leaves your queue.',
    request: `The customer gets an in-app message. The case waits ${deadline} for an answer, then comes back to the queue.`,
  }

  // The editable message, used for the customer and for the specialist: Risk AI writes it, the reviewer can change it.
  // A 6-line preview at first; once the reviewer clicks into it or edits it, it grows to show the whole message, with no inner scroll.
  const msgBox = useRef<HTMLTextAreaElement | null>(null)
  const fit = (el: HTMLTextAreaElement | null) => { msgBox.current = el }
  useLayoutEffect(() => {
    const el = msgBox.current
    if (!el) return
    el.style.height = ''
    if (msgOpen || message !== null) el.style.height = `${el.scrollHeight + 2}px`
  }, [text, msgOpen, message])
  const messageField = (label: string, aiHint: string, ownHint: string) => (
    <Field
      label={label}
      hint={settings.drafts && (
        <>
          <AiSparkle className="size-4" />
          {message === null ? <>Written by Risk AI. <span className="max-lg:hidden">Click</span><span className="lg:hidden">Tap</span> the text to change it.</> : 'Edited by you.'}
          {message !== null && (
            <button onClick={() => setMessage(null)} className="ml-1 text-ink-2 underline underline-offset-2 hover:text-ink">Use the AI text again</button>
          )}
        </>
      )}
    >
      <textarea
        value={text}
        onChange={(e) => setMessage(e.target.value)}
        onFocus={() => setMsgOpen(true)}
        rows={6}
        ref={fit}
        placeholder={settings.drafts ? aiHint : ownHint}
        className="w-full resize-none rounded-8 border border-line-strong px-3 py-2 leading-[18px] outline-none placeholder:text-faint focus:border-faint"
      />
    </Field>
  )

  const submit = () => {
    if (action === 'reject' && !confirming) return setConfirming(true)
    const snapshot = c
    const map: Record<Action, { status: Status; text: string; toast: string; assignee?: string }> = {
      approve: { status: 'approved', text: `Marked as safe. ${reason === 'Other' && otherReason.trim() ? otherReason.trim() : reason ?? 'No issue found.'}${note ? ` “${note}”` : ''}`, toast: `${c.id} marked as safe` },
      reject: { status: 'rejected', text: `Confirmed fraud. ${block ? 'Account blocked.' : 'Account not blocked.'}${note ? ` “${note}”` : ''}`, toast: `${c.id} marked as fraud${block ? '. Account blocked' : ''}` },
      escalate: { status: 'escalated', text: `Escalated to ${team} with a message.${settings.drafts ? (message === null ? ' Sent the Risk AI message as written.' : ' Edited the Risk AI message before sending.') : ''}`, toast: `${c.id} sent to ${team}`, assignee: team ?? undefined },
      request: { status: 'waiting', text: `Asked the customer: ${asked.join(', ').toLowerCase()}. Deadline ${deadline}.${settings.drafts ? (message === null ? ' Sent the Risk AI message as written.' : ' Edited the Risk AI message before sending.') : ''}`, toast: `Request sent to ${c.user.name}` },
    }
    const m = map[action]
    const fb = aiRight ? ` AI feedback: ${aiRight}${tags.length ? ` (${tags.join(', ')})` : ''}.` : ''
    decide(c.id, { status: m.status, assignee: m.assignee, note: m.text + fb })
    const mineOpen = (x: Case) => x.assignee === ME.name && x.status === 'in_review'
    // Next case, most urgent first: from "Assigned to me" only my own open cases; otherwise mine first, then cases nobody has taken.
    // When nothing is left, back to the list the reviewer came from.
    const onlyMine = getCaseScope() === 'mine'
    const next = cases.filter((x) => x.id !== c.id && (mineOpen(x) || (!onlyMine && x.status === 'pending'))).sort((a, b) => Number(mineOpen(b)) - Number(mineOpen(a)) || byPriority(a, b))[0]
    showToast({
      tone: 'success',
      text: next ? `${m.toast}. Opened ${next.id}` : onlyMine ? `${m.toast}. That was your last case.` : m.toast,
      undo: () => {
        restore(snapshot)
        go(`/case/${c.id}`)
      },
    })
    go(next ? `/case/${next.id}` : onlyMine ? '/queue?view=open&mine=1' : '/queue?view=open')
  }

  return (
    <div className="flex h-full animate-panel-in flex-col">
      {/* A slim bar: back on the left, which case this is on the right. The action itself is the page title below. */}
      <header className="flex h-11 shrink-0 items-center gap-2 border-b border-line px-4 max-lg:px-3">
        <button onClick={() => go(`/case/${c.id}`)} className="flex h-7 items-center gap-1 text-muted transition-colors hover:text-ink">
          <ArrowLeft className="size-4" />
          Back
        </button>
        <span className="ml-auto text-12 text-muted">{c.id} · {c.user.name}</span>
      </header>

      <div className="min-h-0 flex-1 space-y-6 overflow-y-auto p-6 max-lg:space-y-4 max-lg:px-4 max-lg:pt-4 max-lg:pb-5">
        {/* Title and what the action does, as its subtext. */}
        <div>
          <h3 className="text-20 font-medium max-lg:text-16">{meta.label}</h3>
          <p className="mt-1 text-ink-2 max-lg:text-13">{consequence[action]}</p>
          {/* Only a warning when the score is low: then fraud goes against the AI. A high score needs no extra push back. */}
          {action === 'reject' && c.risk < 40 && (
            <div className="mt-3 flex items-start gap-2 rounded-8 bg-risk-high-soft px-3 py-2.5 text-ink max-lg:py-2 max-lg:text-13">
              <span className="flex h-5 shrink-0 items-center"><TriangleAlert className="size-4 text-risk-high" /></span>
              <p>The risk score is low ({c.risk}%). Only confirm fraud if you found clear signs of it.</p>
            </div>
          )}
          {/* Marking a high-risk case as safe goes against the AI, so an orange warning says so. */}
          {action === 'approve' && againstAi && (
            <div className="mt-3 flex items-start gap-2 rounded-8 bg-risk-mid-bg px-3 py-2.5 text-ink max-lg:py-2 max-lg:text-13">
              <span className="flex h-5 shrink-0 items-center"><TriangleAlert className="size-4 text-risk-mid" /></span>
              <p>The risk score is high ({c.risk}%). This case may not be safe, so only go ahead if you have a clear reason.</p>
            </div>
          )}
        </div>

        {action === 'approve' && againstAi && (
          <Field label="Why is this safe?">
            {/* The same cards as "Send to", so all choices in the panel look alike. */}
            <div className="space-y-2">
              {approveReasons.map((r) => (
                <Radio key={r.key} checked={reason === r.key} onClick={() => setReason(r.key)} sub={r.text}>{r.key}</Radio>
              ))}
              {/* "Other" opens a one-line field. Typing a reason is optional. */}
              {reason === 'Other' && (
                <input
                  autoFocus
                  value={otherReason}
                  onChange={(e) => setOtherReason(e.target.value)}
                  placeholder="Add a reason (optional)"
                  className="h-10 w-full animate-fade-in rounded-8 border border-line-strong px-3 outline-none placeholder:text-faint focus:border-faint"
                />
              )}
            </div>
          </Field>
        )}

        {/* Confirming fraud is the main step (the button below). This is the second choice inside it: what happens to the account. */}
        {action === 'reject' && (
          <Field label="What happens to the account">
            <div className="space-y-2">
              <Radio checked={block === true} onClick={() => setBlock(true)} sub="The account is locked and the cards are frozen.">Block the account</Radio>
              <Radio checked={block === false} onClick={() => setBlock(false)} sub="Only the payments are cancelled. The account stays open.">Keep the account open</Radio>
            </div>
          </Field>
        )}

        {action === 'escalate' && (
          <Field label="Send to" hint={c.team ? 'Risk AI picked the team that fits best. Change it if needed.' : undefined}>
            <div className="space-y-2">
              {teams.map((t) => (
                <Radio key={t.key} checked={team === t.key} onClick={() => setTeam(t.key)} sub={t.text}>
                  {t.key}
                  {t.key === c.team && <AiSparkle className="ml-1.5 inline size-4 align-[-3px]" />}
                </Radio>
              ))}
            </div>
          </Field>
        )}

        {action === 'request' && (
          <>
            <Field label="What to ask the customer" hint={c.missing?.length ? 'Risk AI ticked what it needs most. Add or remove anything.' : 'Pick what you need. Risk AI writes the message below.'}>
              <div className="flex flex-wrap gap-2">
                {options.map((a) => (
                  <Chip key={a} big on={asked.includes(a)} onClick={() => setAsked(asked.includes(a) ? asked.filter((x) => x !== a) : [...asked, a])}>
                    {/* The AI star marks what Risk AI picked, like the suggested action */}
                    {c.missing?.includes(a) && <AiSparkle light={asked.includes(a)} className="mr-1 inline size-3.5 align-[-2px]" />}
                    {a}
                  </Chip>
                ))}
              </div>
            </Field>
            {/* Its own section, with a normal title: the last 2 documents with their date, then "Show all". */}
            {c.documents?.length ? (
              <Field label="Already collected" hint="Ask again only for a newer or clearer copy.">
                <ul className="-mt-1">
                  {(showAllDocs ? c.documents : c.documents.slice(0, DOCS_SHOWN)).map((d) => {
                    const on = again.includes(askFor(d))
                    return (
                      <li key={d.name} className="flex h-5 items-center gap-2 text-12">
                        <Check className="size-3 shrink-0 text-safe" strokeWidth={2.5} />
                        <span className="min-w-0 flex-1 truncate text-ink">
                          {d.name} <span className="text-muted">· {d.sent.replace(/ \d{4}$/, '')}</span>
                        </span>
                        {on ? (
                          <span className="text-12 text-muted">Added above</span>
                        ) : (
                          <button onClick={() => askAgain(d)} className="text-12 text-muted transition-colors hover:text-ink">
                            Ask again
                          </button>
                        )}
                      </li>
                    )
                  })}
                </ul>
                {c.documents.length > DOCS_SHOWN && (
                  <button onClick={() => setShowAllDocs(!showAllDocs)} className="mt-0.5 flex items-center gap-1 text-12 text-ink-2 hover:text-ink">
                    {showAllDocs ? 'Show less' : 'Show more'}
                    <ChevronDown className={cx('size-3 transition-transform', showAllDocs && 'rotate-180')} />
                  </button>
                )}
              </Field>
            ) : null}
            <Field label="Answer within">
              <div className="flex gap-2">
                {['24 hours', '48 hours', '7 days'].map((d) => (
                  <Chip key={d} on={deadline === d} onClick={() => setDeadline(d)}>{d}</Chip>
                ))}
              </div>
            </Field>
            {messageField('Message to the customer', 'Pick what to ask above, and Risk AI writes the message here.', 'Write what you need from the customer')}
          </>
        )}

        {action === 'escalate' && messageField('Message to the specialist', 'Pick a team above, and Risk AI writes the message here.', 'What did you check, and what should they look at?')}

        {/* The internal note stays optional. When sending to a specialist, the message above does that job. */}
        {action !== 'escalate' && (
          <Field label={<>Note <span className="font-normal text-muted">(optional)</span></>} hint="Only for your team, never sent to the customer.">
            <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={3} placeholder="Add context for the team" className="w-full resize-none rounded-8 border border-line-strong px-3 py-2 outline-none placeholder:text-faint focus:border-faint" />
          </Field>
        )}

        <div className="border-t border-line pt-4">
          <p className="flex items-center gap-2 font-medium"><Sparkles className="size-4 text-muted" />Was the AI right?</p>
          <p className="text-12 text-muted">Your answer trains the next model.</p>
          <div className="mt-2 grid grid-cols-3 gap-2">
            {(['right', 'partly', 'wrong'] as const).map((v) => (
              <Chip key={v} on={aiRight === v} onClick={() => { setAiRight(v); setTags([]) }} full>{v === 'right' ? 'Right' : v === 'partly' ? 'Partly' : 'Wrong'}</Chip>
            ))}
          </div>
          {aiRight && (
            <div className="mt-2 flex animate-fade-in flex-wrap gap-2">
              {tagsFor[aiRight].map((t) => (
                <Chip key={t} on={tags.includes(t)} onClick={() => setTags(tags.includes(t) ? tags.filter((x) => x !== t) : [...tags, t])}>{t}</Chip>
              ))}
            </div>
          )}
        </div>
      </div>

      <footer className="flex shrink-0 items-center justify-end gap-2 border-t border-line px-6 py-4 max-lg:px-5">
        {/* Own keys, so the buttons are new ones when the question shows: no colour fading from the red button into Back. */}
        {confirming ? (
          <>
            <span key="ask" className="mr-auto animate-fade-in text-12 text-ink-2">Are you sure?</span>
            <Button key="back" className="animate-fade-in" onClick={() => setConfirming(false)}>Back</Button>
            <Button key="yes" className="animate-fade-in" variant="danger" onClick={submit}>Yes, confirm fraud</Button>
          </>
        ) : (
          <>
            <Button key="cancel" variant="ghost" onClick={() => go(`/case/${c.id}`)}>Cancel</Button>
            <Button key="submit" variant={action === 'reject' ? 'danger' : 'primary'} disabled={!valid} onClick={submit}>
              {action === 'request' ? 'Send request' : meta.label}
            </Button>
          </>
        )}
      </footer>
    </div>
  )
}

export const closedTitle: Partial<Record<Status, string>> = { waiting: 'Waiting for the customer', escalated: 'With specialists', approved: 'Marked as safe', rejected: 'Fraud confirmed' }

// Required fields aren't labelled: the main button stays inactive until they are filled. Only optional ones say so.
function Field({ label, hint, children }: { label: ReactNode; hint?: ReactNode; children: ReactNode }) {
  return (
    <div>
      <p className="font-medium">{label}</p>
      {hint && <p className="mb-2 flex items-center gap-1 text-12 text-muted">{hint}</p>}
      {!hint && <div className="mb-2" />}
      {children}
    </div>
  )
}

// One choice as a white card: the control on the left, the name and a short line under it.
// The border never changes: the black radio shows the choice. The control sits in a line-high box, so it lines up with the first line.
function Option({ checked, onClick, control, children, sub }: { checked: boolean; onClick: () => void; control: ReactNode; children: ReactNode; sub?: string }) {
  return (
    <button
      onClick={onClick}
      aria-pressed={checked}
      className={cx('flex w-full items-start gap-3 rounded-8 border border-line-strong bg-white px-3 py-2.5 text-left max-lg:py-2 max-lg:text-13')}
    >
      <span className="flex h-5 shrink-0 items-center">{control}</span>
      <span className="min-w-0">
        {children}
        {sub && <span className="block text-12 text-muted">{sub}</span>}
      </span>
    </button>
  )
}

// Round radio: a grey ring, black with a white dot when chosen (like the switch and the slider knob).
function RadioDot({ on }: { on: boolean }) {
  return (
    <span className={cx('flex size-4.5 shrink-0 items-center justify-center rounded-full border-[1.5px] transition-colors', on ? 'border-ink bg-ink' : 'border-line-strong bg-white')}>
      {on && <span className="size-1.5 rounded-full bg-white" />}
    </span>
  )
}

function Radio({ checked, onClick, children, sub }: { checked: boolean; onClick: () => void; children: ReactNode; sub?: string }) {
  return (
    <Option checked={checked} onClick={onClick} sub={sub} control={<RadioDot on={checked} />}>
      {children}
    </Option>
  )
}

// 20px checkbox with soft corners and the same check as the success toasts.
export function Checkbox({ on }: { on: boolean }) {
  return (
    <span className={cx('flex size-5 items-center justify-center rounded-4 border-[1.5px] transition-colors', on ? 'border-ink bg-ink text-white' : 'border-line-strong bg-white')}>
      {on && <Check className="size-3" strokeWidth={3} />}
    </span>
  )
}

// big: the main picks (what to ask the customer), a bit larger than the other chips.
function Chip({ on, onClick, children, full, big }: { on: boolean; onClick: () => void; children: ReactNode; full?: boolean; big?: boolean }) {
  return (
    <button onClick={onClick} className={cx('rounded-8 border px-3 transition-colors', big ? 'h-8 text-14' : 'h-7 text-12', full && 'w-full', on ? 'border-ink bg-ink text-white' : 'border-line-strong text-ink-2 hover:bg-hover')}>
      {children}
    </button>
  )
}
