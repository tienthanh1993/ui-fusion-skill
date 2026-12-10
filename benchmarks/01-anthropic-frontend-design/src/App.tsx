import { useEffect, useMemo, useRef, useState } from 'react'
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  CheckCircle2,
  Plus,
  Search,
  X,
} from 'lucide-react'
import type {
  BatchStatus,
  Corridor,
  Environment,
  NavSection,
  PayoutBatch,
  SortDirection,
  SortField,
  TimeWindow,
  ToastNotice,
} from './types'
import {
  BASE_SETTLED_VOLUME_PROD,
  BASE_SETTLED_VOLUME_SANDBOX,
  INITIAL_PRODUCTION_BATCHES,
  INITIAL_SANDBOX_BATCHES,
  MERCHANTS,
  SETTLEMENT_RULES,
  VOLUME_SERIES,
  formatCompactCurrency,
  formatCurrency,
} from './data/ledgerData'
import { VolumeChart } from './components/VolumeChart'
import { BatchDrawer } from './components/BatchDrawer'
import { NewPayoutModal, type NewPayoutSubmission } from './components/NewPayoutModal'
import { MerchantsView, RulesView } from './components/SecondaryViews'

const FX_BY_CORRIDOR: Record<Corridor, string> = {
  'US -> EU': '1 USD = 0.9214 EUR',
  'US -> UK': '1 USD = 0.7882 GBP',
  'US -> JP': '1 USD = 154.85 JPY',
  'EU -> SG': '1 EUR = 1.4612 SGD',
}

const STATUS_OPTIONS: Array<'All' | BatchStatus> = ['All', 'Settled', 'Processing', 'Failed']
const PAGE_SIZES = [5, 10, 25] as const

const STATUS_RANK: Record<BatchStatus, number> = {
  Processing: 1,
  Failed: 2,
  Settled: 3,
}

function formatUtcNow(): { exact: string; short: string } {
  const now = new Date()
  const hh = String(now.getUTCHours()).padStart(2, '0')
  const mm = String(now.getUTCMinutes()).padStart(2, '0')
  const month = now.toLocaleString('en-US', { month: 'short', timeZone: 'UTC' })
  const day = now.getUTCDate()
  const year = now.getUTCFullYear()
  return {
    exact: `${month} ${day}, ${year}, ${hh}:${mm} UTC`,
    short: `${hh}:${mm} UTC`,
  }
}

