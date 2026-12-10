import { useState } from 'react'
import { BarChart3 } from 'lucide-react'
import type { TimeWindow, VolumeDataPoint } from '../types'
import { formatCompactCurrency, formatCurrency, formatInteger } from '../utils'

interface VolumeChartProps {
  window: TimeWindow
  onChangeWindow: (w: TimeWindow) => void
  data: VolumeDataPoint[]
}

const WINDOWS: TimeWindow[] = ['7d', '30d', '90d']

export function VolumeChart({ window, onChangeWindow, data }: VolumeChartProps) {
  const [activeIdx, setActiveIdx] = useState<number | null>(null)

  const maxVal = Math.max(...data.map((d) => d.volume), 1)
  const yCeiling = Math.ceil(maxVal / 50000) * 50000
  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((ratio) => Math.round(yCeiling * ratio))

  const totalWindowVolume = data.reduce((sum, d) => sum + d.volume, 0)
  const totalWindowBatches = data.reduce((sum, d) => sum + d.batches, 0)

  const chartWidth = 760
  const chartHeight = 228
  const padLeft = 68
  const padRight = 20
  const padTop = 22
  const padBottom = 34
  const plotW = chartWidth - padLeft - padRight
  const plotH = chartHeight - padTop - padBottom
  const slotW = plotW / data.length
  const barW = Math.min(46, Math.max(22, slotW * 0.52))

  const displayIdx = activeIdx !== null && activeIdx < data.length ? activeIdx : data.length - 1
  const activePoint = data[displayIdx]

  return (
    <section className="panel chart-panel" aria-labelledby="settlement-volume-heading">
      <div className="panel-header chart-header">
        <div className="panel-heading-group">
          <div className="panel-title-row">
            <BarChart3 size={16} aria-hidden="true" className="panel-icon" />
            <h2 id="settlement-volume-heading" className="panel-title">
              Settlement Volume
            </h2>
          </div>
          <p className="panel-subtitle tabular-nums">
            {formatCurrency(totalWindowVolume)} cleared across {formatInteger(totalWindowBatches)}{' '}
            batches ({window}&nbsp;window)
          </p>
        </div>

        <div className="chart-controls">
          {activePoint && (
            <div className="chart-readout tabular-nums" aria-live="polite">
              <span className="chart-readout-date">{activePoint.fullDate}</span>
              <span className="chart-readout-val">{formatCurrency(activePoint.volume)}</span>
              <span className="chart-readout-sub">
                {formatInteger(activePoint.batches)} batches
              </span>
            </div>
          )}
          <div className="segmented-control" role="group" aria-label="Chart time window">
            {WINDOWS.map((w) => (
              <button
                key={w}
                type="button"
                className={`segment-btn ${window === w ? 'active' : ''}`}
                aria-pressed={window === w}
                onClick={() => {
                  onChangeWindow(w)
                  setActiveIdx(null)
                }}
              >
                {w}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="chart-wrapper">
        <svg
          viewBox={`0 0 ${chartWidth} ${chartHeight}`}
          className="volume-svg"
          role="img"
          aria-label={`Settlement volume bar chart for ${window} period`}
        >
          {yTicks.map((tick) => {
            const y = padTop + plotH - (tick / yCeiling) * plotH
            return (
              <g key={tick}>
                <line
                  x1={padLeft}
                  x2={chartWidth - padRight}
                  y1={y}
                  y2={y}
                  className="chart-grid-line"
                />
                <text
                  x={padLeft - 10}
                  y={y + 4}
                  textAnchor="end"
                  className="chart-axis-text tabular-nums"
                >
                  {tick === 0 ? formatCurrency(0) : formatCompactCurrency(tick)}
                </text>
              </g>
            )
          })}

          {data.map((point, index) => {
            const barH = Math.max(4, (point.volume / yCeiling) * plotH)
            const x = padLeft + index * slotW + (slotW - barW) / 2
            const y = padTop + plotH - barH
            const isActive = activeIdx === index

            return (
              <g
                key={point.label}
                className={`chart-bar-group ${isActive ? 'active' : ''}`}
                tabIndex={0}
                role="button"
                aria-label={`${point.fullDate}: ${formatCurrency(point.volume)} across ${formatInteger(point.batches)} batches`}
                aria-pressed={isActive}
                onMouseEnter={() => setActiveIdx(index)}
                onMouseLeave={() => setActiveIdx(null)}
                onFocus={() => setActiveIdx(index)}
                onBlur={() => setActiveIdx(null)}
                onClick={() => setActiveIdx((prev) => (prev === index ? null : index))}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    setActiveIdx((prev) => (prev === index ? null : index))
                  }
                }}
              >
                <rect
                  x={padLeft + index * slotW}
                  y={padTop}
                  width={slotW}
                  height={plotH}
                  fill="transparent"
                />
                <rect
                  x={x}
                  y={y}
                  width={barW}
                  height={barH}
                  rx={5}
                  className={`chart-bar ${isActive ? 'hovered' : ''}`}
                />
                <text
                  x={x + barW / 2}
                  y={y - 7}
                  textAnchor="middle"
                  className={`chart-bar-value tabular-nums ${isActive ? 'visible' : ''}`}
                >
                  {formatCompactCurrency(point.volume)}
                </text>
                <text
                  x={x + barW / 2}
                  y={chartHeight - 10}
                  textAnchor="middle"
                  className="chart-axis-text"
                >
                  {point.label}
                </text>
              </g>
            )
          })}
        </svg>
      </div>
    </section>
  )
}
