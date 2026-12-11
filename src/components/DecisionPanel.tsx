import { ArrowLeft, ArrowUpRight, Check, CircleHelp, Lock, ShieldX, Sparkles } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { byPriority, eur, ME, type Case, type Status } from '../data/cases'
import { freshCorrection } from '../lib/ai'
import { go, useStore } from '../lib/store'
import { AiRating } from './AiRating'
import { AiSparkle } from './AiSparkle'
import { Button, cx } from './ui'

export type Action = 'approve' | 'reject' | 'escalate' | 'request'

// Fixed order, so the buttons never move between cases.
export const actions: { key: Action; label: string; short: string; hint: string; icon: ReactNode }[] = [
  { key: 'approve', label: 'Approve', short: 'Approve', hint: 'No issue found', icon: <Check className="size-4" /> },
  { key: 'reject', label: 'Confirm fraud', short: 'Confirm fraud', hint: 'Block the account', icon: <ShieldX className="size-4" /> },
  { key: 'escalate', label: 'Escalate', short: 'Escalate', hint: 'Send to a specialist', icon: <ArrowUpRight className="size-4" /> },
  { key: 'request', label: 'Request more data', short: 'Request data', hint: 'Ask the customer', icon: <CircleHelp className="size-4" /> },
]

const suggestedLabel: Record<Case['suggested'], string> = { approve: 'Approve', reject: 'Confirm fraud', escalate: 'Escalate', request: 'Request more data' }

const approveReasons = ['Customer confirmed it was them', 'Known travel or move', 'Expected large payment (salary, property, savings)', 'Trusted merchant or payee', 'Other']
const teams = [
  { key: 'Fraud specialists', text: 'Complex fraud, clusters, linked accounts' },
  { key: 'Account security', text: 'Takeover, lost or stolen cards and phones' },
  { key: 'Financial crime (AML)', text: 'Money laundering, source of funds' },
]
const asks = ['Purpose of the transfer', 'Source of the funds', 'Relationship to the payee', 'Proof of travel', 'Photo of the card', 'Confirm recent payments were you']
const tagsFor: Record<'right' | 'partly' | 'wrong', string[]> = {
  right: ['Clear pattern', 'Cluster match was useful', 'Good summary'],
  partly: ['Right risk, wrong reason', 'Missed a safe signal', 'Score too high', 'Score too low'],
  wrong: ['Travel', 'Salary or bonus', 'Known merchant', 'Family payment', 'Data error'],
}

export const canDecide = (c: Case) => c.status === 'pending' || ((c.status === 'in_review' || c.status === 'replied') && c.assignee === ME.name)

// Decision row at the top of the case: AI suggestion, then the four actions in a fixed order.
export function DecisionBar({ c }: { c: Case }) {
  const { notice, release } = useStore()
  // When a correction changes the AI's suggestion, the suggestion glows for a moment.
  const fresh = freshCorrection(c)
  const changed = fresh && fresh.before.suggested !== c.suggested
  if (c.status === 'in_review' && !canDecide(c))
    return (
      <div className="mt-6 flex items-center gap-4 max-lg:flex-col max-lg:items-start max-lg:gap-3">
        <p className="flex items-center gap-2 text-14"><Lock className="size-4 text-muted" />{c.assignee} is reviewing this case. Decisions are locked so two people don't act on it.</p>
        <Button size="lg" onClick={() => notice(`Request sent. ${c.assignee} will get a message.`)}>Ask to take over</Button>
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
    <div className="mt-6">
      <div key={changed ? fresh.id : 'ai'} className={cx('ai-panel flex items-start gap-2 rounded-8 px-4 py-2 text-14', changed && 'animate-ai-flash')}>
        <AiSparkle className="size-5 shrink-0" />
        <span className="flex-1">
          <span className="font-medium">AI suggests: {suggestedLabel[c.suggested]}</span>
          <span className="text-ink-2"> · {c.suggestedWhy}</span>
        </span>
        <AiRating c={c} part="suggestion" />
      </div>
      {/* Phones: the four actions sit in a bar fixed to the bottom of the screen. */}
      <div className="mt-3 flex items-center gap-3 max-lg:fixed max-lg:inset-x-0 max-lg:bottom-0 max-lg:z-20 max-lg:mt-0 max-lg:grid max-lg:grid-cols-2 max-lg:gap-2 max-lg:border-t max-lg:border-line max-lg:bg-white max-lg:px-4 max-lg:pt-3 max-lg:pb-[max(12px,env(safe-area-inset-bottom))]">
        {actions.map((a) => (
          <Button key={a.key} size="lg" variant={a.key === c.suggested ? 'primary' : 'secondary'} onClick={() => go(`/case/${c.id}?panel=${a.key}`)} title={a.key === c.suggested ? 'Suggested by Risk AI' : undefined}>
            {a.key === c.suggested && <AiSparkle light className="size-4" />}
            {a.label}
          </Button>
        ))}
        {c.status === 'in_review' && (
          <button onClick={() => { release(c.id); go('/queue?view=open') }} className="ml-auto text-muted hover:text-ink max-lg:col-span-2 max-lg:mx-auto max-lg:text-12" title="Put the case back in the queue for someone else">
            Release case
          </button>
        )}
      </div>
    </div>
  )
}

