import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  AlertCircle,
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  CheckCircle2,
  Clock,
  Info,
  Plus,
  Search,
  X,
} from 'lucide-react'
import {
  type BatchStatus,
  CHART_SERIES,
  type EnvironmentMode,
  INITIAL_PRODUCTION_BATCHES,
  INITIAL_RULES,
  INITIAL_SANDBOX_BATCHES,
  MERCHANTS,
  type PayoutBatch,
  REFERENCE_NOW_ISO,
  type SettlementRule,
  type TimeWindow,
  type WorkspaceSection,
  formatCompactCurrency,
  formatCurrency,
  formatExactUtc,
  formatNumber,
  formatPercent,
  formatRelativeTime,
  normalizeCorridorQuery,
} from './data/ledgerData'
import { VolumeChart } from './components/VolumeChart'
import { BatchDrawer } from './components/BatchDrawer'
import { type NewPayoutDraft, NewPayoutModal } from './components/NewPayoutModal'
import { MerchantsView, RulesView } from './components/SecondaryViews'

type StatusFilter = 'All' | BatchStatus
type SortKey = 'merchant' | 'corridor' | 'amount' | 'reference' | 'status' | 'created'
type SortDir = 'asc' | 'desc'

interface ToastItem {
  id: string
  tone: 'success' | 'info' | 'error'
  message: string
  paused: boolean
}

const STATUS_FILTERS: StatusFilter[] = ['All', 'Settled', 'Processing', 'Failed']
const PAGE_SIZES = [5, 10, 25] as const

function parseInitialParams() {
  if (typeof window === 'undefined') {
    return {
      env: 'Production' as EnvironmentMode,
      q: '',
      status: 'All' as StatusFilter,
      sortKey: 'created' as SortKey,
      sortDir: 'desc' as SortDir,
      page: 1,
      pageSize: 10,
    }
  }
  const params = new URLSearchParams(window.location.search)
  const rawEnv = params.get('env')
  const env: EnvironmentMode = rawEnv === 'Sandbox' ? 'Sandbox' : 'Production'
  const q = params.get('q') ?? ''
  const rawStatus = params.get('status')
  const status: StatusFilter = STATUS_FILTERS.includes(rawStatus as StatusFilter)
    ? (rawStatus as StatusFilter)
    : 'All'
  const rawSort = params.get('sort') ?? 'created:desc'
  const [sk, sd] = rawSort.split(':')
  const validKeys: SortKey[] = ['merchant', 'corridor', 'amount', 'reference', 'status', 'created']
  const sortKey: SortKey = validKeys.includes(sk as SortKey) ? (sk as SortKey) : 'created'
  const sortDir: SortDir = sd === 'asc' ? 'asc' : 'desc'
  const rawPage = Number(params.get('page'))
  const page = Number.isInteger(rawPage) && rawPage > 0 ? rawPage : 1
  const rawSize = Number(params.get('pageSize'))
  const pageSize = PAGE_SIZES.includes(rawSize as (typeof PAGE_SIZES)[number]) ? rawSize : 10
  return { env, q, status, sortKey, sortDir, page, pageSize }
}

