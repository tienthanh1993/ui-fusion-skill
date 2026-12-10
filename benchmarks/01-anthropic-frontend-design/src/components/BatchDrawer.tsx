import { useEffect, useRef } from 'react'
import { AlertTriangle, CheckCircle2, Clock, RotateCcw, X } from 'lucide-react'
import type { PayoutBatch } from '../types'
import { formatCurrency } from '../data/ledgerData'

interface BatchDrawerProps {
  batch: PayoutBatch | null
  onClose: () => void
  onRetry: (batchId: string) => void
}

export function BatchDrawer({ batch, onClose, onRetry }: BatchDrawerProps) {
  const closeBtnRef = useRef<HTMLButtonElement | null>(null)

  useEffect(() => {
    if (!batch) return
    closeBtnRef.current?.focus()

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [batch, onClose])

  if (!batch) return null

  const isNegative = batch.amount < 0

  return (
    <div className="drawer-backdrop" onClick={onClose}>
      <aside
        className="drawer-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="drawer-batch-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="drawer-header">
          <div>
            <div className="drawer-id-row">
              <span className="drawer-batch-id">{batch.id}</span>
              <span className={`status-stamp status-${batch.status.toLowerCase()}`}>
                {batch.status}
              </span>
            </div>
            <h2 id="drawer-batch-title" className="drawer-title">
              {batch.merchant}
            </h2>
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            className="icon-btn"
            onClick={onClose}
            aria-label="Close batch details"
          >
            <X size={18} strokeWidth={1.8} />
          </button>
        </div>

        <div className="drawer-body">
          <div className="drawer-amount-block">
            <span className="drawer-field-label">
              {isNegative ? 'Adjustment amount' : 'Disbursement amount'}
            </span>
            <div className={`drawer-amount ${isNegative ? 'is-negative' : ''}`}>
              {formatCurrency(batch.amount, true)}
            </div>
            {isNegative && (
              <p className="drawer-amount-note">
                Fee or clawback deduction applied against merchant settlement balance.
              </p>
            )}
          </div>

          {batch.status === 'Failed' && (
            <div className="drawer-failure-box" role="alert">
              <div className="drawer-failure-head">
                <AlertTriangle size={16} strokeWidth={2} />
                <span>Settlement did not complete</span>
              </div>
              <p className="drawer-failure-text">
                {batch.failureReason ||
                  'The receiving corridor did not acknowledge this instruction before cutoff.'}
              </p>
              <button
                type="button"
                className="btn-primary drawer-retry-btn"
                onClick={() => onRetry(batch.id)}
              >
                <RotateCcw size={15} strokeWidth={2} />
                Retry batch
              </button>
            </div>
          )}

          <dl className="drawer-meta-grid">
            <div className="drawer-meta-item">
              <dt>Corridor</dt>
              <dd>{batch.corridor}</dd>
            </div>
            <div className="drawer-meta-item">
              <dt>Merchant tier</dt>
              <dd>{batch.merchantTier}</dd>
            </div>
            <div className="drawer-meta-item">
              <dt>Payout rail</dt>
              <dd>{batch.rail}</dd>
            </div>
            <div className="drawer-meta-item">
              <dt>Applied FX rate</dt>
              <dd className="tabular">{batch.fxRate}</dd>
            </div>
            <div className="drawer-meta-item">
              <dt>Destination account</dt>
              <dd className="tabular">{batch.destinationAccount}</dd>
            </div>
            <div className="drawer-meta-item">
              <dt>Created</dt>
              <dd className="tabular">{batch.createdExact}</dd>
            </div>
            <div className="drawer-meta-item drawer-meta-full">
              <dt>Reference note</dt>
              <dd>
                {batch.reference ? (
                  batch.reference
                ) : (
                  <span className="empty-ref">No reference provided</span>
                )}
              </dd>
            </div>
          </dl>

          <section className="audit-section" aria-label="Audit log">
            <h3 className="audit-heading">Audit log</h3>
            <ol className="audit-list">
              {batch.auditLog.map((event) => (
                <li key={event.id} className={`audit-item tone-${event.tone || 'neutral'}`}>
                  <span className="audit-marker" aria-hidden="true">
                    {event.tone === 'success' ? (
                      <CheckCircle2 size={14} strokeWidth={2.2} />
                    ) : event.tone === 'error' ? (
                      <AlertTriangle size={14} strokeWidth={2.2} />
                    ) : (
                      <Clock size={14} strokeWidth={2.2} />
                    )}
                  </span>
                  <div className="audit-content">
                    <div className="audit-top">
                      <span className="audit-title">{event.title}</span>
                      <span className="audit-time tabular">{event.timestamp}</span>
                    </div>
                    <p className="audit-detail">{event.detail}</p>
                    <span className="audit-actor">{event.actor}</span>
                  </div>
                </li>
              ))}
            </ol>
          </section>
        </div>
      </aside>
    </div>
  )
}
