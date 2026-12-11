import { useEffect, useId, useState } from 'react'
import { AlertTriangle, CheckCircle2, ChevronLeft, ChevronRight } from 'lucide-react'
import type { CorridorHealth, TimeWindow, VolumePoint } from '../types'
import {
  formatChartAxisDate,
  formatCorridorDisplay,
  formatCurrencyCompact,
  formatCurrencyExact,
  formatInteger,
  formatPercent,
} from '../utils/format'

interface VolumeChartProps {
  windowRange: TimeWindow
  onWindowChange: (next: TimeWindow) => void
  points: VolumePoint[]
  targetVolume: number
  corridors: CorridorHealth[]
}

const WINDOWS: { value: TimeWindow; label: string }[] = [
  { value: '7d', label: '7d' },
  { value: '30d', label: '30d' },
  { value: '90d', label: '90d' },
]

export function VolumeChart({
  windowRange,
  onWindowChange,
  points,
  targetVolume,
  corridors,
}: VolumeChartProps) {
  const [selectedIndex, setSelectedIndex] = useState<number>(points.length - 1)
  const headingId = useId()
  const corridorsHeadingId = useId()

  useEffect(() => {
    setSelectedIndex(Math.max(0, points.length - 1))
  }, [windowRange, points.length])

  const safeIndex = Math.min(selectedIndex, Math.max(0, points.length - 1))
  const activePoint = points[safeIndex] ?? points[points.length - 1]
  const totalWindowVolume = points.reduce((acc, item) => acc + item.settledVolume, 0)

  // Chart geometry (SVG viewBox keeps clean 1:1 legibility without tiny text)
  const svgW = 680
  const svgH = 248
  const padTop = 34
  const padRight = 18
  const padBottom = 34
  const padLeft = 64
  const plotW = svgW - padLeft - padRight
  const plotH = svgH - padTop - padBottom

  const rawMax = Math.max(...points.map((p) => p.settledVolume), targetVolume)
  const yCeiling = Math.ceil((rawMax * 1.14) / 50000) * 50000
  const yTicks = [0, 0.5, 1].map((fraction) => Math.round(yCeiling * fraction))

  const barSlotW = plotW / points.length
  const barW = Math.min(36, Math.max(14, barSlotW * 0.56))
  const targetY = padTop + plotH - (targetVolume / yCeiling) * plotH

  // Keep X-axis readable by showing every tick on 7d, every 2nd on 30d/90d plus first & last
  const shouldShowXLabel = (idx: number) => {
    if (points.length <= 7) return true
    if (idx === 0 || idx === points.length - 1) return true
    return idx % 2 === 0
  }

  return (
    <section className="telemetry-grid" aria-label="Settlement volume and corridor telemetry">
      <div className="panel chart-panel" aria-labelledby={headingId}>
        <div className="panel__header">
          <div className="panel__title-group">
            <h2 id={headingId} className="panel__title">
              Settlement volume
            </h2>
            <p className="panel__subtitle">
              Cleared payout volume across active corridors ({formatCurrencyExact(totalWindowVolume)} total in {windowRange})
            </p>
          </div>

          <fieldset className="segmented-fieldset">
            <legend className="sr-only">Settlement chart time window</legend>
            <div className="segmented">
              {WINDOWS.map((item) => {
                const checked = windowRange === item.value
                return (
                  <label
                    key={item.value}
                    className={`segmented__option${checked ? ' is-active' : ''}`}
                  >
                    <input
                      type="radio"
                      name="volume-window"
                      value={item.value}
                      checked={checked}
                      onChange={() => {
                        onWindowChange(item.value)
                      }}
                    />
                    <span className="segmented__label">{item.label}</span>
                  </label>
                )
              })}
            </div>
          </fieldset>
        </div>

        <div className="chart-readout" aria-live="polite">
          <div className="chart-readout__metrics">
            <span className="chart-readout__item">
              <span className="chart-readout__key">Selected period</span>
              <strong className="chart-readout__val">
                {formatChartAxisDate(activePoint.dateIso, windowRange)}
              </strong>
            </span>
            <span className="chart-readout__item">
              <span className="chart-readout__key">Cleared volume</span>
              <strong className="chart-readout__val tabular">
                {formatCurrencyExact(activePoint.settledVolume)}
              </strong>
            </span>
            <span className="chart-readout__item">
              <span className="chart-readout__key">Batches</span>
              <strong className="chart-readout__val tabular">
                {formatInteger(activePoint.batchCount)}
              </strong>
            </span>
            <span className="chart-readout__item">
              <span className="chart-readout__key">Target floor</span>
              <strong className="chart-readout__val tabular">
                {formatCurrencyExact(targetVolume)}
              </strong>
            </span>
          </div>

          <div className="chart-stepper" role="group" aria-label="Step inspected chart period">
            <button
              type="button"
              className="chart-stepper__btn"
              aria-label="Inspect previous chart period"
              disabled={safeIndex <= 0}
              onClick={() => setSelectedIndex(Math.max(0, safeIndex - 1))}
            >
              <ChevronLeft size={16} aria-hidden="true" />
            </button>
            <button
              type="button"
              className="chart-stepper__btn"
              aria-label="Inspect next chart period"
              disabled={safeIndex >= points.length - 1}
              onClick={() => setSelectedIndex(Math.min(points.length - 1, safeIndex + 1))}
            >
              <ChevronRight size={16} aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="chart-canvas-wrap">
          <svg
            className="volume-svg"
            viewBox={`0 0 ${svgW} ${svgH}`}
            role="img"
            aria-label={`Settlement volume bar chart for ${windowRange} window. Highest period ${formatCurrencyExact(rawMax)}, target ${formatCurrencyExact(targetVolume)}.`}
          >
            {/* Horizontal grid lines + explicit Y-axis currency scale */}
            {yTicks.map((tickVal) => {
              const y = padTop + plotH - (tickVal / yCeiling) * plotH
              const compactLabel = tickVal === 0 ? '$0' : formatCurrencyCompact(tickVal)
              return (
                <g key={tickVal}>
                  <line
                    x1={padLeft}
                    y1={y}
                    x2={svgW - padRight}
                    y2={y}
                    className="chart-gridline"
                  />
                  <text
                    x={padLeft - 10}
                    y={y + 4}
                    textAnchor="end"
                    className="chart-axis-text tabular"
                  >
                    <title>{formatCurrencyExact(tickVal)}</title>
                    {compactLabel}
                  </text>
                </g>
              )
            })}

            {/* Target threshold line + non-overlapping top-right legend */}
            <line
              x1={padLeft}
              y1={targetY}
              x2={svgW - padRight}
              y2={targetY}
              className="chart-target-line"
            />
            <g className="chart-legend">
              <line
                x1={svgW - padRight - 134}
                y1={12}
                x2={svgW - padRight - 114}
                y2={12}
                className="chart-target-line"
              />
              <text
                x={svgW - padRight}
                y={16}
                textAnchor="end"
                className="chart-target-label tabular"
              >
                <title>{`Daily target ${formatCurrencyExact(targetVolume)}`}</title>
                Target {formatCurrencyCompact(targetVolume)}
              </text>
            </g>

            {/* Bars */}
            {points.map((point, idx) => {
              const barH = Math.max(4, (point.settledVolume / yCeiling) * plotH)
              const x = padLeft + idx * barSlotW + (barSlotW - barW) / 2
              const y = padTop + plotH - barH
              const isSelected = idx === safeIndex
              const dateLabel = formatChartAxisDate(point.dateIso, windowRange)

              return (
                <g key={point.dateIso}>
                  <rect
                    x={x}
                    y={y}
                    width={barW}
                    height={barH}
                    rx={4}
                    className={`chart-bar${isSelected ? ' is-selected' : ''}`}
                    onMouseEnter={() => setSelectedIndex(idx)}
                    onClick={() => setSelectedIndex(idx)}
                  >
                    <title>{`${dateLabel}: ${formatCurrencyExact(point.settledVolume)} (${point.batchCount} batches)`}</title>
                  </rect>
                  {shouldShowXLabel(idx) && (
                    <text
                      x={x + barW / 2}
                      y={svgH - 10}
                      textAnchor="middle"
                      className="chart-axis-text"
                    >
                      {dateLabel}
                    </text>
                  )}
                </g>
              )
            })}
          </svg>
        </div>
      </div>

      <aside className="panel corridor-panel" aria-labelledby={corridorsHeadingId}>
        <div className="panel__header panel__header--stacked">
          <h2 id={corridorsHeadingId} className="panel__title">
            Corridor clearing
          </h2>
          <p className="panel__subtitle">
            Settled volume share and median rail settlement speed
          </p>
        </div>

        <ul className="corridor-list">
          {corridors.map((item) => {
            const isDelayed = item.status === 'Delayed'
            return (
              <li key={item.corridor} className="corridor-row">
                <div className="corridor-row__top">
                  <div className="corridor-row__identity">
                    <span className="corridor-row__code" translate="no">
                      {formatCorridorDisplay(item.corridor)}
                    </span>
                    <span
                      className={`corridor-status ${isDelayed ? 'corridor-status--warning' : 'corridor-status--success'}`}
                    >
                      {isDelayed ? (
                        <AlertTriangle size={14} aria-hidden="true" />
                      ) : (
                        <CheckCircle2 size={14} aria-hidden="true" />
                      )}
                      <span>{item.status}</span>
                    </span>
                  </div>
                  <span className="corridor-row__amount tabular">
                    {formatCurrencyExact(item.volume30d)}
                  </span>
                </div>

                <div className="corridor-meter" aria-hidden="true">
                  <div
                    className={`corridor-meter__fill${isDelayed ? ' is-delayed' : ''}`}
                    style={{ width: `${Math.round(item.sharePct * 100)}%` }}
                  />
                </div>

                <div className="corridor-row__meta">
                  <span className="corridor-row__note">{item.note}</span>
                  <span className="corridor-row__stats tabular">
                    {formatPercent(item.sharePct)} · {item.medianClearingMinutes}m median
                  </span>
                </div>
              </li>
            )
          })}
        </ul>
      </aside>
    </section>
  )
}
