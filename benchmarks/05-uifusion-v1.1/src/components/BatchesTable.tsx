import { useId } from 'react'
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Search,
  X,
} from 'lucide-react'
import type {
  BatchStatus,
  PayoutBatch,
  SortDirection,
  SortField,
  StatusFilter,
} from '../types'
import {
  formatCorridorDisplay,
  formatCurrencyExact,
  formatExactDateTime,
  formatInteger,
  formatRelativeTime,
} from '../utils/format'

interface BatchesTableProps {
  batches: PayoutBatch[]
  totalUnfilteredCount: number
  totalFilteredCount: number
  statusCounts: Record<StatusFilter, number>
  searchQuery: string
  onSearchChange: (value: string) => void
  statusFilter: StatusFilter
  onStatusFilterChange: (next: StatusFilter) => void
  sortField: SortField
  sortDirection: SortDirection
  onSortToggle: (field: SortField) => void
  page: number
  pageSize: number
  totalPages: number
  onPageChange: (nextPage: number) => void
  onPageSizeChange: (nextSize: number) => void
  onClearFilters: () => void
  onSelectBatch: (batch: PayoutBatch) => void
  onOpenNewPayout: () => void
  selectedBatchId: string | null
  nowMs: number
  pageAnnouncement: string
}

const STATUS_FILTERS: StatusFilter[] = ['All', 'Settled', 'Processing', 'Failed']
const PAGE_SIZES = [5, 10, 25]

function StatusCell({ status }: { status: BatchStatus }) {
  if (status === 'Settled') {
    return (
      <span className="status-pill status-pill--success">
        <CheckCircle2 size={14} aria-hidden="true" />
        <span>Settled</span>
      </span>
    )
  }
  if (status === 'Processing') {
    return (
      <span className="status-pill status-pill--info">
        <Clock size={14} aria-hidden="true" />
        <span>Processing</span>
      </span>
    )
  }
  return (
    <span className="status-pill status-pill--error">
      <AlertCircle size={14} aria-hidden="true" />
      <span>Failed</span>
    </span>
  )
}

function SortIcon({ active, direction }: { active: boolean; direction: SortDirection }) {
  if (!active) {
    return <ArrowUpDown size={14} className="sort-icon sort-icon--idle" aria-hidden="true" />
  }
  return direction === 'asc' ? (
    <ArrowUp size={14} className="sort-icon sort-icon--active" aria-hidden="true" />
  ) : (
    <ArrowDown size={14} className="sort-icon sort-icon--active" aria-hidden="true" />
  )
}

function getPageNumbers(current: number, total: number): (number | 'ellipsis')[] {
  if (total <= 7) {
    return Array.from({ length: total }, (_, idx) => idx + 1)
  }
  const pages: (number | 'ellipsis')[] = [1]
  if (current > 3) pages.push('ellipsis')
  const start = Math.max(2, current - 1)
  const end = Math.min(total - 1, current + 1)
  for (let p = start; p <= end; p += 1) {
    pages.push(p)
  }
  if (current < total - 2) pages.push('ellipsis')
  pages.push(total)
  return pages
}