export function Block({ title, aside, children, className, ai }: { title?: ReactNode; aside?: ReactNode; children: ReactNode; className?: string; ai?: boolean }) {
  return (
    <section className={cx('rounded-8', ai ? 'ai-panel p-4' : 'bg-panel p-5', className)}>
      {title && (
        <div className={cx('flex items-center gap-2 max-lg:flex-wrap', ai ? 'mb-2' : 'mb-3')}>
          <h2 className="text-14 font-medium">{title}</h2>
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
      <div className="fixed inset-0 z-30 animate-fade-in bg-overlay" onClick={() => go(`/case/${c.id}`)} />
      <aside className="fixed top-0 right-0 bottom-0 z-40 w-110 border-l border-line bg-white shadow-lg max-lg:top-auto max-lg:h-[88dvh] max-lg:w-full max-lg:animate-sheet-up max-lg:rounded-t-8 max-lg:border-t max-lg:border-l-0">
        <DecisionForm key={panel} c={c} action={panel} />
      </aside>
    </>
  )
}

export { suggestedLabel }

function DecisionForm({ c, action }: { c: Case; action: Action }) {
  const { cases, decide, restore, showToast } = useStore()
  const meta = actions.find((a) => a.key === action)!
  const pending = c.transactions.find((t) => t.status === 'Pending')

  const [reason, setReason] = useState<string | null>(null)
  const [note, setNote] = useState('')
  const [team, setTeam] = useState<string | null>(null)
  const [asked, setAsked] = useState<string[]>(c.missing?.filter((m) => asks.includes(m)) ?? [])
  const [deadline, setDeadline] = useState('48 hours')
  const [block, setBlock] = useState(true)
  const [aiRight, setAiRight] = useState<'right' | 'partly' | 'wrong' | null>(null)
  const [tags, setTags] = useState<string[]>([])
  const [confirming, setConfirming] = useState(false)

  // Going against a high score needs a written reason.
  const againstAi = action === 'approve' && c.risk >= 60
  const valid =
    (action === 'approve' && (!againstAi || (reason && (reason !== 'Other' || note.trim())))) ||
    (action === 'reject') ||
    (action === 'escalate' && team && note.trim()) ||
    (action === 'request' && asked.length > 0)

  const consequence: Record<Action, string> = {
    reject: `Blocks the account${pending ? `, cancels the pending ${eur(pending.amount)} payment` : ''} and freezes the cards. The customer gets a message to contact support.`,
    approve: `Closes the case${pending ? ` and releases the held ${eur(pending.amount)} payment` : ''}. The customer is not told about the review.`,
    escalate: 'The case moves to the specialist queue with your note. It leaves your queue.',
    request: `The customer gets an in-app message. The case waits ${deadline} for an answer, then comes back to the queue.`,
  }

  const submit = () => {
    if (action === 'reject' && !confirming) return setConfirming(true)
    const snapshot = c
    const map: Record<Action, { status: Status; text: string; toast: string; assignee?: string }> = {
      approve: { status: 'approved', text: `Approved. ${reason ?? 'No issue found.'}${note ? ` “${note}”` : ''}`, toast: `${c.id} approved` },
      reject: { status: 'rejected', text: `Confirmed fraud. ${block ? 'Account blocked.' : 'Account not blocked.'}${note ? ` “${note}”` : ''}`, toast: `${c.id} marked as fraud. Account blocked` },
      escalate: { status: 'escalated', text: `Escalated to ${team}. “${note}”`, toast: `${c.id} sent to ${team}`, assignee: team ?? undefined },
      request: { status: 'waiting', text: `Asked the customer: ${asked.join(', ').toLowerCase()}. Deadline ${deadline}.`, toast: `Request sent to ${c.user.name}` },
    }
    const m = map[action]
    const fb = aiRight ? ` AI feedback: ${aiRight}${tags.length ? ` (${tags.join(', ')})` : ''}.` : ''
    decide(c.id, { status: m.status, assignee: m.assignee, note: m.text + fb })
    const mineOpen = (x: Case) => x.assignee === ME.name && (x.status === 'in_review' || x.status === 'replied')
    // Next case: my own open cases first, then cases nobody has taken.
    const next = cases.filter((x) => x.id !== c.id && (mineOpen(x) || x.status === 'pending')).sort((a, b) => Number(mineOpen(b)) - Number(mineOpen(a)) || byPriority(a, b))[0]
    showToast({
      text: next ? `${m.toast}. Opened ${next.id}` : m.toast,
      undo: () => {
        restore(snapshot)
        go(`/case/${c.id}`)
      },
    })
    go(next ? `/case/${next.id}` : '/queue?view=open')
  }

  return (
    <div className="flex h-full animate-panel-in flex-col">
      <header className="flex h-14 shrink-0 items-center gap-2 border-b border-line px-4">
        <button onClick={() => go(`/case/${c.id}`)} className="flex size-7 items-center justify-center rounded-8 text-muted hover:bg-hover" aria-label="Back">
          <ArrowLeft className="size-4" />
        </button>
        <h3 className="text-14 font-medium">{meta.label}</h3>
        <span className="ml-auto text-muted">{c.id} · {c.user.name}</span>
      </header>

      <div className="min-h-0 flex-1 space-y-5 overflow-y-auto p-5">
        <p className={cx('rounded-8 px-3 py-3', action === 'reject' ? 'bg-risk-high-bg text-risk-high-ink' : 'bg-subtle text-ink-2')}>{consequence[action]}</p>

        {action === 'approve' && againstAi && (
          <Field label="Why is this safe?" hint={`The AI scored this case ${c.risk}%. A reason is required.`}>
            <div className="space-y-1">
              {approveReasons.map((r) => (
                <Radio key={r} checked={reason === r} onClick={() => setReason(r)}>{r}</Radio>
              ))}
            </div>
          </Field>
        )}

        {action === 'reject' && (
          <label className="flex items-start gap-2">
            <input type="checkbox" checked={block} onChange={(e) => setBlock(e.target.checked)} className="accent-ink" />
            <span>
              Block the account now
              <span className="block text-12 text-muted">Untick to only cancel the payments.</span>
            </span>
          </label>
        )}

        {action === 'escalate' && (
          <Field label="Send to">
            <div className="space-y-1">
              {teams.map((t) => (
                <Radio key={t.key} checked={team === t.key} onClick={() => setTeam(t.key)} sub={t.text}>{t.key}</Radio>
              ))}
            </div>
          </Field>
        )}

        {action === 'request' && (
          <>
            <Field label="What to ask the customer">
              <div className="flex flex-wrap gap-2">
                {asks.map((a) => (
                  <Chip key={a} on={asked.includes(a)} onClick={() => setAsked(asked.includes(a) ? asked.filter((x) => x !== a) : [...asked, a])}>{a}</Chip>
                ))}
              </div>
            </Field>
            <Field label="Answer within">
              <div className="flex gap-2">
                {['24 hours', '48 hours', '7 days'].map((d) => (
                  <Chip key={d} on={deadline === d} onClick={() => setDeadline(d)}>{d}</Chip>
                ))}
              </div>
            </Field>
            {asked.length > 0 && (
              <div className="rounded-8 border border-line p-3 text-12 text-ink-2">
                <p className="mb-1 text-muted">Message preview</p>
                Hi {c.user.name.split(' ')[0]}, we need a bit more information about your recent activity: {asked.join(', ').toLowerCase()}. Please reply in the app within {deadline}.
              </div>
            )}
          </>
        )}

        <Field label={action === 'escalate' ? 'Note for the specialist' : 'Note'} hint={action === 'escalate' || reason === 'Other' ? 'Required' : 'Optional. Saved in the case history.'}>
          <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={3} placeholder={action === 'escalate' ? 'What did you check, and what should they look at?' : 'Add context for the team'} className="w-full resize-none rounded-8 border border-line-strong px-3 py-2 outline-none placeholder:text-faint focus:border-ink" />
        </Field>

        <div className="border-t border-line pt-4">
          <p className="flex items-center gap-2 font-medium"><Sparkles className="size-4 text-muted" />Was the AI right?<span className="font-normal text-muted">Optional</span></p>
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

      <footer className="flex shrink-0 items-center justify-end gap-2 border-t border-line px-5 py-4">
        {confirming ? (
          <>
            <span className="mr-auto text-12 text-ink-2">Sure? You can undo for a few seconds.</span>
            <Button onClick={() => setConfirming(false)}>Back</Button>
            <Button variant="danger" onClick={submit}>Yes, confirm fraud</Button>
          </>
        ) : (
          <>
            <Button variant="ghost" onClick={() => go(`/case/${c.id}`)}>Cancel</Button>
            <Button variant={action === 'reject' ? 'danger' : 'primary'} disabled={!valid} onClick={submit}>
              {action === 'request' ? 'Send request' : meta.label}
            </Button>
          </>
        )}
      </footer>
    </div>
  )
}

export const closedTitle: Partial<Record<Status, string>> = { waiting: 'Waiting for the customer', escalated: 'With specialists', approved: 'Approved', rejected: 'Fraud confirmed' }

function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <div>
      <p className="font-medium">{label}</p>
      {hint && <p className="mb-2 text-12 text-muted">{hint}</p>}
      {!hint && <div className="mb-2" />}
      {children}
    </div>
  )
}

