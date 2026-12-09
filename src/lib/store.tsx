import { createContext, useCallback, useContext, useEffect, useState, type Context, type ReactNode } from 'react'
import { cases as initial, isOpen, ME, type Case, type HistoryItem, type Status } from '../data/cases'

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

export const go = (to: string) => {
  window.location.hash = to
}

export type Toast = { id: number; text: string; undo?: () => void }

type Decision = { status: Status; assignee?: string; note: string }

type Store = {
  cases: Case[]
  decide: (id: string, d: Decision) => void
  restore: (snapshot: Case) => void
  claim: (id: string) => void
  assign: (id: string, who: string | null) => void
  release: (id: string) => void
  toast: Toast | null
  showToast: (t: Omit<Toast, 'id'>) => void
  hideToast: () => void
  notice: (text: string) => void
}

// Keep the same context across live reloads, so editing code doesn't blank the page.
const Ctx: Context<Store | null> = import.meta.hot?.data.ctx ?? createContext<Store | null>(null)
if (import.meta.hot) import.meta.hot.data.ctx = Ctx

export function StoreProvider({ children }: { children: ReactNode }) {
  const [list, setList] = useState<Case[]>(initial)
  const [toast, setToast] = useState<Toast | null>(null)

  const decide = useCallback((id: string, d: Decision) => {
    setList((all) =>
      all.map((c) => {
        if (c.id !== id) return c
        const item: HistoryItem = { time: 'Just now', who: ME.name, text: d.note }
        return { ...c, status: d.status, assignee: d.assignee ?? ME.name, history: [...c.history, item] }
      }),
    )
  }, [])

  // Opening a pending case assigns it to you, so other reviewers see it's taken.
  const claim = useCallback((id: string) => {
    setList((all) =>
      all.map((c) =>
        c.id === id && c.status === 'pending' && !c.assignee
          ? { ...c, status: 'in_review', assignee: ME.name, history: [...c.history, { time: 'Just now', who: ME.name, text: 'Picked up the case.' }] }
          : c,
      ),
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
  const notice = useCallback((text: string) => setToast({ id: Date.now(), text }), [])

  return <Ctx.Provider value={{ cases: list, decide, restore, claim, assign, release, toast, showToast, hideToast, notice }}>{children}</Ctx.Provider>
}

export const useStore = () => {
  const s = useContext(Ctx)
  if (!s) throw new Error('StoreProvider missing')
  return s
}

export const NOT_IN_PROTOTYPE = 'Not part of this prototype'