export function BatchesTable({
  batches,
  totalUnfilteredCount,
  totalFilteredCount,
  statusCounts,
  searchQuery,
  onSearchChange,
  statusFilter,
  onStatusFilterChange,
  sortField,
  sortDirection,
  onSortToggle,
  page,
  pageSize,
  totalPages,
  onPageChange,
  onPageSizeChange,
  onClearFilters,
  onSelectBatch,
  onOpenNewPayout,
  selectedBatchId,
  nowMs,
  pageAnnouncement,
}: BatchesTableProps) {
  const headingId = useId()
  const searchId = useId()
  const pageSizeId = useId()

  const startIdx = totalFilteredCount === 0 ? 0 : (page - 1) * pageSize + 1
  const endIdx = Math.min(page * pageSize, totalFilteredCount)

  const getAriaSort = (field: SortField): 'ascending' | 'descending' | 'none' => {
    if (sortField !== field) return 'none'
    return sortDirection === 'asc' ? 'ascending' : 'descending'
  }

  const pageNumbers = getPageNumbers(page, totalPages)

  return (
    <section className="panel table-panel" aria-labelledby={headingId}>
      <div className="panel__header table-panel__header">
        <div className="panel__title-group">
          <h2 id={headingId} className="panel__title">
            Payout batches
          </h2>
          <p className="panel__subtitle">
            Select any batch row to inspect clearing events or retry failed disbursements
          </p>
        </div>

        <div className="table-toolbar">
          <div className="search-field">
            <label htmlFor={searchId} className="sr-only">
              Search payout batches by merchant, batch ID, or reference
            </label>
            <Search size={16} className="search-field__icon" aria-hidden="true" />
            <input
              id={searchId}
              type="search"
              className="search-field__input"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search merchant, batch ID, or reference…"
              spellCheck={false}
              autoComplete="off"
            />
            {searchQuery.length > 0 && (
              <button
                type="button"
                className="search-field__clear"
                aria-label="Clear search query"
                onClick={() => onSearchChange('')}
              >
                <X size={14} aria-hidden="true" />
              </button>
            )}
          </div>

          <fieldset className="segmented-fieldset filter-fieldset">
            <legend className="sr-only">Filter payout batches by status</legend>
            <div className="segmented segmented--filter">
              {STATUS_FILTERS.map((option) => {
                const checked = statusFilter === option
                return (
                  <label
                    key={option}
                    className={`segmented__option${checked ? ' is-active' : ''}`}
                  >
                    <input
                      type="radio"
                      name="batch-status-filter"
                      value={option}
                      checked={checked}
                      onChange={() => onStatusFilterChange(option)}
                    />
                    <span className="segmented__label">
                      <span>{option}</span>{' '}
                      <span className="segmented__count tabular">{statusCounts[option]}</span>
                    </span>
                  </label>
                )
              })}
            </div>
          </fieldset>
        </div>
      </div>

      {totalUnfilteredCount === 0 ? (
        <div className="empty-state">
          <h3 className="empty-state__title">No payout batches yet</h3>
          <p className="empty-state__copy">
            Schedule your first disbursement to populate the settlement ledger.
          </p>
          <button type="button" className="btn btn--primary" onClick={onOpenNewPayout}>
            New payout
          </button>
        </div>
      ) : totalFilteredCount === 0 ? (
        <div className="empty-state">
          <h3 className="empty-state__title">No matching payout batches</h3>
          <p className="empty-state__copy">
            No records match the current search or status filter. Clear filters to view all{' '}
            {formatInteger(totalUnfilteredCount)} batches.
          </p>
          <button type="button" className="btn btn--secondary" onClick={onClearFilters}>
            Clear filters
          </button>
        </div>
      ) : (
        <div
          className="table-wrap"
          role="region"
          aria-labelledby={headingId}
          tabIndex={0}
        >
          <table className="batches-table">
            <caption className="sr-only">
              Payout batches ledger showing merchant, batch ID, corridor, amount, reference note,
              settlement status, and created timestamp
            </caption>
            <thead>
              <tr>
                <th scope="col" aria-sort={getAriaSort('merchant')}>
                  <button
                    type="button"
                    className="sort-btn"
                    onClick={() => onSortToggle('merchant')}
                  >
                    <span>Merchant / Batch ID</span>
                    <SortIcon active={sortField === 'merchant'} direction={sortDirection} />
                  </button>
                </th>
                <th scope="col" aria-sort={getAriaSort('corridor')}>
                  <button
                    type="button"
                    className="sort-btn"
                    onClick={() => onSortToggle('corridor')}
                  >
                    <span>Corridor</span>
                    <SortIcon active={sortField === 'corridor'} direction={sortDirection} />
                  </button>
                </th>
                <th scope="col" className="col-num" aria-sort={getAriaSort('amount')}>
                  <button
                    type="button"
                    className="sort-btn sort-btn--right"
                    onClick={() => onSortToggle('amount')}
                  >
                    <span>Amount</span>
                    <SortIcon active={sortField === 'amount'} direction={sortDirection} />
                  </button>
                </th>
                <th scope="col">
                  <span className="th-static">Reference note</span>
                </th>
                <th scope="col" aria-sort={getAriaSort('status')}>
                  <button
                    type="button"
                    className="sort-btn"
                    onClick={() => onSortToggle('status')}
                  >
                    <span>Status</span>
                    <SortIcon active={sortField === 'status'} direction={sortDirection} />
                  </button>
                </th>
                <th scope="col" className="col-time" aria-sort={getAriaSort('createdAt')}>
                  <button
                    type="button"
                    className="sort-btn sort-btn--right"
                    onClick={() => onSortToggle('createdAt')}
                  >
                    <span>Created</span>
                    <SortIcon active={sortField === 'createdAt'} direction={sortDirection} />
                  </button>
                </th>
              </tr>
            </thead>
            <tbody>
              {batches.map((batch) => {
                const isNegative = batch.amount < 0
                const isSelected = selectedBatchId === batch.id
                const exactTimestamp = formatExactDateTime(batch.createdAt)
                const relativeTimestamp = formatRelativeTime(batch.createdAt, nowMs)

                return (
                  <tr
                    key={batch.id}
                    className={`batch-row${isSelected ? ' is-selected' : ''}`}
                    onClick={(event) => {
                      const selection = window.getSelection()?.toString()
                      if (selection && selection.trim().length > 0) return
                      const target = event.target as HTMLElement | null
                      if (target?.closest('button, a, input, select')) return
                      onSelectBatch(batch)
                    }}
                  >
                    <th scope="row" className="cell-merchant">
                      <button
                        type="button"
                        className="row-trigger"
                        aria-label={`Inspect batch ${batch.id} for ${batch.merchant}`}
                        onClick={() => onSelectBatch(batch)}
                      >
                        <span className="row-trigger__merchant">{batch.merchant}</span>
                        <span className="row-trigger__id tabular" translate="no">
                          {batch.id}
                        </span>
                      </button>
                    </th>

                    <td className="cell-corridor">
                      <span className="corridor-tag" translate="no">
                        {formatCorridorDisplay(batch.corridor)}
                      </span>
                    </td>

                    <td className={`cell-amount tabular${isNegative ? ' is-negative' : ''}`}>
                      {formatCurrencyExact(batch.amount)}
                    </td>

                    <td className="cell-reference">
                      {batch.reference ? (
                        <span className="reference-text" title={batch.reference}>
                          {batch.reference}
                        </span>
                      ) : (
                        <span className="cell-empty" aria-label="No reference note">
                          —
                        </span>
                      )}
                    </td>

                    <td className="cell-status">
                      <StatusCell status={batch.status} />
                    </td>

                    <td className="cell-time">
                      <time
                        dateTime={batch.createdAt}
                        title={exactTimestamp}
                        className="time-label tabular"
                      >
                        {relativeTimestamp}
                      </time>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      <div className="table-footer">
        <div className="table-footer__summary tabular">
          {totalFilteredCount === 0
            ? 'Showing 0 batches'
            : `Showing ${formatInteger(startIdx)}–${formatInteger(endIdx)} of ${formatInteger(totalFilteredCount)} batches`}
        </div>

        <div className="table-footer__controls">
          <div className="page-size-control">
            <label htmlFor={pageSizeId} className="page-size-control__label">
              Rows per page
            </label>
            <select
              id={pageSizeId}
              className="native-select native-select--compact"
              value={pageSize}
              onChange={(e) => onPageSizeChange(Number(e.target.value))}
            >
              {PAGE_SIZES.map((size) => (
                <option key={size} value={size}>
                  {size}
                </option>
              ))}
            </select>
          </div>

          <nav className="pagination" aria-label="Payout batches pagination">
            <button
              type="button"
              className="page-btn"
              disabled={page <= 1 || totalFilteredCount === 0}
              onClick={() => onPageChange(page - 1)}
              aria-label="Previous page"
            >
              <ChevronLeft size={16} aria-hidden="true" />
              <span className="page-btn__text">Previous</span>
            </button>

            <div className="pagination__numbers">
              {pageNumbers.map((item, idx) =>
                item === 'ellipsis' ? (
                  <span key={`ellipsis-${idx}`} className="page-ellipsis" aria-hidden="true">
                    …
                  </span>
                ) : (
                  <button
                    key={item}
                    type="button"
                    className={`page-num${item === page ? ' is-current' : ''}`}
                    aria-current={item === page ? 'page' : undefined}
                    onClick={() => onPageChange(item)}
                  >
                    {item}
                  </button>
                )
              )}
            </div>

            <span className="pagination__mobile-status tabular">
              Page {totalFilteredCount === 0 ? 0 : page} of {totalFilteredCount === 0 ? 0 : totalPages}
            </span>

            <button
              type="button"
              className="page-btn"
              disabled={page >= totalPages || totalFilteredCount === 0}
              onClick={() => onPageChange(page + 1)}
              aria-label="Next page"
            >
              <span className="page-btn__text">Next</span>
              <ChevronRight size={16} aria-hidden="true" />
            </button>
          </nav>
        </div>

        <span className="sr-only" aria-live="polite">
          {pageAnnouncement}
        </span>
      </div>
    </section>
  )
}
