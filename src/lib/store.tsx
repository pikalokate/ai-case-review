import { createContext, useCallback, useContext, useEffect, useState, type Context, type ReactNode } from 'react'
import { bandOf, bandWhy, interpret, type AiMode } from './interpret'
import { cases as initial, isOpen, ME, type Case, type Correction, type HistoryItem, type Status } from '../data/cases'

// Hash routes keep every screen and state reachable by URL (works on GitHub Pages
// and makes each state easy to capture). Examples: #/queue?view=open, #/case/C003?panel=reject
export type Route = { path: string[]; query: URLSearchParams }

const parse = (): Route => {
  const [p, q = ''] = window.location.hash.replace(/^#\/?/, '').split('?')
  return { path: p ? p.split('/') : ['queue'], query: new URLSearchParams(q) }
}

export function useRoute() {
  const [route, setRoute] = useState(parse)
  useEffect(() => {
    const on = () => {
      setRoute(parse())
      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', on)
    return () => window.removeEventListener('hashchange', on)
  }, [])
  return route
}

// Which list a case was opened from: all cases, or only "Assigned to me". The case page's previous / next buttons stay inside it.
let caseScope: 'all' | 'mine' = 'all'
export const setCaseScope = (scope: 'all' | 'mine') => { caseScope = scope }
export const getCaseScope = () => caseScope

export const go = (to: string) => {
  // Leaving the case pages for anything other than the queue (search, notifications, AI page) goes back to all cases.
  if (!to.startsWith('/case') && !to.startsWith('/queue')) caseScope = 'all'
  window.location.hash = to
}

// success = something was done (green check); info = a neutral note.
export type Toast = { id: number; text: string; tone?: 'success' | 'info'; undo?: () => void }

type Decision = { status: Status; assignee?: string; note: string }

// Risk AI settings for the whole team, changed by the team lead on the AI page. The AI never decides alone, so that one isn't a setting.
export type AiSettings = {
  mode: AiMode
  suggestion: boolean
  summary: boolean
  rating: boolean
  drafts: boolean
  reason: boolean
  reasonFrom: number
  secondReview: boolean
  autoClose: boolean
  autoCloseBelow: number
  learnReviewed: boolean
  manualDeploy: boolean
}
export const DEFAULT_SETTINGS: AiSettings = {
  mode: 'medium', suggestion: true, summary: true, rating: true, drafts: true, reason: true, reasonFrom: 60, secondReview: true,
  autoClose: false, autoCloseBelow: 10, learnReviewed: true, manualDeploy: true,
}

type Store = {
  settings: AiSettings
  setSettings: (s: AiSettings) => void
  cases: Case[]
  decide: (id: string, d: Decision) => void
  restore: (snapshot: Case) => void
  correct: (id: string, target: string, text: string, scope: 'case' | 'lesson') => void
  assign: (id: string, who: string | null) => void
  release: (id: string) => void
  rate: (id: string, part: string, rating: 'up' | 'down' | null, detail?: string) => void
  toast: Toast | null
  showToast: (t: Omit<Toast, 'id'>) => void
  hideToast: () => void
  notice: (text: string, tone?: Toast['tone']) => void
}

// Keep the same context across live reloads, so editing code doesn't blank the page.
const Ctx: Context<Store | null> = import.meta.hot?.data.ctx ?? createContext<Store | null>(null)
if (import.meta.hot) import.meta.hot.data.ctx = Ctx

export function StoreProvider({ children }: { children: ReactNode }) {
  const [list, setList] = useState<Case[]>(initial)
  const [toast, setToast] = useState<Toast | null>(null)
  const [settings, setSettings] = useState<AiSettings>(DEFAULT_SETTINGS)
  const mode = settings.mode

  const decide = useCallback((id: string, d: Decision) => {
    setList((all) =>
      all.map((c) => {
        if (c.id !== id) return c
        const item: HistoryItem = { time: 'Just now', who: ME.name, text: d.note }
        return { ...c, status: d.status, assignee: d.assignee ?? ME.name, history: [...c.history, item] }
      }),
    )
  }, [])

  // Picking a reviewer puts the case in review; "Unassigned" puts it back in the queue.
  const assign = useCallback((id: string, who: string | null) => {
    setList((all) =>
      all.map((c) => {
        if (c.id !== id || !isOpen(c.status) || c.assignee === (who ?? undefined)) return c
        const text = who ? (who === ME.name ? 'Assigned the case to themselves.' : `Assigned the case to ${who}.`) : 'Unassigned the case.'
        return { ...c, status: who ? 'in_review' : 'pending', assignee: who ?? undefined, history: [...c.history, { time: 'Just now', who: ME.name, text }] }
      }),
    )
  }, [])

  // "Correct the AI": apply the prepared answer for this target (or a generic one),
  // recount the score from the signals and log who changed what.
  const correct = useCallback((id: string, target: string, text: string, scope: 'case' | 'lesson') => {
    setList((all) =>
      all.map((c) => {
        if (c.id !== id) return c
        // A prepared answer is used once; otherwise the note is read with simple rules, or gets the generic reply.
        const fix = c.fixes?.find((f) => f.target === target && !c.corrections?.some((x) => x.target === target && x.newSignal))
        const old = c.signals.find((x) => x.id === target)
        const read = !fix && old ? interpret(old, text) : null
        const newSignal = fix?.signal ?? read?.signal
        const signals = newSignal ? c.signals.map((x) => (x.id === newSignal.id ? newSignal : x)) : c.signals
        const risk = Math.max(0, Math.min(100, signals.reduce((n, x) => n + x.points, 0)))
        const label = target.startsWith('summary') ? 'a line of the AI summary' : `"${old?.title ?? 'a signal'}"`
        const correction: Correction = {
          id: (c.corrections?.length ?? 0) + 1,
          target,
          text,
          scope,
          reply: fix?.reply ?? read?.reply ?? GENERIC_REPLY,
          why: fix?.why ?? read?.why ?? '',
          oldRisk: c.risk,
          newRisk: risk,
          oldSignal: newSignal ? c.signals.find((x) => x.id === newSignal.id) : undefined,
          newSignal,
          summary: fix?.summary,
          before: c,
          at: Date.now(),
        }
        const where = scope === 'lesson' ? 'Sent to the AI team as a lesson.' : 'Only this case.'
        const score = risk !== c.risk ? ` Risk ${c.risk} → ${risk}.` : ''
        // The suggestion follows the score when a correction moves it into another band; the decision always stays with the reviewer.
        const band = bandOf(risk, mode)
        const moved = band !== bandOf(c.risk, mode)
        return {
          ...c,
          signals,
          risk,
          user: read?.kyc ? { ...c.user, kyc: read.kyc } : c.user,
          suggested: moved ? band : c.suggested,
          suggestedWhy: moved ? bandWhy[band] : c.suggestedWhy,
          corrections: [...(c.corrections ?? []), correction],
          history: [...c.history, { time: 'Just now', who: ME.name, text: `Corrected ${label}: “${text}”${score} ${where}` }],
        }
      }),
    )
  }, [mode])

  // Thumbs up or down on an AI answer; a thumbs down can carry reasons and a note. Logged in the Case log.
  const rate = useCallback((id: string, part: string, rating: 'up' | 'down' | null, detail?: string) => {
    const what = part === 'suggestion' ? 'the AI suggestion' : 'the AI summary'
    setList((all) =>
      all.map((c) => {
        if (c.id !== id) return c
        const ratings = { ...c.ratings }
        if (rating) ratings[part] = rating
        else delete ratings[part]
        const text = rating === 'up' ? `Marked ${what} as helpful.` : rating === 'down' ? `Marked ${what} as not helpful.${detail ? ` ${detail}` : ''}` : null
        return { ...c, ratings, history: text ? [...c.history, { time: 'Just now', who: ME.name, text }] : c.history }
      }),
    )
  }, [])

  const release = useCallback((id: string) => {
    setList((all) =>
      all.map((c) =>
        c.id === id && c.status === 'in_review' && c.assignee === ME.name
          ? { ...c, status: 'pending', assignee: undefined, history: [...c.history, { time: 'Just now', who: ME.name, text: 'Released the case back to the queue.' }] }
          : c,
      ),
    )
  }, [])

  const restore = useCallback((snap: Case) => {
    setList((all) => all.map((c) => (c.id === snap.id ? snap : c)))
  }, [])

  const showToast = useCallback((t: Omit<Toast, 'id'>) => setToast({ ...t, id: Date.now() }), [])
  const hideToast = useCallback(() => setToast(null), [])
  const notice = useCallback((text: string, tone: Toast['tone'] = 'info') => setToast({ id: Date.now(), text, tone }), [])

  return <Ctx.Provider value={{ settings, setSettings, cases: list, decide, restore, correct, assign, release, rate, toast, showToast, hideToast, notice }}>{children}</Ctx.Provider>
}

export const useStore = () => {
  const s = useContext(Ctx)
  if (!s) throw new Error('StoreProvider missing')
  return s
}

export const NOT_IN_PROTOTYPE = 'Not part of this prototype'

export const GENERIC_REPLY = "Thanks, noted for this case. The score didn't change, because this comment doesn't change any signal the score is based on."
