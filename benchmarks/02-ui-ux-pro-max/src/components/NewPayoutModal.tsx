import { useEffect, useRef, useState, type FormEvent } from 'react'
import { AlertCircle, AlertTriangle, Clock, Send, X, Zap } from 'lucide-react'
import { CORRIDORS, MERCHANTS, formatCurrency } from '../data/mockData'
import type { Corridor, MerchantOption, PayoutRail } from '../types'

export interface NewPayoutSubmission {
  merchant: MerchantOption
  corridor: Corridor
  amount: number
  rail: PayoutRail
  reference: string | null
}

interface NewPayoutModalProps {
  isOpen: boolean
  initialMerchantId?: string
  onClose: () => void
  onSubmit: (submission: NewPayoutSubmission) => void
  returnFocusTo?: HTMLElement | null
}

const MAX_PAYOUT_AMOUNT = 250000

function parseForgivingAmount(raw: string): number | null {
  const cleaned = raw.trim().replace(/[$,\s_]/g, '')
  if (!cleaned) return null
  // Allow optional leading minus so we can give a specific negative-amount message
  if (!/^-?\d+(\.\d{0,2})?$/.test(cleaned)) {
    return Number.NaN
  }
  return Number.parseFloat(cleaned)
}

function validateAmount(raw: string): string | null {
  const trimmed = raw.trim()
  if (!trimmed) {
    return 'Enter a payout amount between $1 and $250,000.'
  }
  const parsed = parseForgivingAmount(trimmed)
  if (parsed === null || Number.isNaN(parsed)) {
    return 'Enter a valid numeric USD amount (up to 2 decimal places, e.g., 14500 or 14,500.50).'
  }
  if (parsed <= 0) {
    return 'Amount must be greater than $0. Manual payouts cannot schedule zero or negative disbursements.'
  }
  if (parsed > MAX_PAYOUT_AMOUNT) {
    return 'Manual payouts are capped at $250,000.00 per batch. Split larger disbursements or use automated sweeps.'
  }
  return null
}

function getFocusableElements(container: HTMLElement): HTMLElement[] {
  return Array.from(
    container.querySelectorAll<HTMLElement>(
      'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
    )
  )
}

