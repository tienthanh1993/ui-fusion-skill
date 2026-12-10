export type Corridor = 'US -> EU' | 'US -> UK' | 'US -> JP' | 'EU -> SG'

export type BatchStatus = 'Settled' | 'Processing' | 'Failed'

export type PayoutRail = 'Standard ACH/SEPA' | 'Instant rail'

export type Environment = 'Production' | 'Sandbox'

export type NavSection = 'Settlements' | 'Merchants' | 'Rules'

export type TimeWindow = '7d' | '30d' | '90d'

export type MerchantTier = 'Enterprise' | 'Growth'

export type SortField = 'merchant' | 'corridor' | 'amount' | 'reference' | 'status' | 'created'

export type SortDirection = 'asc' | 'desc'

export interface AuditEvent {
  id: string
  timestamp: string
  actor: string
  title: string
  detail: string
  tone?: 'neutral' | 'success' | 'warning' | 'error'
}

export interface PayoutBatch {
  id: string
  merchant: string
  merchantTier: MerchantTier
  corridor: Corridor
  amount: number
  reference: string
  status: BatchStatus
  rail: PayoutRail
  destinationAccount: string
  fxRate: string
  createdRelative: string
  createdExact: string
  createdEpochMs: number
  failureReason?: string
  auditLog: AuditEvent[]
}

export interface ChartBucket {
  label: string
  shortLabel: string
  fullDate: string
  settledVolume: number
  batchCount: number
  successRate: number
  topCorridor: Corridor
}

export interface MerchantProfile {
  id: string
  name: string
  tier: MerchantTier
  primaryCorridor: Corridor
  settlementAccount: string
  monthlyVolume: number
  activeStatus: 'Active' | 'Review'
}

export interface SettlementRule {
  id: string
  name: string
  corridor: Corridor
  cutoffUtc: string
  railDefault: PayoutRail
  autoRetry: string
  state: 'Active' | 'Throttled'
  note: string
}

export interface ToastNotice {
  id: string
  title: string
  detail: string
  actionBatchId?: string
}
