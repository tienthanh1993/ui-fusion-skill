import { useMemo, useState } from 'react'
import { Building2, Plus, ShieldAlert, ShieldCheck, SlidersHorizontal } from 'lucide-react'
import { MERCHANTS, formatCurrency } from '../data/mockData'
import type { MerchantTier, PayoutBatch, RoutingRule } from '../types'

interface MerchantsViewProps {
  batches: PayoutBatch[]
  onScheduleForMerchant: (merchantId: string, opener: HTMLElement | null) => void
}

export function MerchantsView({
  batches,
  onScheduleForMerchant,
}: MerchantsViewProps) {
  const [tierFilter, setTierFilter] = useState<'All' | MerchantTier>('All')

  const merchantSummaries = useMemo(() => {
    return MERCHANTS.filter(
      (merchant) => tierFilter === 'All' || merchant.tier === tierFilter
    ).map((merchant) => {
      const mBatches = batches.filter((b) => b.merchant === merchant.name)
      const totalVolume = mBatches.reduce((sum, b) => sum + b.amount, 0)
      const failedCount = mBatches.filter((b) => b.status === 'Failed').length
      return {
        merchant,
        batchCount: mBatches.length,
        totalVolume,
        failedCount,
      }
    })
  }, [batches, tierFilter])

  return (
    <section className="panel" aria-labelledby="merchants-heading">
      <div className="panel-header">
        <div>
          <h2 id="merchants-heading" className="panel-title">
            Registered Payout Merchants
          </h2>
          <p className="panel-subtitle">
            Verified counterparty accounts across Enterprise and Growth underwriting tiers.
          </p>
        </div>

        <div
          className="segmented-control"
          role="group"
          aria-label="Filter merchants by tier"
        >
          {(['All', 'Enterprise', 'Growth'] as const).map((tier) => (
            <button
              key={tier}
              type="button"
              className={`segment-btn ${tierFilter === tier ? 'is-active' : ''}`}
              aria-pressed={tierFilter === tier}
              onClick={() => setTierFilter(tier)}
            >
              {tier}
            </button>
          ))}
        </div>
      </div>

      <div className="merchants-grid">
        {merchantSummaries.map(({ merchant, batchCount, totalVolume, failedCount }) => (
          <article key={merchant.id} className="merchant-card">
            <div className="merchant-card-top">
              <div className="merchant-ident">
                <span className="merchant-icon-wrap" aria-hidden="true">
                  <Building2 size={18} strokeWidth={1.75} />
                </span>
                <div>
                  <h3 className="merchant-name">{merchant.name}</h3>
                  <p className="merchant-account mono-inline">
                    {merchant.settlementAccount} · {merchant.defaultCorridor}
                  </p>
                </div>
              </div>
              <span className="tier-pill">{merchant.tier}</span>
            </div>

            <dl className="merchant-metrics">
              <div>
                <dt>Recent net volume</dt>
                <dd className="mono-inline">{formatCurrency(totalVolume)}</dd>
              </div>
              <div>
                <dt>Batches</dt>
                <dd className="mono-inline">{batchCount}</dd>
              </div>
              <div>
                <dt>Risk tier</dt>
                <dd className="risk-indicator">
                  {merchant.riskProfile === 'Enhanced' ? (
                    <ShieldAlert size={14} strokeWidth={1.75} aria-hidden="true" />
                  ) : (
                    <ShieldCheck size={14} strokeWidth={1.75} aria-hidden="true" />
                  )}
                  <span>{merchant.riskProfile}</span>
                </dd>
              </div>
            </dl>

            <div className="merchant-card-footer">
              <span className="merchant-status-note">
                {failedCount > 0
                  ? `${failedCount} failed batch awaiting retry`
                  : 'All active rails healthy'}
              </span>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={(e) => onScheduleForMerchant(merchant.id, e.currentTarget)}
              >
                <Plus size={14} strokeWidth={2} aria-hidden="true" />
                <span>Schedule payout</span>
              </button>
            </div>
          </article>
        ))}
      </div>
    </section>
  )
}

interface RulesViewProps {
  rules: RoutingRule[]
  onToggleRule: (ruleId: string) => void
}

export function RulesView({ rules, onToggleRule }: RulesViewProps) {
  return (
    <section className="panel" aria-labelledby="rules-heading">
      <div className="panel-header">
        <div>
          <h2 id="rules-heading" className="panel-title">
            Settlement Routing &amp; Treasury Rules
          </h2>
          <p className="panel-subtitle">
            Automated guardrails governing corridor failovers, dual-control thresholds, and clawback netting.
          </p>
        </div>
        <span className="rules-count-pill">
          <SlidersHorizontal size={14} strokeWidth={1.75} aria-hidden="true" />
          <span>
            {rules.filter((r) => r.enabled).length} of {rules.length} active
          </span>
        </span>
      </div>

      <div className="rules-list">
        {rules.map((rule) => (
          <article key={rule.id} className="rule-card">
            <div className="rule-main">
              <div className="rule-title-row">
                <span className="mono-inline rule-id">{rule.id}</span>
                <h3 className="rule-name">{rule.name}</h3>
                <span className="tier-pill">{rule.scope}</span>
              </div>
              <p className="rule-spec">
                <strong>When:</strong> {rule.condition}
              </p>
              <p className="rule-spec">
                <strong>Then:</strong> {rule.action}
              </p>
              <p className="rule-meta">Last evaluated: {rule.lastTriggered}</p>
            </div>

            <div className="rule-toggle-col">
              <button
                type="button"
                role="switch"
                aria-checked={rule.enabled}
                aria-label={`Toggle rule ${rule.name}`}
                className={`switch-btn ${rule.enabled ? 'is-on' : ''}`}
                onClick={() => onToggleRule(rule.id)}
              >
                <span className="switch-thumb" aria-hidden="true" />
              </button>
              <span className="switch-label">
                {rule.enabled ? 'Enabled' : 'Paused'}
              </span>
            </div>
          </article>
        ))}
      </div>
    </section>
  )
}
