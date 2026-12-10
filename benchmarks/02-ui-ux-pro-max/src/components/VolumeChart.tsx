import { useId, useMemo, useState } from 'react'
import { Table2, TrendingUp } from 'lucide-react'
import { formatCompactCurrency, formatCurrency } from '../data/mockData'
import type { TimeWindow, VolumeDataPoint } from '../types'

interface VolumeChartProps {
  window: TimeWindow
  onWindowChange: (next: TimeWindow) => void
  data: VolumeDataPoint[]
}

const TIME_WINDOWS: { value: TimeWindow; label: string; granularity: string }[] = [
  { value: '7d', label: '7d', granularity: 'Daily settlement cadence' },
  { value: '30d', label: '30d', granularity: '3–4 day rolling settlement buckets' },
  { value: '90d', label: '90d', granularity: 'Bi-weekly treasury settlement buckets' },
]

export function VolumeChart({ window, onWindowChange, data }: VolumeChartProps) {
  const [selectedIdxByWindow, setSelectedIdxByWindow] = useState<
    Partial<Record<TimeWindow, number>>
  >({})
  const [showBenchmark, setShowBenchmark] = useState<boolean>(true)
  const [showDataTable, setShowDataTable] = useState<boolean>(false)
  const gradientId = useId()
  const tableRegionId = useId()

  const rawIndex = selectedIdxByWindow[window] ?? data.length - 1
  const safeActiveIndex = Math.max(0, Math.min(rawIndex, data.length - 1))
  const activePoint = data[safeActiveIndex]

  const setActiveIndex = (idx: number) => {
    const clamped = Math.max(0, Math.min(idx, data.length - 1))
    setSelectedIdxByWindow((prev) => ({ ...prev, [window]: clamped }))
  }

  const summary = useMemo(() => {
    const totalSettled = data.reduce((sum, pt) => sum + pt.settledVolume, 0)
    const totalBenchmark = data.reduce((sum, pt) => sum + pt.benchmarkVolume, 0)
    const pctDelta =
      totalBenchmark > 0
        ? ((totalSettled - totalBenchmark) / totalBenchmark) * 100
        : 0
    const maxVal = Math.max(
      ...data.map((d) => Math.max(d.settledVolume, showBenchmark ? d.benchmarkVolume : 0))
    )
    const stepBase = maxVal > 400000 ? 100000 : maxVal > 200000 ? 50000 : 40000
    const yMax = Math.ceil((maxVal * 1.12) / stepBase) * stepBase
    return { totalSettled, totalBenchmark, pctDelta, yMax }
  }, [data, showBenchmark])

  // Normalized 1000x300 plot coordinates for non-scaling-stroke SVG lines
  const plotW = 1000
  const plotH = 300

  const getXPct = (index: number) =>
    data.length <= 1 ? 50 : (index / (data.length - 1)) * 100

  const getYPct = (value: number) =>
    100 - (Math.max(0, value) / summary.yMax) * 100

  const yTicks = [1, 0.75, 0.5, 0.25, 0].map((ratio) => ({
    value: Math.round(summary.yMax * ratio),
    topPct: (1 - ratio) * 100,
    svgY: (1 - ratio) * plotH,
  }))

  const settledCoords = data.map((pt, i) => ({
    xPct: getXPct(i),
    yPct: getYPct(pt.settledVolume),
    svgX: (getXPct(i) / 100) * plotW,
    svgY: (getYPct(pt.settledVolume) / 100) * plotH,
  }))

  const benchmarkCoords = data.map((pt, i) => ({
    xPct: getXPct(i),
    yPct: getYPct(pt.benchmarkVolume),
    svgX: (getXPct(i) / 100) * plotW,
    svgY: (getYPct(pt.benchmarkVolume) / 100) * plotH,
  }))

  const settledLinePath = settledCoords
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.svgX.toFixed(1)} ${p.svgY.toFixed(1)}`)
    .join(' ')

  const areaPath =
    settledCoords.length > 0
      ? `${settledLinePath} L ${settledCoords[settledCoords.length - 1].svgX.toFixed(
          1
        )} ${plotH} L ${settledCoords[0].svgX.toFixed(1)} ${plotH} Z`
      : ''

  const benchmarkLinePath = benchmarkCoords
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.svgX.toFixed(1)} ${p.svgY.toFixed(1)}`)
    .join(' ')

  const currentWindowMeta =
    TIME_WINDOWS.find((item) => item.value === window) ?? TIME_WINDOWS[0]

  const activeDelta = activePoint
    ? ((activePoint.settledVolume - activePoint.benchmarkVolume) /
        activePoint.benchmarkVolume) *
      100
    : 0

  return (
    <section className="panel chart-panel" aria-labelledby="volume-chart-heading">
      <div className="panel-header chart-header">
        <div className="chart-heading-group">
          <div className="panel-title-row">
            <h2 id="volume-chart-heading" className="panel-title">
              Settlement Volume
            </h2>
            <span className="delta-pill delta-positive">
              <TrendingUp size={14} strokeWidth={2} aria-hidden="true" />
              <span>
                {summary.pctDelta >= 0 ? '+' : ''}
                {summary.pctDelta.toFixed(1)}% vs prior
              </span>
            </span>
          </div>
          <p className="panel-subtitle">
            {currentWindowMeta.granularity} · Window total{' '}
            <strong className="mono-inline">
              {formatCurrency(summary.totalSettled)}
            </strong>
          </p>
        </div>

        <div className="chart-controls">
          <div
            className="segmented-control"
            role="group"
            aria-label="Settlement volume time window"
          >
            {TIME_WINDOWS.map((item) => {
              const selected = item.value === window
              return (
                <button
                  key={item.value}
                  type="button"
                  className={`segment-btn ${selected ? 'is-active' : ''}`}
                  aria-pressed={selected}
                  onClick={() => onWindowChange(item.value)}
                >
                  {item.label}
                </button>
              )
            })}
          </div>

          <button
            type="button"
            className={`btn btn-ghost btn-sm ${showDataTable ? 'is-toggled' : ''}`}
            aria-expanded={showDataTable}
            aria-controls={tableRegionId}
            onClick={() => setShowDataTable((prev) => !prev)}
          >
            <Table2 size={15} strokeWidth={1.75} aria-hidden="true" />
            <span>{showDataTable ? 'Hide table' : 'Data table'}</span>
          </button>
        </div>
      </div>

      {/* Legend & Interactive Point Readout Strip */}
      <div className="chart-meta-bar">
        <div className="chart-legend" role="group" aria-label="Chart series legend">
          <span className="legend-item is-primary">
            <span className="legend-swatch swatch-solid" aria-hidden="true" />
            <span>Settled volume (solid)</span>
          </span>
          <button
            type="button"
            className={`legend-toggle ${showBenchmark ? 'is-active' : ''}`}
            aria-pressed={showBenchmark}
            onClick={() => setShowBenchmark((prev) => !prev)}
          >
            <span className="legend-swatch swatch-dashed" aria-hidden="true" />
            <span>Prior benchmark (dashed)</span>
          </button>
        </div>

        {activePoint && (
          <div className="chart-readout" aria-live="polite">
            <span className="readout-date">{activePoint.fullDate}</span>
            <span className="readout-metric">
              Settled:{' '}
              <strong className="mono-inline text-accent">
                {formatCurrency(activePoint.settledVolume)}
              </strong>
            </span>
            {showBenchmark && (
              <span className="readout-metric">
                Prior:{' '}
                <strong className="mono-inline text-info">
                  {formatCurrency(activePoint.benchmarkVolume)}
                </strong>{' '}
                <span className="readout-delta">
                  ({activeDelta >= 0 ? '+' : ''}
                  {activeDelta.toFixed(1)}%)
                </span>
              </span>
            )}
            <span className="readout-metric">
              Batches: <strong className="mono-inline">{activePoint.batches}</strong> ·{' '}
              Instant: <strong className="mono-inline">{activePoint.instantSharePct}%</strong>
            </span>
          </div>
        )}
      </div>

      {/* Responsive Crisp HTML-Axis + Non-Scaling-Stroke SVG Plot */}
      <div
        className="chart-canvas-wrap"
        role="region"
        aria-label={`Settlement volume trend chart for ${window}. Total settled ${formatCurrency(
          summary.totalSettled
        )}, ${summary.pctDelta >= 0 ? 'up' : 'down'} ${Math.abs(
          summary.pctDelta
        ).toFixed(1)} percent versus prior period.`}
      >
        <div className="chart-grid-layout">
          {/* Crisp HTML Y-Axis (never scales down on mobile) */}
          <div className="chart-y-axis" aria-hidden="true">
            {yTicks.map((tick) => (
              <span key={tick.value} className="chart-y-tick">
                {tick.value === 0 ? '$0' : formatCompactCurrency(tick.value)}
              </span>
            ))}
          </div>

          {/* Plot Stage */}
          <div className="chart-plot-column">
            <div className="chart-plot-stage">
              <svg
                className="volume-svg-plot"
                viewBox={`0 0 ${plotW} ${plotH}`}
                preserveAspectRatio="none"
                aria-hidden="true"
              >
                <defs>
                  <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#22C55E" stopOpacity="0.22" />
                    <stop offset="100%" stopColor="#22C55E" stopOpacity="0.01" />
                  </linearGradient>
                </defs>

                {yTicks.map((tick) => (
                  <line
                    key={tick.value}
                    x1={0}
                    x2={plotW}
                    y1={tick.svgY}
                    y2={tick.svgY}
                    className="chart-gridline"
                    vectorEffect="non-scaling-stroke"
                  />
                ))}

                {settledCoords[safeActiveIndex] && (
                  <line
                    x1={settledCoords[safeActiveIndex].svgX}
                    x2={settledCoords[safeActiveIndex].svgX}
                    y1={0}
                    y2={plotH}
                    className="chart-crosshair"
                    vectorEffect="non-scaling-stroke"
                  />
                )}

                <path d={areaPath} fill={`url(#${gradientId})`} />

                {showBenchmark && (
                  <path
                    d={benchmarkLinePath}
                    fill="none"
                    className="chart-line-benchmark"
                    vectorEffect="non-scaling-stroke"
                  />
                )}

                <path
                  d={settledLinePath}
                  fill="none"
                  className="chart-line-settled"
                  vectorEffect="non-scaling-stroke"
                />
              </svg>

              {/* True-aspect benchmark ring dots */}
              {showBenchmark &&
                benchmarkCoords.map((bp, idx) => (
                  <span
                    key={`bm-${data[idx].label}`}
                    className={`plot-dot-benchmark ${
                      idx === safeActiveIndex ? 'is-active' : ''
                    }`}
                    style={{ left: `${bp.xPct}%`, top: `${bp.yPct}%` }}
                    aria-hidden="true"
                  />
                ))}

              {/* True-aspect keyboard & touch accessible settled data point buttons */}
              {settledCoords.map((p, idx) => {
                const pt = data[idx]
                const isActive = idx === safeActiveIndex
                return (
                  <button
                    key={pt.label}
                    type="button"
                    className={`plot-point-btn ${isActive ? 'is-active' : ''}`}
                    style={{ left: `${p.xPct}%`, top: `${p.yPct}%` }}
                    aria-label={`${pt.fullDate}: Settled ${formatCurrency(
                      pt.settledVolume
                    )}, Prior benchmark ${formatCurrency(pt.benchmarkVolume)}, ${
                      pt.batches
                    } batches`}
                    aria-pressed={isActive}
                    onMouseEnter={() => setActiveIndex(idx)}
                    onFocus={() => setActiveIndex(idx)}
                    onClick={() => setActiveIndex(idx)}
                    onKeyDown={(e) => {
                      if (e.key === 'ArrowRight') {
                        e.preventDefault()
                        setActiveIndex(idx + 1)
                      } else if (e.key === 'ArrowLeft') {
                        e.preventDefault()
                        setActiveIndex(idx - 1)
                      }
                    }}
                  >
                    <span className="plot-point-core" aria-hidden="true" />
                  </button>
                )
              })}
            </div>

            {/* Crisp HTML X-Axis */}
            <div className="chart-x-axis">
              {data.map((pt, idx) => {
                const isActive = idx === safeActiveIndex
                const hideOnNarrow =
                  data.length > 6 && idx % 2 === 1 && idx !== data.length - 1
                return (
                  <button
                    key={`x-${pt.label}`}
                    type="button"
                    tabIndex={-1}
                    className={`chart-x-tick ${isActive ? 'is-active' : ''} ${
                      hideOnNarrow ? 'hide-narrow' : ''
                    }`}
                    onClick={() => setActiveIndex(idx)}
                  >
                    {pt.label}
                  </button>
                )
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Expandable Accessible Table Alternative (ui-ux-pro-max §10 data-table) */}
      {showDataTable && (
        <div id={tableRegionId} className="chart-data-table-wrap">
          <table className="compact-data-table">
            <caption className="sr-only">
              Settlement volume breakdown for the {window} window
            </caption>
            <thead>
              <tr>
                <th scope="col">Period</th>
                <th scope="col" className="align-right">
                  Settled Volume
                </th>
                <th scope="col" className="align-right">
                  Prior Benchmark
                </th>
                <th scope="col" className="align-right">
                  Batches
                </th>
                <th scope="col" className="align-right">
                  Instant Rail
                </th>
              </tr>
            </thead>
            <tbody>
              {data.map((pt) => (
                <tr key={pt.label}>
                  <td>{pt.fullDate}</td>
                  <td className="align-right mono-cell">
                    {formatCurrency(pt.settledVolume)}
                  </td>
                  <td className="align-right mono-cell text-muted">
                    {formatCurrency(pt.benchmarkVolume)}
                  </td>
                  <td className="align-right mono-cell">{pt.batches}</td>
                  <td className="align-right mono-cell">{pt.instantSharePct}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}
