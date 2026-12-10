import { useEffect, useRef, useState } from 'react'
import { AlertCircle, Send, X } from 'lucide-react'
import { CORRIDORS, MERCHANTS } from '../data'
import type { Corridor, NewPayoutInput, PayoutRail } from '../types'
import { formatCurrency } from '../utils'

interface NewPayoutModalProps {
  open: boolean
  onClose: () => void
  onSubmit: (input: NewPayoutInput) => void
}

export function NewPayoutModal({ open, onClose, onSubmit }: NewPayoutModalProps) {
  const [merchantId, setMerchantId] = useState(MERCHANTS[0].id)
  const [corridor, setCorridor] = useState<Corridor>(MERCHANTS[0].defaultCorridor)
  const [amountRaw, setAmountRaw] = useState('')
  const [rail, setRail] = useState<PayoutRail>('Standard ACH/SEPA')
  const [reference, setReference] = useState('')
  const [amountError, setAmountError] = useState<string | null>(null)

  const modalRef = useRef<HTMLDivElement | null>(null)
  const amountInputRef = useRef<HTMLInputElement | null>(null)
  const previousFocusRef = useRef<HTMLElement | null>(null)

  const enterpriseMerchants = MERCHANTS.filter((m) => m.tier === 'Enterprise')
  const growthMerchants = MERCHANTS.filter((m) => m.tier === 'Growth')
  const hasUnsavedChanges = open && (amountRaw.trim().length > 0 || reference.trim().length > 0)

  useEffect(() => {
    if (!hasUnsavedChanges) return
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault()
      e.returnValue = ''
    }
    window.addEventListener('beforeunload', handleBeforeUnload)
    return () => window.removeEventListener('beforeunload', handleBeforeUnload)
  }, [hasUnsavedChanges])

  useEffect(() => {
    if (!open) return
    setAmountError(null)
    previousFocusRef.current = document.activeElement as HTMLElement | null
    modalRef.current?.focus()

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose()
        return
      }
      if (e.key === 'Tab' && modalRef.current) {
        const focusables = modalRef.current.querySelectorAll<HTMLElement>(
          'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
        )
        if (focusables.length === 0) return
        const first = focusables[0]
        const last = focusables[focusables.length - 1]
        if (
          e.shiftKey &&
          (document.activeElement === first || document.activeElement === modalRef.current)
        ) {
          e.preventDefault()
          last.focus()
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault()
          first.focus()
        }
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      previousFocusRef.current?.focus()
    }
  }, [open, onClose])

  if (!open) return null

  const handleMerchantChange = (nextId: string) => {
    setMerchantId(nextId)
    const found = MERCHANTS.find((m) => m.id === nextId)
    if (found) {
      setCorridor(found.defaultCorridor)
    }
  }

  const validateAmount = (raw: string): number | null => {
    const cleaned = raw.replace(/,/g, '').trim()
    if (!cleaned) {
      setAmountError('Enter a USD amount between $0.01 and $250,000 to schedule this batch.')
      return null
    }
    const parsed = Number(cleaned)
    if (!Number.isFinite(parsed) || parsed <= 0) {
      setAmountError('Enter a positive USD amount (for example, 12,500) to continue.')
      return null
    }
    if (parsed > 250000) {
      setAmountError('Lower the amount to $250,000 or split this payout into multiple batches.')
      return null
    }
    setAmountError(null)
    return Math.round(parsed * 100) / 100
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const validAmount = validateAmount(amountRaw)
    if (validAmount === null) {
      amountInputRef.current?.focus()
      return
    }

    onSubmit({
      merchantId,
      corridor,
      amount: validAmount,
      rail,
      reference: reference.trim(),
    })

    setAmountRaw('')
    setReference('')
    setRail('Standard ACH/SEPA')
    setAmountError(null)
    onClose()
  }

  const estimatedFee = formatCurrency(rail === 'Instant rail' ? 42 : 18.5)

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        ref={modalRef}
        tabIndex={-1}
        className="modal-card"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-title"
      >
        <div className="modal-header">
          <div className="modal-header-copy">
            <h2 id="modal-title" className="modal-title">
              Schedule Manual Payout
            </h2>
            <p className="modal-subtitle">
              Create an immediate disbursement batch outside the automated sweep schedule.
            </p>
          </div>
          <button
            type="button"
            className="icon-btn"
            onClick={onClose}
            aria-label="Close schedule manual payout modal"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="modal-form" noValidate>
          <div className="form-field">
            <label htmlFor="payout-merchant" className="form-label">
              Target Merchant
            </label>
            <select
              id="payout-merchant"
              name="merchantId"
              autoComplete="off"
              value={merchantId}
              onChange={(e) => handleMerchantChange(e.target.value)}
              className="form-control"
            >
              <optgroup label="Enterprise">
                {enterpriseMerchants.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name} ({m.destinationBank})
                  </option>
                ))}
              </optgroup>
              <optgroup label="Growth">
                {growthMerchants.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name} ({m.destinationBank})
                  </option>
                ))}
              </optgroup>
            </select>
          </div>

          <div className="form-row-2">
            <div className="form-field">
              <label htmlFor="payout-corridor" className="form-label">
                Settlement Corridor
              </label>
              <select
                id="payout-corridor"
                name="corridor"
                autoComplete="off"
                value={corridor}
                onChange={(e) => setCorridor(e.target.value as Corridor)}
                className="form-control"
              >
                {CORRIDORS.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-field">
              <label htmlFor="payout-amount" className="form-label">
                Payout Amount (<span translate="no">USD</span>)
              </label>
              <div className={`input-prefix-wrap ${amountError ? 'has-error' : ''}`}>
                <span className="input-prefix" aria-hidden="true">
                  $
                </span>
                <input
                  ref={amountInputRef}
                  id="payout-amount"
                  name="amount"
                  type="text"
                  inputMode="decimal"
                  autoComplete="off"
                  spellCheck={false}
                  value={amountRaw}
                  onChange={(e) => {
                    setAmountRaw(e.target.value)
                    if (amountError) setAmountError(null)
                  }}
                  placeholder="e.g. 25,000.00…"
                  className="form-control input-with-prefix tabular-nums"
                  aria-invalid={Boolean(amountError)}
                  aria-describedby={amountError ? 'amount-error' : 'amount-hint'}
                />
              </div>
              {amountError ? (
                <p id="amount-error" className="field-error" aria-live="polite">
                  <AlertCircle size={14} aria-hidden="true" />
                  <span>{amountError}</span>
                </p>
              ) : (
                <p id="amount-hint" className="field-hint">
                  Up to {formatCurrency(250000)} per manual batch.
                </p>
              )}
            </div>
          </div>

          <fieldset className="form-fieldset">
            <legend className="form-label">Payout Rail &amp; Priority</legend>
            <div className="rail-options">
              <label
                className={`rail-card ${rail === 'Standard ACH/SEPA' ? 'selected' : ''}`}
              >
                <input
                  type="radio"
                  name="payoutRail"
                  value="Standard ACH/SEPA"
                  checked={rail === 'Standard ACH/SEPA'}
                  onChange={() => setRail('Standard ACH/SEPA')}
                />
                <div className="rail-info">
                  <span className="rail-name">Standard ACH/SEPA</span>
                  <span className="rail-desc">
                    Clears in 1–2&nbsp;business days · {formatCurrency(18.5)} flat fee
                  </span>
                </div>
              </label>

              <label className={`rail-card ${rail === 'Instant rail' ? 'selected' : ''}`}>
                <input
                  type="radio"
                  name="payoutRail"
                  value="Instant rail"
                  checked={rail === 'Instant rail'}
                  onChange={() => setRail('Instant rail')}
                />
                <div className="rail-info">
                  <span className="rail-name">Instant rail</span>
                  <span className="rail-desc">
                    Priority clearing under 5&nbsp;min · {formatCurrency(42)} flat fee
                  </span>
                </div>
              </label>
            </div>
          </fieldset>

          <div className="form-field">
            <label htmlFor="payout-reference" className="form-label">
              Reference Note <span className="optional-tag">(Optional)</span>
            </label>
            <input
              id="payout-reference"
              name="reference"
              type="text"
              autoComplete="off"
              spellCheck={false}
              value={reference}
              onChange={(e) => setReference(e.target.value)}
              placeholder="e.g. INV-2026-409…"
              className="form-control"
              maxLength={40}
            />
          </div>

          <div className="modal-footer">
            <span className="fee-summary tabular-nums">Estimated rail fee: {estimatedFee}</span>
            <div className="modal-footer-actions">
              <button type="button" className="btn-secondary" onClick={onClose}>
                Cancel
              </button>
              <button type="submit" className="btn-primary">
                <Send size={15} aria-hidden="true" />
                <span>Schedule Payout</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  )
}
