import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { AlertTriangle, Info, Plus, X } from 'lucide-react'
import type {
  BatchStatus,
  Corridor,
  EnvironmentMode,
  PayoutBatch,
  SortDirection,
  SortField,
  StatusFilter,
  TimeWindow,
  ToastItem,
  TreasuryRule,
  WorkspaceSection,
} from './types'
import {
  CORRIDOR_HEALTH,
  INITIAL_BATCHES,
  INITIAL_RULES,
  MERCHANT_ACCOUNTS,
  REFERENCE_NOW_MS,
  VOLUME_SERIES,
} from './data/ledgerData'
import {
  formatCorridorDisplay,
  formatCurrencyCompact,
  formatCurrencyExact,
  formatInteger,
  formatPercent,
  normalizeSearchText,
} from './utils/format'
import { BrandLogo } from './components/BrandLogo'
import { VolumeChart } from './components/VolumeChart'
import { BatchesTable } from './components/BatchesTable'
import { BatchDetailDialog } from './components/BatchDetailDialog'
import { NewPayoutModal, type NewPayoutSubmission } from './components/NewPayoutModal'
import { MerchantsView } from './components/MerchantsView'
import { RulesView } from './components/RulesView'
import { ToastStack } from './components/ToastStack'

const STATUS_ORDER: Record<BatchStatus, number> = {
  Failed: 0,
  Processing: 1,
  Settled: 2,
}

const CLEARING_PARTNER_BY_CORRIDOR: Record<Corridor, string> = {
  'US -> EU': 'SEPA Instant Frankfurt',
  'US -> UK': 'UK Faster Payments',
  'US -> JP': 'Zengin Tokyo Gateway',
  'EU -> SG': 'FAST Singapore Clearing',
}

const TRACE_SUFFIX_BY_CORRIDOR: Record<Corridor, string> = {
  'US -> EU': 'EU',
  'US -> UK': 'UK',
  'US -> JP': 'JP',
  'EU -> SG': 'SG',
}

const VALID_SECTIONS: WorkspaceSection[] = ['settlements', 'merchants', 'rules']
const VALID_WINDOWS: TimeWindow[] = ['7d', '30d', '90d']
const VALID_STATUS_FILTERS: StatusFilter[] = ['All', 'Settled', 'Processing', 'Failed']
const VALID_SORT_FIELDS: SortField[] = ['merchant', 'corridor', 'amount', 'status', 'createdAt']
const VALID_PAGE_SIZES = [5, 10, 25]

function readInitialUrlState() {
  if (typeof window === 'undefined') {
    return {
      section: 'settlements' as WorkspaceSection,
      env: 'Production' as EnvironmentMode,
      windowRange: '30d' as TimeWindow,
      statusFilter: 'All' as StatusFilter,
      searchQuery: '',
      sortField: 'createdAt' as SortField,
      sortDirection: 'desc' as SortDirection,
      page: 1,
      pageSize: 10,
    }
  }

  const params = new URLSearchParams(window.location.search)
  const rawSection = params.get('section') as WorkspaceSection | null
  const rawEnv = params.get('env') as EnvironmentMode | null
  const rawWindow = params.get('window') as TimeWindow | null
  const rawStatus = params.get('status') as StatusFilter | null
  const rawSort = params.get('sort') ?? ''
  const [rawSortField, rawSortDir] = rawSort.split(':')
  const rawPage = Number(params.get('page'))
  const rawPageSize = Number(params.get('pageSize'))

  return {
    section:
      rawSection && VALID_SECTIONS.includes(rawSection) ? rawSection : ('settlements' as WorkspaceSection),
    env: rawEnv === 'Sandbox' ? ('Sandbox' as EnvironmentMode) : ('Production' as EnvironmentMode),
    windowRange:
      rawWindow && VALID_WINDOWS.includes(rawWindow) ? rawWindow : ('30d' as TimeWindow),
    statusFilter:
      rawStatus && VALID_STATUS_FILTERS.includes(rawStatus) ? rawStatus : ('All' as StatusFilter),
    searchQuery: params.get('q') ?? '',
    sortField: VALID_SORT_FIELDS.includes(rawSortField as SortField)
      ? (rawSortField as SortField)
      : ('createdAt' as SortField),
    sortDirection: rawSortDir === 'asc' ? ('asc' as SortDirection) : ('desc' as SortDirection),
    page: Number.isInteger(rawPage) && rawPage >= 1 ? rawPage : 1,
    pageSize: VALID_PAGE_SIZES.includes(rawPageSize) ? rawPageSize : 10,
  }
}