function BrandMark() {
  return (
    <svg
      className="brand-mark"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <rect x="2" y="3" width="20" height="18" rx="4" fill="#0f5c43" />
      <path
        d="M6.5 14.5H9.5L11.3 9.2L13.6 15.2L15.1 11.8H17.5"
        stroke="#ffffff"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

function buildPageRange(current: number, total: number): Array<number | 'ellipsis'> {
  if (total <= 7) {
    return Array.from({ length: total }, (_, idx) => idx + 1)
  }
  const pages: Array<number | 'ellipsis'> = [1]
  const start = Math.max(2, current - 1)
  const end = Math.min(total - 1, current + 1)
  if (start > 2) pages.push('ellipsis')
  for (let p = start; p <= end; p++) pages.push(p)
  if (end < total - 1) pages.push('ellipsis')
  pages.push(total)
  return pages
}

export function App() {
  const initial = useMemo(() => parseInitialParams(), [])

  const [section, setSection] = useState<WorkspaceSection>('settlements')
  const [environment, setEnvironment] = useState<EnvironmentMode>(initial.env)
  const [timeWindow, setTimeWindow] = useState<TimeWindow>('30d')

  const [batchesByEnv, setBatchesByEnv] = useState<Record<EnvironmentMode, PayoutBatch[]>>({
    Production: INITIAL_PRODUCTION_BATCHES,
    Sandbox: INITIAL_SANDBOX_BATCHES,
  })
  const [rules, setRules] = useState<SettlementRule[]>(INITIAL_RULES)

  const [searchQuery, setSearchQuery] = useState<string>(initial.q)
  const [statusFilter, setStatusFilter] = useState<StatusFilter>(initial.status)
  const [sortKey, setSortKey] = useState<SortKey>(initial.sortKey)
  const [sortDir, setSortDir] = useState<SortDir>(initial.sortDir)
  const [page, setPage] = useState<number>(initial.page)
  const [pageSize, setPageSize] = useState<number>(initial.pageSize)

  const [corridorAlertDismissed, setCorridorAlertDismissed] = useState<boolean>(false)
  const [pendingDisclosureOpen, setPendingDisclosureOpen] = useState<boolean>(false)

  const [selectedBatchId, setSelectedBatchId] = useState<string | null>(null)
  const lastRowTriggerRef = useRef<HTMLTableRowElement | null>(null)

  const [newPayoutOpen, setNewPayoutOpen] = useState<boolean>(false)
  const [preselectedMerchantId, setPreselectedMerchantId] = useState<string | undefined>(undefined)
  const newPayoutTriggerRef = useRef<HTMLButtonElement | null>(null)

  const [scrolled, setScrolled] = useState<boolean>(false)
  const [liveAnnouncement, setLiveAnnouncement] = useState<string>('')
  const [toasts, setToasts] = useState<ToastItem[]>([])
  const toastTimersRef = useRef<Map<string, number>>(new Map())

  // Track sticky header elevation on scroll
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  // Sync filter, sort, and pagination state to URL query parameters without reload
  useEffect(() => {
    const params = new URLSearchParams()
    if (environment !== 'Production') params.set('env', environment)
    if (searchQuery.trim()) params.set('q', searchQuery.trim())
    if (statusFilter !== 'All') params.set('status', statusFilter)
    if (sortKey !== 'created' || sortDir !== 'desc') params.set('sort', `${sortKey}:${sortDir}`)
    if (page > 1) params.set('page', String(page))
    if (pageSize !== 10) params.set('pageSize', String(pageSize))

    const query = params.toString()
    const hash = section === 'settlements' ? '' : `#${section}`
    const nextUrl = `${window.location.pathname}${query ? `?${query}` : ''}${hash}`
    window.history.replaceState(null, '', nextUrl)
  }, [environment, searchQuery, statusFilter, sortKey, sortDir, page, pageSize, section])

  const dismissToast = useCallback((id: string) => {
    const timer = toastTimersRef.current.get(id)
    if (timer !== undefined) {
      window.clearTimeout(timer)
      toastTimersRef.current.delete(id)
    }
    setToasts((prev) => prev.filter((item) => item.id !== id))
  }, [])

  const startToastTimer = useCallback(
    (id: string) => {
      const existing = toastTimersRef.current.get(id)
      if (existing !== undefined) window.clearTimeout(existing)
      const handle = window.setTimeout(() => {
        dismissToast(id)
      }, 5200)
      toastTimersRef.current.set(id, handle)
    },
    [dismissToast]
  )

  const pushToast = useCallback(
    (tone: ToastItem['tone'], message: string) => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
      setToasts((prev) => {
        const deduped = prev.filter((item) => item.message !== message)
        return [...deduped.slice(-2), { id, tone, message, paused: false }]
      })
      if (tone !== 'error') {
        startToastTimer(id)
      }
    },
    [startToastTimer]
  )

  const setToastPaused = useCallback(
    (id: string, paused: boolean, tone: ToastItem['tone']) => {
      if (tone === 'error') return
      setToasts((prev) => prev.map((t) => (t.id === id ? { ...t, paused } : t)))
      if (paused) {
        const timer = toastTimersRef.current.get(id)
        if (timer !== undefined) {
          window.clearTimeout(timer)
          toastTimersRef.current.delete(id)
        }
      } else {
        startToastTimer(id)
      }
    },
    [startToastTimer]
  )

  useEffect(() => {
    const timers = toastTimersRef.current
    return () => {
      timers.forEach((handle) => window.clearTimeout(handle))
      timers.clear()
    }
  }, [])

  const currentBatches = batchesByEnv[environment]

  // Filtered and deterministically sorted batches
  const filteredBatches = useMemo(() => {
    const query = normalizeCorridorQuery(searchQuery)
    const filtered = currentBatches.filter((batch) => {
      if (statusFilter !== 'All' && batch.status !== statusFilter) return false
      if (!query) return true
      const haystack = normalizeCorridorQuery(
        `${batch.merchantName} ${batch.id} ${batch.reference ?? ''} ${batch.corridor}`
      )
      return haystack.includes(query)
    })

    const sorted = [...filtered].sort((a, b) => {
      let cmp = 0
      switch (sortKey) {
        case 'merchant':
          cmp = a.merchantName.localeCompare(b.merchantName)
          break
        case 'corridor':
          cmp = a.corridor.localeCompare(b.corridor)
          break
        case 'amount':
          cmp = a.amountUsd - b.amountUsd
          break
        case 'reference':
          cmp = (a.reference ?? '').localeCompare(b.reference ?? '')
          break
        case 'status':
          cmp = a.status.localeCompare(b.status)
          break
        case 'created':
          cmp = Date.parse(a.createdAtIso) - Date.parse(b.createdAtIso)
          break
      }
      if (cmp !== 0) {
        return sortDir === 'asc' ? cmp : -cmp
      }
      // Deterministic secondary tie-breaker by batch ID
      return b.id.localeCompare(a.id)
    })

    return sorted
  }, [currentBatches, searchQuery, statusFilter, sortKey, sortDir])

  const totalPages = Math.max(1, Math.ceil(filteredBatches.length / pageSize))
  const safePage = Math.min(page, totalPages)

  const paginatedBatches = useMemo(() => {
    const startIdx = (safePage - 1) * pageSize
    return filteredBatches.slice(startIdx, startIdx + pageSize)
  }, [filteredBatches, safePage, pageSize])

  const rangeStart = filteredBatches.length === 0 ? 0 : (safePage - 1) * pageSize + 1
  const rangeEnd = Math.min(safePage * pageSize, filteredBatches.length)

  // Live KPI metrics mathematically reconciled with current dataset and 30d window
  const kpis = useMemo(() => {
    const baseSettled = CHART_SERIES[environment]['30d'].reduce((sum, b) => sum + b.volumeUsd, 0)
    const processingBatches = currentBatches.filter((b) => b.status === 'Processing')
    const failedBatches = currentBatches.filter((b) => b.status === 'Failed')
    const pendingExactUsd = processingBatches.reduce((sum, b) => sum + Math.max(0, b.amountUsd), 0)
    const successRate = environment === 'Production' ? 0.994 : 0.968

    return {
      totalSettledUsd: baseSettled,
      pendingExactUsd,
      processingCount: processingBatches.length,
      failedCount: failedBatches.length,
      successRate,
      activeCount: filteredBatches.length,
      totalCount: currentBatches.length,
    }
  }, [environment, currentBatches, filteredBatches.length])

  const selectedBatch = useMemo(
    () => currentBatches.find((b) => b.id === selectedBatchId) ?? null,
    [currentBatches, selectedBatchId]
  )

  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
      const nextDir: SortDir = sortDir === 'asc' ? 'desc' : 'asc'
      setSortDir(nextDir)
      setLiveAnnouncement(`Sorted payout batches by ${key}, ${nextDir === 'asc' ? 'ascending' : 'descending'}.`)
    } else {
      const defaultDir: SortDir = key === 'created' || key === 'amount' ? 'desc' : 'asc'
      setSortKey(key)
      setSortDir(defaultDir)
      setLiveAnnouncement(`Sorted payout batches by ${key}, ${defaultDir === 'asc' ? 'ascending' : 'descending'}.`)
    }
    setPage(1)
  }

  const handleEnvironmentChange = (nextEnv: EnvironmentMode) => {
    if (nextEnv === environment) return
    setEnvironment(nextEnv)
    setSelectedBatchId(null)
    setPage(1)
    setLiveAnnouncement(`Switched workspace environment to ${nextEnv}.`)
  }

  const handleClearFilters = () => {
    setSearchQuery('')
    setStatusFilter('All')
    setPage(1)
    setLiveAnnouncement('Cleared search and status filters.')
  }

  const handleOpenRow = (batchId: string, rowEl: HTMLTableRowElement) => {
    lastRowTriggerRef.current = rowEl
    setSelectedBatchId(batchId)
  }

  const handleCloseDrawer = () => {
    setSelectedBatchId(null)
    window.requestAnimationFrame(() => {
      lastRowTriggerRef.current?.focus()
    })
  }

  const handleRetryBatch = (batchId: string) => {
    const target = currentBatches.find((b) => b.id === batchId)
    if (!target || target.status !== 'Failed') return

    const retryIso = REFERENCE_NOW_ISO
    setBatchesByEnv((prev) => ({
      ...prev,
      [environment]: prev[environment].map((item) => {
        if (item.id !== batchId) return item
        return {
          ...item,
          status: 'Processing',
          failureReason: undefined,
          auditLog: [
            ...item.auditLog,
            {
              id: `ev-retry-${Date.now()}`,
              timestampIso: retryIso,
              actor: 'Treasury ops (Manual)',
              action: 'Manual retry queued',
              detail: `Re-submitted ${formatCurrency(item.amountUsd)} batch via ${item.rail} on ${item.corridor}.`,
            },
          ],
        }
      }),
    }))

    pushToast('success', `Batch ${batchId} queued for retry (${target.merchantName}).`)
    setLiveAnnouncement(`Batch ${batchId} moved to Processing.`)
  }

  const openNewPayoutModal = (merchantId?: string) => {
    setPreselectedMerchantId(merchantId)
    setNewPayoutOpen(true)
  }

  const handleCloseNewPayoutModal = () => {
    setNewPayoutOpen(false)
    window.requestAnimationFrame(() => {
      newPayoutTriggerRef.current?.focus()
    })
  }

  const handleCreatePayout = (draft: NewPayoutDraft) => {
    const merchant = MERCHANTS.find((m) => m.id === draft.merchantId) ?? MERCHANTS[0]
    const prefix = environment === 'Production' ? 'LP-2026-' : 'SBX-2026-'
    const nextSeq = 8842 + currentBatches.length
    const batchId = `${prefix}${nextSeq}`
    const createdAtIso = REFERENCE_NOW_ISO

    const newBatch: PayoutBatch = {
      id: batchId,
      merchantId: merchant.id,
      merchantName: merchant.name,
      merchantTier: merchant.tier,
      corridor: draft.corridor,
      amountUsd: draft.amountUsd,
      reference: draft.reference,
      status: 'Processing',
      rail: draft.rail,
      createdAtIso,
      auditLog: [
        {
          id: `ev-new-${Date.now()}`,
          timestampIso: createdAtIso,
          actor: 'Treasury ops (Manual)',
          action: 'Manual payout scheduled',
          detail: `Queued ${formatCurrency(draft.amountUsd)} via ${draft.rail} on ${draft.corridor} (${environment}).`,
        },
      ],
    }

    setBatchesByEnv((prev) => ({
      ...prev,
      [environment]: [newBatch, ...prev[environment]],
    }))
    setSection('settlements')
    setStatusFilter('All')
    setSearchQuery('')
    setSortKey('created')
    setSortDir('desc')
    setPage(1)
    setNewPayoutOpen(false)
    pushToast(
      'success',
      `Scheduled payout ${batchId} for ${merchant.name} (${formatCurrency(draft.amountUsd)}).`
    )
    setLiveAnnouncement(`New payout batch ${batchId} added to the top of the table.`)
    window.requestAnimationFrame(() => {
      newPayoutTriggerRef.current?.focus()
    })
  }

  const handleToggleRule = (ruleId: string) => {
    setRules((prev) =>
      prev.map((rule) => {
        if (rule.id !== ruleId) return rule
        const nextEnabled = !rule.enabled
        pushToast(
          'info',
          `${rule.name} ${nextEnabled ? 'enabled' : 'paused'} for ${environment}.`
        )
        return { ...rule, enabled: nextEnabled }
      })
    )
  }

  const isFiltered = searchQuery.trim().length > 0 || statusFilter !== 'All'
  const pageItems = buildPageRange(safePage, totalPages)

  const renderSortIcon = (key: SortKey) => {
    if (sortKey !== key) {
      return <ArrowUpDown size={14} className="sort-icon sort-icon--idle" aria-hidden="true" />
    }
    return sortDir === 'asc' ? (
      <ArrowUp size={14} className="sort-icon sort-icon--active" aria-hidden="true" />
    ) : (
      <ArrowDown size={14} className="sort-icon sort-icon--active" aria-hidden="true" />
    )
  }

  const getAriaSort = (key: SortKey): 'ascending' | 'descending' | 'none' => {
    if (sortKey !== key) return 'none'
    return sortDir === 'asc' ? 'ascending' : 'descending'
  }

  return (
    <div className="app-shell">
      <a href="#main-content" className="skip-link">
        Skip to workspace content
      </a>

      <header className={`topbar ${scrolled ? 'topbar--scrolled' : ''}`}>
        <div className="topbar-inner">
          <div className="topbar-primary">
            <a
              href="#settlements"
              className="brand-link"
              onClick={(e) => {
                e.preventDefault()
                setSection('settlements')
              }}
            >
              <BrandMark />
              <span className="brand-wordmark">LedgerPulse</span>
            </a>

            <nav className="primary-nav primary-nav--desktop" aria-label="Workspace sections">
              <a
                href="#settlements"
                className={`nav-link ${section === 'settlements' ? 'is-active' : ''}`}
                aria-current={section === 'settlements' ? 'page' : undefined}
                onClick={(e) => {
                  e.preventDefault()
                  setSection('settlements')
                }}
              >
                Settlements
              </a>
              <a
                href="#merchants"
                className={`nav-link ${section === 'merchants' ? 'is-active' : ''}`}
                aria-current={section === 'merchants' ? 'page' : undefined}
                onClick={(e) => {
                  e.preventDefault()
                  setSection('merchants')
                }}
              >
                Merchants
              </a>
              <a
                href="#rules"
                className={`nav-link ${section === 'rules' ? 'is-active' : ''}`}
                aria-current={section === 'rules' ? 'page' : undefined}
                onClick={(e) => {
                  e.preventDefault()
                  setSection('rules')
                }}
              >
                Rules
              </a>
            </nav>

            <div className="topbar-actions">
              <fieldset
                className="segmented segmented--env segmented--desktop"
                aria-label="Ledger environment"
              >
                <legend className="sr-only">Ledger environment</legend>
                {(['Production', 'Sandbox'] as const).map((mode) => {
                  const id = `env-desk-${mode.toLowerCase()}`
                  const checked = environment === mode
                  return (
                    <label
                      key={mode}
                      htmlFor={id}
                      className={`segmented__item ${checked ? 'is-active' : ''}`}
                    >
                      <input
                        id={id}
                        type="radio"
                        name="ledger-env-desktop"
                        value={mode}
                        checked={checked}
                        onChange={() => handleEnvironmentChange(mode)}
                      />
                      <span>{mode}</span>
                    </label>
                  )
                })}
              </fieldset>

              <button
                ref={newPayoutTriggerRef}
                type="button"
                className="btn btn--primary"
                onClick={() => openNewPayoutModal()}
              >
                <Plus size={16} aria-hidden="true" />
                <span>New payout</span>
              </button>
            </div>
          </div>

          <div className="topbar-mobile-rail">
            <nav className="primary-nav primary-nav--mobile" aria-label="Mobile workspace sections">
              <a
                href="#settlements"
                className={`nav-link ${section === 'settlements' ? 'is-active' : ''}`}
                aria-current={section === 'settlements' ? 'page' : undefined}
                onClick={(e) => {
                  e.preventDefault()
                  setSection('settlements')
                }}
              >
                Settlements
              </a>
              <a
                href="#merchants"
                className={`nav-link ${section === 'merchants' ? 'is-active' : ''}`}
                aria-current={section === 'merchants' ? 'page' : undefined}
                onClick={(e) => {
                  e.preventDefault()
                  setSection('merchants')
                }}
              >
                Merchants
              </a>
              <a
                href="#rules"
                className={`nav-link ${section === 'rules' ? 'is-active' : ''}`}
                aria-current={section === 'rules' ? 'page' : undefined}
                onClick={(e) => {
                  e.preventDefault()
                  setSection('rules')
                }}
              >
                Rules
              </a>
            </nav>

            <div className="mobile-env-wrap">
              <label htmlFor="env-mobile-select" className="sr-only">
                Ledger environment
              </label>
              <select
                id="env-mobile-select"
                className="env-select-mobile"
                aria-label="Ledger environment"
                value={environment}
                onChange={(e) => handleEnvironmentChange(e.target.value as EnvironmentMode)}
              >
                <option value="Production">Production</option>
                <option value="Sandbox">Sandbox</option>
              </select>
            </div>
          </div>
        </div>
      </header>

      <main id="main-content" className="workspace-main">
        <div className="workspace-container">
          <div className="workspace-heading-row">
            <div className="workspace-heading-group">
              <h1 className="page-title">
                {section === 'settlements'
                  ? 'Payout and settlement operations'
                  : section === 'merchants'
                    ? 'Merchant settlement accounts'
                    : 'Settlement routing rules'}
              </h1>
              <p className="page-subtitle">
                {section === 'settlements'
                  ? `Active treasury ledger for ${environment}. Inspect clearing corridors, audit batches, and dispatch manual disbursements.`
                  : section === 'merchants'
                    ? `Verified beneficiary accounts connected to ${environment} clearing rails.`
                    : `Automated compliance and corridor failover guardrails for ${environment}.`}
              </p>
            </div>
          </div>

          {!corridorAlertDismissed && environment === 'Production' && (
            <div className="ops-banner ops-banner--warning" role="alert">
              <AlertTriangle size={18} className="ops-banner__icon" aria-hidden="true" />
              <div className="ops-banner__body">
                <strong className="ops-banner__title">Degraded corridor: US → JP</strong>
                <p className="ops-banner__text">
                  Elevated clearing delays reported on Tokyo correspondent banks (42 min median settlement). US → EU, US → UK, and EU → SG rails are operating normally.
                </p>
              </div>
              <button
                type="button"
                className="icon-btn icon-btn--banner"
                aria-label="Dismiss US to JP corridor delay alert"
                onClick={() => {
                  setCorridorAlertDismissed(true)
                  setLiveAnnouncement('Dismissed US to JP corridor delay alert.')
                }}
              >
                <X size={16} aria-hidden="true" />
              </button>
            </div>
          )}

          {environment === 'Sandbox' && (
            <div className="ops-banner ops-banner--info" role="status">
              <Info size={18} className="ops-banner__icon" aria-hidden="true" />
              <div className="ops-banner__body">
                <strong className="ops-banner__title">Sandbox environment active</strong>
                <p className="ops-banner__text">
                  Disbursements and retries run against simulated test clearing rails with zero movement of live funds.
                </p>
              </div>
            </div>
          )}

          {section === 'settlements' && (
            <>
              <section className="kpi-grid" aria-label="Operational summary metrics">
                <article className="kpi-card">
                  <p className="kpi-label">Total settled volume</p>
                  <p className="kpi-value num-inline">{formatCurrency(kpis.totalSettledUsd)}</p>
                  <p className="kpi-meta">Trailing 30-day cleared total</p>
                </article>

                <article className="kpi-card">
                  <p className="kpi-label">Pending volume</p>
                  <div className="kpi-value-wrap">
                    <button
                      type="button"
                      className="kpi-value kpi-value--disclosure num-inline"
                      title={`Exact pending volume: ${formatCurrency(kpis.pendingExactUsd)}`}
                      aria-label={`${formatCompactCurrency(kpis.pendingExactUsd)}, exact value ${formatCurrency(kpis.pendingExactUsd)}`}
                      aria-expanded={pendingDisclosureOpen}
                      aria-controls="pending-exact-popover"
                      onClick={() => setPendingDisclosureOpen((v) => !v)}
                      onBlur={() => setPendingDisclosureOpen(false)}
                    >
                      {formatCompactCurrency(kpis.pendingExactUsd)}
                    </button>
                    <span
                      id="pending-exact-popover"
                      role="tooltip"
                      className={`kpi-tooltip num-inline ${pendingDisclosureOpen ? 'is-visible' : ''}`}
                    >
                      Exact: {formatCurrency(kpis.pendingExactUsd)}
                    </span>
                  </div>
                  <p className="kpi-meta num-inline">
                    {kpis.processingCount} processing {kpis.processingCount === 1 ? 'batch' : 'batches'}
                  </p>
                </article>

                <article className="kpi-card">
                  <p className="kpi-label">Settlement success rate</p>
                  <p className="kpi-value num-inline kpi-value--nowrap">
                    {formatPercent(kpis.successRate)}
                  </p>
                  <p className="kpi-meta">Trailing 30-day completion rate</p>
                </article>

                <article className="kpi-card">
                  <p className="kpi-label">Active batches</p>
                  <p className="kpi-value num-inline">{formatNumber(kpis.activeCount)}</p>
                  <p className="kpi-meta num-inline">
                    {isFiltered
                      ? `Filtered from ${formatNumber(kpis.totalCount)} total`
                      : `${kpis.processingCount} processing, ${kpis.failedCount} failed`}
                  </p>
                </article>
              </section>

              <VolumeChart
                environment={environment}
                window={timeWindow}
                onWindowChange={setTimeWindow}
                buckets={CHART_SERIES[environment][timeWindow]}
              />

              <section className="panel table-panel" aria-labelledby="batches-heading">
                <div className="panel-header panel-header--table">
                  <div className="panel-header__title-group">
                    <h2 id="batches-heading" className="section-heading">
                      Payout batches
                    </h2>
                    <p className="panel-subtitle">
                      Select any row to inspect corridor details, view audit events, or retry failed batches.
                    </p>
                  </div>

                  <div className="table-toolbar">
                    <div className="search-field">
                      <label htmlFor="batch-search" className="sr-only">
                        Search by merchant, batch ID, or reference
                      </label>
                      <Search size={16} className="search-field__icon" aria-hidden="true" />
                      <input
                        id="batch-search"
                        type="search"
                        className="search-field__input"
                        aria-label="Search by merchant, batch ID, or reference"
                        value={searchQuery}
                        placeholder="Search merchant, ID, reference"
                        onChange={(e) => {
                          setSearchQuery(e.target.value)
                          setPage(1)
                        }}
                      />
                      {searchQuery && (
                        <button
                          type="button"
                          className="search-clear-btn"
                          aria-label="Clear search query"
                          onClick={() => {
                            setSearchQuery('')
                            setPage(1)
                          }}
                        >
                          <X size={14} aria-hidden="true" />
                        </button>
                      )}
                    </div>

                    <fieldset className="segmented segmented--status" aria-label="Filter batches by status">
                      <legend className="sr-only">Filter batches by status</legend>
                      {STATUS_FILTERS.map((st) => {
                        const id = `status-filter-${st.toLowerCase()}`
                        const checked = statusFilter === st
                        return (
                          <label
                            key={st}
                            htmlFor={id}
                            className={`segmented__item ${checked ? 'is-active' : ''}`}
                          >
                            <input
                              id={id}
                              type="radio"
                              name="batch-status-filter"
                              value={st}
                              checked={checked}
                              onChange={() => {
                                setStatusFilter(st)
                                setPage(1)
                              }}
                            />
                            <span>{st}</span>
                          </label>
                        )
                      })}
                    </fieldset>
                  </div>
                </div>

                {paginatedBatches.length > 0 ? (
                  <div
                    className="table-scroll"
                    role="region"
                    aria-labelledby="batches-heading"
                    tabIndex={0}
                  >
                    <table className="data-table">
                      <caption className="sr-only">
                        Payout batches in {environment}, sorted by {sortKey}{' '}
                        {sortDir === 'asc' ? 'ascending' : 'descending'}
                      </caption>
                      <thead>
                        <tr>
                          <th scope="col" aria-sort={getAriaSort('merchant')}>
                            <button
                              type="button"
                              className="sort-btn"
                              onClick={() => handleSort('merchant')}
                            >
                              <span>Merchant &amp; batch</span>
                              {renderSortIcon('merchant')}
                            </button>
                          </th>
                          <th scope="col" aria-sort={getAriaSort('corridor')}>
                            <button
                              type="button"
                              className="sort-btn"
                              onClick={() => handleSort('corridor')}
                            >
                              <span>Corridor</span>
                              {renderSortIcon('corridor')}
                            </button>
                          </th>
                          <th scope="col" className="col-num" aria-sort={getAriaSort('amount')}>
                            <button
                              type="button"
                              className="sort-btn sort-btn--num"
                              onClick={() => handleSort('amount')}
                            >
                              <span>Amount</span>
                              {renderSortIcon('amount')}
                            </button>
                          </th>
                          <th scope="col" aria-sort={getAriaSort('reference')}>
                            <button
                              type="button"
                              className="sort-btn"
                              onClick={() => handleSort('reference')}
                            >
                              <span>Reference</span>
                              {renderSortIcon('reference')}
                            </button>
                          </th>
                          <th scope="col" aria-sort={getAriaSort('status')}>
                            <button
                              type="button"
                              className="sort-btn"
                              onClick={() => handleSort('status')}
                            >
                              <span>Status</span>
                              {renderSortIcon('status')}
                            </button>
                          </th>
                          <th scope="col" className="col-num" aria-sort={getAriaSort('created')}>
                            <button
                              type="button"
                              className="sort-btn sort-btn--num"
                              onClick={() => handleSort('created')}
                            >
                              <span>Created</span>
                              {renderSortIcon('created')}
                            </button>
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {paginatedBatches.map((batch) => {
                          const isSelected = selectedBatchId === batch.id
                          return (
                            <tr
                              key={batch.id}
                              tabIndex={0}
                              className={`table-row ${isSelected ? 'is-selected' : ''}`}
                              aria-selected={isSelected}
                              onClick={(e) => handleOpenRow(batch.id, e.currentTarget)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter' || e.key === ' ') {
                                  e.preventDefault()
                                  handleOpenRow(batch.id, e.currentTarget)
                                }
                              }}
                            >
                              <th scope="row" className="cell-merchant">
                                <span className="merchant-name">{batch.merchantName}</span>
                                <span className="batch-id num-inline">{batch.id}</span>
                              </th>
                              <td className="col-corridor">{batch.corridor}</td>
                              <td
                                className={`col-num num-inline ${
                                  batch.amountUsd < 0 ? 'amount-negative' : ''
                                }`}
                              >
                                {formatCurrency(batch.amountUsd)}
                              </td>
                              <td className="col-ref">
                                {batch.reference ? (
                                  <span className="ref-text num-inline">{batch.reference}</span>
                                ) : (
                                  <span className="cell-empty" aria-label="No reference note">
                                    —
                                  </span>
                                )}
                              </td>
                              <td className="col-status">
                                <span
                                  className={`status-pill status-pill--${batch.status.toLowerCase()}`}
                                >
                                  {batch.status === 'Settled' && (
                                    <CheckCircle2 size={14} aria-hidden="true" />
                                  )}
                                  {batch.status === 'Processing' && (
                                    <Clock size={14} aria-hidden="true" />
                                  )}
                                  {batch.status === 'Failed' && (
                                    <AlertCircle size={14} aria-hidden="true" />
                                  )}
                                  <span>{batch.status}</span>
                                </span>
                              </td>
                              <td className="col-num num-inline col-created">
                                <time
                                  dateTime={batch.createdAtIso}
                                  title={formatExactUtc(batch.createdAtIso)}
                                >
                                  {formatRelativeTime(batch.createdAtIso)}
                                </time>
                              </td>
                            </tr>
                          )
                        })}
                      </tbody>
                    </table>
                  </div>
                ) : currentBatches.length === 0 ? (
                  <div className="empty-state">
                    <p className="empty-state__title">No payout batches recorded in {environment}</p>
                    <p className="empty-state__body">
                      Schedule a manual disbursement to initiate your first clearing batch.
                    </p>
                    <button
                      type="button"
                      className="btn btn--primary"
                      onClick={() => openNewPayoutModal()}
                    >
                      <Plus size={16} aria-hidden="true" />
                      <span>New payout</span>
                    </button>
                  </div>
                ) : (
                  <div className="empty-state">
                    <p className="empty-state__title">No matching payout batches</p>
                    <p className="empty-state__body">
                      No batches match your active search query or status filter in {environment}.
                    </p>
                    <button
                      type="button"
                      className="btn btn--secondary"
                      onClick={handleClearFilters}
                    >
                      Clear filters
                    </button>
                  </div>
                )}

                <div className="pagination-bar">
                  <p className="pagination-context num-inline">
                    {filteredBatches.length === 0
                      ? 'Showing 0 batches'
                      : `Showing ${rangeStart}–${rangeEnd} of ${formatNumber(filteredBatches.length)} batches`}
                  </p>

                  <div className="pagination-controls">
                    <div className="page-size-group">
                      <label htmlFor="page-size-select" className="page-size-label">
                        Rows per page
                      </label>
                      <select
                        id="page-size-select"
                        className="page-size-select num-inline"
                        value={pageSize}
                        onChange={(e) => {
                          setPageSize(Number(e.target.value))
                          setPage(1)
                        }}
                      >
                        {PAGE_SIZES.map((size) => (
                          <option key={size} value={size}>
                            {size}
                          </option>
                        ))}
                      </select>
                    </div>

                    <nav aria-label="Payout batches pagination" className="pagination-nav">
                      <button
                        type="button"
                        className="page-btn"
                        disabled={safePage <= 1}
                        onClick={() => {
                          const prevPage = Math.max(1, safePage - 1)
                          setPage(prevPage)
                          setLiveAnnouncement(`Moved to page ${prevPage} of ${totalPages}.`)
                        }}
                      >
                        Previous
                      </button>

                      <div className="page-numbers">
                        {pageItems.map((item, idx) =>
                          item === 'ellipsis' ? (
                            <span key={`ell-${idx}`} className="page-ellipsis" aria-hidden="true">
                              …
                            </span>
                          ) : (
                            <button
                              key={item}
                              type="button"
                              className={`page-btn page-btn--num num-inline ${
                                item === safePage ? 'is-current' : ''
                              }`}
                              aria-current={item === safePage ? 'page' : undefined}
                              aria-label={`Page ${item}`}
                              onClick={() => {
                                setPage(item)
                                setLiveAnnouncement(`Showing page ${item} of ${totalPages}.`)
                              }}
                            >
                              {item}
                            </button>
                          )
                        )}
                      </div>

                      <button
                        type="button"
                        className="page-btn"
                        disabled={safePage >= totalPages}
                        onClick={() => {
                          const nextPage = Math.min(totalPages, safePage + 1)
                          setPage(nextPage)
                          setLiveAnnouncement(`Moved to page ${nextPage} of ${totalPages}.`)
                        }}
                      >
                        Next
                      </button>
                    </nav>
                  </div>
                </div>
              </section>
            </>
          )}

          {section === 'merchants' && (
            <MerchantsView onScheduleForMerchant={(id) => openNewPayoutModal(id)} />
          )}

          {section === 'rules' && <RulesView rules={rules} onToggleRule={handleToggleRule} />}
        </div>
      </main>

      <footer className="workspace-footer">
        <div className="workspace-container workspace-footer__inner">
          <p className="footer-note">
            LedgerPulse Treasury Console, all timestamps normalized to UTC.
          </p>
          <p className="footer-note num-inline">Clearing snapshot: Dec 10, 2026 12:00 UTC</p>
        </div>
      </footer>

      <BatchDrawer
        batch={selectedBatch}
        onClose={handleCloseDrawer}
        onRetry={handleRetryBatch}
      />

      <NewPayoutModal
        open={newPayoutOpen}
        environment={environment}
        initialMerchantId={preselectedMerchantId}
        onClose={handleCloseNewPayoutModal}
        onSubmit={handleCreatePayout}
      />

      {/* Mounted live status region for pagination/sort/filter screen-reader updates */}
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {liveAnnouncement}
      </div>

      {/* Toast stack mounted permanently before injections */}
      <div className="toast-region" aria-label="Operational notifications">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            role={toast.tone === 'error' ? 'alert' : 'status'}
            className={`toast toast--${toast.tone}`}
            onMouseEnter={() => setToastPaused(toast.id, true, toast.tone)}
            onMouseLeave={() => setToastPaused(toast.id, false, toast.tone)}
            onFocus={() => setToastPaused(toast.id, true, toast.tone)}
            onBlur={() => setToastPaused(toast.id, false, toast.tone)}
          >
            {toast.tone === 'success' && (
              <CheckCircle2 size={18} className="toast__icon" aria-hidden="true" />
            )}
            {toast.tone === 'info' && <Info size={18} className="toast__icon" aria-hidden="true" />}
            {toast.tone === 'error' && (
              <AlertCircle size={18} className="toast__icon" aria-hidden="true" />
            )}
            <p className="toast__message">{toast.message}</p>
            <button
              type="button"
              className="icon-btn icon-btn--toast"
              aria-label="Dismiss notification"
              onClick={() => dismissToast(toast.id)}
            >
              <X size={16} aria-hidden="true" />
            </button>
          </div>
        ))}
      </div>
    </div>
  )
}
