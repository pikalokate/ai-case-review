import { useState, type ButtonHTMLAttributes, type ReactNode } from 'react'
import { Check } from 'lucide-react'
import { ME, riskLevel, statusLabel, TEAM, type Status } from '../data/cases'

const cx = (...c: (string | false | undefined)[]) => c.filter(Boolean).join(' ')
export { cx }

type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'secondary' | 'ghost' | 'danger'; size?: 'sm' | 'md' | 'lg' }
export function Button({ variant = 'secondary', size = 'md', className, ...p }: BtnProps) {
  return (
    <button
      {...p}
      className={cx(
        'inline-flex items-center justify-center gap-2 rounded-8 font-medium whitespace-nowrap outline-none transition-colors focus-visible:ring-2 focus-visible:ring-faint focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-25',
        size === 'sm' ? 'h-7 px-3 text-12' : size === 'lg' ? 'h-10 px-4 text-14' : 'h-8 px-3 text-14',
        variant === 'primary' && 'bg-ink text-white hover:bg-black',
        variant === 'danger' && 'bg-risk-high text-white hover:bg-risk-high-hover',
        variant === 'secondary' && 'border border-line-strong bg-white text-ink shadow-sm hover:border-faint',
        variant === 'ghost' && 'text-ink-2 hover:bg-hover',
        className,
      )}
    />
  )
}

const avatarSize = { xs: 'size-5 text-12', sm: 'size-6 text-12', lg: 'size-12 text-16' }

// One soft colour per teammate, so people are easy to tell apart. Teams and customers stay grey.
const personTone = ['bg-person-1-bg text-person-1', 'bg-person-2-bg text-person-2', 'bg-person-3-bg text-person-3', 'bg-person-4-bg text-person-4']
export const toneFor = (name?: string) => {
  const i = name ? TEAM.indexOf(name) : -1
  return i >= 0 ? personTone[i % personTone.length] : 'bg-avatar text-ink-2'
}

export function Avatar({ initials, size = 'sm', name }: { initials: string; size?: keyof typeof avatarSize; name?: string }) {
  return (
    <span className={cx('inline-flex shrink-0 items-center justify-center rounded-full font-medium', avatarSize[size], toneFor(name))}>
      {/* People show one letter; the big customer avatar keeps two. */}
      {size === 'lg' ? initials : initials[0]}
    </span>
  )
}

const riskTone = (r: number) => (r >= 80 ? 'high' : r >= 60 ? 'mid' : 'low')

// Plain text: icon + number (red only for high risk), then the level in grey.
// short: number only, without the level word (phones).
export function RiskBadge({ risk, short }: { risk: number; short?: boolean }) {
  const t = riskTone(risk)
  return (
    <span className="tnum inline-flex items-center gap-2">
      {/* Icon always dark grey; only the number turns red for high risk. */}
      <span className="inline-flex items-center gap-1 font-medium">
        <span className="text-muted"><RiskBars risk={risk} /></span>
        <span className={t === 'high' ? 'text-risk-high' : 'text-risk-low'}>{risk}%</span>
      </span>
      {!short && <span className="text-muted">{riskLevel(risk)}</span>}
    </span>
  )
}

// A 12, 16 or 20px icon: 1, 2 or 3 filled bars for low, medium and high risk.
export function RiskBars({ risk, size = 'sm' }: { risk: number; size?: 'sm' | 'md' | 'lg' }) {
  const n = risk >= 80 ? 3 : risk >= 60 ? 2 : 1
  return (
    <svg viewBox="0 0 12 12" className={size === 'lg' ? 'size-5' : size === 'md' ? 'size-4' : 'size-3'} fill="currentColor" aria-hidden>
      {[4, 8, 12].map((h, i) => (
        <rect key={h} x={i * 4 + 1} y={12 - h} width="2" height={h} rx="1" opacity={i < n ? 1 : 0.35} />
      ))}
    </svg>
  )
}

// Status pill: tinted background, black text, same shape for every status.
const statusTone: Record<Status, string> = {
  pending: 'bg-risk-low-bg',
  in_review: 'bg-warning-bg',
  waiting: 'bg-info-bg',
  escalated: 'bg-info-bg',
  approved: 'bg-safe-bg',
  rejected: 'bg-risk-high-bg',
}

// Status = where the case is in the work. Priority (Urgent) is shown separately.
// small: a tighter pill for phone rows.
export function StatusLabel({ status, small }: { status: Status; small?: boolean }) {
  return <span className={cx('inline-flex items-center rounded-4 text-12 whitespace-nowrap text-ink', small ? 'h-5 shrink-0 px-2' : 'h-6 px-2', statusTone[status])}>{statusLabel[status]}</span>
}

