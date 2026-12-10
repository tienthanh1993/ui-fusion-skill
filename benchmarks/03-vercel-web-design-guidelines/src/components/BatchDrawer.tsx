import { useEffect, useRef } from 'react'
import { AlertTriangle, Building2, Clock, RefreshCw, X } from 'lucide-react'
import type { PayoutBatch } from '../types'
import { formatAuditTimestamp, formatCurrency, formatExactTimestamp } from '../utils'

interface BatchDrawerProps {
  batch: PayoutBatch | null
  onClose: () => void
  onRetryBatch: (batchId: string) => void
}

export function BatchDrawer({ batch, onClose, onRetryBatch }: BatchDrawerProps) {
  const drawerRef = useRef<HTMLElement | null>(null)
  const previousFocusRef = useRef<HTMLElement | null>(null)

  useEffect(() => {
    if (!batch) return

    previousFocusRef.current = document.activeElement as HTMLElement | null
    drawerRef.current?.focus()

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose()
        return
      }
      if (e.key === 'Tab' && drawerRef.current) {
        const focusables = drawerRef.current.querySelectorAll<HTMLElement>(
          'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
        )
        if (focusables.length === 0) return
        const first = focusables[0]
        const last = focusables[focusables.length - 1]
        if (e.shiftKey && (document.activeElement === first || document.activeElement === drawerRef.current)) {
          e.preventDefault()
          last.focus()
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault()
          first.focus()
        }
      }
    }

    window.addEventListener('keydown', handleKey)
    return () => {
      window.removeEventListener('keydown', handleKey)
      previousFocusRef.current?.focus()
    }
  }, [batch, onClose])

  if (!batch) return null

  return (
    <div className="drawer-backdrop" onClick={onClose}>
      <aside
        ref={drawerRef}
        tabIndex={-1}
        className="drawer-panel"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="drawer-title"
      >
        <div className="drawer-header">
          <div className="drawer-header-copy">
            <div className="drawer-eyebrow">
              <span className="batch-id" translate="no">
                {batch.id}
              </span>
              <span className={`status-badge status-${batch.status.toLowerCase()}`}>
                <span className="status-dot" aria-hidden="true" />
                {batch.status}
              </span>
            </div>
            <h2 id="drawer-title" className="drawer-title">
              {batch.merchantName}
            </h2>
          </div>
          <button
            type="button"
            className="icon-btn"
            onClick={onClose}
            aria-label="Close batch details"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <div className="drawer-body">
          <div className="drawer-amount-card">
            <div className="drawer-amount-label">
              {batch.amount < 0 ? 'Adjustment Amount' : 'Disbursement Amount'}
            </div>
            <div
              className={`drawer-amount-val tabular-nums ${batch.amount < 0 ? 'amount-negative' : ''}`}
            >
              {formatCurrency(batch.amount)}{' '}
              <span className="drawer-currency" translate="no">
                {batch.currency}
              </span>
            </div>
            <div className="drawer-amount-sub tabular-nums">
              <span translate="no">{batch.corridor}</span> · {batch.rail} · Fee{' '}
              {formatCurrency(batch.settlementFee)}
            </div>
          </div>

          {batch.status === 'Failed' && (
            <div className="drawer-failure-box" role="alert">
              <div className="drawer-failure-head">
                <AlertTriangle size={16} aria-hidden="true" />
                <span>Settlement Failed</span>
              </div>
              <p className="drawer-failure-text">
                {batch.failureReason ||
                  'Clearing rail rejected this instruction. Retry to queue a new settlement attempt.'}
              </p>
              <button
                type="button"
                className="btn-primary btn-retry"
                onClick={() => onRetryBatch(batch.id)}
              >
                <RefreshCw size={15} aria-hidden="true" />
                <span>Retry Settlement Batch</span>
              </button>
            </div>
          )}

          <div className="drawer-section">
            <h3 className="drawer-section-title">Settlement Details</h3>
            <dl className="detail-list">
              <div className="detail-row">
                <dt>Merchant tier</dt>
                <dd>{batch.merchantTier}</dd>
              </div>
              <div className="detail-row">
                <dt>Destination bank</dt>
                <dd className="detail-bank">
                  <Building2 size={14} aria-hidden="true" />
                  <span>{batch.destinationBank}</span>
                </dd>
              </div>
              <div className="detail-row">
                <dt>Corridor</dt>
                <dd translate="no">{batch.corridor}</dd>
              </div>
              <div className="detail-row">
                <dt>Payout rail</dt>
                <dd>{batch.rail}</dd>
              </div>
              <div className="detail-row">
                <dt>Reference note</dt>
                <dd className="detail-break">
                  {batch.reference ? (
                    <span translate="no">{batch.reference}</span>
                  ) : (
                    <span className="reference-empty">No reference</span>
                  )}
                </dd>
              </div>
              <div className="detail-row">
                <dt>Created</dt>
                <dd className="detail-time tabular-nums">
                  <Clock size={14} aria-hidden="true" />
                  <time dateTime={batch.createdAt}>
                    {batch.relativeTime} ({formatExactTimestamp(batch.createdAt)})
                  </time>
                </dd>
              </div>
            </dl>
          </div>

          <div className="drawer-section">
            <h3 className="drawer-section-title">Audit Log</h3>
            <ol className="audit-timeline">
              {batch.auditLog.map((ev) => (
                <li key={ev.id} className="audit-item">
                  <div className="audit-marker" aria-hidden="true" />
                  <div className="audit-content">
                    <div className="audit-head">
                      <span className="audit-action">{ev.action}</span>
                      <time dateTime={ev.timestamp} className="audit-time tabular-nums">
                        {formatAuditTimestamp(ev.timestamp)}
                      </time>
                    </div>
                    <p className="audit-detail">{ev.detail}</p>
                    <span className="audit-actor">Actor: {ev.actor}</span>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </aside>
    </div>
  )
}
