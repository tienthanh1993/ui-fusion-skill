import { useState } from 'react'
import { Building2, Sliders } from 'lucide-react'
import { MERCHANTS, ROUTING_RULES } from '../data'
import type { RoutingRule } from '../types'
import { formatCurrency, formatInteger } from '../utils'

export function MerchantsView() {
  return (
    <section className="panel" aria-labelledby="connected-merchants-heading">
      <div className="table-toolbar">
        <div className="table-heading">
          <Building2 size={16} aria-hidden="true" className="panel-icon" />
          <h2 id="connected-merchants-heading" className="panel-title">
            Connected Merchants
          </h2>
          <span className="count-pill tabular-nums">{formatInteger(MERCHANTS.length)}</span>
        </div>
      </div>

      <div className="table-scroll">
        <table className="payout-table">
          <thead>
            <tr>
              <th scope="col">Merchant</th>
              <th scope="col">Tier</th>
              <th scope="col">Default Corridor</th>
              <th scope="col">Destination Bank</th>
              <th scope="col">Payout Schedule</th>
              <th scope="col" className="align-right">
                30d Volume
              </th>
              <th scope="col">Status</th>
            </tr>
          </thead>
          <tbody>
            {MERCHANTS.map((m) => (
              <tr key={m.id}>
                <td>
                  <div className="merchant-cell">
                    <span className="merchant-name truncate" title={m.name}>
                      {m.name}
                    </span>
                    <span className="batch-id" translate="no">
                      {m.id}
                    </span>
                  </div>
                </td>
                <td>
                  <span className="tier-badge">{m.tier}</span>
                </td>
                <td>
                  <span className="corridor-chip" translate="no">
                    {m.defaultCorridor}
                  </span>
                </td>
                <td>{m.destinationBank}</td>
                <td>{m.payoutSchedule}</td>
                <td className="align-right">
                  <span className="amount-val tabular-nums">{formatCurrency(m.monthlyVolume)}</span>
                </td>
                <td>
                  <span
                    className={`status-badge ${
                      m.activeStatus === 'Active' ? 'status-settled' : 'status-processing'
                    }`}
                  >
                    <span className="status-dot" aria-hidden="true" />
                    {m.activeStatus}
                  </span>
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
  onNotify: (message: string, onUndo?: () => void) => void
}

export function RulesView({ onNotify }: RulesViewProps) {
  const [rules, setRules] = useState<RoutingRule[]>(ROUTING_RULES)

  const toggleRule = (id: string) => {
    const target = rules.find((r) => r.id === id)
    if (!target) return
    const nextEnabled = !target.enabled

    setRules((prev) => prev.map((r) => (r.id === id ? { ...r, enabled: nextEnabled } : r)))

    if (!nextEnabled) {
      onNotify(`Paused routing rule “${target.name}”.`, () => {
        setRules((prev) => prev.map((r) => (r.id === id ? { ...r, enabled: true } : r)))
      })
    } else {
      onNotify(`Enabled routing rule “${target.name}”.`)
    }
  }

  return (
    <section className="panel" aria-labelledby="routing-rules-heading">
      <div className="table-toolbar">
        <div className="table-heading">
          <Sliders size={16} aria-hidden="true" className="panel-icon" />
          <h2 id="routing-rules-heading" className="panel-title">
            Treasury Routing Rules
          </h2>
          <span className="count-pill tabular-nums">{formatInteger(rules.length)}</span>
        </div>
      </div>

      <div className="rules-list">
        {rules.map((rule) => (
          <div key={rule.id} className="rule-row">
            <div className="rule-info">
              <div className="rule-head">
                <h3 className="rule-name">{rule.name}</h3>
                <span className="corridor-chip" translate="no">
                  {rule.corridor}
                </span>
              </div>
              <p className="rule-condition">
                <strong>When:</strong> {rule.condition}
              </p>
              <p className="rule-action">
                <strong>Then:</strong> {rule.action}
              </p>
              <span className="rule-meta">Last triggered {rule.lastTriggered}</span>
            </div>

            <button
              type="button"
              className={`toggle-btn ${rule.enabled ? 'enabled' : ''}`}
              onClick={() => toggleRule(rule.id)}
              aria-pressed={rule.enabled}
              aria-label={`${rule.enabled ? 'Pause' : 'Enable'} ${rule.name}`}
            >
              {rule.enabled ? 'Enabled' : 'Paused'}
            </button>
          </div>
        ))}
      </div>
    </section>
  )
}
