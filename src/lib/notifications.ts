import { useSyncExternalStore } from 'react'

// Notifications for the reviewer (made up). Read state lives here, shared by the sidebar, the phone bell and the page.
export type Notification = { id: string; kind: 'urgent' | 'time' | 'reply' | 'assigned'; title: string; text: string; time: string; caseId: string }

export const NOTIFICATIONS: Notification[] = [
  { id: 'n1', kind: 'urgent', title: 'New urgent case', text: 'Risk AI flagged an account takeover with a high score.', time: '2 min ago', caseId: 'C007' },
  { id: 'n2', kind: 'time', title: 'Time is running out', text: 'Only 12 minutes left to decide this case.', time: '5 min ago', caseId: 'C001' },
  { id: 'n3', kind: 'reply', title: 'Customer replied', text: 'The customer sent the documents you asked for.', time: '24 min ago', caseId: 'C008' },
  { id: 'n4', kind: 'assigned', title: 'Assigned to you', text: 'Omar Haddad handed this case to you.', time: '1 h ago', caseId: 'C002' },
]

let read = new Set<string>()
const listeners = new Set<() => void>()
const emit = () => listeners.forEach((l) => l())

export function markRead(id: string) {
  if (read.has(id)) return
  read = new Set(read).add(id)
  emit()
}
export function markAllRead() {
  read = new Set(NOTIFICATIONS.map((n) => n.id))
  emit()
}
export function useRead() {
  return useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l) }, () => read)
}
export const useUnread = () => {
  const r = useRead()
  return NOTIFICATIONS.filter((n) => !r.has(n.id)).length
}
