import { useCallback, useEffect, useMemo, useState } from 'react'
import { AlertTriangle, CheckCircle2, X } from 'lucide-react'
import { BatchDrawer } from './components/BatchDrawer'
import { Header } from './components/Header'
import { MetricCards } from './components/MetricCards'
import { NewPayoutModal } from './components/NewPayoutModal'
import { PayoutTable } from './components/PayoutTable'
import { MerchantsView, RulesView } from './components/SecondaryViews'
import { VolumeChart } from './components/VolumeChart'
import {
  BASE_SETTLED_VOLUME,
  BASE_SUCCESS_RATE,
  INITIAL_BATCHES,
  MERCHANTS,
  VOLUME_SERIES,
} from './data'
import type {
  BatchStatus,
  Environment,
  NavSection,
  NewPayoutInput,
  PayoutBatch,
  SortColumn,
  SortDirection,
  TimeWindow,
} from './types'
import { formatCurrency } from './utils'

const VALID_SECTIONS: NavSection[] = ['Settlements', 'Merchants', 'Rules']
const VALID_ENVS: Environment[] = ['Production', 'Sandbox']
const VALID_WINDOWS: TimeWindow[] = ['7d', '30d', '90d']
const VALID_STATUSES: Array<'All' | BatchStatus> = ['All', 'Settled', 'Processing', 'Failed']
const VALID_SORT_COLS: SortColumn[] = ['merchant', 'corridor', 'amount', 'status', 'createdAt']
const VALID_PAGE_SIZES = [5, 10, 25]

interface UrlState {
  activeSection: NavSection
  environment: Environment
  timeWindow: TimeWindow
  searchQuery: string
  statusFilter: 'All' | BatchStatus
  sortColumn: SortColumn
  sortDirection: SortDirection
  page: number
  pageSize: number
  selectedBatchId: string | null
}

function readStateFromUrl(): UrlState {
  const params =
    typeof window !== 'undefined'
      ? new URLSearchParams(window.location.search)
      : new URLSearchParams()

  const sectionParam = params.get('section') as NavSection | null
  const envParam = params.get('env') as Environment | null
  const windowParam = params.get('window') as TimeWindow | null
  const statusParam = params.get('status') as ('All' | BatchStatus) | null
  const sortParam = params.get('sort') as SortColumn | null
  const dirParam = params.get('dir') as SortDirection | null
  const pageParam = Number(params.get('page'))
  const sizeParam = Number(params.get('size'))

  return {
    activeSection:
      sectionParam && VALID_SECTIONS.includes(sectionParam) ? sectionParam : 'Settlements',
    environment: envParam && VALID_ENVS.includes(envParam) ? envParam : 'Production',
    timeWindow: windowParam && VALID_WINDOWS.includes(windowParam) ? windowParam : '7d',
    searchQuery: params.get('q') ?? '',
    statusFilter: statusParam && VALID_STATUSES.includes(statusParam) ? statusParam : 'All',
    sortColumn: sortParam && VALID_SORT_COLS.includes(sortParam) ? sortParam : 'createdAt',
    sortDirection: dirParam === 'asc' || dirParam === 'desc' ? dirParam : 'desc',
    page: Number.isInteger(pageParam) && pageParam >= 1 ? pageParam : 1,
    pageSize: VALID_PAGE_SIZES.includes(sizeParam) ? sizeParam : 10,
    selectedBatchId: params.get('batch') || null,
  }
}

function buildSearchString(state: UrlState): string {
  const params = new URLSearchParams()
  if (state.activeSection !== 'Settlements') params.set('section', state.activeSection)
  if (state.environment !== 'Production') params.set('env', state.environment)
  if (state.timeWindow !== '7d') params.set('window', state.timeWindow)
  if (state.searchQuery.trim()) params.set('q', state.searchQuery.trim())
  if (state.statusFilter !== 'All') params.set('status', state.statusFilter)
  if (state.sortColumn !== 'createdAt') params.set('sort', state.sortColumn)
  if (state.sortDirection !== 'desc') params.set('dir', state.sortDirection)
  if (state.page > 1) params.set('page', String(state.page))
  if (state.pageSize !== 10) params.set('size', String(state.pageSize))
  if (state.selectedBatchId) params.set('batch', state.selectedBatchId)
  const qs = params.toString()
  return qs ? `?${qs}` : ''
}

interface ToastState {
  message: string
  onUndo?: () => void
}

