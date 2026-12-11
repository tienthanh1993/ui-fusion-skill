import type {
  Corridor,
  CorridorHealth,
  MerchantAccount,
  PayoutBatch,
  TimeWindow,
  TreasuryRule,
  VolumePoint,
} from '../types'

// Fixed anchor timestamp so relative times stay deterministic on load while freshly created batches use live Date.now()
export const REFERENCE_NOW_MS = Date.now()

function minutesAgo(minutes: number): string {
  return new Date(REFERENCE_NOW_MS - minutes * 60_000).toISOString()
}

function hoursAgo(hours: number): string {
  return new Date(REFERENCE_NOW_MS - hours * 3_600_000).toISOString()
}

function daysAgo(days: number): string {
  return new Date(REFERENCE_NOW_MS - days * 86_400_000).toISOString()
}

export const CORRIDORS: Corridor[] = ['US -> EU', 'US -> UK', 'US -> JP', 'EU -> SG']

export const MERCHANT_ACCOUNTS: MerchantAccount[] = [
  {
    id: 'MRC-101',
    name: 'Kestrel Commerce',
    tier: 'Enterprise',
    defaultCorridor: 'US -> EU',
    settled30d: 482900,
    payoutCadence: 'Daily at 14:00 UTC',
    accountStatus: 'Verified',
  },
  {
    id: 'MRC-102',
    name: 'Northstar Freight',
    tier: 'Enterprise',
    defaultCorridor: 'US -> UK',
    settled30d: 318450,
    payoutCadence: 'Daily at 16:00 UTC',
    accountStatus: 'Verified',
  },
  {
    id: 'MRC-103',
    name: 'Helios Cloud Media',
    tier: 'Enterprise',
    defaultCorridor: 'US -> JP',
    settled30d: 264120,
    payoutCadence: 'Twice weekly',
    accountStatus: 'Verified',
  },
  {
    id: 'MRC-104',
    name: 'Meridian BioLabs',
    tier: 'Enterprise',
    defaultCorridor: 'EU -> SG',
    settled30d: 215900,
    payoutCadence: 'Weekly on Tuesday',
    accountStatus: 'Verified',
  },
  {
    id: 'MRC-105',
    name: 'Solstice Travel Group',
    tier: 'Enterprise',
    defaultCorridor: 'US -> EU',
    settled30d: 189200,
    payoutCadence: 'Daily at 12:00 UTC',
    accountStatus: 'Verified',
  },
  {
    id: 'MRC-106',
    name: 'Cobalt Maritime',
    tier: 'Enterprise',
    defaultCorridor: 'EU -> SG',
    settled30d: 174000,
    payoutCadence: 'Weekly on Friday',
    accountStatus: 'Review',
  },
  {
    id: 'MRC-201',
    name: 'Verve Health Systems',
    tier: 'Growth',
    defaultCorridor: 'US -> UK',
    settled30d: 94200,
    payoutCadence: 'Weekly on Monday',
    accountStatus: 'Verified',
  },
  {
    id: 'MRC-202',
    name: 'Bramble Logistics',
    tier: 'Growth',
    defaultCorridor: 'US -> EU',
    settled30d: 78640,
    payoutCadence: 'Weekly on Wednesday',
    accountStatus: 'Verified',
  },
  {
    id: 'MRC-203',
    name: 'Cinder Retail Supply',
    tier: 'Growth',
    defaultCorridor: 'US -> JP',
    settled30d: 61800,
    payoutCadence: 'Twice weekly',
    accountStatus: 'Verified',
  },
  {
    id: 'MRC-204',
    name: 'Arbor Digital Press',
    tier: 'Growth',
    defaultCorridor: 'US -> UK',
    settled30d: 52300,
    payoutCadence: 'Biweekly',
    accountStatus: 'Verified',
  },
  {
    id: 'MRC-205',
    name: 'Trellis SaaS Billing',
    tier: 'Growth',
    defaultCorridor: 'EU -> SG',
    settled30d: 44120,
    payoutCadence: 'Weekly on Thursday',
    accountStatus: 'Verified',
  },
  {
    id: 'MRC-206',
    name: 'Loomis Marketplaces',
    tier: 'Growth',
    defaultCorridor: 'US -> EU',
    settled30d: 39850,
    payoutCadence: 'Weekly on Friday',
    accountStatus: 'Verified',
  },
]

