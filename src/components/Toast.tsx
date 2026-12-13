import { Check, Info, X } from 'lucide-react'
import { useEffect } from 'react'
import { useStore } from '../lib/store'

// Notification in the top right corner: green check for something done, grey info for a note.
// Full width on phones; on desktop only as wide as its text.
export function Toast() {
  const { toast, hideToast } = useStore()
  useEffect(() => {
    if (!toast) return
    const t = setTimeout(hideToast, toast.undo ? 5000 : 4000)
    return () => clearTimeout(t)
  }, [toast, hideToast])
  if (!toast) return null
  return (
    <div key={toast.id} role="status" className="fixed top-4 right-4 z-50 flex w-max max-w-90 animate-toast-in items-start gap-2 rounded-8 border border-line-strong bg-hover px-4 py-3 text-ink lg:py-2.5 shadow-lg max-lg:left-4 max-lg:w-auto max-lg:max-w-none">
      {toast.tone === 'success' ? (
        <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-safe text-white"><Check className="size-3" strokeWidth={3} /></span>
      ) : (
        <Info className="size-5 shrink-0 text-muted" />
      )}
      <p className="flex-1 text-14">{toast.text}</p>
      {toast.undo && (
        <button onClick={() => { toast.undo?.(); hideToast() }} className="-my-1 rounded-8 px-2 py-1 text-14 font-medium text-ink hover:bg-hover">
          Undo
        </button>
      )}
      <button onClick={hideToast} className="flex size-5 shrink-0 items-center justify-center rounded-4 text-muted hover:bg-hover hover:text-ink" aria-label="Close"><X className="size-4" /></button>
    </div>
  )
}
