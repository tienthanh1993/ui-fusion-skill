import { useEffect, useRef, useState } from 'react'
import { AlertCircle, X } from 'lucide-react'
import type { Corridor, MerchantProfile, PayoutRail } from '../types'
import { CORRIDORS } from '../data/ledgerData'

export interface NewPayoutSubmission {
  merchant: MerchantProfile
  corridor: Corridor
  amount: number
  rail: PayoutRail
  reference: string
}

interface NewPayoutModalProps {
  isOpen: boolean
  merchants: MerchantProfile[]
  initialMerchantId?: string
  onClose: () => void
  onSubmit: (submission: NewPayoutSubmission) => void
}

const MAX_MANUAL_AMOUNT = 250_000

export function NewPayoutModal({
  isOpen,
  merchants,
  initialMerchantId,
  onClose,
  onSubmit,
}: NewPayoutModalProps) {
  const defaultMerchant =
    merchants.find((m) => m.id === initialMerchantId) || merchants[0]

  const [merchantId, setMerchantId] = useState<string>(defaultMerchant?.id || '')
  const [corridor, setCorridor] = useState<Corridor>(
    defaultMerchant?.primaryCorridor || 'US -> EU'
  )
  const [corridorTouched, setCorridorTouched] = useState(false)
  const [amountInput, setAmountInput] = useState('')
  const [reference, setReference] = useState('')
  const [rail, setRail] = useState<PayoutRail>('Standard ACH/SEPA')
  const [amountError, setAmountError] = useState<string | null>(null)
  const [submittedOnce, setSubmittedOnce] = useState(false)

  const modalRef = useRef<HTMLDivElement | null>(null)
  const firstInputRef = useRef<HTMLSelectElement | null>(null)

  useEffect(() => {
    if (!isOpen) return
    const target =
      merchants.find((m) => m.id === initialMerchantId) || merchants[0]
    if (target) {
      setMerchantId(target.id)
      setCorridor(target.primaryCorridor)
    }
    setCorridorTouched(false)
    setAmountInput('')
    setReference('')
    setRail('Standard ACH/SEPA')
    setAmountError(null)
    setSubmittedOnce(false)

    // Focus first interactive field cleanly
    const timer = window.setTimeout(() => {
      firstInputRef.current?.focus()
    }, 10)
    return () => window.clearTimeout(timer)
  }, [isOpen, initialMerchantId, merchants])

  useEffect(() => {
    if (!isOpen) return

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        onClose()
        return
      }

      if (event.key === 'Tab' && modalRef.current) {
        const focusables = modalRef.current.querySelectorAll<HTMLElement>(
          'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
        )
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

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isOpen, onClose])

  if (!isOpen) return null

  const enterpriseMerchants = merchants.filter((m) => m.tier === 'Enterprise')
  const growthMerchants = merchants.filter((m) => m.tier === 'Growth')

  function validateAmount(raw: string): { valid: boolean; value: number; error: string | null } {
    const cleaned = raw.replace(/[$,\s]/g, '').trim()
    if (!cleaned) {
      return {
        valid: false,
        value: 0,
        error: 'Enter a payout amount between $0.01 and $250,000.',
      }
    }
    if (!/^-?\d+(\.\d{1,2})?$/.test(cleaned)) {
      return {
        valid: false,
        value: 0,
        error: 'Enter a valid dollar amount with up to two decimal places.',
      }
    }
    const parsed = Number(cleaned)
    if (!Number.isFinite(parsed) || parsed <= 0) {
      return {
        valid: false,
        value: 0,
        error: 'Payout amount must be greater than $0.',
      }
    }
    if (parsed > MAX_MANUAL_AMOUNT) {
      return {
        valid: false,
        value: parsed,
        error: 'Manual payouts cannot exceed $250,000. Split larger disbursements into separate batches.',
      }
    }
    return { valid: true, value: parsed, error: null }
  }

  function handleMerchantChange(nextId: string) {
    setMerchantId(nextId)
    const found = merchants.find((m) => m.id === nextId)
    if (found && !corridorTouched) {
      setCorridor(found.primaryCorridor)
    }
  }

  function handleAmountChange(nextVal: string) {
    setAmountInput(nextVal)
    if (submittedOnce || amountError) {
      const check = validateAmount(nextVal)
      setAmountError(check.error)
    }
  }

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault()
    setSubmittedOnce(true)
    const check = validateAmount(amountInput)
    if (!check.valid) {
      setAmountError(check.error)
      return
    }
    const merchant = merchants.find((m) => m.id === merchantId)
    if (!merchant) return

    onSubmit({
      merchant,
      corridor,
      amount: check.value,
      rail,
      reference: reference.trim(),
    })
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        ref={modalRef}
        className="modal-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-payout-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <div>
            <h2 id="modal-payout-title" className="modal-title">
              Schedule manual payout
            </h2>
            <p className="modal-subtitle">
              Disbursement queues immediately into active clearing batches.
            </p>
          </div>
          <button
            type="button"
            className="icon-btn"
            onClick={onClose}
            aria-label="Close schedule payout dialog"
          >
            <X size={18} strokeWidth={1.8} />
          </button>
        </div>

        <form className="modal-form" onSubmit={handleSubmit} noValidate>
          <div className="form-field">
            <label htmlFor="payout-merchant" className="form-label">
              Target merchant
            </label>
            <select
              ref={firstInputRef}
              id="payout-merchant"
              className="form-select"
              value={merchantId}
              onChange={(e) => handleMerchantChange(e.target.value)}
            >
              <optgroup label="Enterprise">
                {enterpriseMerchants.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name} ({m.settlementAccount.slice(0, 4)} … {m.settlementAccount.slice(-4)})
                  </option>
                ))}
              </optgroup>
              <optgroup label="Growth">
                {growthMerchants.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name} ({m.settlementAccount.slice(0, 4)} … {m.settlementAccount.slice(-4)})
                  </option>
                ))}
              </optgroup>
            </select>
          </div>

          <div className="form-row-two">
            <div className="form-field">
              <label htmlFor="payout-corridor" className="form-label">
                Settlement corridor
              </label>
              <select
                id="payout-corridor"
                className="form-select"
                value={corridor}
                onChange={(e) => {
                  setCorridor(e.target.value as Corridor)
                  setCorridorTouched(true)
                }}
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
                Payout amount (USD)
              </label>
              <div className={`currency-input-wrap ${amountError ? 'has-error' : ''}`}>
                <span className="currency-prefix" aria-hidden="true">
                  $
                </span>
                <input
                  id="payout-amount"
                  type="text"
                  inputMode="decimal"
                  className="form-input currency-input"
                  placeholder="25,000.00"
                  value={amountInput}
                  onChange={(e) => handleAmountChange(e.target.value)}
                  aria-invalid={amountError ? 'true' : 'false'}
                  aria-describedby={amountError ? 'payout-amount-error' : 'payout-amount-hint'}
                />
              </div>
              {amountError ? (
                <p id="payout-amount-error" className="form-error" role="alert">
                  <AlertCircle size={14} strokeWidth={2} />
                  <span>{amountError}</span>
                </p>
              ) : (
                <p id="payout-amount-hint" className="form-hint">
                  Up to $250,000 per manual batch.
                </p>
              )}
            </div>
          </div>

          {corridor === 'US -> JP' && (
            <div className="modal-corridor-advisory" role="note">
              US -&gt; JP settlements currently face elevated correspondent delays (35 to 50 minutes above normal).
            </div>
          )}

          <div className="form-field">
            <label htmlFor="payout-reference" className="form-label">
              Reference note <span className="form-label-optional">(optional)</span>
            </label>
            <input
              id="payout-reference"
              type="text"
              maxLength={80}
              className="form-input"
              placeholder="Invoice batch or reconciliation note"
              value={reference}
              onChange={(e) => setReference(e.target.value)}
            />
          </div>

          <fieldset className="form-fieldset">
            <legend className="form-label">Payout rail</legend>
            <div className="rail-options">
              <label className={`rail-option ${rail === 'Standard ACH/SEPA' ? 'is-selected' : ''}`}>
                <input
                  type="radio"
                  name="payout-rail"
                  value="Standard ACH/SEPA"
                  checked={rail === 'Standard ACH/SEPA'}
                  onChange={() => setRail('Standard ACH/SEPA')}
                />
                <span className="rail-option-body">
                  <span className="rail-option-title">Standard ACH/SEPA</span>
                  <span className="rail-option-desc">
                    Clears on next corridor window (1–2 business days), standard rate
                  </span>
                </span>
              </label>

              <label className={`rail-option ${rail === 'Instant rail' ? 'is-selected' : ''}`}>
                <input
                  type="radio"
                  name="payout-rail"
                  value="Instant rail"
                  checked={rail === 'Instant rail'}
                  onChange={() => setRail('Instant rail')}
                />
                <span className="rail-option-body">
                  <span className="rail-option-title">Instant rail</span>
                  <span className="rail-option-desc">
                    Priority settlement in under 15 minutes, $18 rail fee
                  </span>
                </span>
              </label>
            </div>
          </fieldset>

          <div className="modal-footer">
            <button type="button" className="btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn-primary">
              Schedule payout
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
