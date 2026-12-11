import { useId } from 'react'
import type { TreasuryRule } from '../types'
import { formatExactDateTime, formatRelativeTime } from '../utils/format'

interface RulesViewProps {
  rules: TreasuryRule[]
  onToggleRule: (ruleId: string) => void
  nowMs: number
}

export function RulesView({ rules, onToggleRule, nowMs }: RulesViewProps) {
  const headingId = useId()

  return (
    <section className="panel" aria-labelledby={headingId}>
      <div className="panel__header">
        <div className="panel__title-group">
          <h2 id={headingId} className="panel__title">
            Clearing and risk controls
          </h2>
          <p className="panel__subtitle">
            Automated approval thresholds, corridor latency guards, and fee reconciliation policies
          </p>
        </div>
      </div>

      <ul className="rules-list">
        {rules.map((rule) => (
          <li key={rule.id} className="rule-row">
            <div className="rule-row__body">
              <div className="rule-row__top">
                <h3 className="rule-row__name">{rule.name}</h3>
                <span className="rule-row__scope" translate="no">
                  {rule.scope.replace('->', '→')}
                </span>
              </div>
              <p className="rule-row__desc">{rule.description}</p>
              <p className="rule-row__meta">
                Updated{' '}
                <time dateTime={rule.updatedAt} title={formatExactDateTime(rule.updatedAt)}>
                  {formatRelativeTime(rule.updatedAt, nowMs)}
                </time>
              </p>
            </div>

            <div className="rule-row__control">
              <button
                type="button"
                role="switch"
                aria-checked={rule.enabled}
                aria-label={`${rule.enabled ? 'Disable' : 'Enable'} ${rule.name}`}
                className={`switch${rule.enabled ? ' is-on' : ''}`}
                onClick={() => onToggleRule(rule.id)}
              >
                <span className="switch__thumb" aria-hidden="true" />
              </button>
              <span className="rule-row__state">{rule.enabled ? 'Active' : 'Paused'}</span>
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}
