import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Search,
  X,
} from 'lucide-react'
import type { BatchStatus, PayoutBatch, SortColumn, SortDirection } from '../types'
import { formatCurrency, formatExactTimestamp, formatInteger } from '../utils'

interface PayoutTableProps {
  batches: PayoutBatch[]
  totalFilteredCount: number
  searchQuery: string
  onSearchChange: (q: string) => void
  statusFilter: 'All' | BatchStatus
  onStatusFilterChange: (s: 'All' | BatchStatus) => void
  sortColumn: SortColumn
  sortDirection: SortDirection
  onSort: (col: SortColumn) => void
  page: number
  pageSize: number
  totalPages: number
  onPageChange: (p: number) => void
  onPageSizeChange: (size: number) => void
  selectedBatchId: string | null
  onSelectBatch: (batch: PayoutBatch) => void
  statusCounts: Record<'All' | BatchStatus, number>
}

const STATUS_OPTIONS: Array<'All' | BatchStatus> = ['All', 'Settled', 'Processing', 'Failed']
const PAGE_SIZES = [5, 10, 25]

export function PayoutTable({
  batches,
  totalFilteredCount,
  searchQuery,
  onSearchChange,
  statusFilter,
  onStatusFilterChange,
  sortColumn,
  sortDirection,
  onSort,
  page,
  pageSize,
  totalPages,
  onPageChange,
  onPageSizeChange,
  selectedBatchId,
  onSelectBatch,
  statusCounts,
}: PayoutTableProps) {
  const startIndex = totalFilteredCount === 0 ? 0 : (page - 1) * pageSize + 1
  const endIndex = Math.min(page * pageSize, totalFilteredCount)

  const getAriaSort = (col: SortColumn): 'ascending' | 'descending' | 'none' => {
    if (sortColumn !== col) return 'none'
    return sortDirection === 'asc' ? 'ascending' : 'descending'
  }

  const renderSortIcon = (col: SortColumn) => {
    if (sortColumn !== col) {
      return <ArrowUpDown size={13} aria-hidden="true" className="sort-icon-idle" />
    }
    return sortDirection === 'asc' ? (
      <ArrowUp size={13} aria-hidden="true" className="sort-icon-active" />
    ) : (
      <ArrowDown size={13} aria-hidden="true" className="sort-icon-active" />
    )
  }

  const handleRowClick = (e: React.MouseEvent<HTMLTableRowElement>, batch: PayoutBatch) => {
    if ((e.target as HTMLElement).closest('button, a')) {
      return
    }
    if (typeof window !== 'undefined' && window.getSelection()?.toString()) {
      return
    }
    onSelectBatch(batch)
  }

  return (
    <section className="panel table-panel" aria-labelledby="payout-batches-heading">
      <div className="table-toolbar">
        <div className="table-heading">
          <h2 id="payout-batches-heading" className="panel-title">
            Payout Batches
          </h2>
          <span className="count-pill tabular-nums">{formatInteger(totalFilteredCount)}</span>
        </div>

        <div className="table-filters">
          <div className="search-box">
            <label htmlFor="batch-search" className="sr-only">
              Search payout batches by merchant, batch ID, or reference
            </label>
            <Search size={15} aria-hidden="true" className="search-icon" />
            <input
              id="batch-search"
              name="q"
              type="search"
              autoComplete="off"
              spellCheck={false}
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search merchant, LP-9421, or ref…"
              className="search-input"
            />
            {searchQuery && (
              <button
                type="button"
                className="search-clear"
                onClick={() => onSearchChange('')}
                aria-label="Clear search query"
              >
                <X size={14} aria-hidden="true" />
              </button>
            )}
          </div>

          <div className="status-pills" role="group" aria-label="Filter batches by status">
            {STATUS_OPTIONS.map((status) => (
              <button
                key={status}
                type="button"
                className={`filter-pill ${statusFilter === status ? 'active' : ''}`}
                aria-pressed={statusFilter === status}
                onClick={() => onStatusFilterChange(status)}
              >
                <span>{status}</span>
                <span className="filter-pill-count tabular-nums">
                  {formatInteger(statusCounts[status])}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="table-scroll">
        <table className="payout-table">
          <thead>
            <tr>
              <th scope="col" aria-sort={getAriaSort('merchant')}>
                <button type="button" className="sort-btn" onClick={() => onSort('merchant')}>
                  <span>Merchant / Batch ID</span>
                  {renderSortIcon('merchant')}
                </button>
              </th>
              <th scope="col" aria-sort={getAriaSort('corridor')}>
                <button type="button" className="sort-btn" onClick={() => onSort('corridor')}>
                  <span>Corridor</span>
                  {renderSortIcon('corridor')}
                </button>
              </th>
              <th scope="col" className="align-right" aria-sort={getAriaSort('amount')}>
                <button
                  type="button"
                  className="sort-btn sort-btn-right"
                  onClick={() => onSort('amount')}
                >
                  <span>Amount</span>
                  {renderSortIcon('amount')}
                </button>
              </th>
              <th scope="col">Reference</th>
              <th scope="col" aria-sort={getAriaSort('status')}>
                <button type="button" className="sort-btn" onClick={() => onSort('status')}>
                  <span>Status</span>
                  {renderSortIcon('status')}
                </button>
              </th>
              <th scope="col" className="align-right" aria-sort={getAriaSort('createdAt')}>
                <button
                  type="button"
                  className="sort-btn sort-btn-right"
                  onClick={() => onSort('createdAt')}
                >
                  <span>Created</span>
                  {renderSortIcon('createdAt')}
                </button>
              </th>
            </tr>
          </thead>
          <tbody>
            {batches.length === 0 ? (
              <tr>
                <td colSpan={6} className="empty-state-cell">
                  <div className="empty-state">
                    <p className="empty-title">No Payout Batches Match Your Filters</p>
                    <p className="empty-desc">
                      Clear your search query or switch the status filter back to All to view available batches.
                    </p>
                    <button
                      type="button"
                      className="btn-secondary"
                      onClick={() => {
                        onSearchChange('')
                        onStatusFilterChange('All')
                      }}
                    >
                      Reset Filters
                    </button>
                  </div>
                </td>
              </tr>
            ) : (
              batches.map((batch) => {
                const isSelected = batch.id === selectedBatchId
                const isNegative = batch.amount < 0

                return (
                  <tr
                    key={batch.id}
                    className={`payout-row ${isSelected ? 'selected' : ''}`}
                    onClick={(e) => handleRowClick(e, batch)}
                  >
                    <td>
                      <button
                        type="button"
                        className="row-trigger-btn"
                        onClick={() => onSelectBatch(batch)}
                        aria-expanded={isSelected}
                        aria-label={`Inspect batch ${batch.id} for ${batch.merchantName}`}
                      >
                        <span className="merchant-name truncate" title={batch.merchantName}>
                          {batch.merchantName}
                        </span>
                        <span className="batch-id" translate="no">
                          {batch.id}
                        </span>
                      </button>
                    </td>
                    <td>
                      <span className="corridor-chip" translate="no">
                        {batch.corridor}
                      </span>
                    </td>
                    <td className="align-right">
                      <span
                        className={`amount-val tabular-nums ${isNegative ? 'amount-negative' : ''}`}
                      >
                        {formatCurrency(batch.amount)}
                      </span>
                      {isNegative && <span className="amount-tag">Adjustment</span>}
                    </td>
                    <td className="ref-cell">
                      {batch.reference ? (
                        <span
                          className="reference-code truncate"
                          translate="no"
                          title={batch.reference}
                        >
                          {batch.reference}
                        </span>
                      ) : (
                        <span className="reference-empty">No reference</span>
                      )}
                    </td>
                    <td>
                      <span className={`status-badge status-${batch.status.toLowerCase()}`}>
                        <span className="status-dot" aria-hidden="true" />
                        {batch.status}
                      </span>
                    </td>
                    <td className="align-right">
                      <time
                        dateTime={batch.createdAt}
                        className="time-relative tabular-nums"
                        title={formatExactTimestamp(batch.createdAt)}
                      >
                        {batch.relativeTime}
                      </time>
                    </td>
                  </tr>
                )
              })
            )}
          </tbody>
        </table>
      </div>

      <div className="pagination-bar">
        <div className="pagination-summary tabular-nums" aria-live="polite">
          Showing <strong>{formatInteger(startIndex)}</strong>–
          <strong>{formatInteger(endIndex)}</strong> of{' '}
          <strong>{formatInteger(totalFilteredCount)}</strong> batches
        </div>

        <div className="pagination-controls">
          <div className="page-size-control">
            <label htmlFor="page-size-select">Rows</label>
            <select
              id="page-size-select"
              name="pageSize"
              autoComplete="off"
              value={pageSize}
              onChange={(e) => onPageSizeChange(Number(e.target.value))}
              className="page-size-select"
            >
              {PAGE_SIZES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          <nav className="page-buttons" aria-label="Table pagination">
            <button
              type="button"
              className="page-btn"
              disabled={page <= 1}
              onClick={() => onPageChange(page - 1)}
            >
              <ChevronLeft size={15} aria-hidden="true" />
              <span>Previous</span>
            </button>

            <div className="page-numbers">
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((num) => (
                <button
                  key={num}
                  type="button"
                  className={`page-num-btn tabular-nums ${page === num ? 'active' : ''}`}
                  aria-label={`Page ${num}`}
                  aria-current={page === num ? 'page' : undefined}
                  onClick={() => onPageChange(num)}
                >
                  {num}
                </button>
              ))}
            </div>

            <button
              type="button"
              className="page-btn"
              disabled={page >= totalPages}
              onClick={() => onPageChange(page + 1)}
            >
              <span>Next</span>
              <ChevronRight size={15} aria-hidden="true" />
            </button>
          </nav>
        </div>
      </div>
    </section>
  )
}
