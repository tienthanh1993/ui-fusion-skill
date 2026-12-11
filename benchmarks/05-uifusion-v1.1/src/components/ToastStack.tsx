import { useEffect, useRef } from 'react'
import { AlertCircle, AlertTriangle, CheckCircle2, Info, X } from 'lucide-react'
import type { ToastItem } from '../types'

interface ToastStackProps {
  toasts: ToastItem[]
  onDismiss: (id: string) => void
}

function ToastCard({
  toast,
  onDismiss,
}: {
  toast: ToastItem
  onDismiss: (id: string) => void
}) {
  const timerRef = useRef<number | null>(null)
  const remainingRef = useRef<number>(5200)
  const startedAtRef = useRef<number>(Date.now())

  // Never auto-dismiss errors or toasts carrying an interactive Undo action (WCAG 2.2.1)
  const shouldAutoDismiss =
    toast.tone !== 'error' && toast.tone !== 'warning' && !toast.onUndo

  const clearTimer = () => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current)
      timerRef.current = null
    }
  }

  const startTimer = () => {
    if (!shouldAutoDismiss) return
    clearTimer()
    startedAtRef.current = Date.now()
    timerRef.current = window.setTimeout(() => {
      onDismiss(toast.id)
    }, remainingRef.current)
  }

  const pauseTimer = () => {
    if (!shouldAutoDismiss) return
    clearTimer()
    const elapsed = Date.now() - startedAtRef.current
    remainingRef.current = Math.max(800, remainingRef.current - elapsed)
  }

  useEffect(() => {
    startTimer()
    return clearTimer
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [toast.id])

  const Icon =
    toast.tone === 'success'
      ? CheckCircle2
      : toast.tone === 'warning'
        ? AlertTriangle
        : toast.tone === 'error'
          ? AlertCircle
          : Info

  const role = toast.tone === 'error' || toast.tone === 'warning' ? 'alert' : 'status'

  return (
    <div
      className={`toast toast--${toast.tone}`}
      role={role}
      onMouseEnter={pauseTimer}
      onMouseLeave={startTimer}
      onFocus={pauseTimer}
      onBlur={startTimer}
    >
      <Icon size={18} className="toast__icon" aria-hidden="true" />
      <div className="toast__body">
        <p className="toast__title">{toast.title}</p>
        {toast.detail && <p className="toast__detail">{toast.detail}</p>}
      </div>
      <div className="toast__actions">
        {toast.onUndo && (
          <button
            type="button"
            className="toast__undo"
            onClick={() => {
              toast.onUndo?.()
              onDismiss(toast.id)
            }}
          >
            {toast.undoLabel ?? 'Undo'}
          </button>
        )}
        <button
          type="button"
          className="toast__dismiss"
          aria-label="Dismiss notification"
          onClick={() => onDismiss(toast.id)}
        >
          <X size={16} aria-hidden="true" />
        </button>
      </div>
    </div>
  )
}

export function ToastStack({ toasts, onDismiss }: ToastStackProps) {
  const visibleToasts = toasts.slice(0, 3)

  return (
    <div className="toast-region" aria-live="polite" aria-atomic="false">
      {visibleToasts.map((toast) => (
        <ToastCard key={toast.id} toast={toast} onDismiss={onDismiss} />
      ))}
    </div>
  )
}
