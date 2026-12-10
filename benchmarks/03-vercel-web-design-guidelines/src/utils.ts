function getPreferredLocale(): string {
  if (typeof navigator !== 'undefined') {
    if (Array.isArray(navigator.languages) && navigator.languages.length > 0) {
      return navigator.languages[0]
    }
    if (navigator.language) {
      return navigator.language
    }
  }
  return 'en-US'
}

export function formatCurrency(amount: number, showSign = false): string {
  const locale = getPreferredLocale()
  const isWhole = Number.isInteger(Math.abs(amount))
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency: 'USD',
    signDisplay: showSign ? 'exceptZero' : 'auto',
    minimumFractionDigits: isWhole ? 0 : 2,
    maximumFractionDigits: isWhole ? 0 : 2,
  }).format(amount)
}

export function formatCompactCurrency(amount: number): string {
  const locale = getPreferredLocale()
  if (Math.abs(amount) < 1_000) {
    return formatCurrency(amount)
  }
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency: 'USD',
    notation: 'compact',
    maximumFractionDigits: Math.abs(amount) >= 1_000_000 ? 2 : 1,
  }).format(amount)
}

export function formatPercent(value: number, showSign = false): string {
  const locale = getPreferredLocale()
  return new Intl.NumberFormat(locale, {
    style: 'percent',
    signDisplay: showSign ? 'exceptZero' : 'auto',
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  }).format(value / 100)
}

export function formatInteger(value: number): string {
  const locale = getPreferredLocale()
  return new Intl.NumberFormat(locale, {
    maximumFractionDigits: 0,
  }).format(value)
}

export function formatExactTimestamp(iso: string): string {
  const locale = getPreferredLocale()
  const date = new Date(iso)
  return new Intl.DateTimeFormat(locale, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'UTC',
    timeZoneName: 'short',
  }).format(date)
}

export function formatAuditTimestamp(iso: string): string {
  const locale = getPreferredLocale()
  const date = new Date(iso)
  return new Intl.DateTimeFormat(locale, {
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
    timeZone: 'UTC',
    timeZoneName: 'short',
  }).format(date)
}
