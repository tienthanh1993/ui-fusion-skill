import { useEffect, useRef, useState } from 'react'
import type { ChartBucket, TimeWindow } from '../types'
import { formatCompactCurrency, formatCurrency } from '../data/ledgerData'

interface VolumeChartProps {
  buckets: ChartBucket[]
  timeWindow: TimeWindow
  onWindowChange: (next: TimeWindow) => void
}

const TIME_WINDOWS: TimeWindow[] = ['7d', '30d', '90d']

export function VolumeChart({ buckets, timeWindow, onWindowChange }: VolumeChartProps) {
  const [activeIndex, setActiveIndex] = useState<number>(buckets.length - 1)
  const wrapRef = useRef<HTMLDivElement | null>(null)
  const [measuredWidth, setMeasuredWidth] = useState<number>(880)

  useEffect(() => {
    setActiveIndex(buckets.length - 1)
  }, [timeWindow, buckets.length])

  useEffect(() => {
    const el = wrapRef.current
    if (!el) return

    const updateWidth = () => {
      const w = Math.floor(el.getBoundingClientRect().width)
      if (w > 180) setMeasuredWidth(w)
    }

    updateWidth()
    if (typeof ResizeObserver !== 'undefined') {
      const observer = new ResizeObserver(updateWidth)
      observer.observe(el)
      return () => observer.disconnect()
    }
    window.addEventListener('resize', updateWidth)
    return () => window.removeEventListener('resize', updateWidth)
  }, [])

  const safeIndex = Math.min(activeIndex, Math.max(0, buckets.length - 1))
  const activeBucket = buckets[safeIndex]

  const maxRaw = Math.max(...buckets.map((b) => b.settledVolume), 1)
  const stepUnit = maxRaw > 400_000 ? 100_000 : maxRaw > 120_000 ? 50_000 : 20_000
  const yMax = Math.ceil((maxRaw * 1.15) / stepUnit) * stepUnit
  const yTicks = [0, yMax / 3, (yMax * 2) / 3, yMax]

  const avgVolume =
    buckets.reduce((sum, b) => sum + b.settledVolume, 0) / Math.max(buckets.length, 1)

  const isNarrow = measuredWidth < 460
  const svgW = measuredWidth
  const svgH = isNarrow ? 196 : 224
  const padLeft = isNarrow ? 48 : 58
  const padRight = isNarrow ? 10 : 16
  const padTop = 28
  const padBottom = 30
  const plotW = Math.max(120, svgW - padLeft - padRight)
  const plotH = svgH - padTop - padBottom

  const avgY = padTop + plotH - (avgVolume / yMax) * plotH
  const slotW = plotW / Math.max(buckets.length, 1)
  const barW = Math.min(54, Math.max(16, slotW * 0.44))

  const trendPoints = buckets
    .map((b, i) => {
      const cx = padLeft + i * slotW + slotW / 2
      const cy = padTop + plotH - (b.settledVolume / yMax) * plotH
      return `${cx.toFixed(1)},${cy.toFixed(1)}`
    })
    .join(' ')

  return (
    <div className="chart-band">
      <div className="chart-header">
        <div className="chart-readout" aria-live="polite">
          <span className="chart-readout-title">Settlement volume</span>
          {activeBucket && (
            <div className="chart-readout-metrics">
              <span className="chart-readout-date">{activeBucket.fullDate}</span>
              <span className="chart-readout-value tabular">
                {formatCurrency(activeBucket.settledVolume)}
              </span>
              <span className="chart-readout-detail tabular">
                {activeBucket.batchCount} batches
              </span>
              <span className="chart-readout-detail">
                Leading {activeBucket.topCorridor}
              </span>
            </div>
          )}
        </div>

        <div className="window-switcher" role="group" aria-label="Chart time window">
          {TIME_WINDOWS.map((option) => (
            <button
              key={option}
              type="button"
              className={`window-btn ${timeWindow === option ? 'is-active' : ''}`}
              aria-pressed={timeWindow === option}
              onClick={() => onWindowChange(option)}
            >
              {option}
            </button>
          ))}
        </div>
      </div>

      <div className="chart-canvas-wrap" ref={wrapRef}>
        <svg
          key={`${timeWindow}-${buckets.length}`}
          className="volume-svg"
          width={svgW}
          height={svgH}
          viewBox={`0 0 ${svgW} ${svgH}`}
          role="img"
          aria-label={`Settlement volume chart over ${timeWindow}`}
        >
          {yTicks.map((tickValue, idx) => {
            const y = padTop + plotH - (tickValue / yMax) * plotH
            return (
              <g key={idx}>
                <line
                  x1={padLeft}
                  y1={y}
                  x2={svgW - padRight}
                  y2={y}
                  className={idx === 0 ? 'chart-axis-baseline' : 'chart-gridline'}
                />
                <text
                  x={padLeft - 10}
                  y={y + 4}
                  textAnchor="end"
                  className="chart-axis-text"
                >
                  {tickValue === 0 ? '$0' : formatCompactCurrency(tickValue)}
                </text>
              </g>
            )
          })}

          <line
            x1={padLeft}
            y1={avgY}
            x2={svgW - padRight}
            y2={avgY}
            className="chart-avg-line"
          />
          <text
            x={svgW - padRight}
            y={avgY - 6}
            textAnchor="end"
            className="chart-avg-label"
          >
            Avg {formatCompactCurrency(avgVolume)}
          </text>

          <polyline
            points={trendPoints}
            fill="none"
            className="chart-trend-line"
          />

          {buckets.map((bucket, idx) => {
            const cx = padLeft + idx * slotW + slotW / 2
            const barH = Math.max(4, (bucket.settledVolume / yMax) * plotH)
            const barX = cx - barW / 2
            const barY = padTop + plotH - barH
            const isActive = idx === safeIndex

            const showXLabel =
              !isNarrow ||
              slotW >= 46 ||
              isActive ||
              idx === 0 ||
              idx === buckets.length - 1 ||
              idx % 2 === 0

            // Keep active value callout safely inside SVG horizontal bounds
            const calloutX = Math.max(padLeft + 26, Math.min(svgW - padRight - 26, cx))

            return (
              <g
                key={bucket.label}
                className={`chart-bar-group ${isActive ? 'is-active' : ''}`}
                tabIndex={0}
                role="button"
                aria-label={`${bucket.fullDate}: ${formatCurrency(bucket.settledVolume)} settled across ${bucket.batchCount} batches`}
                onMouseEnter={() => setActiveIndex(idx)}
                onFocus={() => setActiveIndex(idx)}
                onClick={() => setActiveIndex(idx)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    setActiveIndex(idx)
                  } else if (e.key === 'ArrowRight') {
                    e.preventDefault()
                    setActiveIndex((prev) => Math.min(buckets.length - 1, prev + 1))
                  } else if (e.key === 'ArrowLeft') {
                    e.preventDefault()
                    setActiveIndex((prev) => Math.max(0, prev - 1))
                  }
                }}
              >
                <rect
                  x={padLeft + idx * slotW}
                  y={padTop}
                  width={slotW}
                  height={plotH + padBottom}
                  fill="transparent"
                />

                <rect
                  x={barX}
                  y={barY}
                  width={barW}
                  height={barH}
                  rx={3}
                  className="chart-bar"
                  style={{
                    transformOrigin: `${cx}px ${padTop + plotH}px`,
                  }}
                />

                <circle
                  cx={cx}
                  cy={barY}
                  r={isActive ? 4 : 2.5}
                  className="chart-point"
                />

                {isActive && (
                  <text
                    x={calloutX}
                    y={Math.max(15, barY - 10)}
                    textAnchor="middle"
                    className="chart-value-callout"
                  >
                    {formatCompactCurrency(bucket.settledVolume)}
                  </text>
                )}

                {showXLabel && (
                  <text
                    x={cx}
                    y={svgH - 9}
                    textAnchor="middle"
                    className={`chart-x-label ${isActive ? 'is-active' : ''}`}
                  >
                    {bucket.shortLabel}
                  </text>
                )}
              </g>
            )
          })}
        </svg>
      </div>
    </div>
  )
}
