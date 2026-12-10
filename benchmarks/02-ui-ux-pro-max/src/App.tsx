import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  AlertCircle,
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Building2,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Layers,
  Plus,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react'
import { BatchDetailDrawer } from './components/BatchDetailDrawer'
import { NewPayoutModal, type NewPayoutSubmission } from './components/NewPayoutModal'
import { MerchantsView, RulesView } from './components/SecondaryViews'
import { VolumeChart } from './components/VolumeChart'
import {
  BASE_SETTLED_VOLUME,
  BASE_SUCCESS_RATE,
  INITIAL_BATCHES,
  INITIAL_RULES,
  VOLUME_SERIES,
  formatCompactCurrency,
  formatCurrency,
  formatUtcTimestamp,
} from './data/mockData'
import type {
  BatchStatus,
  Corridor,
  EnvironmentMode,
  NavSection,
  PayoutBatch,
  RoutingRule,
  SortColumn,
  SortDirection,
  TimeWindow,
  ToastMessage,
} from './types'

const STATUS_FILTERS: Array<'All' | BatchStatus> = [
  'All',
  'Settled',
  'Processing',
  'Failed',
]

const PAGE_SIZE_OPTIONS = [5, 10, 25] as const

const STATUS_SORT_ORDER: Record<BatchStatus, number> = {
  Failed: 0,
  Processing: 1,
  Settled: 2,
}

function getClearingBankForCorridor(corridor: Corridor, rail: string): string {
  switch (corridor) {
    case 'US -> EU':
      return rail === 'Instant rail'
        ? 'SEPA Instant · Frankfurt Hub'
        : 'SEPA Credit Transfer · Frankfurt'
    case 'US -> UK':
      return rail === 'Instant rail'
        ? 'UK Faster Payments · London'
        : 'UK BACS · London'
    case 'US -> JP':
      return 'Zenginkyo Gateway · Tokyo'
    case 'EU -> SG':
      return 'FAST Singapore · MAS Rail'
  }
}

