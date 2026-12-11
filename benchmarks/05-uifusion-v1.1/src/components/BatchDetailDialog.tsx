import { useEffect, useId, useRef, useState } from 'react'
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  RotateCw,
  Trash2,
  X,
} from 'lucide-react'
import type { PayoutBatch } from '../types'
import {
  formatCorridorDisplay,
  formatCurrencyExact,
  formatExactDateTime,
} from '../utils/format'

interface BatchDetailDialogProps {
  batch: PayoutBatch | null
  onClose: () => void
  onRetryBatch: (batchId: string) => void
  onCancelManualBatch: (batchId: string) => void
}

export function BatchDetailDialog({
  batch,
  onClose,
  onRetryBatch,
  onCancelManualBatch,
}: BatchDetailDialogProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null)
  const keepBtnRef = useRef<HTMLButtonElement | null>(null)
  const [confirmingCancel, setConfirmingCancel] = useState(false)
  const titleId = useId()

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return

    if (batch) {
      setConfirmingCancel(false)
      if (!dialog.open) {
        dialog.showModal()
      }
    } else if (dialog.open) {
      dialog.close()
    }
  }, [batch])

  useEffect(() => {
    if (confirmingCancel) {
      keepBtnRef.current?.focus()
    }
  }, [confirmingCancel])

  if (!batch) {
    return (
      <dialog
        ref={dialogRef}
        className="drawer-dialog"
        aria-labelledby={titleId}
        onClose={onClose}
      />
    )
  }

  const isNegative = batch.amount < 0

  return (
    <dialog
      ref={dialogRef}
      className="drawer-dialog"
      aria-labelledby={titleId}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === dialogRef.current) {
          dialogRef.current.close()
        }
      }}
    >
      <div className="drawer">
        <header className="drawer__header">
          <div className="drawer__heading-wrap">
            <h2 id={titleId} className="drawer__title">
              {batch.merchant}
            </h2>
            <p className="drawer__id tabular" translate="no">
              {batch.id} · {batch.merchantTier}
            </p>
          </div>

          <button
            type="button"
            className="icon-btn"
            aria-label="Close batch details"
            onClick={() => dialogRef.current?.close()}
          >
            <X size={18} aria-hidden="true" />
          </button>
        </header>

        <div className="drawer__body">
          <div className="drawer__hero-amount">
            <div className="drawer__amount-block">
              <span className="drawer__amount-label">
                {isNegative ? 'Adjustment amount' : 'Disbursement amount'}
              </span>
              <strong className={`drawer__amount tabular${isNegative ? ' is-negative' : ''}`}>
                {formatCurrencyExact(batch.amount, true)}
              </strong>
            </div>
            <span
              className={`status-pill ${
                batch.status === 'Settled'
                  ? 'status-pill--success'
                  : batch.status === 'Processing'
                    ? 'status-pill--info'
                    : 'status-pill--error'
              }`}
            >
              {batch.status === 'Settled' ? (
                <CheckCircle2 size={14} aria-hidden="true" />
              ) : batch.status === 'Processing' ? (
                <Clock size={14} aria-hidden="true" />
              ) : (
                <AlertCircle size={14} aria-hidden="true" />
              )}
              <span>{batch.status}</span>
            </span>
          </div>

          {batch.status === 'Failed' && batch.failureReason && (
            <div className="drawer-callout drawer-callout--error">
              <AlertCircle size={18} className="drawer-callout__icon" aria-hidden="true" />
              <div className="drawer-callout__copy">
                <p className="drawer-callout__title">Clearing failure</p>
                <p className="drawer-callout__text">{batch.failureReason}</p>
              </div>
            </div>
          )}

          <section className="drawer__section">
            <h3 className="drawer__section-title">Settlement details</h3>
            <dl className="detail-list">
              <div className="detail-list__row">
                <dt>Corridor</dt>
                <dd translate="no">{formatCorridorDisplay(batch.corridor)}</dd>
              </div>
              <div className="detail-list__row">
                <dt>Payout rail</dt>
                <dd>{batch.rail}</dd>
              </div>
              <div className="detail-list__row">
                <dt>Clearing partner</dt>
                <dd>{batch.clearingPartner}</dd>
              </div>
              <div className="detail-list__row">
                <dt>Trace ID</dt>
                <dd className="tabular" translate="no">
                  {batch.traceId}
                </dd>
              </div>
              <div className="detail-list__row">
                <dt>Reference note</dt>
                <dd>
                  {batch.reference ?? (
                    <span className="cell-empty" aria-label="No reference note">
                      —
                    </span>
                  )}
                </dd>
              </div>
              <div className="detail-list__row">
                <dt>Created</dt>
                <dd className="tabular">
                  <time dateTime={batch.createdAt}>{formatExactDateTime(batch.createdAt)}</time>
                </dd>
              </div>
            </dl>
          </section>

          <section className="drawer__section">
            <h3 className="drawer__section-title">Audit log</h3>
            <ol className="audit-timeline">
              {batch.auditLog.map((entry) => (
                <li key={entry.id} className={`audit-item audit-item--${entry.tone}`}>
                  <span className="audit-item__dot" aria-hidden="true" />
                  <div className="audit-item__content">
                    <div className="audit-item__top">
                      <span className="audit-item__actor">{entry.actor}</span>
                      <time dateTime={entry.timestamp} className="audit-item__time tabular">
                        {formatExactDateTime(entry.timestamp)}
                      </time>
                    </div>
                    <p className="audit-item__summary">{entry.summary}</p>
                  </div>
                </li>
              ))}
            </ol>
          </section>

          {confirmingCancel && (
            <div className="drawer-confirm" role="region" aria-label="Confirm payout cancellation">
              <p className="drawer-confirm__text">
                Cancel queued manual payout <span translate="no">{batch.id}</span> for{' '}
                {formatCurrencyExact(batch.amount)}? This removes it from the pending clearing queue.
              </p>
              <div className="drawer-confirm__actions">
                <button
                  ref={keepBtnRef}
                  type="button"
                  className="btn btn--secondary"
                  onClick={() => setConfirmingCancel(false)}
                >
                  Keep payout
                </button>
                <button
                  type="button"
                  className="btn btn--destructive"
                  onClick={() => {
                    onCancelManualBatch(batch.id)
                    dialogRef.current?.close()
                  }}
                >
                  Cancel payout
                </button>
              </div>
            </div>
          )}
        </div>

        <footer className="drawer__footer">
          {batch.status === 'Failed' && (
            <button
              type="button"
              className="btn btn--primary"
              onClick={() => onRetryBatch(batch.id)}
            >
              <RotateCw size={16} aria-hidden="true" />
              <span>Retry payout batch</span>
            </button>
          )}
          {batch.isManual && batch.status === 'Processing' && !confirmingCancel && (
            <button
              type="button"
              className="btn btn--destructive-ghost"
              onClick={() => setConfirmingCancel(true)}
            >
              <Trash2 size={16} aria-hidden="true" />
              <span>Cancel payout</span>
            </button>
          )}
          <button
            type="button"
            className="btn btn--secondary"
            onClick={() => dialogRef.current?.close()}
          >
            Close
          </button>
        </footer>
      </div>
    </dialog>
  )
}
