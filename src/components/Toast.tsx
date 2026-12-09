import { X } from 'lucide-react'
import { useEffect } from 'react'
import { useStore } from '../lib/store'

export function Toast() {
  const { toast, hideToast } = useStore()
  useEffect(() => {
    if (!toast) return
    const t = setTimeout(hideToast, toast.undo ? 8000 : 3000)
    return () => clearTimeout(t)
  }, [toast, hideToast])
  if (!toast) return null
  return (
    <div key={toast.id} className="fixed bottom-5 animate-toast-in left-1/2 z-50 flex -translate-x-1/2 items-center gap-3 rounded-8 bg-ink py-2 pr-2 pl-4 text-white shadow-md">
      <span>{toast.text}</span>
      {toast.undo && (
        <button onClick={() => { toast.undo?.(); hideToast() }} className="rounded-8 px-2 py-1 font-medium text-white underline-offset-2 hover:bg-on-dark-hover">
          Undo
        </button>
      )}
      <button onClick={hideToast} className="flex size-6 items-center justify-center rounded-8 text-on-dark-muted hover:bg-on-dark-hover" aria-label="Close"><X className="size-4" /></button>
    </div>
  )
}