export function UrgentTag() {
  return (
    <span className="inline-flex h-6 items-center gap-2 rounded-4 bg-risk-high-bg px-2 text-12 font-medium text-ink">
      <span className="size-2 rounded-full bg-risk-high" />
      Urgent
    </span>
  )
}

// Card brand badge, 24×16 (drawn, not the official logo).
export function CardIcon() {
  return (
    <svg viewBox="0 0 24 16" className="h-4 w-6 shrink-0" aria-hidden>
      <rect width="24" height="16" rx="2" className="fill-card-visa" />
      <text x="12" y="11" textAnchor="middle" className="fill-white" fontSize="7" fontWeight="700" fontStyle="italic" fontFamily="Arial, sans-serif">VISA</text>
    </svg>
  )
}

export const initialsOf = (name: string) => name.split(' ').map((w) => w[0]).join('').slice(0, 2)

// short: avatar only, without the name (phones).
function Assignee({ who, short }: { who?: string; short?: boolean }) {
  return who ? (
    <>
      <Avatar size="xs" initials={initialsOf(who)} name={who} />
      {!short && <span className="truncate">{who}</span>}
    </>
  ) : (
    <>
      <span className="size-5 shrink-0 rounded-full border border-dashed border-faint group-hover:border-muted" />
      {!short && <span className="text-muted group-hover:text-ink">Unassigned</span>}
    </>
  )
}

// Click the assignee to change it, like Linear. Disabled for closed or waiting cases.
export function AssigneePicker({ who, onChange, disabled, short }: { who?: string; onChange: (who: string | null) => void; disabled?: boolean; short?: boolean }) {
  const [open, setOpen] = useState(false)
  if (disabled) return <span className="flex min-w-0 items-center gap-2" title={short ? who : undefined}><Assignee who={who} short={short} /></span>
  const options: (string | null)[] = [null, ...TEAM]
  return (
    <span className="relative min-w-0" onClick={(e) => e.stopPropagation()}>
      <button onClick={() => setOpen(!open)} aria-label={short ? who ?? 'Unassigned' : undefined} className="group flex h-8 max-w-full items-center gap-2">
        <Assignee who={who} short={short} />
      </button>
      {open && (
        <>
          <span className="fixed inset-0 z-10" onClick={() => setOpen(false)} />
          <span role="menu" className="absolute top-9 right-0 z-20 block w-56 animate-fade-in rounded-8 border border-line bg-white p-1 shadow-md">
            <span className="block px-2 py-1 text-12 text-muted">Assign to</span>
            {options.map((o) => (
              <button key={o ?? 'none'} onClick={() => { onChange(o); setOpen(false) }} className="flex h-8 w-full items-center gap-2 rounded-4 px-2 text-left text-14 hover:bg-hover">
                <Assignee who={o ?? undefined} />
                {o === ME.name && <span className="text-muted">(you)</span>}
                {(o ?? undefined) === who && <Check className="ml-auto size-4" />}
              </button>
            ))}
          </span>
        </>
      )}
    </span>
  )
}

// Small dark label on hover, with a little arrow pointing at the thing it explains.
// For icons and dots that have no text of their own.
// side 'top-end' lines the label up with the right edge, for things near the right side of the page.
export function Tooltip({ label, children, side = 'top' }: { label: string; children: ReactNode; side?: 'top' | 'top-end' | 'right' }) {
  return (
    <span className="group relative inline-flex max-w-full">
      {children}
      <span
        role="tooltip"
        className={cx(
          'pointer-events-none invisible absolute z-30 rounded-4 bg-ink px-2 py-1 text-12 whitespace-nowrap text-white opacity-0 shadow-md transition-opacity group-hover:visible group-hover:opacity-100',
          side === 'right' ? 'top-1/2 left-full ml-1 -translate-y-1/2' : side === 'top-end' ? 'right-0 bottom-full mb-2' : 'bottom-full left-1/2 mb-2 -translate-x-1/2',
        )}
      >
        <span className={cx('absolute size-2 rotate-45 bg-ink', side === 'right' ? 'top-1/2 -left-1 -translate-y-1/2' : side === 'top-end' ? 'right-4 -bottom-1' : '-bottom-1 left-1/2 -translate-x-1/2')} />
        <span className="relative">{label}</span>
      </span>
    </span>
  )
}
