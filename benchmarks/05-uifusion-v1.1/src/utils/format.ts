import type { Corridor } from '../types'

export function getActiveLocale(): string {
  if (typeof navigator !== 'undefined') {
    const preferred = navigator.languages?.[0] || navigator.language
    if (preferred && preferred.trim().length > 0) {
      return preferred
    }
  }
  return 'en-US'
}

export function formatCurrencyExact(amount: number, showCents = false): string {
  const locale = getActiveLocale()
  const hasFractional = Math.abs(amount % 1) > 0.001
  const fractionDigits = showCents || hasFractional ? 2 : 0
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  }).format(amount)
}

export function formatCurrencyCompact(amount: number): string {
  const locale = getActiveLocale()
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency: 'USD',
    notation: 'compact',
    maximumFractionDigits: 1,
  }).format(amount)
}

export function formatInteger(value: number): string {
  const locale = getActiveLocale()
  return new Intl.NumberFormat(locale, {
    maximumFractionDigits: 0,
  }).format(value)
}

export function formatPercent(ratio: number, fractionDigits = 1): string {
  const locale = getActiveLocale()
  return new Intl.NumberFormat(locale, {
    style: 'percent',
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  }).format(ratio)
}

export function formatExactDateTime(iso: string): string {
  const locale = getActiveLocale()
  const date = new Date(iso)
  return new Intl.DateTimeFormat(locale, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZoneName: 'short',
  }).format(date)
}

export function formatChartAxisDate(iso: string, windowType: '7d' | '30d' | '90d'): string {
  const locale = getActiveLocale()
  const date = new Date(iso)
  if (windowType === '7d') {
    return new Intl.DateTimeFormat(locale, {
      weekday: 'short',
      day: 'numeric',
    }).format(date)
  }
  return new Intl.DateTimeFormat(locale, {
    month: 'short',
    day: 'numeric',
  }).format(date)
}

export function formatRelativeTime(iso: string, nowMs: number = Date.now()): string {
  const locale = getActiveLocale()
  const diffSeconds = Math.round((new Date(iso).getTime() - nowMs) / 1000)
  const absSeconds = Math.abs(diffSeconds)

  if (absSeconds < 45) {
    return 'Just now'
  }

  const rtf = new Intl.RelativeTimeFormat(locale, {
    numeric: 'always',
    style: 'narrow',
  })

  if (absSeconds < 3600) {
    return rtf.format(Math.round(diffSeconds / 60), 'minute')
  }
  if (absSeconds < 86400) {
    return rtf.format(Math.round(diffSeconds / 3600), 'hour')
  }
  return rtf.format(Math.round(diffSeconds / 86400), 'day')
}

export function formatCorridorDisplay(corridor: Corridor): string {
  return corridor.replace('->', '→')
}

export function normalizeSearchText(value: string): string {
  return value.toLowerCase().replace(/→/g, '->').replace(/\s+/g, ' ').trim()
}