export function NewPayoutModal({
  isOpen,
  initialMerchantId,
  onClose,
  onSubmit,
  returnFocusTo,
}: NewPayoutModalProps) {
  const defaultMerchant =
    MERCHANTS.find((m) => m.id === initialMerchantId) ?? MERCHANTS[0]

  const [merchantId, setMerchantId] = useState<string>(defaultMerchant.id)
  const [corridor, setCorridor] = useState<Corridor>(defaultMerchant.defaultCorridor)
  const [amountInput, setAmountInput] = useState<string>('')
  const [rail, setRail] = useState<PayoutRail>('Standard ACH/SEPA')
  const [referenceInput, setReferenceInput] = useState<string>('')
  const [amountError, setAmountError] = useState<string | null>(null)
  const [submitAttempted, setSubmitAttempted] = useState<boolean>(false)

  const modalRef = useRef<HTMLDivElement>(null)
  const merchantSelectRef = useRef<HTMLSelectElement>(null)
  const errorSummaryRef = useRef<HTMLDivElement>(null)
  const amountInputRef = useRef<HTMLInputElement>(null)

  // Sync merchant selection when modal opens
  useEffect(() => {
    if (!isOpen) return
    const selected =
      MERCHANTS.find((m) => m.id === initialMerchantId) ?? MERCHANTS[0]
    setMerchantId(selected.id)
    setCorridor(selected.defaultCorridor)
    setAmountInput('')
    setRail('Standard ACH/SEPA')
    setReferenceInput('')
    setAmountError(null)
    setSubmitAttempted(false)
  }, [isOpen, initialMerchantId])

  // Focus trap, Esc close, body scroll lock, focus return (ui-ux-pro-max dialog-focus)
  useEffect(() => {
    if (!isOpen) return
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    merchantSelectRef.current?.focus()

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        onClose()
        return
      }
      if (event.key === 'Tab' && modalRef.current) {
        const focusables = getFocusableElements(modalRef.current)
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
  }, [isOpen, onClose, returnFocusTo])

  if (!isOpen) return null

  const enterpriseMerchants = MERCHANTS.filter((m) => m.tier === 'Enterprise')
  const growthMerchants = MERCHANTS.filter((m) => m.tier === 'Growth')

  const parsedPreview = parseForgivingAmount(amountInput)
  const validNumericPreview =
    parsedPreview !== null && !Number.isNaN(parsedPreview) && parsedPreview > 0
      ? parsedPreview
      : null
  const estimatedInstantFee =
    validNumericPreview !== null ? Number((validNumericPreview * 0.0015).toFixed(2)) : 0

  const handleMerchantChange = (nextId: string) => {
    setMerchantId(nextId)
    const found = MERCHANTS.find((m) => m.id === nextId)
    if (found) {
      setCorridor(found.defaultCorridor)
    }
  }

  const handleAmountChange = (value: string) => {
    setAmountInput(value)
    // ui-ux-pro-max error-clears-on-fix: once showing error, re-validate live so it clears immediately when valid
    if (amountError || submitAttempted) {
      setAmountError(validateAmount(value))
    }
  }

  const handleAmountBlur = () => {
    // ui-ux-pro-max no-premature-validation: only validate on blur if user entered something
    if (amountInput.trim() !== '') {
      setAmountError(validateAmount(amountInput))
    }
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setSubmitAttempted(true)

    const validationError = validateAmount(amountInput)
    if (validationError) {
      setAmountError(validationError)
      // Focus the error summary at top of form per ui-ux-pro-max error-summary rule
      requestAnimationFrame(() => {
        errorSummaryRef.current?.focus()
      })
      return
    }

    const numericAmount = parseForgivingAmount(amountInput)
    const targetMerchant =
      MERCHANTS.find((m) => m.id === merchantId) ?? MERCHANTS[0]
    if (numericAmount === null || Number.isNaN(numericAmount)) return

    const trimmedRef = referenceInput.trim()
    onSubmit({
      merchant: targetMerchant,
      corridor,
      amount: Math.round(numericAmount * 100) / 100,
      rail,
      reference: trimmedRef.length > 0 ? trimmedRef : null,
    })
  }

  return (
    <div
      className="modal-backdrop"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div
        ref={modalRef}
        className="modal-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="new-payout-title"
        aria-describedby="new-payout-desc"
      >
        <div className="modal-header">
          <div>
            <h2 id="new-payout-title" className="modal-title">
              Schedule manual payout
            </h2>
            <p id="new-payout-desc" className="modal-subtitle">
              Create an immediate disbursement batch with automated compliance screening.
            </p>
          </div>
          <button
            type="button"
            className="icon-btn"
            aria-label="Close schedule manual payout modal"
            onClick={onClose}
          >
            <X size={18} strokeWidth={1.75} aria-hidden="true" />
          </button>
        </div>

        <form className="modal-form" onSubmit={handleSubmit} noValidate>
          {/* Focusable Error Summary on failed submit */}
          {submitAttempted && amountError && (
            <div
              ref={errorSummaryRef}
              className="error-summary"
              role="alert"
              tabIndex={-1}
              aria-labelledby="error-summary-heading"
            >
              <div className="error-summary-head">
                <AlertCircle size={18} strokeWidth={2} aria-hidden="true" />
                <h3 id="error-summary-heading" className="error-summary-title">
                  Review required before scheduling
                </h3>
              </div>
              <ul className="error-summary-list">
                <li>
                  <a
                    href="#payout-amount"
                    onClick={(e) => {
                      e.preventDefault()
                      amountInputRef.current?.focus()
                    }}
                  >
                    {amountError}
                  </a>
                </li>
              </ul>
            </div>
          )}

          {/* Target Merchant grouped by tier */}
          <div className="form-field">
            <label htmlFor="payout-merchant" className="form-label">
              Target merchant <span className="required-mark" aria-hidden="true">*</span>
            </label>
            <select
              ref={merchantSelectRef}
              id="payout-merchant"
              className="form-select"
              value={merchantId}
              onChange={(e) => handleMerchantChange(e.target.value)}
              required
            >
              <optgroup label="Enterprise">
                {enterpriseMerchants.map((merchant) => (
                  <option key={merchant.id} value={merchant.id}>
                    {merchant.name} ({merchant.settlementAccount})
                  </option>
                ))}
              </optgroup>
              <optgroup label="Growth">
                {growthMerchants.map((merchant) => (
                  <option key={merchant.id} value={merchant.id}>
                    {merchant.name} ({merchant.settlementAccount})
                  </option>
                ))}
              </optgroup>
            </select>
            <p className="field-helper">
              Grouped by underwriting tier; selecting a merchant pre-fills its default corridor.
            </p>
          </div>

          {/* Settlement Corridor */}
          <div className="form-field">
            <label htmlFor="payout-corridor" className="form-label">
              Settlement corridor <span className="required-mark" aria-hidden="true">*</span>
            </label>
            <select
              id="payout-corridor"
              className="form-select mono-select"
              value={corridor}
              onChange={(e) => setCorridor(e.target.value as Corridor)}
              required
            >
              {CORRIDORS.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
            {corridor === 'US -> JP' ? (
              <p className="field-advisory" role="status">
                <AlertTriangle size={14} strokeWidth={2} aria-hidden="true" />
                <span>
                  US -&gt; JP is currently degraded (+42m latency). Batch will queue on fallback clearing.
                </span>
              </p>
            ) : (
              <p className="field-helper">
                All clearing rails on {corridor} are operating normally.
              </p>
            )}
          </div>

          {/* Payout Amount */}
          <div className="form-field">
            <label htmlFor="payout-amount" className="form-label">
              Payout amount (USD) <span className="required-mark" aria-hidden="true">*</span>
            </label>
            <div className={`currency-input-wrap ${amountError ? 'has-error' : ''}`}>
              <span className="currency-prefix" aria-hidden="true">
                $
              </span>
              <input
                ref={amountInputRef}
                id="payout-amount"
                name="amount"
                type="text"
                inputMode="decimal"
                autoComplete="off"
                placeholder="15,000.00"
                className="form-input currency-input"
                value={amountInput}
                onChange={(e) => handleAmountChange(e.target.value)}
                onBlur={handleAmountBlur}
                aria-required="true"
                aria-invalid={amountError ? 'true' : 'false'}
                aria-describedby={
                  amountError ? 'payout-amount-error payout-amount-hint' : 'payout-amount-hint'
                }
              />
            </div>
            {amountError && (
              <p id="payout-amount-error" className="field-error" role="alert">
                <AlertCircle size={14} strokeWidth={2} aria-hidden="true" />
                <span>{amountError}</span>
              </p>
            )}
            <p id="payout-amount-hint" className="field-helper">
              Positive USD amount up to $250,000. Commas and decimals are accepted.
            </p>
          </div>

          {/* Payout Rail / Priority */}
          <fieldset className="form-fieldset">
            <legend className="form-label">
              Payout rail &amp; priority <span className="required-mark" aria-hidden="true">*</span>
            </legend>
            <div className="rail-radio-grid">
              <label
                className={`rail-card ${
                  rail === 'Standard ACH/SEPA' ? 'is-selected' : ''
                }`}
              >
                <input
                  type="radio"
                  name="payoutRail"
                  value="Standard ACH/SEPA"
                  checked={rail === 'Standard ACH/SEPA'}
                  onChange={() => setRail('Standard ACH/SEPA')}
                  className="rail-radio-input"
                />
                <span className="rail-card-content">
                  <span className="rail-card-top">
                    <Clock size={16} strokeWidth={1.75} aria-hidden="true" />
                    <span className="rail-card-title">Standard ACH/SEPA</span>
                  </span>
                  <span className="rail-card-meta">
                    Next clearing window (T+1) · $0.00 priority fee
                  </span>
                </span>
              </label>

              <label
                className={`rail-card ${rail === 'Instant rail' ? 'is-selected' : ''}`}
              >
                <input
                  type="radio"
                  name="payoutRail"
                  value="Instant rail"
                  checked={rail === 'Instant rail'}
                  onChange={() => setRail('Instant rail')}
                  className="rail-radio-input"
                />
                <span className="rail-card-content">
                  <span className="rail-card-top">
                    <Zap size={16} strokeWidth={1.75} aria-hidden="true" />
                    <span className="rail-card-title">Instant rail</span>
                  </span>
                  <span className="rail-card-meta">
                    Sub-minute finality · 0.15% fee
                    {validNumericPreview !== null && validNumericPreview <= MAX_PAYOUT_AMOUNT
                      ? ` (${formatCurrency(estimatedInstantFee, true)})`
                      : ''}
                  </span>
                </span>
              </label>
            </div>
          </fieldset>

          {/* Optional reference */}
          <div className="form-field">
            <label htmlFor="payout-reference" className="form-label">
              Reference note <span className="optional-tag">(Optional)</span>
            </label>
            <input
              id="payout-reference"
              name="reference"
              type="text"
              maxLength={80}
              placeholder="e.g., INV-88501 May partner disbursement"
              className="form-input"
              value={referenceInput}
              onChange={(e) => setReferenceInput(e.target.value)}
            />
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary">
              <Send size={15} strokeWidth={2} aria-hidden="true" />
              <span>Schedule payout</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
