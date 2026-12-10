import { useEffect, useRef } from 'react'
import { AlertCircle, CheckCircle2, Clock, RotateCw, X } from 'lucide-react'
import {
  type PayoutBatch,
  formatCurrency,
  formatExactUtc,
  formatRelativeTime,
} from '../data/ledgerData'

interface BatchDrawerProps {
  batch: PayoutBatch | null
  onClose: () => void
  onRetry: (batchId: string) => void
}

export function BatchDrawer({ batch, onClose, onRetry }: BatchDrawerProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null)
  const closeBtnRef = useRef<HTMLButtonElement | null>(null)

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return

    if (batch) {
      if (!dialog.open) {
        dialog.showModal()
      }
      closeBtnRef.current?.focus()
    } else if (dialog.open) {
      dialog.close()
    }
  }, [batch])

  const handleBackdropClick = (e: React.MouseEvent<HTMLDialogElement>) => {
    if (e.target === dialogRef.current) {
      onClose()
    }
  }

  return (
    <dialog
      ref={dialogRef}
      className="drawer-dialog"
      aria-labelledby="drawer-batch-title"
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
      onClick={handleBackdropClick}
    >
      {batch && (
        <div className="drawer-sheet">
          <div className="drawer-header">
            <div className="drawer-header__titles">
              <h2 id="drawer-batch-title" className="section-heading">
                {batch.merchantName}
              </h2>
              <p className="drawer-meta num-inline">
                {batch.id}, {batch.merchantTier} tier
              </p>
            </div>
            <button
              ref={closeBtnRef}
              type="button"
              className="icon-btn"
              aria-label="Close batch details"
              onClick={onClose}
            >
              <X size={18} aria-hidden="true" />
            </button>
          </div>

          <div className="drawer-body">
            <div className="drawer-summary-strip">
              <div className="drawer-amount-block">
                <span className="detail-label">Batch amount</span>
                <p
                  className={`drawer-amount num-inline ${
                    batch.amountUsd < 0 ? 'amount-negative' : ''
                  }`}
                >
                  {formatCurrency(batch.amountUsd)}
                </p>
              </div>
              <span className={`status-pill status-pill--${batch.status.toLowerCase()}`}>
                {batch.status === 'Settled' && <CheckCircle2 size={14} aria-hidden="true" />}
                {batch.status === 'Processing' && <Clock size={14} aria-hidden="true" />}
                {batch.status === 'Failed' && <AlertCircle size={14} aria-hidden="true" />}
                <span>{batch.status}</span>
              </span>
            </div>

            {batch.status === 'Failed' && (
              <div className="inline-callout inline-callout--error" role="alert">
                <AlertCircle size={18} className="callout-icon" aria-hidden="true" />
                <div className="callout-content">
                  <p className="callout-title">Settlement failed and requires retry</p>
                  <p className="callout-body">
                    {batch.failureReason ??
                      'The upstream clearing gateway rejected this payout batch. Review corridor health and queue a retry.'}
                  </p>
                  <div className="callout-actions">
                    <button
                      type="button"
                      className="btn btn--primary"
                      onClick={() => onRetry(batch.id)}
                    >
                      <RotateCw size={16} aria-hidden="true" />
                      <span>Retry batch</span>
                    </button>
                  </div>
                </div>
              </div>
            )}

            <dl className="detail-grid">
              <div className="detail-pair">
                <dt className="detail-label">Corridor</dt>
                <dd className="detail-value">{batch.corridor}</dd>
              </div>
              <div className="detail-pair">
                <dt className="detail-label">Settlement rail</dt>
                <dd className="detail-value">{batch.rail}</dd>
              </div>
              <div className="detail-pair">
                <dt className="detail-label">Reference note</dt>
                <dd className="detail-value">
                  {batch.reference ? (
                    batch.reference
                  ) : (
                    <span className="cell-empty" aria-label="No reference note">
                      —
                    </span>
                  )}
                </dd>
              </div>
              <div className="detail-pair">
                <dt className="detail-label">Created</dt>
                <dd className="detail-value num-inline">
                  <time dateTime={batch.createdAtIso} title={formatExactUtc(batch.createdAtIso)}>
                    {formatExactUtc(batch.createdAtIso)} ({formatRelativeTime(batch.createdAtIso)})
                  </time>
                </dd>
              </div>
            </dl>

            <div className="audit-section">
              <h3 className="subsection-heading">Audit log</h3>
              <ol className="audit-timeline">
                {batch.auditLog.map((event) => (
                  <li key={event.id} className="audit-item">
                    <div className="audit-item__top">
                      <strong className="audit-item__action">{event.action}</strong>
                      <time
                        className="audit-item__time num-inline"
                        dateTime={event.timestampIso}
                        title={formatExactUtc(event.timestampIso)}
                      >
                        {formatExactUtc(event.timestampIso)}
                      </time>
                    </div>
                    <p className="audit-item__actor">Actor: {event.actor}</p>
                    <p className="audit-item__detail">{event.detail}</p>
                  </li>
                ))}
              </ol>
            </div>
          </div>

          <div className="drawer-footer">
            <button type="button" className="btn btn--secondary" onClick={onClose}>
              Close
            </button>
          </div>
        </div>
      )}
    </dialog>
  )
}
