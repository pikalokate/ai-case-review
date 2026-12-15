import { Bell } from 'lucide-react'
import { NOT_IN_PROTOTYPE, useStore } from '../lib/store'

// The notifications bell in the phone top bar. Notifications are not part of this prototype.
export function TopTools() {
  const { notice } = useStore()
  return (
    <button onClick={() => notice(NOT_IN_PROTOTYPE)} className="relative flex size-9 items-center justify-center rounded-8 text-muted hover:bg-hover hover:text-ink" aria-label="Notifications">
      <Bell className="size-5" />
    </button>
  )
}