export function App() {
  const initial = useMemo(() => readStateFromUrl(), [])

  const [activeSection, setActiveSection] = useState<NavSection>(initial.activeSection)
  const [environment, setEnvironment] = useState<Environment>(initial.environment)
  const [batches, setBatches] = useState<PayoutBatch[]>(INITIAL_BATCHES)
  const [timeWindow, setTimeWindow] = useState<TimeWindow>(initial.timeWindow)

  const [searchQuery, setSearchQuery] = useState(initial.searchQuery)
  const [statusFilter, setStatusFilter] = useState<'All' | BatchStatus>(initial.statusFilter)
  const [sortColumn, setSortColumn] = useState<SortColumn>(initial.sortColumn)
  const [sortDirection, setSortDirection] = useState<SortDirection>(initial.sortDirection)
  const [page, setPage] = useState(initial.page)
  const [pageSize, setPageSize] = useState(initial.pageSize)

  const [selectedBatchId, setSelectedBatchId] = useState<string | null>(initial.selectedBatchId)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [showCorridorAlert, setShowCorridorAlert] = useState(true)
  const [toast, setToast] = useState<ToastState | null>(null)

  const showToast = useCallback((message: string, onUndo?: () => void) => {
    setToast({ message, onUndo })
  }, [])

  // Sync stateful UI to URL query params so filters, tabs, pagination, and drawer deep-link cleanly
  useEffect(() => {
    if (typeof window === 'undefined') return
    const nextSearch = buildSearchString({
      activeSection,
      environment,
      timeWindow,
      searchQuery,
      statusFilter,
      sortColumn,
      sortDirection,
      page,
      pageSize,
      selectedBatchId,
    })
    const nextUrl = `${window.location.pathname}${nextSearch}${window.location.hash}`
    const currentUrl = `${window.location.pathname}${window.location.search}${window.location.hash}`
    if (nextUrl !== currentUrl) {
      window.history.replaceState(null, '', nextUrl)
    }
  }, [
    activeSection,
    environment,
    timeWindow,
    searchQuery,
    statusFilter,
    sortColumn,
    sortDirection,
    page,
    pageSize,
    selectedBatchId,
  ])

  useEffect(() => {
    if (typeof window === 'undefined') return
    const handlePopState = () => {
      const next = readStateFromUrl()
      setActiveSection(next.activeSection)
      setEnvironment(next.environment)
      setTimeWindow(next.timeWindow)
      setSearchQuery(next.searchQuery)
      setStatusFilter(next.statusFilter)
      setSortColumn(next.sortColumn)
      setSortDirection(next.sortDirection)
      setPage(next.page)
      setPageSize(next.pageSize)
      setSelectedBatchId(next.selectedBatchId)
    }
    window.addEventListener('popstate', handlePopState)
    return () => window.removeEventListener('popstate', handlePopState)
  }, [])

  const buildSectionHref = useCallback(
    (section: NavSection) => {
      const qs = buildSearchString({
        activeSection: section,
        environment,
        timeWindow,
        searchQuery,
        statusFilter,
        sortColumn,
        sortDirection,
        page,
        pageSize,
        selectedBatchId: null,
      })
      return qs || '?'
    },
    [environment, timeWindow, searchQuery, statusFilter, sortColumn, sortDirection, page, pageSize]
  )

  const handleSelectSection = useCallback(
    (section: NavSection) => {
      if (typeof window !== 'undefined' && section !== activeSection) {
        const nextSearch = buildSearchString({
          activeSection: section,
          environment,
          timeWindow,
          searchQuery,
          statusFilter,
          sortColumn,
          sortDirection,
          page,
          pageSize,
          selectedBatchId: null,
        })
        const nextUrl = `${window.location.pathname}${nextSearch}${window.location.hash}`
        window.history.pushState(null, '', nextUrl)
      }
      setSelectedBatchId(null)
      setActiveSection(section)
    },
    [
      activeSection,
      environment,
      timeWindow,
      searchQuery,
      statusFilter,
      sortColumn,
      sortDirection,
      page,
      pageSize,
    ]
  )

  const statusCounts = useMemo(() => {
    const counts: Record<'All' | BatchStatus, number> = {
      All: batches.length,
      Settled: 0,
      Processing: 0,
      Failed: 0,
    }
    for (const b of batches) {
      counts[b.status] += 1
    }
    return counts
  }, [batches])

  const filteredBatches = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return batches.filter((b) => {
      if (statusFilter !== 'All' && b.status !== statusFilter) {
        return false
      }
      if (!q) return true
      return (
        b.merchantName.toLowerCase().includes(q) ||
        b.id.toLowerCase().includes(q) ||
        b.reference.toLowerCase().includes(q)
      )
    })
  }, [batches, searchQuery, statusFilter])

  const sortedBatches = useMemo(() => {
    const copy = [...filteredBatches]
    const dir = sortDirection === 'asc' ? 1 : -1

    copy.sort((a, b) => {
      switch (sortColumn) {
        case 'merchant':
          return a.merchantName.localeCompare(b.merchantName) * dir
        case 'corridor':
          return a.corridor.localeCompare(b.corridor) * dir
        case 'amount':
          return (a.amount - b.amount) * dir
        case 'status':
          return a.status.localeCompare(b.status) * dir
        case 'createdAt':
          return (new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()) * dir
      }
    })

    return copy
  }, [filteredBatches, sortColumn, sortDirection])

  const totalPages = Math.max(1, Math.ceil(sortedBatches.length / pageSize))
  const safePage = Math.min(page, totalPages)

  const paginatedBatches = useMemo(() => {
    const start = (safePage - 1) * pageSize
    return sortedBatches.slice(start, start + pageSize)
  }, [sortedBatches, safePage, pageSize])

  const pendingVolume = useMemo(() => {
    return batches
      .filter((b) => b.status === 'Processing')
      .reduce((sum, b) => sum + b.amount, 0)
  }, [batches])

  const selectedBatch = useMemo(() => {
    if (!selectedBatchId) return null
    return batches.find((b) => b.id === selectedBatchId) ?? null
  }, [batches, selectedBatchId])

  const handleSort = (col: SortColumn) => {
    if (sortColumn === col) {
      setSortDirection((prev) => (prev === 'asc' ? 'desc' : 'asc'))
    } else {
      setSortColumn(col)
      setSortDirection(col === 'amount' || col === 'createdAt' ? 'desc' : 'asc')
    }
    setPage(1)
  }

  const handleSearchChange = (q: string) => {
    setSearchQuery(q)
    setPage(1)
  }

  const handleStatusFilterChange = (status: 'All' | BatchStatus) => {
    setStatusFilter(status)
    setPage(1)
  }

  const handlePageSizeChange = (nextSize: number) => {
    setPageSize(nextSize)
    setPage(1)
  }

  const handleCreatePayout = (input: NewPayoutInput) => {
    const merchant = MERCHANTS.find((m) => m.id === input.merchantId) ?? MERCHANTS[0]
    const nextNum = 9422 + (batches.length - INITIAL_BATCHES.length)
    const id = `LP-${nextNum}`
    const nowIso = new Date().toISOString()

    const newBatch: PayoutBatch = {
      id,
      merchantId: merchant.id,
      merchantName: merchant.name,
      merchantTier: merchant.tier,
      corridor: input.corridor,
      amount: input.amount,
      currency: 'USD',
      reference: input.reference,
      status: 'Processing',
      rail: input.rail,
      createdAt: nowIso,
      relativeTime: 'Just now',
      settlementFee: input.rail === 'Instant rail' ? 42.0 : 18.5,
      destinationBank: merchant.destinationBank,
      auditLog: [
        {
          id: `ev-${Date.now()}-1`,
          timestamp: nowIso,
          actor: 'Treasury Operator',
          action: 'Manual payout scheduled',
          detail: `Disbursement of ${formatCurrency(input.amount)} queued via ${input.rail} (${environment}).`,
        },
        {
          id: `ev-${Date.now()}-2`,
          timestamp: nowIso,
          actor: 'Compliance Engine',
          action: 'Screening passed',
          detail: 'Beneficiary sanctions check cleared automatically.',
        },
      ],
    }

    setBatches((prev) => [newBatch, ...prev])
    setActiveSection('Settlements')
    setStatusFilter('All')
    setSearchQuery('')
    setSortColumn('createdAt')
    setSortDirection('desc')
    setPage(1)
    showToast(
      `Scheduled ${id} for ${merchant.name} (${formatCurrency(input.amount)}) via ${input.rail}.`
    )
  }

  const handleRetryBatch = (batchId: string) => {
    const nowIso = new Date().toISOString()

    let retriedMerchant = ''
    setBatches((prev) =>
      prev.map((b) => {
        if (b.id !== batchId) return b
        retriedMerchant = b.merchantName
        return {
          ...b,
          status: 'Processing',
          failureReason: undefined,
          settlementFee: b.rail === 'Instant rail' ? 42.0 : 18.5,
          auditLog: [
            ...b.auditLog,
            {
              id: `ev-retry-${Date.now()}`,
              timestamp: nowIso,
              actor: 'Treasury Operator',
              action: 'Retry dispatched',
              detail: `Resubmitted failed settlement batch to ${b.corridor} clearing rail.`,
            },
          ],
        }
      })
    )

    showToast(`Retry dispatched for ${batchId} (${retriedMerchant}). Status updated to Processing.`)
  }

  return (
    <div className="app-shell">
      <a href="#main-content" className="skip-link">
        Skip to Main Content
      </a>

      <Header
        activeSection={activeSection}
        onSelectSection={handleSelectSection}
        environment={environment}
        onChangeEnvironment={(env) => {
          setEnvironment(env)
          showToast(`Switched workspace environment to ${env}.`)
        }}
        onOpenNewPayout={() => setIsModalOpen(true)}
        buildSectionHref={buildSectionHref}
      />

      <main id="main-content" tabIndex={-1} className="main-container">
        <div className="page-header">
          <div className="page-header-copy">
            <h1 id="page-title" className="page-title">
              {activeSection === 'Settlements' && 'Payout & Settlement Console'}
              {activeSection === 'Merchants' && 'Merchants'}
              {activeSection === 'Rules' && 'Settlement Rules'}
            </h1>
            <p className="page-subtitle">
              {environment === 'Production'
                ? 'Monitor live multi-corridor treasury clearing and schedule manual disbursements.'
                : 'Sandbox simulation mode — actions do not move live funds.'}
            </p>
          </div>
          <div className="env-pill">
            <span
              className={`env-indicator ${environment === 'Production' ? 'prod' : 'sandbox'}`}
              aria-hidden="true"
            />
            <span>{environment} ledger</span>
          </div>
        </div>

        {showCorridorAlert && (
          <div className="alert-banner alert-warning" role="alert">
            <div className="alert-content">
              <AlertTriangle size={18} aria-hidden="true" className="alert-icon" />
              <div className="alert-copy">
                <strong className="alert-title">
                  Degraded Corridor: <span translate="no">US -&gt; JP</span>
                </strong>
                <p className="alert-desc">
                  Elevated clearing delays observed on Tokyo correspondent banks (avg +45&nbsp;min).
                  Instant rail retries remain operational.
                </p>
              </div>
            </div>
            <button
              type="button"
              className="alert-dismiss"
              onClick={() => setShowCorridorAlert(false)}
              aria-label="Dismiss US to JP degraded corridor notice"
            >
              <X size={16} aria-hidden="true" />
            </button>
          </div>
        )}

        <div className="toast-region" aria-live="polite" aria-atomic="true">
          {toast && (
            <div className="alert-banner alert-success" role="status">
              <div className="alert-content">
                <CheckCircle2 size={18} aria-hidden="true" className="alert-icon" />
                <span className="alert-title">{toast.message}</span>
              </div>
              <div className="toast-actions">
                {toast.onUndo && (
                  <button
                    type="button"
                    className="toast-undo-btn"
                    onClick={() => {
                      toast.onUndo?.()
                      setToast(null)
                    }}
                  >
                    Undo
                  </button>
                )}
                <button
                  type="button"
                  className="alert-dismiss"
                  onClick={() => setToast(null)}
                  aria-label="Dismiss confirmation notice"
                >
                  <X size={16} aria-hidden="true" />
                </button>
              </div>
            </div>
          )}
        </div>

        {activeSection === 'Settlements' && (
          <>
            <MetricCards
              totalSettledVolume={BASE_SETTLED_VOLUME}
              pendingVolume={pendingVolume}
              successRate={BASE_SUCCESS_RATE}
              activeBatchCount={filteredBatches.length}
              totalBatchCount={batches.length}
              processingCount={statusCounts.Processing}
              failedCount={statusCounts.Failed}
            />

            <VolumeChart
              window={timeWindow}
              onChangeWindow={setTimeWindow}
              data={VOLUME_SERIES[timeWindow]}
            />

            <PayoutTable
              batches={paginatedBatches}
              totalFilteredCount={filteredBatches.length}
              searchQuery={searchQuery}
              onSearchChange={handleSearchChange}
              statusFilter={statusFilter}
              onStatusFilterChange={handleStatusFilterChange}
              sortColumn={sortColumn}
              sortDirection={sortDirection}
              onSort={handleSort}
              page={safePage}
              pageSize={pageSize}
              totalPages={totalPages}
              onPageChange={setPage}
              onPageSizeChange={handlePageSizeChange}
              selectedBatchId={selectedBatchId}
              onSelectBatch={(batch) => setSelectedBatchId(batch.id)}
              statusCounts={statusCounts}
            />
          </>
        )}

        {activeSection === 'Merchants' && <MerchantsView />}
        {activeSection === 'Rules' && <RulesView onNotify={showToast} />}
      </main>

      <BatchDrawer
        batch={selectedBatch}
        onClose={() => setSelectedBatchId(null)}
        onRetryBatch={handleRetryBatch}
      />

      <NewPayoutModal
        open={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSubmit={handleCreatePayout}
      />
    </div>
  )
}