/**
 * 14 realistic initial payout batches mathematically reconciled:
 * - Settled rows (9 rows: 7 positive payouts + 2 negative adjustments -$1,240 and -$680):
 *   284,500 + 246,120 + 215,900 + 198,400 + 189,200 + 176,450 + 174,000 - 1,240 - 680 = $1,482,650
 * - Processing rows (3 rows):
 *   21,840 + 15,924 + 10,450 = $48,214 ($48.2K compact)
 * - Failed rows (2 rows):
 *   34,600 (US -> JP) and 18,950 (US -> EU)
 * - Empty reference notes: BAT-2026-0416 and BAT-2026-0409
 */
export const INITIAL_BATCHES: PayoutBatch[] = [
  {
    id: 'BAT-2026-0419',
    merchant: 'Kestrel Commerce',
    merchantTier: 'Enterprise',
    corridor: 'US -> EU',
    amount: 21840,
    reference: 'EU seller disbursement cycle 42',
    status: 'Processing',
    rail: 'Instant rail',
    createdAt: minutesAgo(14),
    clearingPartner: 'SEPA Instant Frankfurt',
    traceId: 'TRC-99418-EU',
    auditLog: [
      {
        id: 'evt-419-1',
        timestamp: minutesAgo(14),
        actor: 'Treasury Scheduler',
        summary: 'Batch queued via automated 14:00 UTC clearing window.',
        tone: 'neutral',
      },
      {
        id: 'evt-419-2',
        timestamp: minutesAgo(11),
        actor: 'Compliance Engine',
        summary: 'Beneficiary IBAN verified and sanctions screening passed.',
        tone: 'success',
      },
      {
        id: 'evt-419-3',
        timestamp: minutesAgo(6),
        actor: 'SEPA Instant Router',
        summary: 'Settlement instruction dispatched; awaiting beneficiary bank ack.',
        tone: 'neutral',
      },
    ],
  },
  {
    id: 'BAT-2026-0418',
    merchant: 'Helios Cloud Media',
    merchantTier: 'Enterprise',
    corridor: 'US -> JP',
    amount: 34600,
    reference: 'Tokyo partner royalties Oct run',
    status: 'Failed',
    rail: 'Standard ACH/SEPA',
    createdAt: minutesAgo(42),
    clearingPartner: 'Zengin Tokyo Gateway',
    traceId: 'TRC-99402-JP',
    failureReason: 'Intermediary corridor bank timed out during Zengin settlement handoff.',
    auditLog: [
      {
        id: 'evt-418-1',
        timestamp: minutesAgo(42),
        actor: 'Maya Lin (Ops)',
        summary: 'Manual batch approved for US to JP corridor release.',
        tone: 'neutral',
      },
      {
        id: 'evt-418-2',
        timestamp: minutesAgo(36),
        actor: 'Compliance Engine',
        summary: 'FX lock confirmed at 149.42 JPY per USD.',
        tone: 'success',
      },
      {
        id: 'evt-418-3',
        timestamp: minutesAgo(19),
        actor: 'Zengin Tokyo Gateway',
        summary: 'Settlement rejected: intermediary gateway timeout (code ZG-504).',
        tone: 'error',
      },
    ],
  },
  {
    id: 'BAT-2026-0417',
    merchant: 'Verve Health Systems',
    merchantTier: 'Growth',
    corridor: 'US -> UK',
    amount: 15924,
    reference: 'Clinic network settlement #884',
    status: 'Processing',
    rail: 'Standard ACH/SEPA',
    createdAt: hoursAgo(1.2),
    clearingPartner: 'UK Faster Payments',
    traceId: 'TRC-99387-UK',
    auditLog: [
      {
        id: 'evt-417-1',
        timestamp: hoursAgo(1.2),
        actor: 'Treasury Scheduler',
        summary: 'Batch assembled with 14 underlying sub-payout instructions.',
        tone: 'neutral',
      },
      {
        id: 'evt-417-2',
        timestamp: minutesAgo(55),
        actor: 'UK Faster Payments',
        summary: 'Liquidity reserved in GBP nostro pool; clearing in progress.',
        tone: 'neutral',
      },
    ],
  },
  {
    id: 'BAT-2026-0416',
    merchant: 'Northstar Freight',
    merchantTier: 'Enterprise',
    corridor: 'US -> UK',
    amount: 284500,
    reference: null,
    status: 'Settled',
    rail: 'Standard ACH/SEPA',
    createdAt: hoursAgo(2),
    clearingPartner: 'Barclays Clearing London',
    traceId: 'TRC-99351-UK',
    auditLog: [
      {
        id: 'evt-416-1',
        timestamp: hoursAgo(2),
        actor: 'Treasury Scheduler',
        summary: 'Carrier settlement batch submitted under Enterprise tier.',
        tone: 'neutral',
      },
      {
        id: 'evt-416-2',
        timestamp: hoursAgo(1.6),
        actor: 'Dual-Control Approver',
        summary: 'Threshold above $250,000 countersigned by D. Patel.',
        tone: 'success',
      },
      {
        id: 'evt-416-3',
        timestamp: hoursAgo(1.1),
        actor: 'Barclays Clearing London',
        summary: 'Funds settled cleanly into beneficiary GBP clearing account.',
        tone: 'success',
      },
    ],
  },
  {
    id: 'BAT-2026-0415',
    merchant: 'Bramble Logistics',
    merchantTier: 'Growth',
    corridor: 'US -> EU',
    amount: -1240,
    reference: 'Chargeback clawback adjustment #4821',
    status: 'Settled',
    rail: 'Standard ACH/SEPA',
    createdAt: hoursAgo(3),
    clearingPartner: 'SEPA Core Frankfurt',
    traceId: 'TRC-99319-EU',
    auditLog: [
      {
        id: 'evt-415-1',
        timestamp: hoursAgo(3),
        actor: 'Risk & Disputes Engine',
        summary: 'Negative clawback entry posted against reserve ledger.',
        tone: 'warning',
      },
      {
        id: 'evt-415-2',
        timestamp: hoursAgo(2.7),
        actor: 'Ledger Reconciliation',
        summary: 'Adjustment netted and settled against active merchant balance.',
        tone: 'success',
      },
    ],
  },
  {
    id: 'BAT-2026-0414',
    merchant: 'Cinder Retail Supply',
    merchantTier: 'Growth',
    corridor: 'US -> JP',
    amount: 10450,
    reference: 'Osaka warehouse inventory payout',
    status: 'Processing',
    rail: 'Standard ACH/SEPA',
    createdAt: hoursAgo(4),
    clearingPartner: 'Zengin Tokyo Gateway',
    traceId: 'TRC-99290-JP',
    auditLog: [
      {
        id: 'evt-414-1',
        timestamp: hoursAgo(4),
        actor: 'Treasury Scheduler',
        summary: 'Disbursement submitted to US to JP rail.',
        tone: 'neutral',
      },
      {
        id: 'evt-414-2',
        timestamp: hoursAgo(3.2),
        actor: 'Corridor Monitor',
        summary: 'Delayed in Tokyo clearing queue due to elevated partner latency.',
        tone: 'warning',
      },
    ],
  },
  {
    id: 'BAT-2026-0413',
    merchant: 'Kestrel Commerce',
    merchantTier: 'Enterprise',
    corridor: 'US -> EU',
    amount: 246120,
    reference: 'Q4 European marketplace settlement',
    status: 'Settled',
    rail: 'Instant rail',
    createdAt: hoursAgo(5),
    clearingPartner: 'SEPA Instant Frankfurt',
    traceId: 'TRC-99264-EU',
    auditLog: [
      {
        id: 'evt-413-1',
        timestamp: hoursAgo(5),
        actor: 'Treasury Scheduler',
        summary: 'Instant rail batch initiated for 68 merchant sub-accounts.',
        tone: 'neutral',
      },
      {
        id: 'evt-413-2',
        timestamp: hoursAgo(4.8),
        actor: 'SEPA Instant Frankfurt',
        summary: 'Final settlement confirmation posted in 11 minutes.',
        tone: 'success',
      },
    ],
  },
  {
    id: 'BAT-2026-0412',
    merchant: 'Meridian BioLabs',
    merchantTier: 'Enterprise',
    corridor: 'EU -> SG',
    amount: 215900,
    reference: 'APAC clinical supplier remittance',
    status: 'Settled',
    rail: 'Standard ACH/SEPA',
    createdAt: hoursAgo(7),
    clearingPartner: 'FAST Singapore Clearing',
    traceId: 'TRC-99218-SG',
    auditLog: [
      {
        id: 'evt-412-1',
        timestamp: hoursAgo(7),
        actor: 'Elena Rostova (Ops)',
        summary: 'Cross-border EUR to SGD batch released.',
        tone: 'neutral',
      },
      {
        id: 'evt-412-2',
        timestamp: hoursAgo(6.4),
        actor: 'FAST Singapore Clearing',
        summary: 'Funds credited to DBS corporate settlement account.',
        tone: 'success',
      },
    ],
  },
  {
    id: 'BAT-2026-0411',
    merchant: 'Loomis Marketplaces',
    merchantTier: 'Growth',
    corridor: 'US -> EU',
    amount: 18950,
    reference: 'Vendor disbursement cycle 19',
    status: 'Failed',
    rail: 'Standard ACH/SEPA',
    createdAt: hoursAgo(9),
    clearingPartner: 'SEPA Core Frankfurt',
    traceId: 'TRC-99184-EU',
    failureReason: 'Beneficiary bank returned account routing mismatch (SEPA AC01).',
    auditLog: [
      {
        id: 'evt-411-1',
        timestamp: hoursAgo(9),
        actor: 'Treasury Scheduler',
        summary: 'Standard SEPA payout batch dispatched.',
        tone: 'neutral',
      },
      {
        id: 'evt-411-2',
        timestamp: hoursAgo(8.4),
        actor: 'SEPA Core Frankfurt',
        summary: 'Returned unpaid with reason code AC01 (incorrect account number).',
        tone: 'error',
      },
    ],
  },
  {
    id: 'BAT-2026-0410',
    merchant: 'Helios Cloud Media',
    merchantTier: 'Enterprise',
    corridor: 'US -> JP',
    amount: 198400,
    reference: 'Creator licensing settlement W41',
    status: 'Settled',
    rail: 'Standard ACH/SEPA',
    createdAt: hoursAgo(13),
    clearingPartner: 'Zengin Tokyo Gateway',
    traceId: 'TRC-99142-JP',
    auditLog: [
      {
        id: 'evt-410-1',
        timestamp: hoursAgo(13),
        actor: 'Treasury Scheduler',
        summary: 'Weekly licensing batch approved and locked.',
        tone: 'neutral',
      },
      {
        id: 'evt-410-2',
        timestamp: hoursAgo(11.8),
        actor: 'Zengin Tokyo Gateway',
        summary: 'Batch settled across 19 beneficiary banks.',
        tone: 'success',
      },
    ],
  },
  {
    id: 'BAT-2026-0409',
    merchant: 'Solstice Travel Group',
    merchantTier: 'Enterprise',
    corridor: 'US -> EU',
    amount: 189200,
    reference: null,
    status: 'Settled',
    rail: 'Instant rail',
    createdAt: hoursAgo(18),
    clearingPartner: 'SEPA Instant Frankfurt',
    traceId: 'TRC-99098-EU',
    auditLog: [
      {
        id: 'evt-409-1',
        timestamp: hoursAgo(18),
        actor: 'Treasury Scheduler',
        summary: 'Automated hotel partner clearing initiated.',
        tone: 'neutral',
      },
      {
        id: 'evt-409-2',
        timestamp: hoursAgo(17.7),
        actor: 'SEPA Instant Frankfurt',
        summary: 'Settlement confirmed with zero exceptions.',
        tone: 'success',
      },
    ],
  },
  {
    id: 'BAT-2026-0408',
    merchant: 'Trellis SaaS Billing',
    merchantTier: 'Growth',
    corridor: 'EU -> SG',
    amount: -680,
    reference: 'FX corridor fee reconciliation',
    status: 'Settled',
    rail: 'Standard ACH/SEPA',
    createdAt: daysAgo(1),
    clearingPartner: 'FAST Singapore Clearing',
    traceId: 'TRC-99051-SG',
    auditLog: [
      {
        id: 'evt-408-1',
        timestamp: daysAgo(1),
        actor: 'Ledger Reconciliation',
        summary: 'Fee adjustment posted for prior-day spot spread variance.',
        tone: 'warning',
      },
      {
        id: 'evt-408-2',
        timestamp: hoursAgo(22),
        actor: 'Ledger Reconciliation',
        summary: 'Adjustment settled cleanly.',
        tone: 'success',
      },
    ],
  },
  {
    id: 'BAT-2026-0407',
    merchant: 'Arbor Digital Press',
    merchantTier: 'Growth',
    corridor: 'US -> UK',
    amount: 176450,
    reference: 'UK distribution quarterly payout',
    status: 'Settled',
    rail: 'Standard ACH/SEPA',
    createdAt: daysAgo(2),
    clearingPartner: 'UK Faster Payments',
    traceId: 'TRC-98977-UK',
    auditLog: [
      {
        id: 'evt-407-1',
        timestamp: daysAgo(2),
        actor: 'Maya Lin (Ops)',
        summary: 'Quarterly distribution payout released.',
        tone: 'neutral',
      },
      {
        id: 'evt-407-2',
        timestamp: hoursAgo(46),
        actor: 'UK Faster Payments',
        summary: 'Funds received by beneficiary bank.',
        tone: 'success',
      },
    ],
  },
  {
    id: 'BAT-2026-0406',
    merchant: 'Cobalt Maritime',
    merchantTier: 'Enterprise',
    corridor: 'EU -> SG',
    amount: 174000,
    reference: 'Port charter clearing #229',
    status: 'Settled',
    rail: 'Standard ACH/SEPA',
    createdAt: daysAgo(3),
    clearingPartner: 'FAST Singapore Clearing',
    traceId: 'TRC-98912-SG',
    auditLog: [
      {
        id: 'evt-406-1',
        timestamp: daysAgo(3),
        actor: 'Treasury Scheduler',
        summary: 'Charter settlement queued and screened.',
        tone: 'neutral',
      },
      {
        id: 'evt-406-2',
        timestamp: hoursAgo(69),
        actor: 'FAST Singapore Clearing',
        summary: 'Settled cleanly into Singapore treasury account.',
        tone: 'success',
      },
    ],
  },
]

