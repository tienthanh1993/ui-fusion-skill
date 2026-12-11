import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { AlertTriangle, X } from 'lucide-react'
import type { Corridor, MerchantAccount, PayoutRail } from '../types'
import { CORRIDORS } from '../data/ledgerData'
import { formatCorridorDisplay } from '../utils/format'

export interface NewPayoutSubmission {
  merchant: MerchantAccount
  corridor: Corridor
  amount: number
  rail: PayoutRail
  reference: string | null
}

interface NewPayoutModalProps {
  open: boolean
  merchants: MerchantAccount[]
  initialMerchantName?: string | null
  onClose: () => void
  onSubmit: (submission: NewPayoutSubmission) => void
}

const MAX_MANUAL_PAYOUT = 250_000

function parseAmountValue(raw: string): number | null {
  const cleaned = raw.replace(/[$,\s]/g, '').trim()
  if (!cleaned) return null
  if (!/^-?\d+(\.\d{1,2})?$/.test(cleaned)) return Number.NaN
  return Number(cleaned)
}

function validateAmount(raw: string): string | null {
  const trimmed = raw.trim()
  if (!trimmed) {
    return 'Enter a payout amount between $0.01 and $250,000.'
  }
  const parsed = parseAmountValue(trimmed)
  if (parsed === null || Number.isNaN(parsed)) {
    return 'Enter a valid numeric amount using digits and up to two decimals (for example, 12500.00).'
  }
  if (parsed <= 0) {
    return 'Payout amount must be greater than $0.00.'
  }
  if (parsed > MAX_MANUAL_PAYOUT) {
    return 'Manual payouts cannot exceed $250,000 per batch. Split larger disbursements across multiple batches.'
  }
  return null
}

