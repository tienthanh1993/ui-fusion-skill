import { useId, useMemo, useState } from 'react'
import { ArrowDown, ArrowUp, ArrowUpDown, CheckCircle2, Clock } from 'lucide-react'
import type { MerchantAccount, SortDirection } from '../types'
import { formatCorridorDisplay, formatCurrencyExact, formatInteger } from '../utils/format'

interface MerchantsViewProps {
  merchants: MerchantAccount[]
  onScheduleForMerchant: (merchantName: string) => void
}

type MerchantSortField = 'name' | 'tier' | 'defaultCorridor' | 'settled30d' | 'accountStatus'

function SortGlyph({ active, direction }: { active: boolean; direction: SortDirection }) {
  if (!active) {
    return <ArrowUpDown size={14} className="sort-icon sort-icon--idle" aria-hidden="true" />
  }
  return direction === 'asc' ? (
    <ArrowUp size={14} className="sort-icon sort-icon--active" aria-hidden="true" />
  ) : (
    <ArrowDown size={14} className="sort-icon sort-icon--active" aria-hidden="true" />
  )
}

export function MerchantsView({ merchants, onScheduleForMerchant }: MerchantsViewProps) {
  const headingId = useId()
  const [sortField, setSortField] = useState<MerchantSortField>('settled30d')
  const [sortDirection, setSortDirection] = useState<SortDirection>('desc')

  const enterpriseCount = merchants.filter((m) => m.tier === 'Enterprise').length
  const total30d = merchants.reduce((sum, m) => sum + m.settled30d, 0)

  const sortedMerchants = useMemo(() => {
    const dir = sortDirection === 'asc' ? 1 : -1
    return [...merchants].sort((a, b) => {
      let cmp = 0
      if (sortField === 'settled30d') {
        cmp = a.settled30d - b.settled30d
      } else {
        cmp = a[sortField].localeCompare(b[sortField])
      }
      if (cmp !== 0) return cmp * dir
      return a.id.localeCompare(b.id)
    })
  }, [merchants, sortField, sortDirection])

  const handleSort = (field: MerchantSortField) => {
    if (sortField === field) {
      setSortDirection((prev) => (prev === 'asc' ? 'desc' : 'asc'))
    } else {
      setSortField(field)
      setSortDirection(field === 'settled30d' ? 'desc' : 'asc')
    }
  }

  const getAriaSort = (field: MerchantSortField): 'ascending' | 'descending' | 'none' => {
    if (sortField !== field) return 'none'
    return sortDirection === 'asc' ? 'ascending' : 'descending'
  }

  return (
    <section className="panel table-panel" aria-labelledby={headingId}>
      <div className="panel__header">
        <div className="panel__title-group">
          <h2 id={headingId} className="panel__title">
            Active settlement accounts
          </h2>
          <p className="panel__subtitle">
            {formatInteger(merchants.length)} onboarded accounts ({formatInteger(enterpriseCount)}{' '}
            Enterprise, {formatInteger(merchants.length - enterpriseCount)} Growth) ·{' '}
            {formatCurrencyExact(total30d)} trailing 30-day volume
          </p>
        </div>
      </div>

      <div className="table-wrap" role="region" aria-labelledby={headingId} tabIndex={0}>
        <table className="batches-table">
          <caption className="sr-only">
            Onboarded merchant accounts with tier, default corridor, trailing volume, cadence, and status
          </caption>
          <thead>
            <tr>
              <th scope="col" aria-sort={getAriaSort('name')}>
                <button type="button" className="sort-btn" onClick={() => handleSort('name')}>
                  <span>Merchant / Account ID</span>
                  <SortGlyph active={sortField === 'name'} direction={sortDirection} />
                </button>
              </th>
              <th scope="col" aria-sort={getAriaSort('tier')}>
                <button type="button" className="sort-btn" onClick={() => handleSort('tier')}>
                  <span>Tier</span>
                  <SortGlyph active={sortField === 'tier'} direction={sortDirection} />
                </button>
              </th>
              <th scope="col" aria-sort={getAriaSort('defaultCorridor')}>
                <button
                  type="button"
                  className="sort-btn"
                  onClick={() => handleSort('defaultCorridor')}
                >
                  <span>Default corridor</span>
                  <SortGlyph active={sortField === 'defaultCorridor'} direction={sortDirection} />
                </button>
              </th>
              <th scope="col" className="col-num" aria-sort={getAriaSort('settled30d')}>
                <button
                  type="button"
                  className="sort-btn sort-btn--right"
                  onClick={() => handleSort('settled30d')}
                >
                  <span>30d settled</span>
                  <SortGlyph active={sortField === 'settled30d'} direction={sortDirection} />
                </button>
              </th>
              <th scope="col">
                <span className="th-static">Payout cadence</span>
              </th>
              <th scope="col" aria-sort={getAriaSort('accountStatus')}>
                <button
                  type="button"
                  className="sort-btn"
                  onClick={() => handleSort('accountStatus')}
                >
                  <span>Status</span>
                  <SortGlyph active={sortField === 'accountStatus'} direction={sortDirection} />
                </button>
              </th>
              <th scope="col" className="col-time">
                <span className="th-static th-static--right">Action</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {sortedMerchants.map((merchant) => (
              <tr key={merchant.id} className="batch-row">
                <th scope="row" className="cell-merchant">
                  <div className="merchant-static">
                    <span className="row-trigger__merchant">{merchant.name}</span>
                    <span className="row-trigger__id tabular" translate="no">
                      {merchant.id}
                    </span>
                  </div>
                </th>
                <td>{merchant.tier}</td>
                <td className="cell-corridor">
                  <span className="corridor-tag" translate="no">
                    {formatCorridorDisplay(merchant.defaultCorridor)}
                  </span>
                </td>
                <td className="cell-amount tabular">{formatCurrencyExact(merchant.settled30d)}</td>
                <td>{merchant.payoutCadence}</td>
                <td className="cell-status">
                  {merchant.accountStatus === 'Verified' ? (
                    <span className="status-pill status-pill--success">
                      <CheckCircle2 size={14} aria-hidden="true" />
                      <span>Verified</span>
                    </span>
                  ) : (
                    <span className="status-pill status-pill--warning">
                      <Clock size={14} aria-hidden="true" />
                      <span>Review</span>
                    </span>
                  )}
                </td>
                <td className="cell-time">
                  <button
                    type="button"
                    className="btn btn--secondary btn--sm"
                    onClick={() => onScheduleForMerchant(merchant.name)}
                  >
                    Schedule payout
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}