export function App() {
  const initial = useMemo(() => readInitialUrlState(), [])

  const [section, setSection] = useState<WorkspaceSection>(initial.section)
  const [environment, setEnvironment] = useState<EnvironmentMode>(initial.env)
  const [windowRange, setWindowRange] = useState<TimeWindow>(initial.windowRange)
  const [batches, setBatches] = useState<PayoutBatch[]>(INITIAL_BATCHES)
  const [rules, setRules] = useState<TreasuryRule[]>(INITIAL_RULES)

  const [searchQuery, setSearchQuery] = useState<string>(initial.searchQuery)
  const [statusFilter, setStatusFilter] = useState<StatusFilter>(initial.statusFilter)
  const [sortField, setSortField] = useState<SortField>(initial.sortField)
  const [sortDirection, setSortDirection] = useState<SortDirection>(initial.sortDirection)
  const [page, setPage] = useState<number>(initial.page)
  const [pageSize, setPageSize] = useState<number>(initial.pageSize)
  const [pageAnnouncement, setPageAnnouncement] = useState<string>('')

  const [alertVisible, setAlertVisible] = useState<boolean>(true)
  const [selectedBatchId, setSelectedBatchId] = useState<string | null>(null)
  const [newPayoutOpen, setNewPayoutOpen] = useState<boolean>(false)
  const [preselectedMerchant, setPreselectedMerchant] = useState<string | null>(null)
  const [toasts, setToasts] = useState<ToastItem[]>([])
  const [isScrolled, setIsScrolled] = useState<boolean>(false)
  const [nowMs, setNowMs] = useState<number>(REFERENCE_NOW_MS)

  const batchSeqRef = useRef<number>(420)
  const toastSeqRef = useRef<number>(1)
  const envSelectId = useId()

  // Track sticky header scroll separation
  useEffect(() => {
    const onScroll = () => {
      setIsScrolled(window.scrollY > 8)
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  // Sync interactive table/workspace state cleanly to URL query params
  useEffect(() => {
    const params = new URLSearchParams()
    if (section !== 'settlements') params.set('section', section)
    if (environment !== 'Production') params.set('env', environment)
    if (windowRange !== '30d') params.set('window', windowRange)
    if (statusFilter !== 'All') params.set('status', statusFilter)
    if (searchQuery.trim()) params.set('q', searchQuery.trim())
    if (sortField !== 'createdAt' || sortDirection !== 'desc') {
      params.set('sort', `${sortField}:${sortDirection}`)
    }
    if (page !== 1) params.set('page', String(page))
    if (pageSize !== 10) params.set('pageSize', String(pageSize))

    const queryString = params.toString()
    const nextUrl = queryString ? `${window.location.pathname}?${queryString}` : window.location.pathname
    window.history.replaceState(null, '', nextUrl)
  }, [section, environment, windowRange, statusFilter, searchQuery, sortField, sortDirection, page, pageSize])

  const pushToast = (toast: Omit<ToastItem, 'id'>) => {
    const id = `toast-${toastSeqRef.current++}`
    setToasts((prev) => {
      const deduped = prev.filter((item) => item.title !== toast.title || item.detail !== toast.detail)
      return [{ ...toast, id }, ...deduped].slice(0, 3)
    })
  }

  const dismissToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id))
  }

  // Filter counts across search-matched or full dataset
  const searchMatchedBatches = useMemo(() => {
    const needle = normalizeSearchText(searchQuery)
    if (!needle) return batches
    return batches.filter((batch) => {
      const haystack = normalizeSearchText(
        `${batch.merchant} ${batch.id} ${batch.reference ?? ''} ${batch.corridor}`
      )
      return haystack.includes(needle)
    })
  }, [batches, searchQuery])

  const statusCounts = useMemo<Record<StatusFilter, number>>(() => {
    const counts: Record<StatusFilter, number> = {
      All: searchMatchedBatches.length,
      Settled: 0,
      Processing: 0,
      Failed: 0,
    }
    for (const batch of searchMatchedBatches) {
      counts[batch.status] += 1
    }
    return counts
  }, [searchMatchedBatches])

  const filteredBatches = useMemo(() => {
    if (statusFilter === 'All') return searchMatchedBatches
    return searchMatchedBatches.filter((batch) => batch.status === statusFilter)
  }, [searchMatchedBatches, statusFilter])

  const sortedBatches = useMemo(() => {
    const dir = sortDirection === 'asc' ? 1 : -1
    return [...filteredBatches].sort((a, b) => {
      let cmp = 0
      if (sortField === 'merchant') {
        cmp = a.merchant.localeCompare(b.merchant)
      } else if (sortField === 'corridor') {
        cmp = a.corridor.localeCompare(b.corridor)
      } else if (sortField === 'amount') {
        cmp = a.amount - b.amount
      } else if (sortField === 'status') {
        cmp = STATUS_ORDER[a.status] - STATUS_ORDER[b.status]
      } else {
        cmp = new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
      }
      if (cmp !== 0) return cmp * dir
      // Deterministic secondary tie-breaker by Batch ID
      return b.id.localeCompare(a.id)
    })
  }, [filteredBatches, sortField, sortDirection])

  const totalPages = Math.max(1, Math.ceil(sortedBatches.length / pageSize))
  const safePage = Math.min(page, totalPages)

  useEffect(() => {
    if (page !== safePage) {
      setPage(safePage)
    }
  }, [page, safePage])

  const pagedBatches = useMemo(() => {
    const start = (safePage - 1) * pageSize
    return sortedBatches.slice(start, start + pageSize)
  }, [sortedBatches, safePage, pageSize])

  // Reconciled KPI metrics
  const settledVolume = useMemo(
    () =>
      batches
        .filter((b) => b.status === 'Settled')
        .reduce((sum, b) => sum + b.amount, 0),
    [batches]
  )

  const pendingVolume = useMemo(
    () =>
      batches
        .filter((b) => b.status === 'Processing')
        .reduce((sum, b) => sum + b.amount, 0),
    [batches]
  )

  const settledCount = useMemo(
    () => batches.filter((b) => b.status === 'Settled').length,
    [batches]
  )

  // Trailing 30-day institutional clearing rate (99.4% baseline)
  const successRate = 0.994

  const selectedBatch = useMemo(
    () => batches.find((b) => b.id === selectedBatchId) ?? null,
    [batches, selectedBatchId]
  )

  // Handlers
  const handleSearchChange = (nextQuery: string) => {
    setSearchQuery(nextQuery)
    setPage(1)
  }

  const handleStatusFilterChange = (nextStatus: StatusFilter) => {
    setStatusFilter(nextStatus)
    setPage(1)
  }

  const handleSortToggle = (field: SortField) => {
    if (sortField === field) {
      setSortDirection((prev) => (prev === 'asc' ? 'desc' : 'asc'))
    } else {
      setSortField(field)
      setSortDirection(field === 'createdAt' || field === 'amount' ? 'desc' : 'asc')
    }
    setPage(1)
  }

  const handlePageChange = (nextPage: number) => {
    const bounded = Math.max(1, Math.min(totalPages, nextPage))
    setPage(bounded)
    setPageAnnouncement(`Page ${bounded} of ${totalPages}`)
  }

  const handlePageSizeChange = (nextSize: number) => {
    setPageSize(nextSize)
    setPage(1)
    setPageAnnouncement(`Showing ${nextSize} rows per page`)
  }

  const handleClearFilters = () => {
    setSearchQuery('')
    setStatusFilter('All')
    setPage(1)
  }

  const handleOpenNewPayout = (merchantName?: string) => {
    setPreselectedMerchant(merchantName ?? null)
    setNewPayoutOpen(true)
  }

  const handleSchedulePayout = (submission: NewPayoutSubmission) => {
    const seq = batchSeqRef.current++
    const nowIso = new Date().toISOString()
    const batchId = `BAT-2026-0${seq}`
    const traceNum = 99500 + seq

    const newBatch: PayoutBatch = {
      id: batchId,
      merchant: submission.merchant.name,
      merchantTier: submission.merchant.tier,
      corridor: submission.corridor,
      amount: submission.amount,
      reference: submission.reference,
      status: 'Processing',
      rail: submission.rail,
      createdAt: nowIso,
      clearingPartner: CLEARING_PARTNER_BY_CORRIDOR[submission.corridor],
      traceId: `TRC-${traceNum}-${TRACE_SUFFIX_BY_CORRIDOR[submission.corridor]}`,
      isManual: true,
      auditLog: [
        {
          id: `evt-${seq}-1`,
          timestamp: nowIso,
          actor: 'Treasury Operator',
          summary: `Manual payout scheduled via ${submission.rail} (${formatCorridorDisplay(submission.corridor)}).`,
          tone: 'neutral',
        },
        {
          id: `evt-${seq}-2`,
          timestamp: nowIso,
          actor: 'Compliance Engine',
          summary: 'Beneficiary settlement instructions validated; queued for clearing window.',
          tone: 'success',
        },
      ],
    }

    setNowMs(Date.now())
    setBatches((prev) => [newBatch, ...prev])
    setSection('settlements')
    if (statusFilter !== 'All' && statusFilter !== 'Processing') {
      setStatusFilter('All')
    }
    setSearchQuery('')
    setSortField('createdAt')
    setSortDirection('desc')
    setPage(1)

    pushToast({
      tone: 'success',
      title: `Payout scheduled (${batchId})`,
      detail: `${submission.merchant.name} · ${formatCurrencyExact(submission.amount, true)} via ${submission.rail}`,
      undoLabel: 'Undo',
      onUndo: () => {
        setBatches((prev) => prev.filter((item) => item.id !== batchId))
        setSelectedBatchId((current) => (current === batchId ? null : current))
      },
    })
  }

  const handleRetryBatch = (batchId: string) => {
    const snapshot = batches.find((b) => b.id === batchId)
    if (!snapshot || snapshot.status !== 'Failed') return

    const retryIso = new Date().toISOString()
    setNowMs(Date.now())

    setBatches((prev) =>
      prev.map((item) => {
        if (item.id !== batchId) return item
        return {
          ...item,
          status: 'Processing',
          failureReason: undefined,
          auditLog: [
            ...item.auditLog,
            {
              id: `evt-retry-${Date.now()}`,
              timestamp: retryIso,
              actor: 'Treasury Operator',
              summary: 'Failed batch retried manually and re-queued for corridor clearing.',
              tone: 'success',
            },
          ],
        }
      })
    )

    pushToast({
      tone: 'success',
      title: `Batch ${batchId} re-queued`,
      detail: `${snapshot.merchant} (${formatCurrencyExact(snapshot.amount)}) moved to Processing.`,
      undoLabel: 'Undo',
      onUndo: () => {
        setBatches((prev) => prev.map((item) => (item.id === batchId ? snapshot : item)))
      },
    })
  }

  const handleCancelManualBatch = (batchId: string) => {
    const snapshot = batches.find((b) => b.id === batchId)
    if (!snapshot) return

    setBatches((prev) => prev.filter((item) => item.id !== batchId))
    pushToast({
      tone: 'info',
      title: `Payout ${batchId} cancelled`,
      detail: `${snapshot.merchant} (${formatCurrencyExact(snapshot.amount)}) removed from pending queue.`,
      undoLabel: 'Undo',
      onUndo: () => {
        setBatches((prev) => [snapshot, ...prev])
      },
    })
  }

  const handleToggleRule = (ruleId: string) => {
    const previous = rules.find((r) => r.id === ruleId)
    if (!previous) return
    const nextEnabled = !previous.enabled
    const updatedIso = new Date().toISOString()

    setNowMs(Date.now())
    setRules((prev) =>
      prev.map((r) =>
        r.id === ruleId ? { ...r, enabled: nextEnabled, updatedAt: updatedIso } : r
      )
    )

    pushToast({
      tone: 'info',
      title: nextEnabled ? 'Treasury rule enabled' : 'Treasury rule paused',
      detail: previous.name,
      undoLabel: 'Undo',
      onUndo: () => {
        setRules((prev) => prev.map((r) => (r.id === ruleId ? previous : r)))
      },
    })
  }

  const chartData = VOLUME_SERIES[windowRange]
  const isFiltered = searchQuery.trim().length > 0 || statusFilter !== 'All'

  const pageMeta =
    section === 'settlements'
      ? {
          title: 'Settlements',
          subtitle: 'Monitor merchant clearing volume, review payout batches, and release manual disbursements.',
        }
      : section === 'merchants'
        ? {
            title: 'Merchants',
            subtitle: 'Verified Enterprise and Growth payout accounts across active settlement corridors.',
          }
        : {
            title: 'Rules',
            subtitle: 'Approval thresholds, corridor latency protection, and automated fee netting controls.',
          }

  return (
    <div className="app-shell">
      <a href="#workspace-main" className="skip-link">
        Skip to workspace content
      </a>

      <header className="topbar" data-scrolled={isScrolled ? 'true' : 'false'}>
        <div className="topbar__inner">
          <div className="topbar__brand-row">
            <a
              href="#settlements"
              className="brand-link"
              onClick={(e) => {
                e.preventDefault()
                setSection('settlements')
              }}
            >
              <BrandLogo />
            </a>

            <button
              type="button"
              className="btn btn--primary topbar__cta-mobile"
              onClick={() => handleOpenNewPayout()}
            >
              <Plus size={16} aria-hidden="true" />
              <span>New payout</span>
            </button>
          </div>

          <div className="topbar__secondary-row">
            <nav className="topbar__nav" aria-label="Workspace sections">
              {(
                [
                  { id: 'settlements', label: 'Settlements' },
                  { id: 'merchants', label: 'Merchants' },
                  { id: 'rules', label: 'Rules' },
                ] as const
              ).map((item) => (
                <a
                  key={item.id}
                  href={`#${item.id}`}
                  className={`nav-link${section === item.id ? ' is-current' : ''}`}
                  aria-current={section === item.id ? 'page' : undefined}
                  onClick={(e) => {
                    e.preventDefault()
                    setSection(item.id)
                  }}
                >
                  {item.label}
                </a>
              ))}
            </nav>

            <div className="topbar__actions">
              <div className="env-control">
                <label htmlFor={envSelectId} className="env-control__label">
                  Environment
                </label>
                <select
                  id={envSelectId}
                  className={`native-select native-select--env${environment === 'Sandbox' ? ' is-sandbox' : ''}`}
                  value={environment}
                  onChange={(e) => {
                    const nextEnv = e.target.value as EnvironmentMode
                    setEnvironment(nextEnv)
                    pushToast({
                      tone: 'info',
                      title: `Switched to ${nextEnv}`,
                      detail:
                        nextEnv === 'Sandbox'
                          ? 'Simulated ledger mode active; disbursements do not settle live funds.'
                          : 'Live treasury clearing rails connected.',
                    })
                  }}
                >
                  <option value="Production">Production</option>
                  <option value="Sandbox">Sandbox</option>
                </select>
              </div>

              <button
                type="button"
                className="btn btn--primary topbar__cta-desktop"
                onClick={() => handleOpenNewPayout()}
              >
                <Plus size={16} aria-hidden="true" />
                <span>New payout</span>
              </button>
            </div>
          </div>
        </div>
      </header>

      <main id="workspace-main" className="workspace">
        <div className="workspace__header">
          <div className="workspace__title-block">
            <h1 className="workspace__title">{pageMeta.title}</h1>
            <p className="workspace__subtitle">{pageMeta.subtitle}</p>
          </div>
        </div>

        {environment === 'Sandbox' && (
          <div className="banner banner--info" role="status">
            <Info size={18} className="banner__icon" aria-hidden="true" />
            <div className="banner__content">
              <strong className="banner__label">Sandbox environment:</strong>{' '}
              <span>
                Payouts scheduled or retried in this mode simulate rail clearing without moving live treasury funds.
              </span>
            </div>
          </div>
        )}

        {alertVisible && (
          <div className="banner banner--warning" role="alert">
            <AlertTriangle size={18} className="banner__icon" aria-hidden="true" />
            <div className="banner__content">
              <strong className="banner__label">Corridor delay:</strong>{' '}
              <span>
                <span translate="no">US → JP</span> is experiencing elevated settlement delays (+45 min clearing window via Zengin gateway). Scheduled payouts remain queued.
              </span>
            </div>
            <button
              type="button"
              className="banner__dismiss"
              aria-label="Dismiss US to JP corridor delay alert"
              onClick={() => setAlertVisible(false)}
            >
              <X size={16} aria-hidden="true" />
            </button>
          </div>
        )}

        {section === 'settlements' && (
          <>
            <section className="kpi-strip" aria-label="Operational settlement summary">
              <div className="kpi-cell">
                <span className="kpi-cell__label">Total settled volume</span>
                <strong className="kpi-cell__value tabular">
                  {formatCurrencyExact(settledVolume)}
                </strong>
                <span className="kpi-cell__meta">
                  {formatInteger(settledCount)} settled batches incl. fee adjustments
                </span>
              </div>

              <div className="kpi-cell">
                <span className="kpi-cell__label">Pending volume</span>
                <strong
                  className="kpi-cell__value tabular"
                  title={`Exact pending volume: ${formatCurrencyExact(pendingVolume)}`}
                  aria-label={`${formatCurrencyCompact(pendingVolume)}, exact value ${formatCurrencyExact(pendingVolume)}`}
                >
                  {formatCurrencyCompact(pendingVolume)}
                </strong>
                <span className="kpi-cell__meta tabular">
                  Exact {formatCurrencyExact(pendingVolume)} in clearing queue
                </span>
              </div>

              <div className="kpi-cell">
                <span className="kpi-cell__label">Settlement success rate</span>
                <strong className="kpi-cell__value tabular">{formatPercent(successRate)}</strong>
                <span className="kpi-cell__meta">Trailing 30d institutional rail accuracy</span>
              </div>

              <div className="kpi-cell">
                <span className="kpi-cell__label">Active batches</span>
                <strong className="kpi-cell__value tabular">
                  {formatInteger(filteredBatches.length)}
                </strong>
                <span className="kpi-cell__meta">
                  {isFiltered
                    ? `Filtered from ${formatInteger(batches.length)} total batches`
                    : 'Across 4 active settlement corridors'}
                </span>
              </div>
            </section>

            <VolumeChart
              windowRange={windowRange}
              onWindowChange={setWindowRange}
              points={chartData.points}
              targetVolume={chartData.target}
              corridors={CORRIDOR_HEALTH}
            />

            <BatchesTable
              batches={pagedBatches}
              totalUnfilteredCount={batches.length}
              totalFilteredCount={filteredBatches.length}
              statusCounts={statusCounts}
              searchQuery={searchQuery}
              onSearchChange={handleSearchChange}
              statusFilter={statusFilter}
              onStatusFilterChange={handleStatusFilterChange}
              sortField={sortField}
              sortDirection={sortDirection}
              onSortToggle={handleSortToggle}
              page={safePage}
              pageSize={pageSize}
              totalPages={totalPages}
              onPageChange={handlePageChange}
              onPageSizeChange={handlePageSizeChange}
              onClearFilters={handleClearFilters}
              onSelectBatch={(batch) => setSelectedBatchId(batch.id)}
              onOpenNewPayout={() => handleOpenNewPayout()}
              selectedBatchId={selectedBatchId}
              nowMs={nowMs}
              pageAnnouncement={pageAnnouncement}
            />
          </>
        )}

        {section === 'merchants' && (
          <MerchantsView
            merchants={MERCHANT_ACCOUNTS}
            onScheduleForMerchant={(merchantName) => handleOpenNewPayout(merchantName)}
          />
        )}

        {section === 'rules' && (
          <RulesView rules={rules} onToggleRule={handleToggleRule} nowMs={nowMs} />
        )}
      </main>

      <footer className="workspace-footer">
        <div className="workspace-footer__inner">
          <span translate="no">LedgerPulse Treasury Ops</span>
          <span>Clearing ledger reconciled in USD · Local operational console</span>
        </div>
      </footer>

      <BatchDetailDialog
        batch={selectedBatch}
        onClose={() => setSelectedBatchId(null)}
        onRetryBatch={handleRetryBatch}
        onCancelManualBatch={handleCancelManualBatch}
      />

      <NewPayoutModal
        open={newPayoutOpen}
        merchants={MERCHANT_ACCOUNTS}
        initialMerchantName={preselectedMerchant}
        onClose={() => setNewPayoutOpen(false)}
        onSubmit={handleSchedulePayout}
      />

      <ToastStack toasts={toasts} onDismiss={dismissToast} />
    </div>
  )
}
