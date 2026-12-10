import { CheckCircle2, Clock, Plus } from 'lucide-react'
import {
  MERCHANTS,
  type SettlementRule,
  formatCurrency,
} from '../data/ledgerData'

interface MerchantsViewProps {
  onScheduleForMerchant: (merchantId: string) => void
}

export function MerchantsView({ onScheduleForMerchant }: MerchantsViewProps) {
  return (
    <section className="panel" aria-labelledby="merchants-table-heading">
      <div className="panel-header">
        <div className="panel-header__title-group">
          <h2 id="merchants-table-heading" className="section-heading">
            Verified merchants
          </h2>
          <p className="panel-subtitle">
            {MERCHANTS.length} active settlement accounts across Enterprise and Growth tiers
          </p>
        </div>
      </div>

      <div
        className="table-scroll"
        role="region"
        aria-labelledby="merchants-table-heading"
        tabIndex={0}
      >
        <table className="data-table">
          <caption className="sr-only">Active settlement merchants and 30-day volume</caption>
          <thead>
            <tr>
              <th scope="col">Merchant</th>
              <th scope="col">Tier</th>
              <th scope="col">Primary corridor</th>
              <th scope="col">Settlement rail</th>
              <th scope="col" className="col-num">
                30-day volume
              </th>
              <th scope="col">Verification</th>
              <th scope="col" className="col-action">
                Disbursement
              </th>
            </tr>
          </thead>
          <tbody>
            {MERCHANTS.map((merchant) => (
              <tr key={merchant.id} className="table-row-static">
                <th scope="row" className="cell-merchant">
                  <span className="merchant-name">{merchant.name}</span>
                  <span className="batch-id num-inline">{merchant.ibanSuffix}</span>
                </th>
                <td>{merchant.tier}</td>
                <td className="col-corridor">{merchant.defaultCorridor}</td>
                <td>{merchant.defaultRail}</td>
                <td className="col-num num-inline">{formatCurrency(merchant.volume30dUsd)}</td>
                <td>
                  <span
                    className={`status-pill ${
                      merchant.activeStatus === 'Verified'
                        ? 'status-pill--settled'
                        : 'status-pill--processing'
                    }`}
                  >
                    {merchant.activeStatus === 'Verified' ? (
                      <CheckCircle2 size={14} aria-hidden="true" />
                    ) : (
                      <Clock size={14} aria-hidden="true" />
                    )}
                    <span>{merchant.activeStatus}</span>
                  </span>
                </td>
                <td className="col-action">
                  <button
                    type="button"
                    className="btn btn--secondary btn--compact"
                    onClick={() => onScheduleForMerchant(merchant.id)}
                  >
                    <Plus size={14} aria-hidden="true" />
                    <span>Schedule</span>
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}

interface RulesViewProps {
  rules: SettlementRule[]
  onToggleRule: (ruleId: string) => void
}

export function RulesView({ rules, onToggleRule }: RulesViewProps) {
  return (
    <section className="panel" aria-labelledby="rules-heading">
      <div className="panel-header">
        <div className="panel-header__title-group">
          <h2 id="rules-heading" className="section-heading">
            Treasury routing and risk controls
          </h2>
          <p className="panel-subtitle">
            Automated guardrails evaluated before every payout batch locks reserve liquidity
          </p>
        </div>
      </div>

      <ul className="rules-list">
        {rules.map((rule) => (
          <li key={rule.id} className="rule-row">
            <div className="rule-row__content">
              <h3 className="subsection-heading">{rule.name}</h3>
              <p className="rule-row__desc">{rule.description}</p>
              <p className="rule-row__meta">
                Scope: {rule.scope}, Trigger: {rule.triggerSummary}
              </p>
            </div>
            <div className="rule-row__control">
              <button
                type="button"
                role="switch"
                aria-checked={rule.enabled}
                aria-label={`Toggle ${rule.name}`}
                className={`switch-btn ${rule.enabled ? 'is-on' : ''}`}
                onClick={() => onToggleRule(rule.id)}
              >
                <span className="switch-thumb" aria-hidden="true" />
              </button>
              <span className="rule-state-label">{rule.enabled ? 'Enabled' : 'Paused'}</span>
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}