function buildWindowSeries(days: number, buckets: number, volumes: number[], counts: number[]): VolumePoint[] {
  const stepDays = days / buckets
  return volumes.map((settledVolume, idx) => {
    const offsetDays = Math.round((buckets - 1 - idx) * stepDays)
    return {
      dateIso: new Date(REFERENCE_NOW_MS - offsetDays * 86_400_000).toISOString(),
      settledVolume,
      batchCount: counts[idx],
    }
  })
}

export const VOLUME_SERIES: Record<TimeWindow, { target: number; points: VolumePoint[] }> = {
  '7d': {
    target: 220000,
    points: buildWindowSeries(
      7,
      7,
      [194000, 218500, 242300, 189400, 261200, 204800, 172450],
      [9, 11, 13, 8, 14, 10, 8]
    ),
  },
  '30d': {
    target: 250000,
    points: buildWindowSeries(
      30,
      10,
      [168000, 214000, 248500, 196200, 289000, 264400, 231800, 274900, 245600, 298200],
      [18, 22, 25, 19, 29, 27, 23, 28, 24, 31]
    ),
  },
  '90d': {
    target: 450000,
    points: buildWindowSeries(
      90,
      12,
      [342000, 389000, 412500, 376000, 448000, 469200, 438000, 492400, 461000, 514800, 488500, 536200],
      [42, 46, 49, 44, 53, 56, 51, 59, 54, 62, 58, 65]
    ),
  },
}

