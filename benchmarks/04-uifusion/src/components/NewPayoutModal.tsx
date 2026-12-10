import { useEffect, useMemo, useRef, useState } from 'react'
import { AlertTriangle, X } from 'lucide-react'
import {
  CORRIDORS,
  type Corridor,
  type EnvironmentMode,
  MERCHANTS,
  type MerchantRecord,
  type PayoutRail,
} from '../data/ledgerData'

export interface NewPayoutDraft {
  merchantId: string
  corridor: Corridor
  amountUsd: number
  rail: PayoutRail
  reference: string | null
}

interface NewPayoutModalProps {
  open: boolean
  environment: EnvironmentMode
  initialMerchantId?: string
  onClose: () => void
  onSubmit: (draft: NewPayoutDraft) => void
}

const MAX_MANUAL_PAYOUT_USD = 250000

function validateAmount(raw: string): string | null {
  const trimmed = raw.trim().replace(/,/g, '')
  if (!trimmed) {
    return 'Enter a payout amount in USD between $1 and $250,000.'
  }
  if (!/^-?\d+(\.\d{1,2})?$/.test(trimmed)) {
    return 'Enter a valid numeric USD amount with up to 2 decimal places (for example, 14500).'
  }
  const value = Number(trimmed)
  if (!Number.isFinite(value) || value <= 0) {
    return 'Payout amount must be greater than $0. Enter a positive disbursement amount.'
  }
  if (value > MAX_MANUAL_PAYOUT_USD) {
    return 'Manual payouts cannot exceed $250,000 per batch. Split larger disbursements into separate batches.'
  }
  return null
}

