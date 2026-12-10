import { Activity, ArrowUpRight, CheckCircle2, Clock } from 'lucide-react'
import { formatCompactCurrency, formatCurrency, formatInteger, formatPercent } from '../utils'

interface MetricCardsProps {
  totalSettledVolume: number
  pendingVolume: number
  successRate: number
  activeBatchCount: number
  totalBatchCount: number
  processingCount: number
  failedCount: number
}

export function MetricCards({
  totalSettledVolume,
  pendingVolume,
  successRate,
  activeBatchCount,
  totalBatchCount,
  processingCount,
  failedCount,
}: MetricCardsProps) {
  return (
    <section className="metrics-grid" aria-labelledby="operational-summary-heading">
      <h2 id="operational-summary-heading" className="sr-only">
        Operational Summary
      </h2>

      <article className="metric-card">
        <div className="metric-header">
          <h3 className="metric-label">Total Settled Volume</h3>
          <ArrowUpRight size={16} aria-hidden="true" className="metric-icon metric-icon-green" />
        </div>
        <div className="metric-value tabular-nums">{formatCurrency(totalSettledVolume)}</div>
        <div className="metric-meta tabular-nums">
          <span className="delta-positive">{formatPercent(8.4, true)}</span> vs prior 30&nbsp;days
        </div>
      </article>

      <article className="metric-card">
        <div className="metric-header">
          <h3 className="metric-label">Pending Volume</h3>
          <Clock size={16} aria-hidden="true" className="metric-icon metric-icon-amber" />
        </div>
        <div className="metric-value tabular-nums" title={formatCurrency(pendingVolume)}>
          {formatCompactCurrency(pendingVolume)}
        </div>
        <div className="metric-meta tabular-nums">
          Exact {formatCurrency(pendingVolume)} · {formatInteger(processingCount)} in clearing
        </div>
      </article>

      <article className="metric-card">
        <div className="metric-header">
          <h3 className="metric-label">Settlement Success Rate</h3>
          <CheckCircle2 size={16} aria-hidden="true" className="metric-icon metric-icon-blue" />
        </div>
        <div className="metric-value tabular-nums">{formatPercent(successRate)}</div>
        <div className="metric-meta tabular-nums">
          {failedCount === 0
            ? 'All corridors nominal'
            : `${formatInteger(failedCount)} failed ${failedCount === 1 ? 'batch' : 'batches'} awaiting retry`}
        </div>
      </article>

      <article className="metric-card">
        <div className="metric-header">
          <h3 className="metric-label">Active Batches</h3>
          <Activity size={16} aria-hidden="true" className="metric-icon metric-icon-slate" />
        </div>
        <div className="metric-value tabular-nums">{formatInteger(activeBatchCount)}</div>
        <div className="metric-meta tabular-nums">
          {activeBatchCount === totalBatchCount
            ? `Showing all ${formatInteger(totalBatchCount)} ledger batches`
            : `Filtered from ${formatInteger(totalBatchCount)} total batches`}
        </div>
      </article>
    </section>
  )
}