export function NewPayoutModal({
  open,
  merchants,
  initialMerchantName,
  onClose,
  onSubmit,
}: NewPayoutModalProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null)
  const merchantSelectRef = useRef<HTMLSelectElement | null>(null)
  const amountInputRef = useRef<HTMLInputElement | null>(null)

  const titleId = useId()
  const merchantId = useId()
  const corridorId = useId()
  const amountId = useId()
  const amountErrorId = useId()
  const amountHintId = useId()
  const referenceId = useId()

  const defaultMerchant = useMemo(() => {
    if (initialMerchantName) {
      const found = merchants.find((m) => m.name === initialMerchantName)
      if (found) return found
    }
    return merchants[0]
  }, [initialMerchantName, merchants])

  const [selectedMerchantId, setSelectedMerchantId] = useState<string>(defaultMerchant.id)
  const [corridor, setCorridor] = useState<Corridor>(defaultMerchant.defaultCorridor)
  const [amountInput, setAmountInput] = useState<string>('')
  const [rail, setRail] = useState<PayoutRail>('Standard ACH/SEPA')
  const [referenceInput, setReferenceInput] = useState<string>('')
  const [amountError, setAmountError] = useState<string | null>(null)
  const [amountTouched, setAmountTouched] = useState<boolean>(false)
  const [showDiscardConfirm, setShowDiscardConfirm] = useState<boolean>(false)
  const [submitting, setSubmitting] = useState<boolean>(false)

  const enterpriseMerchants = useMemo(
    () => merchants.filter((m) => m.tier === 'Enterprise'),
    [merchants]
  )
  const growthMerchants = useMemo(
    () => merchants.filter((m) => m.tier === 'Growth'),
    [merchants]
  )

  const isDirty =
    amountInput.trim().length > 0 ||
    referenceInput.trim().length > 0 ||
    rail !== 'Standard ACH/SEPA' ||
    selectedMerchantId !== defaultMerchant.id ||
    corridor !== defaultMerchant.defaultCorridor

  // Sync open state with native <dialog>.showModal()
  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return

    if (open) {
      setSelectedMerchantId(defaultMerchant.id)
      setCorridor(defaultMerchant.defaultCorridor)
      setAmountInput('')
      setRail('Standard ACH/SEPA')
      setReferenceInput('')
      setAmountError(null)
      setAmountTouched(false)
      setShowDiscardConfirm(false)
      setSubmitting(false)

      if (!dialog.open) {
        dialog.showModal()
      }
      window.requestAnimationFrame(() => {
        merchantSelectRef.current?.focus()
      })
    } else if (dialog.open) {
      dialog.close()
    }
  }, [open, defaultMerchant])

  // Protect unsaved user edits from accidental tab reload/navigation
  useEffect(() => {
    if (!open || !isDirty) return

    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault()
      event.returnValue = ''
    }

    window.addEventListener('beforeunload', handleBeforeUnload)
    return () => window.removeEventListener('beforeunload', handleBeforeUnload)
  }, [open, isDirty])

  const requestClose = (fromBackdrop: boolean) => {
    if (fromBackdrop && isDirty) {
      setShowDiscardConfirm(true)
      return
    }
    dialogRef.current?.close()
  }

  const handleMerchantChange = (nextId: string) => {
    setSelectedMerchantId(nextId)
    const found = merchants.find((m) => m.id === nextId)
    if (found) {
      setCorridor(found.defaultCorridor)
    }
  }

  const handleAmountChange = (nextRaw: string) => {
    setAmountInput(nextRaw)
    if (amountTouched || amountError) {
      setAmountError(validateAmount(nextRaw))
    }
  }

  const handleAmountBlur = () => {
    setAmountTouched(true)
    setAmountError(validateAmount(amountInput))
  }

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (submitting) return

    const error = validateAmount(amountInput)
    setAmountTouched(true)
    setAmountError(error)

    if (error) {
      amountInputRef.current?.focus()
      return
    }

    const parsedAmount = parseAmountValue(amountInput)
    const merchant = merchants.find((m) => m.id === selectedMerchantId) ?? merchants[0]
    if (parsedAmount === null || Number.isNaN(parsedAmount)) {
      amountInputRef.current?.focus()
      return
    }

    setSubmitting(true)
    const trimmedRef = referenceInput.trim()

    onSubmit({
      merchant,
      corridor,
      amount: parsedAmount,
      rail,
      reference: trimmedRef.length > 0 ? trimmedRef : null,
    })
    setSubmitting(false)
    dialogRef.current?.close()
  }

  const describedByIds = amountError ? `${amountErrorId} ${amountHintId}` : amountHintId

  return (
    <dialog
      ref={dialogRef}
      className="modal-dialog"
      aria-labelledby={titleId}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === dialogRef.current) {
          requestClose(true)
        }
      }}
    >
      <div className="modal">
        <header className="modal__header">
          <div className="modal__heading-group">
            <h2 id={titleId} className="modal__title">
              Schedule manual payout
            </h2>
            <p className="modal__subtitle">
              Queue an off-cycle disbursement to a verified merchant settlement account.
            </p>
          </div>
          <button
            type="button"
            className="icon-btn"
            aria-label="Close schedule payout dialog"
            onClick={() => requestClose(false)}
          >
            <X size={18} aria-hidden="true" />
          </button>
        </header>

        {showDiscardConfirm && (
          <div className="modal-discard-bar" role="status">
            <span className="modal-discard-bar__text">
              Unsaved payout details will be lost if you close this dialog.
            </span>
            <div className="modal-discard-bar__actions">
              <button
                type="button"
                className="btn btn--secondary btn--sm"
                onClick={() => setShowDiscardConfirm(false)}
              >
                Keep editing
              </button>
              <button
                type="button"
                className="btn btn--destructive btn--sm"
                onClick={() => dialogRef.current?.close()}
              >
                Discard draft
              </button>
            </div>
          </div>
        )}

        <form className="modal__form" onSubmit={handleSubmit} noValidate>
          <div className="modal__body">
            {/* Field 1: Target Merchant grouped by tier */}
            <div className="form-field">
              <label htmlFor={merchantId} className="form-label">
                Target merchant <span className="required-mark" aria-hidden="true">*</span>
              </label>
              <select
                ref={merchantSelectRef}
                id={merchantId}
                name="merchant"
                className="native-select"
                value={selectedMerchantId}
                onChange={(e) => handleMerchantChange(e.target.value)}
                required
                aria-required="true"
              >
                <optgroup label="Enterprise">
                  {enterpriseMerchants.map((merchant) => (
                    <option key={merchant.id} value={merchant.id}>
                      {merchant.name} ({formatCorridorDisplay(merchant.defaultCorridor)})
                    </option>
                  ))}
                </optgroup>
                <optgroup label="Growth">
                  {growthMerchants.map((merchant) => (
                    <option key={merchant.id} value={merchant.id}>
                      {merchant.name} ({formatCorridorDisplay(merchant.defaultCorridor)})
                    </option>
                  ))}
                </optgroup>
              </select>
            </div>

            {/* Row 2: Compact 2-column desktop pairing (Corridor + Amount) */}
            <div className="form-row-2col">
              <div className="form-field">
                <label htmlFor={corridorId} className="form-label">
                  Settlement corridor <span className="required-mark" aria-hidden="true">*</span>
                </label>
                <select
                  id={corridorId}
                  name="corridor"
                  className="native-select"
                  value={corridor}
                  onChange={(e) => setCorridor(e.target.value as Corridor)}
                  required
                  aria-required="true"
                >
                  {CORRIDORS.map((item) => (
                    <option key={item} value={item}>
                      {formatCorridorDisplay(item)}
                    </option>
                  ))}
                </select>
                {corridor === 'US -> JP' && (
                  <p className="field-notice field-notice--warning">
                    <AlertTriangle size={14} aria-hidden="true" />
                    <span>
                      <span translate="no">US → JP</span> currently has elevated clearing delays (+45 min).
                    </span>
                  </p>
                )}
              </div>

              <div className="form-field">
                <label htmlFor={amountId} className="form-label">
                  Payout amount (<span translate="no">USD</span>){' '}
                  <span className="required-mark" aria-hidden="true">*</span>
                </label>
                <div className={`currency-input${amountError ? ' is-invalid' : ''}`}>
                  <span className="currency-input__prefix" aria-hidden="true">
                    $
                  </span>
                  <input
                    ref={amountInputRef}
                    id={amountId}
                    name="amount"
                    type="text"
                    inputMode="decimal"
                    autoComplete="off"
                    spellCheck={false}
                    className="currency-input__control tabular"
                    placeholder="25,000.00"
                    value={amountInput}
                    onChange={(e) => handleAmountChange(e.target.value)}
                    onBlur={handleAmountBlur}
                    required
                    aria-required="true"
                    aria-invalid={amountError ? 'true' : 'false'}
                    aria-describedby={describedByIds}
                  />
                </div>
                {amountError && (
                  <p id={amountErrorId} className="field-error" role="alert">
                    {amountError}
                  </p>
                )}
                <p id={amountHintId} className="field-hint">
                  Positive amount up to $250,000 per single manual batch.
                </p>
              </div>
            </div>

            {/* Field 3: Payout Rail / Priority radio fieldset */}
            <fieldset className="rail-fieldset">
              <legend className="form-label">
                Payout rail and priority <span className="required-mark" aria-hidden="true">*</span>
              </legend>
              <div className="rail-options">
                <label
                  className={`rail-option${rail === 'Standard ACH/SEPA' ? ' is-selected' : ''}`}
                >
                  <input
                    type="radio"
                    name="payout-rail"
                    value="Standard ACH/SEPA"
                    checked={rail === 'Standard ACH/SEPA'}
                    onChange={() => setRail('Standard ACH/SEPA')}
                  />
                  <span className="rail-option__body">
                    <span className="rail-option__title">Standard ACH/SEPA</span>
                    <span className="rail-option__desc">
                      1 to 2 business days clearing window · $1.50 fee
                    </span>
                  </span>
                </label>

                <label className={`rail-option${rail === 'Instant rail' ? ' is-selected' : ''}`}>
                  <input
                    type="radio"
                    name="payout-rail"
                    value="Instant rail"
                    checked={rail === 'Instant rail'}
                    onChange={() => setRail('Instant rail')}
                  />
                  <span className="rail-option__body">
                    <span className="rail-option__title">Instant rail</span>
                    <span className="rail-option__desc">
                      Under 15 minutes priority liquidity · $18.00 fee
                    </span>
                  </span>
                </label>
              </div>
            </fieldset>

            {/* Field 4: Optional Reference Note */}
            <div className="form-field">
              <label htmlFor={referenceId} className="form-label">
                Reference note <span className="optional-label">(optional)</span>
              </label>
              <input
                id={referenceId}
                name="reference"
                type="text"
                className="text-input"
                maxLength={80}
                spellCheck={false}
                autoComplete="off"
                placeholder="Invoice ID or settlement cycle note…"
                value={referenceInput}
                onChange={(e) => setReferenceInput(e.target.value)}
              />
            </div>
          </div>

          <footer className="modal__footer">
            <button
              type="button"
              className="btn btn--secondary"
              onClick={() => requestClose(false)}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn btn--primary"
              aria-busy={submitting ? 'true' : undefined}
              disabled={submitting}
            >
              {submitting ? 'Scheduling…' : 'Schedule payout'}
            </button>
          </footer>
        </form>
      </div>
    </dialog>
  )
}
