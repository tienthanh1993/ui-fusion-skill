export type WorkspaceSection = 'settlements' | 'merchants' | 'rules'

export type EnvironmentMode = 'Production' | 'Sandbox'

export type Corridor = 'US -> EU' | 'US -> UK' | 'US -> JP' | 'EU -> SG'

export type BatchStatus = 'Settled' | 'Processing' | 'Failed'

export type StatusFilter = 'All' | BatchStatus

export type PayoutRail = 'Standard ACH/SEPA' | 'Instant rail'

export type MerchantTier = 'Enterprise' | 'Growth'

export type TimeWindow = '7d' | '30d' | '90d'

export type SortField = 'merchant' | 'corridor' | 'amount' | 'status' | 'createdAt'

export type SortDirection = 'asc' | 'desc'

export interface AuditEvent {
  id: string
  timestamp: string
  actor: string
  summary: string
  tone: 'neutral' | 'success' | 'warning' | 'error'
}

export interface PayoutBatch {
  id: string
  merchant: string
  merchantTier: MerchantTier
  corridor: Corridor
  amount: number
  reference: string | null
  status: BatchStatus
  rail: PayoutRail
  createdAt: string
  clearingPartner: string
  traceId: string
  failureReason?: string
  isManual?: boolean
  auditLog: AuditEvent[]
}

export interface MerchantAccount {
  id: string
  name: string
  tier: MerchantTier
  defaultCorridor: Corridor
  settled30d: number
  payoutCadence: string
  accountStatus: 'Verified' | 'Review'
}

export interface VolumePoint {
  dateIso: string
  settledVolume: number
  batchCount: number
}

export interface CorridorHealth {
  corridor: Corridor
  volume30d: number
  sharePct: number
  medianClearingMinutes: number
  status: 'Healthy' | 'Delayed'
  note: string
}

export interface TreasuryRule {
  id: string
  name: string
  scope: string
  description: string
  enabled: boolean
  updatedAt: string
}

export interface ToastItem {
  id: string
  tone: 'success' | 'info' | 'warning' | 'error'
  title: string
  detail?: string
  undoLabel?: string
  onUndo?: () => void
}
