export type Corridor = 'US -> EU' | 'US -> UK' | 'US -> JP' | 'EU -> SG'

export type BatchStatus = 'Settled' | 'Processing' | 'Failed'

export type PayoutRail = 'Standard ACH/SEPA' | 'Instant rail'

export type MerchantTier = 'Enterprise' | 'Growth'

export type TimeWindow = '7d' | '30d' | '90d'

export type NavSection = 'Settlements' | 'Merchants' | 'Rules'

export type EnvironmentMode = 'Production' | 'Sandbox'

export type SortColumn =
  | 'merchant'
  | 'corridor'
  | 'amount'
  | 'reference'
  | 'status'
  | 'createdAt'

export type SortDirection = 'asc' | 'desc'

export interface AuditEvent {
  id: string
  timestamp: string
  actor: string
  action: string
  detail: string
  tone: 'neutral' | 'success' | 'warning' | 'danger'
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
  createdRelative: string
  createdAtIso: string
  createdEpoch: number
  clearingBank: string
  failureCode?: string
  failureReason?: string
  auditLog: AuditEvent[]
}

export interface MerchantOption {
  id: string
  name: string
  tier: MerchantTier
  defaultCorridor: Corridor
  settlementAccount: string
  riskProfile: 'Low' | 'Standard' | 'Enhanced'
}

export interface VolumeDataPoint {
  label: string
  fullDate: string
  settledVolume: number
  benchmarkVolume: number
  batches: number
  instantSharePct: number
}

export interface RoutingRule {
  id: string
  name: string
  scope: string
  condition: string
  action: string
  enabled: boolean
  lastTriggered: string
}

export interface ToastMessage {
  id: string
  title: string
  description: string
  tone: 'success' | 'info'
}
