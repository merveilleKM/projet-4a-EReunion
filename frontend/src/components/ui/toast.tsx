import { AlertTriangle, CheckCircle2 } from 'lucide-react'
import * as React from 'react'
import { ToastContext, type ToastApi } from './use-toast'

/**
 * Toast (Figma › Components › Toast) : retour d'action en bas à droite,
 * fond sombre, icône verte (succès) ou rouge (erreur), disparaît après 4 s.
 * La zone est "aria-live" : les lecteurs d'écran annoncent le message.
 * Le hook useToast() est dans use-toast.ts.
 */
type ToastType = 'success' | 'error'
interface ToastItem {
  id: number
  type: ToastType
  message: string
}

const DURATION_MS = 4000

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = React.useState<ToastItem[]>([])
  const nextId = React.useRef(0)

  const api = React.useMemo<ToastApi>(() => {
    const push = (type: ToastType, message: string) => {
      const id = nextId.current++
      setToasts((list) => [...list, { id, type, message }])
      window.setTimeout(() => setToasts((list) => list.filter((t) => t.id !== id)), DURATION_MS)
    }
    return { success: (m) => push('success', m), error: (m) => push('error', m) }
  }, [])

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div
        aria-live="polite"
        role="status"
        className="pointer-events-none fixed bottom-6 right-6 z-[60] flex flex-col items-end gap-2"
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            className="flex items-center gap-2.5 rounded-card bg-text px-4 py-3 text-body font-semibold text-surface shadow-dropdown"
          >
            {t.type === 'success' ? (
              <CheckCircle2 className="size-[18px] text-[#4ade80]" aria-hidden />
            ) : (
              <AlertTriangle className="size-[18px] text-[#f87171]" aria-hidden />
            )}
            {t.message}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  )
}
