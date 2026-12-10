import { useEffect, useRef } from 'react'
import {
  AlertCircle,
  ArrowRightLeft,
  Building2,
  CheckCircle2,
  Clock,
  FileText,
  Landmark,
  RotateCcw,
  ShieldCheck,
  X,
  Zap,
} from 'lucide-react'
import { formatCurrency, formatUtcTimestamp } from '../data/mockData'
import type { PayoutBatch } from '../types'

interface BatchDetailDrawerProps {
  batch: PayoutBatch | null
  onClose: () => void
  onRetry: (batchId: string) => void
  returnFocusTo?: HTMLElement | null
}

function getFocusableElements(container: HTMLElement): HTMLElement[] {
  return Array.from(
    container.querySelectorAll<HTMLElement>(
      'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
    )
  )
}

export function BatchDetailDrawer({
  batch,
  onClose,
  onRetry,
  returnFocusTo,
}: BatchDetailDrawerProps) {
  const drawerRef = useRef<HTMLDivElement>(null)
  const closeBtnRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!batch) return
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    closeBtnRef.current?.focus()

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        onClose()
        return
      }
      if (event.key === 'Tab' && drawerRef.current) {
        const focusables = getFocusableElements(drawerRef.current)
        if (focusables.length === 0) return
        const first = focusables[0]
        const last = focusables[focusables.length - 1]
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault()
          last.focus()
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault()
          first.focus()
        }
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.body.style.overflow = prevOverflow
      document.removeEventListener('keydown', handleKeyDown)
      if (returnFocusTo && document.contains(returnFocusTo)) {
        returnFocusTo.focus()
      }
    }
  }, [batch, onClose, returnFocusTo])

  if (!batch) return null

  const isNegative = batch.amount < 0

  return (
    <div
      className="drawer-backdrop"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <aside
        ref={drawerRef}
        className="detail-drawer"
        role="dialog"
        aria-modal="true"
        aria-labelledby="drawer-batch-title"
      >
        <div className="drawer-header">
          <div>
            <p className="drawer-eyebrow">Batch inspection &amp; audit trail</p>
            <h2 id="drawer-batch-title" className="drawer-title">
              {batch.id}
            </h2>
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            className="icon-btn"
            aria-label={`Close details for ${batch.id}`}
            onClick={onClose}
          >
            <X size={18} strokeWidth={1.75} aria-hidden="true" />
          </button>
        </div>

        <div className="drawer-body">
          {/* Top summary card */}
          <div className="drawer-summary-card">
            <div className="drawer-amount-row">
              <div>
                <span className="field-caption">
                  {isNegative ? 'Fee / clawback adjustment' : 'Disbursement amount'}
                </span>
                <p
                  className={`drawer-amount ${
                    isNegative ? 'amount-negative' : 'amount-positive'
                  }`}
                >
                  {formatCurrency(batch.amount, true)}
                </p>
              </div>
              <span className={`status-badge status-${batch.status.toLowerCase()}`}>
                {batch.status === 'Settled' && (
                  <CheckCircle2 size={14} strokeWidth={2} aria-hidden="true" />
                )}
                {batch.status === 'Processing' && (
                  <Clock size={14} strokeWidth={2} aria-hidden="true" />
                )}
                {batch.status === 'Failed' && (
                  <AlertCircle size={14} strokeWidth={2} aria-hidden="true" />
                )}
                <span>{batch.status}</span>
              </span>
            </div>

            {isNegative && (
              <p className="adjustment-note">
                Negative balance adjustment netted against merchant reserve.
              </p>
            )}
          </div>

          {/* Failed diagnosis & retry CTA */}
          {batch.status === 'Failed' && (
            <div className="failure-callout" role="alert">
              <div className="failure-callout-head">
                <AlertCircle size={18} strokeWidth={1.75} aria-hidden="true" />
                <div>
                  <h3 className="failure-title">
                    Clearing failure ·{' '}
                    <span className="mono-inline">{batch.failureCode}</span>
                  </h3>
                  <p className="failure-copy">{batch.failureReason}</p>
                </div>
              </div>
              <button
                type="button"
                className="btn btn-retry"
                onClick={() => onRetry(batch.id)}
              >
                <RotateCcw size={16} strokeWidth={2} aria-hidden="true" />
                <span>Retry payout batch</span>
              </button>
            </div>
          )}

          {/* Metadata specification grid */}
          <section className="drawer-section" aria-labelledby="drawer-meta-heading">
            <h3 id="drawer-meta-heading" className="drawer-section-title">
              Settlement specification
            </h3>
            <dl className="spec-grid">
              <div className="spec-item">
                <dt>
                  <Building2 size={14} strokeWidth={1.75} aria-hidden="true" />
                  <span>Merchant</span>
                </dt>
                <dd>
                  <span>{batch.merchant}</span>
                  <span className="tier-pill">{batch.merchantTier}</span>
                </dd>
              </div>

              <div className="spec-item">
                <dt>
                  <ArrowRightLeft size={14} strokeWidth={1.75} aria-hidden="true" />
                  <span>Corridor</span>
                </dt>
                <dd className="mono-inline">{batch.corridor}</dd>
              </div>

              <div className="spec-item">
                <dt>
                  <Zap size={14} strokeWidth={1.75} aria-hidden="true" />
                  <span>Payout rail</span>
                </dt>
                <dd>{batch.rail}</dd>
              </div>

              <div className="spec-item">
                <dt>
                  <Landmark size={14} strokeWidth={1.75} aria-hidden="true" />
                  <span>Clearing node</span>
                </dt>
                <dd>{batch.clearingBank}</dd>
              </div>

              <div className="spec-item spec-item-full">
                <dt>
                  <FileText size={14} strokeWidth={1.75} aria-hidden="true" />
                  <span>Reference note</span>
                </dt>
                <dd>
                  {batch.reference ? (
                    <span className="break-anywhere">{batch.reference}</span>
                  ) : (
                    <span className="empty-reference">No reference note recorded</span>
                  )}
                </dd>
              </div>

              <div className="spec-item spec-item-full">
                <dt>
                  <ShieldCheck size={14} strokeWidth={1.75} aria-hidden="true" />
                  <span>Created timestamp</span>
                </dt>
                <dd className="mono-inline">
                  <time dateTime={batch.createdAtIso}>
                    {formatUtcTimestamp(batch.createdAtIso)}
                  </time>{' '}
                  <span className="text-muted">({batch.createdRelative})</span>
                </dd>
              </div>
            </dl>
          </section>

          {/* Audit log */}
          <section className="drawer-section" aria-labelledby="drawer-audit-heading">
            <h3 id="drawer-audit-heading" className="drawer-section-title">
              Audit log ({batch.auditLog.length} events)
            </h3>
            <ol className="audit-timeline">
              {batch.auditLog.map((ev) => (
                <li key={ev.id} className={`audit-item audit-${ev.tone}`}>
                  <span className="audit-dot" aria-hidden="true" />
                  <div className="audit-content">
                    <div className="audit-top">
                      <span className="audit-action">{ev.action}</span>
                      <span className="audit-time">{ev.timestamp}</span>
                    </div>
                    <p className="audit-detail">{ev.detail}</p>
                    <p className="audit-actor">Actor: {ev.actor}</p>
                  </div>
                </li>
              ))}
            </ol>
          </section>
        </div>

        <div className="drawer-footer">
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            Close inspector
          </button>
          {batch.status === 'Failed' && (
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => onRetry(batch.id)}
            >
              <RotateCcw size={15} strokeWidth={2} aria-hidden="true" />
              <span>Retry batch</span>
            </button>
          )}
        </div>
      </aside>
    </div>
  )
}
