import { useMemo, useState } from 'react'
import {
  type ChartBucket,
  type EnvironmentMode,
  type TimeWindow,
  formatChartDate,
  formatCompactCurrency,
  formatCurrency,
  formatPercent,
} from '../data/ledgerData'

interface VolumeChartProps {
  environment: EnvironmentMode
  window: TimeWindow
  onWindowChange: (next: TimeWindow) => void
  buckets: ChartBucket[]
}

const WINDOWS: TimeWindow[] = ['7d', '30d', '90d']

function niceYMax(maxVal: number): number {
  if (maxVal <= 30000) return 32000
  if (maxVal <= 60000) return 60000
  if (maxVal <= 200000) return 200000
  if (maxVal <= 260000) return 280000
  return Math.ceil(maxVal / 100000) * 100000
}

export function VolumeChart({
  environment,
  window: timeWindow,
  onWindowChange,
  buckets,
}: VolumeChartProps) {
  const [selectedId, setSelectedId] = useState<string | null>(null)

  const summary = useMemo(() => {
    const totalVolume = buckets.reduce((acc, b) => acc + b.volumeUsd, 0)
    const totalBatches = buckets.reduce((acc, b) => acc + b.batches, 0)
    const maxVal = Math.max(...buckets.map((b) => b.volumeUsd), 1)
    const yMax = niceYMax(maxVal)
    const targetValue = Math.round((totalVolume / Math.max(buckets.length, 1)) * 0.96)
    return { totalVolume, totalBatches, yMax, targetValue }
  }, [buckets])

  const activeBucket = useMemo(() => {
    if (!selectedId) return buckets[buckets.length - 1] ?? null
    return buckets.find((b) => b.id === selectedId) ?? buckets[buckets.length - 1] ?? null
  }, [buckets, selectedId])

  const yTicks = useMemo(() => {
    return [
      summary.yMax,
      Math.round(summary.yMax * 0.75),
      Math.round(summary.yMax * 0.5),
      Math.round(summary.yMax * 0.25),
      0,
    ]
  }, [summary.yMax])

  const targetPct = Math.min(94, Math.max(8, (summary.targetValue / summary.yMax) * 100))

  const windowCaption =
    timeWindow === '7d'
      ? 'Daily settled volume (last 7 days)'
      : timeWindow === '30d'
        ? '3-day settled intervals (last 30 days)'
        : '10-day settled intervals (last 90 days)'

  return (
    <section className="panel chart-panel" aria-labelledby="volume-chart-heading">
      <div className="panel-header">
        <div className="panel-header__title-group">
          <h2 id="volume-chart-heading" className="section-heading">
            Settlement volume
          </h2>
          <p className="panel-subtitle">
            {windowCaption} in {environment}:{' '}
            <strong className="num-inline">{formatCurrency(summary.totalVolume)}</strong> across{' '}
            <span className="num-inline">{summary.totalBatches}</span> batches
          </p>
        </div>

        <fieldset className="segmented" aria-label="Settlement volume time window">
          <legend className="sr-only">Settlement volume time window</legend>
          {WINDOWS.map((win) => {
            const id = `chart-win-${win}`
            const checked = timeWindow === win
            return (
              <label key={win} htmlFor={id} className={`segmented__item ${checked ? 'is-active' : ''}`}>
                <input
                  id={id}
                  type="radio"
                  name="chart-time-window"
                  value={win}
                  checked={checked}
                  onChange={() => {
                    onWindowChange(win)
                    setSelectedId(null)
                  }}
                />
                <span>{win}</span>
              </label>
            )
          })}
        </fieldset>
      </div>

      {activeBucket && (
        <dl className="chart-readout" aria-label="Selected interval metrics">
          <div className="chart-readout__item">
            <dt className="chart-readout__label">Interval ending</dt>
            <dd className="chart-readout__value">
              <time dateTime={activeBucket.labelDateIso}>{formatChartDate(activeBucket.labelDateIso)}</time>
            </dd>
          </div>
          <div className="chart-readout__item">
            <dt className="chart-readout__label">Settled volume</dt>
            <dd className="chart-readout__value num-inline">
              {formatCurrency(activeBucket.volumeUsd)}
            </dd>
          </div>
          <div className="chart-readout__item">
            <dt className="chart-readout__label">Batches</dt>
            <dd className="chart-readout__value num-inline">{activeBucket.batches}</dd>
          </div>
          <div className="chart-readout__item">
            <dt className="chart-readout__label">Success rate</dt>
            <dd className="chart-readout__value num-inline">
              {formatPercent(activeBucket.successRate)}
            </dd>
          </div>
        </dl>
      )}

      <div className="chart-frame" role="group" aria-label={`Settlement volume bar chart for ${timeWindow}`}>
        <div className="chart-y-axis" aria-hidden="true">
          {yTicks.map((tick) => (
            <span
              key={tick}
              className="chart-y-tick num-inline"
              title={formatCurrency(tick)}
              aria-label={formatCurrency(tick)}
            >
              {tick === 0 ? '$0' : formatCompactCurrency(tick)}
            </span>
          ))}
        </div>

        <div
          className="chart-plot-wrap"
          role="region"
          aria-label="Settlement volume chart intervals"
          tabIndex={0}
        >
          <div
            className="chart-plot"
            style={{ ['--bar-count' as string]: String(buckets.length) }}
          >
            {/* Dedicated bar plot canvas so target line and gridlines align 1:1 with bar heights */}
            <div className="chart-canvas">
              <div className="chart-gridlines" aria-hidden="true">
                {yTicks.map((tick, idx) => (
                  <span
                    key={tick}
                    className={`chart-gridline ${idx === yTicks.length - 1 ? 'chart-gridline--base' : ''}`}
                  />
                ))}
              </div>

              <div
                className="chart-target-line"
                style={{ bottom: `${targetPct}%` }}
                aria-hidden="true"
              >
                <span
                  className="chart-target-label num-inline"
                  title={`Target pace: ${formatCurrency(summary.targetValue)}`}
                >
                  Target {formatCompactCurrency(summary.targetValue)}
                </span>
              </div>

              <div
                className="chart-bars"
                style={{ gridTemplateColumns: `repeat(${buckets.length}, minmax(0, 1fr))` }}
              >
                {buckets.map((bucket) => {
                  const heightPct = Math.max(6, (bucket.volumeUsd / summary.yMax) * 100)
                  const isSelected = activeBucket?.id === bucket.id
                  const dateLabel = formatChartDate(bucket.labelDateIso)
                  return (
                    <div key={bucket.id} className="chart-col">
                      <button
                        type="button"
                        className={`chart-bar-btn ${isSelected ? 'is-selected' : ''}`}
                        aria-pressed={isSelected}
                        aria-label={`${dateLabel}: ${formatCurrency(bucket.volumeUsd)} settled across ${bucket.batches} batches, ${formatPercent(bucket.successRate)} success rate`}
                        onMouseEnter={() => setSelectedId(bucket.id)}
                        onFocus={() => setSelectedId(bucket.id)}
                        onClick={() => setSelectedId(bucket.id)}
                      >
                        <span
                          className="chart-bar-fill"
                          style={{ height: `${heightPct}%` }}
                          aria-hidden="true"
                        />
                      </button>
                    </div>
                  )
                })}
              </div>
            </div>

            <div
              className="chart-x-axis"
              style={{ gridTemplateColumns: `repeat(${buckets.length}, minmax(0, 1fr))` }}
              aria-hidden="true"
            >
              {buckets.map((bucket) => (
                <span key={bucket.id} className="chart-x-label">
                  {formatChartDate(bucket.labelDateIso)}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
