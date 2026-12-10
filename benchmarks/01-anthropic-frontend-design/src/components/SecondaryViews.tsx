import { useState } from 'react'
import type { MerchantProfile, MerchantTier, SettlementRule } from '../types'
import { formatCurrency } from '../data/ledgerData'

interface MerchantsViewProps {
  merchants: MerchantProfile[]
  onScheduleForMerchant: (merchantId: string) => void
}

export function MerchantsView({ merchants, onScheduleForMerchant }: MerchantsViewProps) {
  const [tierFilter, setTierFilter] = useState<'All' | MerchantTier>('All')

  const filtered =
    tierFilter === 'All'
      ? merchants
      : merchants.filter((m) => m.tier === tierFilter)

  return (
    <section className="secondary-section" aria-labelledby="merchants-heading">
      <div className="secondary-header">
        <div>
          <h1 id="merchants-heading" className="page-display-title">
            Merchants
          </h1>
          <p className="secondary-lead">
            Verified counterparty accounts, primary settlement corridors, and rolling 30-day disbursement volume.
          </p>
        </div>
        <div className="filter-pills" role="group" aria-label="Filter merchants by tier">
          {(['All', 'Enterprise', 'Growth'] as const).map((tier) => (
            <button
              key={tier}
              type="button"
              className={`filter-pill ${tierFilter === tier ? 'is-active' : ''}`}
              aria-pressed={tierFilter === tier}
              onClick={() => setTierFilter(tier)}
            >
              {tier}
            </button>
          ))}
        </div>
      </div>

      <div className="ledger-sheet">
        <div className="table-wrap">
          <table className="ledger-table secondary-table">
            <thead>
              <tr>
                <th>Merchant</th>
                <th>Tier</th>
                <th>Primary corridor</th>
                <th>Settlement account</th>
                <th className="col-num">30d volume</th>
                <th>Account state</th>
                <th className="col-num">Action</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((merchant) => (
                <tr key={merchant.id} className="secondary-row">
                  <td data-label="Merchant" className="cell-merchant-name">
                    {merchant.name}
                  </td>
                  <td data-label="Tier">{merchant.tier}</td>
                  <td data-label="Primary corridor">
                    <span className="corridor-tag">{merchant.primaryCorridor}</span>
                  </td>
                  <td data-label="Settlement account" className="tabular muted-text">
                    {merchant.settlementAccount}
                  </td>
                  <td data-label="30d volume" className="col-num tabular cell-amount">
                    {formatCurrency(merchant.monthlyVolume)}
                  </td>
                  <td data-label="Account state">
                    <span
                      className={`status-stamp ${
                        merchant.activeStatus === 'Active' ? 'status-settled' : 'status-processing'
                      }`}
                    >
                      {merchant.activeStatus}
                    </span>
                  </td>
                  <td data-label="Action" className="col-num">
                    <button
                      type="button"
                      className="btn-inline"
                      onClick={() => onScheduleForMerchant(merchant.id)}
                    >
                      New payout
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  )
}

interface RulesViewProps {
  rules: SettlementRule[]
  onBackToSettlements: () => void
}

export function RulesView({ rules, onBackToSettlements }: RulesViewProps) {
  return (
    <section className="secondary-section" aria-labelledby="rules-heading">
      <div className="secondary-header">
        <div>
          <h1 id="rules-heading" className="page-display-title">
            Settlement rules
          </h1>
          <p className="secondary-lead">
            Clearing window cutoffs, rail defaults, and automatic retry safeguards per active corridor.
          </p>
        </div>
        <button type="button" className="btn-secondary" onClick={onBackToSettlements}>
          View active batches
        </button>
      </div>

      <div className="ledger-sheet">
        <ul className="rules-list">
          {rules.map((rule) => (
            <li key={rule.id} className="rule-row">
              <div className="rule-main">
                <div className="rule-title-row">
                  <h2 className="rule-name">{rule.name}</h2>
                  <span
                    className={`status-stamp ${
                      rule.state === 'Active' ? 'status-settled' : 'status-failed'
                    }`}
                  >
                    {rule.state}
                  </span>
                </div>
                <p className="rule-note">{rule.note}</p>
              </div>

              <dl className="rule-specs">
                <div>
                  <dt>Corridor</dt>
                  <dd>
                    <span className="corridor-tag">{rule.corridor}</span>
                  </dd>
                </div>
                <div>
                  <dt>Daily cutoff</dt>
                  <dd className="tabular">{rule.cutoffUtc}</dd>
                </div>
                <div>
                  <dt>Default rail</dt>
                  <dd>{rule.railDefault}</dd>
                </div>
                <div>
                  <dt>Retry policy</dt>
                  <dd>{rule.autoRetry}</dd>
                </div>
              </dl>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