export function NewPayoutModal({
  open,
  environment,
  initialMerchantId,
  onClose,
  onSubmit,
}: NewPayoutModalProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null)
  const merchantSelectRef = useRef<HTMLSelectElement | null>(null)
  const amountInputRef = useRef<HTMLInputElement | null>(null)

  const defaultMerchant = useMemo<MerchantRecord>(() => {
    return MERCHANTS.find((m) => m.id === initialMerchantId) ?? MERCHANTS[0]
  }, [initialMerchantId])

  const [merchantId, setMerchantId] = useState<string>(defaultMerchant.id)
  const [corridor, setCorridor] = useState<Corridor>(defaultMerchant.defaultCorridor)
  const [amountRaw, setAmountRaw] = useState<string>('')
  const [amountError, setAmountError] = useState<string | null>(null)
  const [amountTouched, setAmountTouched] = useState<boolean>(false)
  const [rail, setRail] = useState<PayoutRail>('Standard ACH/SEPA')
  const [reference, setReference] = useState<string>('')
  const [backdropNotice, setBackdropNotice] = useState<boolean>(false)

  const enterpriseMerchants = useMemo(
    () => MERCHANTS.filter((m) => m.tier === 'Enterprise'),
    []
  )
  const growthMerchants = useMemo(() => MERCHANTS.filter((m) => m.tier === 'Growth'), [])

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return

    if (open) {
      const m = MERCHANTS.find((item) => item.id === initialMerchantId) ?? MERCHANTS[0]
      setMerchantId(m.id)
      setCorridor(m.defaultCorridor)
      setAmountRaw('')
      setAmountError(null)
      setAmountTouched(false)
      setRail('Standard ACH/SEPA')
      setReference('')
      setBackdropNotice(false)

      if (!dialog.open) {
        dialog.showModal()
      }
      merchantSelectRef.current?.focus()
    } else if (dialog.open) {
      dialog.close()
    }
  }, [open, initialMerchantId])

  const isDirty = amountRaw.trim().length > 0 || reference.trim().length > 0

  const handleMerchantChange = (nextId: string) => {
    setMerchantId(nextId)
    const found = MERCHANTS.find((m) => m.id === nextId)
    if (found) {
      setCorridor(found.defaultCorridor)
    }
  }

  const handleAmountChange = (nextVal: string) => {
    setAmountRaw(nextVal)
    setBackdropNotice(false)
    if (amountTouched || amountError) {
      setAmountError(validateAmount(nextVal))
    }
  }

  const handleAmountBlur = () => {
    setAmountTouched(true)
    setAmountError(validateAmount(amountRaw))
  }

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setAmountTouched(true)
    const err = validateAmount(amountRaw)
    setAmountError(err)
    if (err) {
      amountInputRef.current?.focus()
      return
    }
    const parsedAmount = Number(amountRaw.trim().replace(/,/g, ''))
    onSubmit({
      merchantId,
      corridor,
      amountUsd: parsedAmount,
      rail,
      reference: reference.trim() ? reference.trim() : null,
    })
  }

  const handleBackdropClick = (e: React.MouseEvent<HTMLDialogElement>) => {
    if (e.target !== dialogRef.current) return
    if (isDirty) {
      setBackdropNotice(true)
      return
    }
    onClose()
  }

  return (
    <dialog
      ref={dialogRef}
      className="modal-dialog"
      aria-labelledby="new-payout-title"
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
      onClick={handleBackdropClick}
    >
      <div className="modal-card">
        <div className="modal-header">
          <div className="modal-header__titles">
            <h2 id="new-payout-title" className="section-heading">
              Schedule manual payout
            </h2>
            <p className="panel-subtitle">
              Disbursement queue for {environment} ledger
            </p>
          </div>
          <button
            type="button"
            className="icon-btn"
            aria-label="Close schedule manual payout dialog"
            onClick={onClose}
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <form className="modal-form" noValidate onSubmit={handleSubmit}>
          <div className="modal-body">
            {backdropNotice && (
              <div className="inline-callout inline-callout--warning" role="status">
                <AlertTriangle size={16} className="callout-icon" aria-hidden="true" />
                <div className="callout-content">
                  <p className="callout-body">
                    You have unsaved payout inputs. Click Cancel or press Esc to discard them.
                  </p>
                </div>
              </div>
            )}

            <div className="field-group">
              <label htmlFor="payout-merchant" className="field-label">
                Target merchant
              </label>
              <select
                ref={merchantSelectRef}
                id="payout-merchant"
                className="field-control"
                value={merchantId}
                onChange={(e) => handleMerchantChange(e.target.value)}
                required
              >
                <optgroup label="Enterprise">
                  {enterpriseMerchants.map((merchant) => (
                    <option key={merchant.id} value={merchant.id}>
                      {merchant.name} ({merchant.ibanSuffix})
                    </option>
                  ))}
                </optgroup>
                <optgroup label="Growth">
                  {growthMerchants.map((merchant) => (
                    <option key={merchant.id} value={merchant.id}>
                      {merchant.name} ({merchant.ibanSuffix})
                    </option>
                  ))}
                </optgroup>
              </select>
            </div>

            <div className="field-group">
              <label htmlFor="payout-corridor" className="field-label">
                Settlement corridor
              </label>
              <select
                id="payout-corridor"
                className="field-control"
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
              {corridor === 'US → JP' && environment === 'Production' && (
                <p className="field-warning" role="status">
                  <AlertTriangle size={14} aria-hidden="true" />
                  <span>US → JP currently has elevated clearing delays (~42 min median).</span>
                </p>
              )}
            </div>

            <div className="field-group">
              <label htmlFor="payout-amount" className="field-label">
                Payout amount (USD)
              </label>
              <input
                ref={amountInputRef}
                id="payout-amount"
                type="text"
                inputMode="decimal"
                autoComplete="off"
                className={`field-control num-inline ${amountError ? 'field-control--invalid' : ''}`}
                value={amountRaw}
                placeholder="14500"
                required
                aria-required="true"
                aria-invalid={amountError ? 'true' : undefined}
                aria-describedby={
                  amountError ? 'payout-amount-error payout-amount-hint' : 'payout-amount-hint'
                }
                onChange={(e) => handleAmountChange(e.target.value)}
                onBlur={handleAmountBlur}
              />
              {amountError && (
                <p id="payout-amount-error" className="field-error" role="alert">
                  {amountError}
                </p>
              )}
              <p id="payout-amount-hint" className="field-hint">
                Positive USD amount up to $250,000 per manual batch.
              </p>
            </div>

            <fieldset className="rail-fieldset">
              <legend className="field-label">Payout rail and priority</legend>
              <div className="rail-options">
                <label
                  htmlFor="rail-standard"
                  className={`rail-option ${rail === 'Standard ACH/SEPA' ? 'is-selected' : ''}`}
                >
                  <input
                    id="rail-standard"
                    type="radio"
                    name="payout-rail"
                    value="Standard ACH/SEPA"
                    checked={rail === 'Standard ACH/SEPA'}
                    onChange={() => setRail('Standard ACH/SEPA')}
                  />
                  <span className="rail-option__text">
                    <span className="rail-option__title">Standard ACH/SEPA</span>
                    <span className="rail-option__desc">T+1 settlement window, $0 rail fee</span>
                  </span>
                </label>

                <label
                  htmlFor="rail-instant"
                  className={`rail-option ${rail === 'Instant rail' ? 'is-selected' : ''}`}
                >
                  <input
                    id="rail-instant"
                    type="radio"
                    name="payout-rail"
                    value="Instant rail"
                    checked={rail === 'Instant rail'}
                    onChange={() => setRail('Instant rail')}
                  />
                  <span className="rail-option__text">
                    <span className="rail-option__title">Instant rail</span>
                    <span className="rail-option__desc">Under 15 minutes target, 0.15% priority fee</span>
                  </span>
                </label>
              </div>
            </fieldset>

            <div className="field-group">
              <label htmlFor="payout-reference" className="field-label">
                Reference note (optional)
              </label>
              <input
                id="payout-reference"
                type="text"
                maxLength={48}
                className="field-control"
                value={reference}
                placeholder="INV-2026-8850"
                aria-describedby="payout-reference-hint"
                onChange={(e) => {
                  setReference(e.target.value)
                  setBackdropNotice(false)
                }}
              />
              <p id="payout-reference-hint" className="field-hint">
                Shown on the merchant statement. Leave empty if none is required.
              </p>
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn--secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn--primary">
              Schedule payout
            </button>
          </div>
        </form>
      </div>
    </dialog>
  )
}