export function App() {
  const [activeNav, setActiveNav] = useState<NavSection>('Settlements')
  const [environment, setEnvironment] = useState<Environment>('Production')
  const [timeWindow, setTimeWindow] = useState<TimeWindow>('7d')

  const [prodBatches, setProdBatches] = useState<PayoutBatch[]>(INITIAL_PRODUCTION_BATCHES)
  const [sandboxBatches, setSandboxBatches] = useState<PayoutBatch[]>(INITIAL_SANDBOX_BATCHES)

  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<'All' | BatchStatus>('All')
  const [sortField, setSortField] = useState<SortField>('created')
  const [sortDirection, setSortDirection] = useState<SortDirection>('desc')
  const [pageSize, setPageSize] = useState<number>(10)
  const [currentPage, setCurrentPage] = useState<number>(1)

  const [selectedBatchId, setSelectedBatchId] = useState<string | null>(null)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [modalMerchantId, setModalMerchantId] = useState<string | undefined>(undefined)
  const [corridorNoticeDismissed, setCorridorNoticeDismissed] = useState(false)
  const [toast, setToast] = useState<ToastNotice | null>(null)

  const newPayoutBtnRef = useRef<HTMLButtonElement | null>(null)
  const batchCounterRef = useRef(9143)
  const sandboxCounterRef = useRef(9015)

  const batches = environment === 'Production' ? prodBatches : sandboxBatches
  const setBatches = environment === 'Production' ? setProdBatches : setSandboxBatches

  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => {
      setToast((current) => (current?.id === toast.id ? null : current))
    }, 6500)
    return () => window.clearTimeout(timer)
  }, [toast])

  // Reset pagination when filtering or switching environments
  useEffect(() => {
    setCurrentPage(1)
  }, [searchQuery, statusFilter, pageSize, environment])

  const statusCounts = useMemo(() => {
    const counts: Record<'All' | BatchStatus, number> = {
      All: batches.length,
      Settled: 0,
      Processing: 0,
      Failed: 0,
    }
    for (const batch of batches) {
      counts[batch.status] += 1
    }
    return counts
  }, [batches])

  const filteredBatches = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return batches.filter((batch) => {
      if (statusFilter !== 'All' && batch.status !== statusFilter) {
        return false
      }
      if (!q) return true
      return (
        batch.merchant.toLowerCase().includes(q) ||
        batch.id.toLowerCase().includes(q) ||
        batch.reference.toLowerCase().includes(q) ||
        batch.corridor.toLowerCase().includes(q)
      )
    })
  }, [batches, searchQuery, statusFilter])

  const sortedBatches = useMemo(() => {
    const list = [...filteredBatches]
    const dir = sortDirection === 'asc' ? 1 : -1

    list.sort((a, b) => {
      switch (sortField) {
        case 'merchant':
          return a.merchant.localeCompare(b.merchant) * dir
        case 'corridor':
          return a.corridor.localeCompare(b.corridor) * dir
        case 'amount':
          return (a.amount - b.amount) * dir
        case 'reference': {
          const refA = a.reference || '\uffff'
          const refB = b.reference || '\uffff'
          return refA.localeCompare(refB) * dir
        }
        case 'status':
          return (STATUS_RANK[a.status] - STATUS_RANK[b.status]) * dir
        case 'created':
        default:
          return (a.createdEpochMs - b.createdEpochMs) * dir
      }
    })

    return list
  }, [filteredBatches, sortField, sortDirection])

  const totalPages = Math.max(1, Math.ceil(sortedBatches.length / pageSize))
  const safePage = Math.min(currentPage, totalPages)
  const startIndex = (safePage - 1) * pageSize
  const paginatedBatches = sortedBatches.slice(startIndex, startIndex + pageSize)
  const rangeStart = sortedBatches.length === 0 ? 0 : startIndex + 1
  const rangeEnd = Math.min(startIndex + pageSize, sortedBatches.length)

  const selectedBatch = useMemo(
    () => batches.find((b) => b.id === selectedBatchId) || null,
    [batches, selectedBatchId]
  )

  // Key operational summary figures
  const totalSettledVolume =
    environment === 'Production' ? BASE_SETTLED_VOLUME_PROD : BASE_SETTLED_VOLUME_SANDBOX

  const pendingVolumeExact = useMemo(
    () =>
      batches
        .filter((b) => b.status === 'Processing' && b.amount > 0)
        .reduce((sum, b) => sum + b.amount, 0),
    [batches]
  )

  const successRate = environment === 'Production' ? '99.4%' : '96.8%'
  const isFiltered = Boolean(searchQuery.trim()) || statusFilter !== 'All'

  function handleSort(field: SortField) {
    if (sortField === field) {
      setSortDirection((prev) => (prev === 'asc' ? 'desc' : 'asc'))
    } else {
      setSortField(field)
      setSortDirection(field === 'amount' || field === 'created' ? 'desc' : 'asc')
    }
  }

  function handleOpenModal(preselectedMerchantId?: string) {
    setModalMerchantId(preselectedMerchantId)
    setIsModalOpen(true)
  }

  function handleCloseModal() {
    setIsModalOpen(false)
    setModalMerchantId(undefined)
    window.setTimeout(() => newPayoutBtnRef.current?.focus(), 0)
  }

  function handleSchedulePayout(submission: NewPayoutSubmission) {
    const nextNumber =
      environment === 'Production'
        ? batchCounterRef.current++
        : sandboxCounterRef.current++
    const prefix = environment === 'Production' ? 'LP-2410' : 'SBX'
    const batchId = `${prefix}-${nextNumber}`
    const { exact, short } = formatUtcNow()

    const newBatch: PayoutBatch = {
      id: batchId,
      merchant: submission.merchant.name,
      merchantTier: submission.merchant.tier,
      corridor: submission.corridor,
      amount: submission.amount,
      reference: submission.reference,
      status: 'Processing',
      rail: submission.rail,
      destinationAccount: submission.merchant.settlementAccount,
      fxRate: FX_BY_CORRIDOR[submission.corridor],
      createdRelative: 'Just now',
      createdExact: exact,
      createdEpochMs: Date.now(),
      auditLog: [
        {
          id: `ev-${batchId}-1`,
          timestamp: short,
          actor: 'Finance Ops (manual)',
          title: 'Payout scheduled',
          detail: `Queued ${formatCurrency(submission.amount, true)} to ${submission.merchant.name} via ${submission.rail}.`,
          tone: 'neutral',
        },
        {
          id: `ev-${batchId}-2`,
          timestamp: short,
          actor: 'Clearing router',
          title: 'Submitted to corridor',
          detail: `Dispatched to ${submission.corridor} clearing rail (${FX_BY_CORRIDOR[submission.corridor]}).`,
          tone: 'warning',
        },
      ],
    }

    setBatches((prev) => [newBatch, ...prev])
    setIsModalOpen(false)
    setModalMerchantId(undefined)
    setActiveNav('Settlements')
    setStatusFilter('All')
    setSearchQuery('')
    setSortField('created')
    setSortDirection('desc')
    setCurrentPage(1)

    setToast({
      id: `toast-${Date.now()}`,
      title: 'Payout scheduled',
      detail: `${batchId} for ${submission.merchant.name} (${formatCurrency(submission.amount, true)}) is now processing.`,
      actionBatchId: batchId,
    })
  }

  function handleRetryBatch(batchId: string) {
    const { short } = formatUtcNow()
    let targetName = ''

    setBatches((prev) =>
      prev.map((batch) => {
        if (batch.id !== batchId) return batch
        targetName = batch.merchant
        return {
          ...batch,
          status: 'Processing',
          failureReason: undefined,
          auditLog: [
            ...batch.auditLog,
            {
              id: `ev-${batch.id}-retry-${Date.now()}`,
              timestamp: short,
              actor: 'Finance Ops (manual)',
              title: 'Batch retried',
              detail: `Re-submitted ${formatCurrency(batch.amount, true)} on ${batch.corridor} clearing rail.`,
              tone: 'warning',
            },
          ],
        }
      })
    )

    setToast({
      id: `toast-${Date.now()}`,
      title: 'Batch retried',
      detail: `${batchId} (${targetName}) moved back to Processing.`,
      actionBatchId: batchId,
    })
  }

  function handleEnvironmentSwitch(nextEnv: Environment) {
    if (nextEnv === environment) return
    setEnvironment(nextEnv)
    setSelectedBatchId(null)
    setSearchQuery('')
    setStatusFilter('All')
  }

  function clearFilters() {
    setSearchQuery('')
    setStatusFilter('All')
  }

  function renderSortIcon(field: SortField) {
    if (sortField !== field) {
      return <ArrowUpDown size={13} strokeWidth={1.8} className="sort-icon-idle" aria-hidden="true" />
    }
    return sortDirection === 'asc' ? (
      <ArrowUp size={13} strokeWidth={2.2} className="sort-icon-active" aria-hidden="true" />
    ) : (
      <ArrowDown size={13} strokeWidth={2.2} className="sort-icon-active" aria-hidden="true" />
    )
  }

  const pageNumbers = Array.from({ length: totalPages }, (_, i) => i + 1)

  return (
    <div className="console-shell">
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      <header className="topbar">
        <div className="topbar-inner">
          <div className="topbar-left">
            <a
              href="#settlements"
              className="brand-link"
              onClick={(e) => {
                e.preventDefault()
                setActiveNav('Settlements')
              }}
            >
              <svg
                className="brand-mark"
                width="26"
                height="26"
                viewBox="0 0 26 26"
                fill="none"
                aria-hidden="true"
              >
                <rect width="26" height="26" rx="6" fill="#10233D" />
                <path
                  d="M6.5 18.5V7.5H9.5V15.75H15.25V18.5H6.5Z"
                  fill="#FFFFFF"
                />
                <path
                  d="M13.5 12.25H19.5V9.5H13.5V12.25Z"
                  fill="#7AB8FF"
                />
                <circle cx="18.25" cy="17.15" r="1.85" fill="#7AB8FF" />
              </svg>
              <span className="brand-name">LedgerPulse</span>
            </a>

            <nav className="primary-nav" aria-label="Primary workspace navigation">
              {(['Settlements', 'Merchants', 'Rules'] as NavSection[]).map((item) => (
                <button
                  key={item}
                  type="button"
                  className={`nav-link ${activeNav === item ? 'is-active' : ''}`}
                  aria-current={activeNav === item ? 'page' : undefined}
                  onClick={() => setActiveNav(item)}
                >
                  {item}
                </button>
              ))}
            </nav>
          </div>

          <div className="topbar-right">
            <div
              className="env-switch"
              role="group"
              aria-label="Workspace environment"
            >
              {(['Production', 'Sandbox'] as Environment[]).map((envOption) => (
                <button
                  key={envOption}
                  type="button"
                  className={`env-btn ${environment === envOption ? 'is-active' : ''} ${
                    envOption === 'Sandbox' && environment === 'Sandbox' ? 'is-sandbox' : ''
                  }`}
                  aria-pressed={environment === envOption}
                  onClick={() => handleEnvironmentSwitch(envOption)}
                >
                  {envOption}
                </button>
              ))}
            </div>

            <button
              ref={newPayoutBtnRef}
              type="button"
              className="btn-primary topbar-cta"
              onClick={() => handleOpenModal()}
            >
              <Plus size={16} strokeWidth={2.2} aria-hidden="true" />
              <span>New payout</span>
            </button>
          </div>
        </div>
      </header>

      {environment === 'Sandbox' && (
        <div className="sandbox-strip" role="status">
          <div className="workspace-container sandbox-strip-inner">
            <span>
              Sandbox mode active. Scheduled disbursements and retries run against simulated corridors without moving live funds.
            </span>
            <button
              type="button"
              className="sandbox-return-btn"
              onClick={() => handleEnvironmentSwitch('Production')}
            >
              Switch to Production
            </button>
          </div>
        </div>
      )}

      <main id="main-content" className="workspace-container main-content">
        {!corridorNoticeDismissed && activeNav === 'Settlements' && (
          <div className="corridor-alert" role="alert">
            <div className="corridor-alert-body">
              <AlertTriangle
                size={18}
                strokeWidth={2}
                className="corridor-alert-icon"
                aria-hidden="true"
              />
              <div className="corridor-alert-copy">
                <strong className="corridor-alert-title">
                  US -&gt; JP corridor experiencing elevated settlement delays.
                </strong>{' '}
                <span>
                  Tokyo correspondent clearing is running 35 to 50 minutes behind standard cutoff. Failed batches can be inspected and retried individually.
                </span>
              </div>
            </div>
            <div className="corridor-alert-actions">
              <button
                type="button"
                className="corridor-filter-btn"
                onClick={() => {
                  setSearchQuery('US -> JP')
                  setStatusFilter('All')
                }}
              >
                Filter US -&gt; JP
              </button>
              <button
                type="button"
                className="corridor-dismiss-btn"
                onClick={() => setCorridorNoticeDismissed(true)}
                aria-label="Dismiss US -> JP delay notice"
              >
                <X size={16} strokeWidth={2} aria-hidden="true" />
                <span>Dismiss</span>
              </button>
            </div>
          </div>
        )}

        {activeNav === 'Settlements' && (
          <>
            {/* Signature focal element: Prussian-Indigo Clearing Telemetry Band */}
            <section className="clearing-band" aria-labelledby="settlements-heading">
              <div className="clearing-top">
                <h1 id="settlements-heading" className="clearing-title">
                  Settlements
                </h1>
                <span className="clearing-date tabular">
                  {environment === 'Production' ? 'As of May 14, 2025 UTC' : 'Sandbox ledger simulation'}
                </span>
              </div>

              <div className="metrics-strip">
                <div className="metric-cell metric-primary">
                  <span className="metric-label">Total settled volume</span>
                  <div className="metric-hero-value tabular">
                    {formatCurrency(totalSettledVolume)}
                  </div>
                  <span className="metric-caption">Rolling 30-day cleared volume</span>
                </div>

                <div className="metric-cell">
                  <span className="metric-label">Pending volume</span>
                  <div className="metric-value tabular">
                    {formatCompactCurrency(pendingVolumeExact)}
                  </div>
                  <span className="metric-caption tabular">
                    {formatCurrency(pendingVolumeExact)} exact in clearing
                  </span>
                </div>

                <div className="metric-cell">
                  <span className="metric-label">Settlement success rate</span>
                  <div className="metric-value tabular">{successRate}</div>
                  <span className="metric-caption">Completed before cutoff</span>
                </div>

                <div className="metric-cell metric-batches">
                  <span className="metric-label">Active batches</span>
                  <div className="metric-batches-readout">
                    <div className="metric-value tabular">{filteredBatches.length}</div>
                    <span className="metric-caption">
                      {isFiltered
                        ? `Matching filter of ${batches.length} total`
                        : `${statusCounts.Processing} processing, ${statusCounts.Failed} failed`}
                    </span>
                  </div>
                </div>
              </div>

              <VolumeChart
                buckets={VOLUME_SERIES[environment][timeWindow]}
                timeWindow={timeWindow}
                onWindowChange={setTimeWindow}
              />
            </section>

            {/* Payout Batches Ledger */}
            <section className="ledger-section" aria-labelledby="batches-heading">
              <div className="ledger-header">
                <div className="ledger-title-group">
                  <h2 id="batches-heading" className="ledger-heading">
                    Payout batches
                  </h2>
                  <span className="ledger-summary tabular">
                    {sortedBatches.length === 0
                      ? 'Showing 0 batches'
                      : `Showing ${rangeStart}–${rangeEnd} of ${sortedBatches.length} batches`}
                  </span>
                </div>

                <div className="ledger-controls">
                  <div className="search-field">
                    <Search size={16} strokeWidth={1.9} className="search-icon" aria-hidden="true" />
                    <input
                      type="search"
                      className="search-input"
                      placeholder="Search merchant, batch ID, or reference"
                      aria-label="Search merchant, batch ID, or reference"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                    />
                    {searchQuery && (
                      <button
                        type="button"
                        className="search-clear-btn"
                        aria-label="Clear search"
                        onClick={() => setSearchQuery('')}
                      >
                        <X size={14} strokeWidth={2} />
                      </button>
                    )}
                  </div>

                  <div className="filter-pills" role="group" aria-label="Filter batches by status">
                    {STATUS_OPTIONS.map((status) => (
                      <button
                        key={status}
                        type="button"
                        className={`filter-pill ${statusFilter === status ? 'is-active' : ''}`}
                        aria-pressed={statusFilter === status}
                        onClick={() => setStatusFilter(status)}
                      >
                        <span>{status}</span>
                        <span className="filter-count tabular">{statusCounts[status]}</span>
                      </button>
                    ))}
                  </div>

                  {/* Compact mobile sort bar */}
                  <div className="mobile-sort-bar">
                    <label htmlFor="mobile-sort-select" className="mobile-sort-label">
                      Sort by
                    </label>
                    <select
                      id="mobile-sort-select"
                      className="mobile-sort-select"
                      value={`${sortField}:${sortDirection}`}
                      onChange={(e) => {
                        const [f, d] = e.target.value.split(':') as [SortField, SortDirection]
                        setSortField(f)
                        setSortDirection(d)
                      }}
                    >
                      <option value="created:desc">Created (newest)</option>
                      <option value="created:asc">Created (oldest)</option>
                      <option value="amount:desc">Amount (high to low)</option>
                      <option value="amount:asc">Amount (low to high)</option>
                      <option value="merchant:asc">Merchant (A–Z)</option>
                      <option value="status:asc">Status</option>
                      <option value="corridor:asc">Corridor</option>
                    </select>
                  </div>
                </div>
              </div>

              <div className="ledger-sheet">
                {paginatedBatches.length === 0 ? (
                  <div className="ledger-empty">
                    <p className="ledger-empty-title">No payout batches match your current filters.</p>
                    <p className="ledger-empty-body">
                      Adjust the search text or status filter to see all {batches.length} batches in {environment}.
                    </p>
                    <button type="button" className="btn-secondary" onClick={clearFilters}>
                      Clear filters
                    </button>
                  </div>
                ) : (
                  <div className="table-wrap">
                    <table className="ledger-table">
                      <thead>
                        <tr>
                          <th
                            aria-sort={
                              sortField === 'merchant'
                                ? sortDirection === 'asc'
                                  ? 'ascending'
                                  : 'descending'
                                : 'none'
                            }
                          >
                            <button
                              type="button"
                              className="th-sort-btn"
                              onClick={() => handleSort('merchant')}
                            >
                              <span>Merchant &amp; batch</span>
                              {renderSortIcon('merchant')}
                            </button>
                          </th>
                          <th
                            aria-sort={
                              sortField === 'corridor'
                                ? sortDirection === 'asc'
                                  ? 'ascending'
                                  : 'descending'
                                : 'none'
                            }
                          >
                            <button
                              type="button"
                              className="th-sort-btn"
                              onClick={() => handleSort('corridor')}
                            >
                              <span>Corridor</span>
                              {renderSortIcon('corridor')}
                            </button>
                          </th>
                          <th
                            className="col-num"
                            aria-sort={
                              sortField === 'amount'
                                ? sortDirection === 'asc'
                                  ? 'ascending'
                                  : 'descending'
                                : 'none'
                            }
                          >
                            <button
                              type="button"
                              className="th-sort-btn th-sort-right"
                              onClick={() => handleSort('amount')}
                            >
                              <span>Amount</span>
                              {renderSortIcon('amount')}
                            </button>
                          </th>
                          <th
                            aria-sort={
                              sortField === 'reference'
                                ? sortDirection === 'asc'
                                  ? 'ascending'
                                  : 'descending'
                                : 'none'
                            }
                          >
                            <button
                              type="button"
                              className="th-sort-btn"
                              onClick={() => handleSort('reference')}
                            >
                              <span>Reference</span>
                              {renderSortIcon('reference')}
                            </button>
                          </th>
                          <th
                            aria-sort={
                              sortField === 'status'
                                ? sortDirection === 'asc'
                                  ? 'ascending'
                                  : 'descending'
                                : 'none'
                            }
                          >
                            <button
                              type="button"
                              className="th-sort-btn"
                              onClick={() => handleSort('status')}
                            >
                              <span>Status</span>
                              {renderSortIcon('status')}
                            </button>
                          </th>
                          <th
                            className="col-num"
                            aria-sort={
                              sortField === 'created'
                                ? sortDirection === 'asc'
                                  ? 'ascending'
                                  : 'descending'
                                : 'none'
                            }
                          >
                            <button
                              type="button"
                              className="th-sort-btn th-sort-right"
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
                          const isSelected = batch.id === selectedBatchId
                          const isNegative = batch.amount < 0

                          return (
                            <tr
                              key={batch.id}
                              className={`batch-row ${isSelected ? 'is-selected' : ''}`}
                              onClick={() => setSelectedBatchId(batch.id)}
                            >
                              <td className="cell-merchant">
                                <button
                                  type="button"
                                  className="row-select-trigger"
                                  onClick={(e) => {
                                    e.stopPropagation()
                                    setSelectedBatchId(batch.id)
                                  }}
                                  aria-label={`Inspect batch ${batch.id} for ${batch.merchant}`}
                                >
                                  <span className="cell-merchant-name">{batch.merchant}</span>
                                  <span className="cell-batch-id tabular">{batch.id}</span>
                                </button>
                              </td>
                              <td className="cell-corridor">
                                <span className="corridor-tag">{batch.corridor}</span>
                              </td>
                              <td
                                className={`col-num tabular cell-amount ${
                                  isNegative ? 'is-negative' : ''
                                }`}
                              >
                                {formatCurrency(batch.amount)}
                              </td>
                              <td className="cell-reference">
                                {batch.reference ? (
                                  <span className="ref-text">{batch.reference}</span>
                                ) : (
                                  <span className="empty-ref">No reference</span>
                                )}
                              </td>
                              <td className="cell-status">
                                <span
                                  className={`status-stamp status-${batch.status.toLowerCase()}`}
                                >
                                  {batch.status}
                                </span>
                              </td>
                              <td
                                className="col-num tabular cell-created"
                                title={batch.createdExact}
                              >
                                {batch.createdRelative}
                              </td>
                            </tr>
                          )
                        })}
                      </tbody>
                    </table>
                  </div>
                )}

                <div className="pagination-bar">
                  <div className="page-size-control">
                    <label htmlFor="page-size-select" className="page-size-label">
                      Rows per page
                    </label>
                    <select
                      id="page-size-select"
                      className="page-size-select"
                      value={pageSize}
                      onChange={(e) => setPageSize(Number(e.target.value))}
                    >
                      {PAGE_SIZES.map((size) => (
                        <option key={size} value={size}>
                          {size}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="pagination-nav" aria-label="Table pagination">
                    <span className="pagination-range tabular">
                      {sortedBatches.length === 0
                        ? '0 of 0'
                        : `${rangeStart}–${rangeEnd} of ${sortedBatches.length}`}
                    </span>

                    <div className="pagination-buttons">
                      <button
                        type="button"
                        className="page-btn"
                        disabled={safePage <= 1}
                        onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                      >
                        Previous
                      </button>

                      {pageNumbers.map((num) => (
                        <button
                          key={num}
                          type="button"
                          className={`page-btn page-num ${safePage === num ? 'is-current' : ''}`}
                          aria-current={safePage === num ? 'page' : undefined}
                          onClick={() => setCurrentPage(num)}
                        >
                          {num}
                        </button>
                      ))}

                      <button
                        type="button"
                        className="page-btn"
                        disabled={safePage >= totalPages}
                        onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                      >
                        Next
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </section>
          </>
        )}

        {activeNav === 'Merchants' && (
          <MerchantsView
            merchants={MERCHANTS}
            onScheduleForMerchant={(id) => handleOpenModal(id)}
          />
        )}

        {activeNav === 'Rules' && (
          <RulesView
            rules={SETTLEMENT_RULES}
            onBackToSettlements={() => setActiveNav('Settlements')}
          />
        )}
      </main>

      <BatchDrawer
        batch={selectedBatch}
        onClose={() => setSelectedBatchId(null)}
        onRetry={handleRetryBatch}
      />

      <NewPayoutModal
        isOpen={isModalOpen}
        merchants={MERCHANTS}
        initialMerchantId={modalMerchantId}
        onClose={handleCloseModal}
        onSubmit={handleSchedulePayout}
      />

      {toast && (
        <div className="toast-region" role="status" aria-live="polite">
          <div className="toast-card">
            <CheckCircle2 size={18} strokeWidth={2.1} className="toast-icon" aria-hidden="true" />
            <div className="toast-copy">
              <strong className="toast-title">{toast.title}</strong>
              <p className="toast-detail">{toast.detail}</p>
            </div>
            <div className="toast-actions">
              {toast.actionBatchId && (
                <button
                  type="button"
                  className="toast-inspect-btn"
                  onClick={() => {
                    setSelectedBatchId(toast.actionBatchId || null)
                    setToast(null)
                  }}
                >
                  Inspect
                </button>
              )}
              <button
                type="button"
                className="toast-close-btn"
                aria-label="Dismiss notification"
                onClick={() => setToast(null)}
              >
                <X size={15} strokeWidth={2} />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