function Radio({ checked, onClick, children, sub }: { checked: boolean; onClick: () => void; children: ReactNode; sub?: string }) {
  return (
    <button onClick={onClick} className={cx('flex w-full items-start gap-2 rounded-8 border px-3 py-2 text-left', checked ? 'border-ink bg-subtle' : 'border-line hover:bg-subtle')}>
      {/* 16px circle drawn in a 20px-tall box, so it lines up with the first line of text. */}
      <svg viewBox="0 0 16 20" className={cx('h-5 w-4 shrink-0', checked ? 'text-ink' : 'text-line-strong')} aria-hidden>
        <circle cx="8" cy="10" r="7" fill="none" stroke="currentColor" />
        {checked && <circle cx="8" cy="10" r="4" fill="currentColor" />}
      </svg>
      <span>
        {children}
        {sub && <span className="block text-12 text-muted">{sub}</span>}
      </span>
    </button>
  )
}

function Chip({ on, onClick, children, full }: { on: boolean; onClick: () => void; children: ReactNode; full?: boolean }) {
  return (
    <button onClick={onClick} className={cx('h-7 rounded-8 border px-3 text-12 transition-colors', full && 'w-full', on ? 'border-ink bg-ink text-white' : 'border-line-strong text-ink-2 hover:bg-hover')}>
      {children}
    </button>
  )
}