export const CORRIDOR_HEALTH: CorridorHealth[] = [
  {
    corridor: 'US -> UK',
    volume30d: 460950,
    sharePct: 0.311,
    medianClearingMinutes: 21,
    status: 'Healthy',
    note: 'FPS liquidity nominal',
  },
  {
    corridor: 'US -> EU',
    volume30d: 434080,
    sharePct: 0.293,
    medianClearingMinutes: 16,
    status: 'Healthy',
    note: 'SEPA Instant nominal',
  },
  {
    corridor: 'EU -> SG',
    volume30d: 389220,
    sharePct: 0.262,
    medianClearingMinutes: 29,
    status: 'Healthy',
    note: 'FAST clearing nominal',
  },
  {
    corridor: 'US -> JP',
    volume30d: 198400,
    sharePct: 0.134,
    medianClearingMinutes: 68,
    status: 'Delayed',
    note: 'Zengin queue +45m',
  },
]

export const INITIAL_RULES: TreasuryRule[] = [
  {
    id: 'RULE-01',
    name: 'Dual-control approval above $250,000',
    scope: 'All corridors',
    description: 'Requires secondary treasury sign-off before releasing any single batch exceeding $250,000.',
    enabled: true,
    updatedAt: daysAgo(4),
  },
  {
    id: 'RULE-02',
    name: 'US to JP latency protection',
    scope: 'US -> JP',
    description: 'Flags Zengin clearing delays exceeding 45 minutes and notifies active treasury operators inline.',
    enabled: true,
    updatedAt: hoursAgo(6),
  },
  {
    id: 'RULE-03',
    name: 'Automatic negative fee and clawback netting',
    scope: 'Enterprise and Growth',
    description: 'Nets chargeback clawbacks and FX variance adjustments directly against the next settlement batch.',
    enabled: true,
    updatedAt: daysAgo(9),
  },
  {
    id: 'RULE-04',
    name: 'Instant rail liquidity buffer guard',
    scope: 'SEPA Instant and FPS',
    description: 'Holds automatic instant-rail disbursement when corridor nostro pool falls below 15% reserve target.',
    enabled: false,
    updatedAt: daysAgo(12),
  },
]