function BrandMark() {
  return (
    <svg
      width="28"
      height="28"
      viewBox="0 0 28 28"
      fill="none"
      aria-hidden="true"
      className="brand-mark-svg"
    >
      <rect
        x="1"
        y="1"
        width="26"
        height="26"
        rx="7"
        fill="#0F172A"
        stroke="#22C55E"
        strokeWidth="1.5"
      />
      <path
        d="M5.5 15.5H9.5L12 9.5L15.5 19L18.5 13H22.5"
        stroke="#22C55E"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

export function App() {
  const [activeNav, setActiveNav] = useState<NavSection>('Settlements')
  const [environment, setEnvironment] = useState<EnvironmentMode>('Production')
  const [timeWindow, setTimeWindow] = useState<TimeWindow>('30d')
  const [batches, setBatches] = useState<PayoutBatch[]>(() => INITIAL_BATCHES)
  const [rules, setRules] = useState<RoutingRule[]>(() => INITIAL_RULES)
  const [showCorridorAlert, setShowCorridorAlert] = useState<boolean>(true)

  // Table query & pagination state
  const [searchQuery, setSearchQuery] = useState<string>('')
  const [statusFilter, setStatusFilter] = useState<'All' | BatchStatus>('All')
  const [corridorFilter, setCorridorFilter] = useState<Corridor | null>(null)
  const [sortColumn, setSortColumn] = useState<SortColumn>('createdAt')
  const [sortDirection, setSortDirection] = useState<SortDirection>('desc')
  const [pageSize, setPageSize] = useState<number>(10)
  const [currentPage, setCurrentPage] = useState<number>(1)

  // Modal & Drawer state
  const [isNewPayoutOpen, setIsNewPayoutOpen] = useState<boolean>(false)
  const [preselectedMerchantId, setPreselectedMerchantId] = useState<
    string | undefined
  >(undefined)
  const [selectedBatchId, setSelectedBatchId] = useState<string | null>(null)

  // Opener refs for accessible focus restoration
  const modalOpenerRef = useRef<HTMLElement | null>(null)
  const drawerOpenerRef = useRef<HTMLElement | null>(null)

  // Toast notifications & live status message
  const [toasts, setToasts] = useState<ToastMessage[]>([])
  const [liveStatusAnnouncement, setLiveStatusAnnouncement] = useState<string>('')

  const pushToast = useCallback(
    (title: string, description: string, tone: 'success' | 'info' = 'success') => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
      setToasts((prev) => [...prev.slice(-2), { id, title, description, tone }])
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((item) => item.id !== id))
      }, 4500)
    },
    []
  )

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id))
  }, [])

  // Status counts for filter chips (before status filter, respecting search + corridor)
  const statusCounts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    const scoped = batches.filter((batch) => {
      if (corridorFilter && batch.corridor !== corridorFilter) return false
      if (!q) return true
      return (
        batch.merchant.toLowerCase().includes(q) ||
        batch.id.toLowerCase().includes(q) ||
        batch.corridor.toLowerCase().includes(q) ||
        (batch.reference ?? '').toLowerCase().includes(q)
      )
    })

    const counts: Record<'All' | BatchStatus, number> = {
      All: scoped.length,
      Settled: 0,
      Processing: 0,
      Failed: 0,
    }
    for (const item of scoped) {
      counts[item.status] += 1
    }
    return counts
  }, [batches, searchQuery, corridorFilter])

  // Filtered and sorted dataset
  const filteredBatches = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()

    const filtered = batches.filter((batch) => {
      if (statusFilter !== 'All' && batch.status !== statusFilter) return false
      if (corridorFilter && batch.corridor !== corridorFilter) return false
      if (!q) return true
      return (
        batch.merchant.toLowerCase().includes(q) ||
        batch.id.toLowerCase().includes(q) ||
        batch.corridor.toLowerCase().includes(q) ||
        (batch.reference ?? '').toLowerCase().includes(q)
      )
    })

    const directionFactor = sortDirection === 'asc' ? 1 : -1
    return [...filtered].sort((a, b) => {
      let cmp = 0
      switch (sortColumn) {
        case 'merchant':
          cmp = a.merchant.localeCompare(b.merchant) || a.id.localeCompare(b.id)
          break
        case 'corridor':
          cmp = a.corridor.localeCompare(b.corridor)
          break
        case 'amount':
          cmp = a.amount - b.amount
          break
        case 'reference': {
          const refA = a.reference ?? ''
          const refB = b.reference ?? ''
          if (!refA && refB) cmp = 1
          else if (refA && !refB) cmp = -1
          else cmp = refA.localeCompare(refB)
          break
        }
        case 'status':
          cmp = STATUS_SORT_ORDER[a.status] - STATUS_SORT_ORDER[b.status]
          break
        case 'createdAt':
          cmp = a.createdEpoch - b.createdEpoch
          break
      }
      return cmp * directionFactor
    })
  }, [batches, searchQuery, statusFilter, corridorFilter, sortColumn, sortDirection])

  const totalPages = Math.max(1, Math.ceil(filteredBatches.length / pageSize))
  const safePage = Math.min(currentPage, totalPages)

  const paginatedBatches = useMemo(() => {
    const start = (safePage - 1) * pageSize
    return filteredBatches.slice(start, start + pageSize)
  }, [filteredBatches, safePage, pageSize])

  const rangeStart = filteredBatches.length === 0 ? 0 : (safePage - 1) * pageSize + 1
  const rangeEnd = Math.min(safePage * pageSize, filteredBatches.length)

  // Keep page valid when filters shrink result set
  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages)
    }
  }, [currentPage, totalPages])

  // Dynamic operational KPIs
  const pendingMetrics = useMemo(() => {
    const processingBatches = batches.filter((b) => b.status === 'Processing')
    const exact = processingBatches.reduce((sum, b) => sum + Math.max(0, b.amount), 0)
    return {
      exact,
      compact: formatCompactCurrency(exact),
      count: processingBatches.length,
    }
  }, [batches])

  const failedCount = useMemo(
    () => batches.filter((b) => b.status === 'Failed').length,
    [batches]
  )

  const selectedBatch = useMemo(
    () => batches.find((b) => b.id === selectedBatchId) ?? null,
    [batches, selectedBatchId]
  )

  const handleSort = (column: SortColumn) => {
    if (sortColumn === column) {
      setSortDirection((prev) => (prev === 'asc' ? 'desc' : 'asc'))
    } else {
      setSortColumn(column)
      setSortDirection(column === 'amount' || column === 'createdAt' ? 'desc' : 'asc')
    }
    setCurrentPage(1)
  }

  const handleOpenNewPayout = (
    opener: HTMLElement | null,
    merchantId?: string
  ) => {
    modalOpenerRef.current = opener
    setPreselectedMerchantId(merchantId)
    setIsNewPayoutOpen(true)
  }

  const handleSchedulePayout = (submission: NewPayoutSubmission) => {
    const now = new Date()
    const nextNum = 895 + (batches.length - INITIAL_BATCHES.length)
    const newId = `LP-2026-0${nextNum}`
    const iso = now.toISOString()
    const utcStamp = formatUtcTimestamp(iso)

    const newBatch: PayoutBatch = {
      id: newId,
      merchant: submission.merchant.name,
      merchantTier: submission.merchant.tier,
      corridor: submission.corridor,
      amount: submission.amount,
      reference: submission.reference,
      status: 'Processing',
      rail: submission.rail,
      createdRelative: 'Just now',
      createdAtIso: iso,
      createdEpoch: now.getTime(),
      clearingBank: getClearingBankForCorridor(
        submission.corridor,
        submission.rail
      ),
      auditLog: [
        {
          id: `ev-${nextNum}-1`,
          timestamp: utcStamp,
          actor: 'ops@ledgerpulse.io',
          action: 'Manual payout scheduled',
          detail: `Submitted ${formatCurrency(submission.amount, true)} to ${
            submission.merchant.name
          } via ${submission.rail} (${submission.corridor}).`,
          tone: 'neutral',
        },
        {
          id: `ev-${nextNum}-2`,
          timestamp: utcStamp,
          actor: 'Compliance Engine',
          action: 'Pre-flight screening passed',
          detail:
            submission.corridor === 'US -> JP'
              ? 'Sanctions check passed; queued onto degraded US -> JP fallback clearing window.'
              : 'OFAC, velocity, and liquidity checks passed. Dispatched to clearing.',
          tone: submission.corridor === 'US -> JP' ? 'warning' : 'success',
        },
      ],
    }

    setBatches((prev) => [newBatch, ...prev])
    setActiveNav('Settlements')
    if (statusFilter !== 'All' && statusFilter !== 'Processing') {
      setStatusFilter('All')
    }
    if (corridorFilter && corridorFilter !== submission.corridor) {
      setCorridorFilter(null)
    }
    setSortColumn('createdAt')
    setSortDirection('desc')
    setCurrentPage(1)
    setIsNewPayoutOpen(false)

    const msg = `Scheduled ${formatCurrency(submission.amount, true)} payout (${newId}) for ${submission.merchant.name} via ${submission.rail}.`
    setLiveStatusAnnouncement(msg)
    pushToast('Manual payout scheduled', msg, 'success')
  }

  const handleRetryBatch = (batchId: string) => {
    const target = batches.find((b) => b.id === batchId)
    if (!target || target.status !== 'Failed') return

    const nowUtc = formatUtcTimestamp(new Date().toISOString())
    setBatches((prev) =>
      prev.map((item) => {
        if (item.id !== batchId) return item
        return {
          ...item,
          status: 'Processing',
          failureCode: undefined,
          failureReason: undefined,
          auditLog: [
            ...item.auditLog,
            {
              id: `ev-retry-${Date.now()}`,
              timestamp: nowUtc,
              actor: 'ops@ledgerpulse.io',
              action: 'Manual retry dispatched',
              detail: `Re-queued ${formatCurrency(item.amount, true)} on ${item.corridor} (${item.rail}). Liquidity re-locked.`,
              tone: 'success',
            },
          ],
        }
      })
    )

    const msg = `Batch ${batchId} (${target.merchant}) re-queued for settlement on ${target.corridor}.`
    setLiveStatusAnnouncement(msg)
    pushToast('Batch retry initiated', msg, 'success')
  }

  const handleToggleRule = (ruleId: string) => {
    const rule = rules.find((r) => r.id === ruleId)
    if (!rule) return
    const nextEnabled = !rule.enabled
    setRules((prev) =>
      prev.map((r) => (r.id === ruleId ? { ...r, enabled: nextEnabled } : r))
    )
    pushToast(
      `Rule ${nextEnabled ? 'enabled' : 'paused'}`,
      `${rule.id}: ${rule.name} is now ${nextEnabled ? 'active' : 'paused'}.`,
      'info'
    )
  }

  const handleResetFilters = () => {
    setSearchQuery('')
    setStatusFilter('All')
    setCorridorFilter(null)
    setCurrentPage(1)
    setLiveStatusAnnouncement(
      `Filters cleared. Showing all ${batches.length} payout batches.`
    )
  }

  const handleFilterDegradedCorridor = () => {
    setActiveNav('Settlements')
    setCorridorFilter('US -> JP')
    setStatusFilter('All')
    setCurrentPage(1)
    setLiveStatusAnnouncement('Filtered payout batches to degraded corridor US -> JP.')
  }

  const getAriaSort = (column: SortColumn): 'ascending' | 'descending' | 'none' => {
    if (sortColumn !== column) return 'none'
    return sortDirection === 'asc' ? 'ascending' : 'descending'
  }

  const renderSortIcon = (column: SortColumn) => {
    if (sortColumn !== column) {
      return (
        <ArrowUpDown
          size={13}
          strokeWidth={1.75}
          className="sort-icon is-idle"
          aria-hidden="true"
        />
      )
    }
    return sortDirection === 'asc' ? (
      <ArrowUp
        size={13}
        strokeWidth={2}
        className="sort-icon is-active"
        aria-hidden="true"
      />
    ) : (
      <ArrowDown
        size={13}
        strokeWidth={2}
        className="sort-icon is-active"
        aria-hidden="true"
      />
    )
  }

  return (
    <div className="app-shell">
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      {/* Top Workspace Navigation */}
      <header className="top-nav">
        <div className="top-nav-inner">
          <div className="nav-brand-group">
            <a
              href="#settlements"
              className="brand-link"
              onClick={(e) => {
                e.preventDefault()
                setActiveNav('Settlements')
              }}
            >
              <BrandMark />
              <span className="brand-wordmark">LedgerPulse</span>
            </a>

            <nav className="primary-nav" aria-label="Workspace sections">
              {(
                [
                  { id: 'Settlements', icon: Layers },
                  { id: 'Merchants', icon: Building2 },
                  { id: 'Rules', icon: SlidersHorizontal },
                ] as const
              ).map(({ id, icon: Icon }) => {
                const isActive = activeNav === id
                return (
                  <button
                    key={id}
                    type="button"
                    className={`nav-link-btn ${isActive ? 'is-active' : ''}`}
                    aria-current={isActive ? 'page' : undefined}
                    onClick={() => setActiveNav(id)}
                  >
                    <Icon size={16} strokeWidth={1.75} aria-hidden="true" />
                    <span>{id}</span>
                  </button>
                )
              })}
            </nav>
          </div>

          <div className="nav-actions">
            <div
              className="env-selector"
              role="group"
              aria-label="Workspace environment"
            >
              {(['Production', 'Sandbox'] as const).map((mode) => {
                const selected = environment === mode
                return (
                  <button
                    key={mode}
                    type="button"
                    className={`env-btn ${selected ? 'is-active' : ''} ${
                      mode === 'Sandbox' ? 'is-sandbox' : ''
                    }`}
                    aria-pressed={selected}
                    onClick={() => {
                      setEnvironment(mode)
                      setLiveStatusAnnouncement(
                        `Switched workspace environment to ${mode}.`
                      )
                    }}
                  >
                    <span
                      className={`env-dot ${
                        mode === 'Production' ? 'dot-prod' : 'dot-sandbox'
                      }`}
                      aria-hidden="true"
                    />
                    <span>{mode}</span>
                  </button>
                )
              })}
            </div>

            <button
              type="button"
              className="btn btn-primary"
              onClick={(e) => handleOpenNewPayout(e.currentTarget)}
            >
              <Plus size={16} strokeWidth={2.25} aria-hidden="true" />
              <span>New payout</span>
            </button>
          </div>
        </div>
      </header>

      <main id="main-content" className="main-container" tabIndex={-1}>
        {/* Single polite contextual live region for filter/action status */}
        <div
          className="sr-only"
          role="status"
          aria-live="polite"
          aria-atomic="true"
        >
          {liveStatusAnnouncement}
        </div>

        {/* Dismissible Degraded Corridor Inline Alert (Initial Load) */}
        {showCorridorAlert && (
          <div
            className="corridor-alert"
            role="region"
            aria-label="Corridor operational alert"
          >
            <div className="corridor-alert-body">
              <span className="alert-icon-badge" aria-hidden="true">
                <AlertTriangle size={18} strokeWidth={2} />
              </span>
              <div className="corridor-alert-text">
                <p className="corridor-alert-title">
                  Degraded corridor:{' '}
                  <span className="mono-inline">US -&gt; JP</span> experiencing
                  elevated settlement delays
                </p>
                <p className="corridor-alert-desc">
                  Zenginkyo clearing latency is averaging +42m above baseline.
                  Instant disbursements are routing via fallback window; failed
                  batches can be inspected and retried below.
                </p>
              </div>
            </div>

            <div className="corridor-alert-actions">
              <button
                type="button"
                className="btn btn-warning-ghost btn-sm"
                onClick={handleFilterDegradedCorridor}
              >
                Filter US -&gt; JP
              </button>
              <button
                type="button"
                className="icon-btn alert-dismiss-btn"
                aria-label="Dismiss US to JP degraded corridor alert"
                onClick={() => setShowCorridorAlert(false)}
              >
                <X size={16} strokeWidth={2} aria-hidden="true" />
              </button>
            </div>
          </div>
        )}

        {/* Workspace Page Heading */}
        <div className="page-header-row">
          <div>
            <div className="page-title-cluster">
              <h1 className="page-title">
                {activeNav === 'Settlements' && 'Payout & Settlement Console'}
                {activeNav === 'Merchants' && 'Merchant Counterparties'}
                {activeNav === 'Rules' && 'Routing & Compliance Rules'}
              </h1>
              <span
                className={`env-badge ${
                  environment === 'Sandbox' ? 'is-sandbox' : 'is-prod'
                }`}
              >
                <span className="env-dot-inline" aria-hidden="true" />
                <span>{environment}</span>
              </span>
            </div>
            <p className="page-subtitle">
              {environment === 'Sandbox'
                ? 'Simulated treasury clearing rails · No live funds will move'
                : 'Real-time treasury telemetry, cross-border batch clearing, and manual disbursements'}
            </p>
          </div>
          <div className="sync-meta">
            <span className="sync-pulse" aria-hidden="true" />
            <span>Ledger synced · 14:32 UTC</span>
          </div>
        </div>

        {/* Conditional Section View */}
        {activeNav === 'Merchants' && (
          <MerchantsView
            batches={batches}
            onScheduleForMerchant={(merchantId, opener) =>
              handleOpenNewPayout(opener, merchantId)
            }
          />
        )}

        {activeNav === 'Rules' && (
          <RulesView rules={rules} onToggleRule={handleToggleRule} />
        )}

        {activeNav === 'Settlements' && (
          <>
            {/* KPI Summary Strip */}
            <section
              className="kpi-grid"
              aria-label="Operational settlement metrics"
            >
              <article className="kpi-card kpi-card-featured">
                <div className="kpi-head">
                  <span className="kpi-label">Total settled volume</span>
                  <CheckCircle2
                    size={16}
                    strokeWidth={1.75}
                    className="kpi-icon text-accent"
                    aria-hidden="true"
                  />
                </div>
                <p className="kpi-value kpi-value-glow">
                  {formatCurrency(BASE_SETTLED_VOLUME)}
                </p>
                <p className="kpi-foot">
                  <span className="kpi-chip positive">+8.4%</span>
                  <span>vs prior 30-day cycle</span>
                </p>
              </article>

              <article className="kpi-card">
                <div className="kpi-head">
                  <span className="kpi-label">Pending volume</span>
                  <Clock
                    size={16}
                    strokeWidth={1.75}
                    className="kpi-icon text-warning"
                    aria-hidden="true"
                  />
                </div>
                <p className="kpi-value">{pendingMetrics.compact}</p>
                <p className="kpi-foot">
                  <span className="mono-inline kpi-exact">
                    Exact {formatCurrency(pendingMetrics.exact)}
                  </span>
                  <span>· {pendingMetrics.count} in flight</span>
                </p>
              </article>

              <article className="kpi-card">
                <div className="kpi-head">
                  <span className="kpi-label">Settlement success rate</span>
                  <CheckCircle2
                    size={16}
                    strokeWidth={1.75}
                    className="kpi-icon text-info"
                    aria-hidden="true"
                  />
                </div>
                <p className="kpi-value">{BASE_SUCCESS_RATE.toFixed(1)}%</p>
                <p className="kpi-foot">
                  <span>SLA target ≥ 99.0%</span>
                  <span>
                    ·{' '}
                    {failedCount === 0
                      ? '0 failed'
                      : `${failedCount} failed awaiting retry`}
                  </span>
                </p>
              </article>

              <article className="kpi-card">
                <div className="kpi-head">
                  <span className="kpi-label">Active batches</span>
                  <Layers
                    size={16}
                    strokeWidth={1.75}
                    className="kpi-icon text-muted"
                    aria-hidden="true"
                  />
                </div>
                <p className="kpi-value">{filteredBatches.length}</p>
                <p className="kpi-foot">
                  {filteredBatches.length === batches.length ? (
                    <span>All {batches.length} ledger batches shown</span>
                  ) : (
                    <span>
                      Filtered from {batches.length} total batches
                    </span>
                  )}
                </p>
              </article>
            </section>

            {/* Settlement Volume Telemetry Chart */}
            <VolumeChart
              window={timeWindow}
              onWindowChange={setTimeWindow}
              data={VOLUME_SERIES[timeWindow]}
            />

            {/* Payout Batches Data Table */}
            <section
              className="panel table-panel"
              aria-labelledby="batches-table-heading"
            >
              <div className="panel-header table-panel-header">
                <div>
                  <h2 id="batches-table-heading" className="panel-title">
                    Payout Batches
                  </h2>
                  <p className="panel-subtitle">
                    Select any row to inspect full settlement metadata, audit
                    trail, or retry failed disbursements.
                  </p>
                </div>

                {corridorFilter && (
                  <div className="active-chip-row">
                    <span className="active-filter-chip">
                      <span>
                        Corridor:{' '}
                        <strong className="mono-inline">{corridorFilter}</strong>
                      </span>
                      <button
                        type="button"
                        className="chip-remove-btn"
                        aria-label={`Remove ${corridorFilter} corridor filter`}
                        onClick={() => {
                          setCorridorFilter(null)
                          setCurrentPage(1)
                        }}
                      >
                        <X size={13} strokeWidth={2.25} aria-hidden="true" />
                      </button>
                    </span>
                  </div>
                )}
              </div>

              {/* Search & Status Filter Toolbar */}
              <div className="table-toolbar">
                <div className="search-field">
                  <label htmlFor="batch-search" className="sr-only">
                    Search payout batches by merchant, batch ID, or reference
                  </label>
                  <Search
                    size={16}
                    strokeWidth={1.75}
                    className="search-icon"
                    aria-hidden="true"
                  />
                  <input
                    id="batch-search"
                    type="search"
                    className="search-input"
                    placeholder="Search merchant, batch ID, or reference..."
                    value={searchQuery}
                    onChange={(e) => {
                      setSearchQuery(e.target.value)
                      setCurrentPage(1)
                    }}
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      className="search-clear-btn"
                      aria-label="Clear search query"
                      onClick={() => {
                        setSearchQuery('')
                        setCurrentPage(1)
                      }}
                    >
                      <X size={14} strokeWidth={2} aria-hidden="true" />
                    </button>
                  )}
                </div>

                <div
                  className="status-filter-group"
                  role="group"
                  aria-label="Filter batches by settlement status"
                >
                  {STATUS_FILTERS.map((status) => {
                    const isActive = statusFilter === status
                    return (
                      <button
                        key={status}
                        type="button"
                        className={`filter-pill ${isActive ? 'is-active' : ''}`}
                        aria-pressed={isActive}
                        onClick={() => {
                          setStatusFilter(status)
                          setCurrentPage(1)
                          setLiveStatusAnnouncement(
                            `Showing ${statusCounts[status]} ${
                              status === 'All' ? '' : `${status} `
                            }payout batches.`
                          )
                        }}
                      >
                        <span>{status}</span>
                        <span className="pill-count">{statusCounts[status]}</span>
                      </button>
                    )
                  })}
                </div>
              </div>

              {/* Scroll-safe Responsive Table Container */}
              {paginatedBatches.length === 0 ? (
                <div className="empty-table-state">
                  <AlertCircle
                    size={28}
                    strokeWidth={1.5}
                    className="text-muted"
                    aria-hidden="true"
                  />
                  <h3 className="empty-title">No matching payout batches</h3>
                  <p className="empty-copy">
                    Adjust your search term or clear active status and corridor
                    filters to view all {batches.length} batches.
                  </p>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={handleResetFilters}
                  >
                    Reset filters
                  </button>
                </div>
              ) : (
                <div className="table-scroll-wrap">
                  <table className="batches-table">
                    <caption className="sr-only">
                      Payout batches ledger showing merchant, batch ID,
                      corridor, amount, reference note, status, and created time
                    </caption>
                    <thead>
                      <tr>
                        <th scope="col" aria-sort={getAriaSort('merchant')}>
                          <button
                            type="button"
                            className="sort-header-btn"
                            onClick={() => handleSort('merchant')}
                          >
                            <span>Merchant / Batch ID</span>
                            {renderSortIcon('merchant')}
                          </button>
                        </th>
                        <th scope="col" aria-sort={getAriaSort('corridor')}>
                          <button
                            type="button"
                            className="sort-header-btn"
                            onClick={() => handleSort('corridor')}
                          >
                            <span>Corridor</span>
                            {renderSortIcon('corridor')}
                          </button>
                        </th>
                        <th
                          scope="col"
                          aria-sort={getAriaSort('amount')}
                          className="col-amount"
                        >
                          <button
                            type="button"
                            className="sort-header-btn align-right-btn"
                            onClick={() => handleSort('amount')}
                          >
                            <span>Amount</span>
                            {renderSortIcon('amount')}
                          </button>
                        </th>
                        <th scope="col" aria-sort={getAriaSort('reference')}>
                          <button
                            type="button"
                            className="sort-header-btn"
                            onClick={() => handleSort('reference')}
                          >
                            <span>Reference</span>
                            {renderSortIcon('reference')}
                          </button>
                        </th>
                        <th scope="col" aria-sort={getAriaSort('status')}>
                          <button
                            type="button"
                            className="sort-header-btn"
                            onClick={() => handleSort('status')}
                          >
                            <span>Status</span>
                            {renderSortIcon('status')}
                          </button>
                        </th>
                        <th
                          scope="col"
                          aria-sort={getAriaSort('createdAt')}
                          className="col-created"
                        >
                          <button
                            type="button"
                            className="sort-header-btn align-right-btn"
                            onClick={() => handleSort('createdAt')}
                          >
                            <span>Created</span>
                            {renderSortIcon('createdAt')}
                          </button>
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {paginatedBatches.map((batch) => {
                        const isSelected = batch.id === selectedBatchId
                        const isNegative = batch.amount < 0
                        return (
                          <tr
                            key={batch.id}
                            className={`batch-row ${
                              isSelected ? 'is-selected' : ''
                            } ${batch.status === 'Failed' ? 'is-failed-row' : ''}`}
                            onClick={(e) => {
                              drawerOpenerRef.current =
                                e.currentTarget.querySelector('button')
                              setSelectedBatchId(batch.id)
                            }}
                          >
                            <td className="cell-merchant">
                              <button
                                type="button"
                                className="row-inspect-trigger"
                                aria-label={`Inspect batch ${batch.id} for ${batch.merchant}`}
                                onClick={(e) => {
                                  e.stopPropagation()
                                  drawerOpenerRef.current = e.currentTarget
                                  setSelectedBatchId(batch.id)
                                }}
                              >
                                <span className="merchant-cell-name">
                                  {batch.merchant}
                                </span>
                                <span className="batch-id-sub">
                                  <span>{batch.id}</span>
                                  <span aria-hidden="true">·</span>
                                  <span>{batch.rail}</span>
                                </span>
                              </button>
                            </td>

                            <td className="cell-corridor">
                              <span
                                className={`corridor-tag ${
                                  batch.corridor === 'US -> JP'
                                    ? 'is-degraded'
                                    : ''
                                }`}
                              >
                                {batch.corridor}
                              </span>
                            </td>

                            <td className="cell-amount">
                              <span
                                className={`amount-value ${
                                  isNegative ? 'amount-negative' : ''
                                }`}
                              >
                                {formatCurrency(batch.amount)}
                              </span>
                              {isNegative && (
                                <span className="amount-sub-tag">
                                  Adjustment
                                </span>
                              )}
                            </td>

                            <td className="cell-reference">
                              {batch.reference ? (
                                <span className="reference-text">
                                  {batch.reference}
                                </span>
                              ) : (
                                <span
                                  className="empty-reference"
                                  aria-label="No reference note"
                                >
                                  — No reference
                                </span>
                              )}
                            </td>

                            <td className="cell-status">
                              <span
                                className={`status-badge status-${batch.status.toLowerCase()}`}
                              >
                                {batch.status === 'Settled' && (
                                  <CheckCircle2
                                    size={13}
                                    strokeWidth={2}
                                    aria-hidden="true"
                                  />
                                )}
                                {batch.status === 'Processing' && (
                                  <Clock
                                    size={13}
                                    strokeWidth={2}
                                    aria-hidden="true"
                                  />
                                )}
                                {batch.status === 'Failed' && (
                                  <AlertCircle
                                    size={13}
                                    strokeWidth={2}
                                    aria-hidden="true"
                                  />
                                )}
                                <span>{batch.status}</span>
                              </span>
                            </td>

                            <td className="cell-created">
                              <time
                                dateTime={batch.createdAtIso}
                                title={formatUtcTimestamp(batch.createdAtIso)}
                                className="time-relative"
                              >
                                {batch.createdRelative}
                              </time>
                              <span className="time-exact">
                                {formatUtcTimestamp(batch.createdAtIso).slice(
                                  5,
                                  16
                                )}{' '}
                                UTC
                              </span>
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              )}

              {/* Pagination Controls */}
              <div className="pagination-bar">
                <div className="pagination-summary">
                  <span>
                    Showing{' '}
                    <strong className="mono-inline">
                      {rangeStart}–{rangeEnd}
                    </strong>{' '}
                    of{' '}
                    <strong className="mono-inline">
                      {filteredBatches.length}
                    </strong>{' '}
                    {filteredBatches.length === 1 ? 'batch' : 'batches'}
                  </span>

                  <div className="page-size-control">
                    <label htmlFor="page-size-select" className="page-size-label">
                      Rows per page
                    </label>
                    <select
                      id="page-size-select"
                      className="page-size-select"
                      value={pageSize}
                      onChange={(e) => {
                        setPageSize(Number(e.target.value))
                        setCurrentPage(1)
                      }}
                    >
                      {PAGE_SIZE_OPTIONS.map((size) => (
                        <option key={size} value={size}>
                          {size}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <nav
                  className="pagination-nav"
                  aria-label="Payout batches pagination"
                >
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm page-nav-btn"
                    disabled={safePage <= 1}
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  >
                    <ChevronLeft
                      size={15}
                      strokeWidth={2}
                      aria-hidden="true"
                    />
                    <span>Previous</span>
                  </button>

                  <div className="page-numbers">
                    {Array.from({ length: totalPages }, (_, i) => i + 1).map(
                      (pageNum) => {
                        const isCurrent = pageNum === safePage
                        return (
                          <button
                            key={pageNum}
                            type="button"
                            className={`page-num-btn ${
                              isCurrent ? 'is-active' : ''
                            }`}
                            aria-current={isCurrent ? 'page' : undefined}
                            aria-label={`Page ${pageNum}`}
                            onClick={() => setCurrentPage(pageNum)}
                          >
                            {pageNum}
                          </button>
                        )
                      }
                    )}
                  </div>

                  <button
                    type="button"
                    className="btn btn-secondary btn-sm page-nav-btn"
                    disabled={safePage >= totalPages}
                    onClick={() =>
                      setCurrentPage((p) => Math.min(totalPages, p + 1))
                    }
                  >
                    <span>Next</span>
                    <ChevronRight
                      size={15}
                      strokeWidth={2}
                      aria-hidden="true"
                    />
                  </button>
                </nav>
              </div>
            </section>
          </>
        )}
      </main>

      {/* Batch Detail & Audit Log Slide-Over Drawer */}
      <BatchDetailDrawer
        batch={selectedBatch}
        onClose={() => setSelectedBatchId(null)}
        onRetry={handleRetryBatch}
        returnFocusTo={drawerOpenerRef.current}
      />

      {/* Schedule Manual Payout Modal */}
      <NewPayoutModal
        isOpen={isNewPayoutOpen}
        initialMerchantId={preselectedMerchantId}
        onClose={() => setIsNewPayoutOpen(false)}
        onSubmit={handleSchedulePayout}
        returnFocusTo={modalOpenerRef.current}
      />

      {/* Polite Toast Confirmation Region */}
      <div
        className="toast-stack"
        role="region"
        aria-label="Action notifications"
        aria-live="polite"
      >
        {toasts.map((toast) => (
          <div key={toast.id} className={`toast-card toast-${toast.tone}`}>
            <CheckCircle2
              size={18}
              strokeWidth={2}
              className="toast-icon"
              aria-hidden="true"
            />
            <div className="toast-copy">
              <p className="toast-title">{toast.title}</p>
              <p className="toast-desc">{toast.description}</p>
            </div>
            <button
              type="button"
              className="icon-btn toast-close"
              aria-label={`Dismiss ${toast.title} notification`}
              onClick={() => dismissToast(toast.id)}
            >
              <X size={15} strokeWidth={2} aria-hidden="true" />
            </button>
          </div>
        ))}
      </div>
    </div>
  )
}
