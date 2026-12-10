export type Environment = 'Production' | 'Sandbox'

export type NavSection = 'Settlements' | 'Merchants' | 'Rules'

export type Corridor = 'US -> EU' | 'US -> UK' | 'US -> JP' | 'EU -> SG'

export type BatchStatus = 'Settled' | 'Processing' | 'Failed'

export type PayoutRail = 'Standard ACH/SEPA' | 'Instant rail'

export type TimeWindow = '7d' | '30d' | '90d'

export type SortColumn = 'merchant' | 'corridor' | 'amount' | 'status' | 'createdAt'

export type SortDirection = 'asc' | 'desc'

export interface AuditEvent {
  id: string
  timestamp: string
  actor: string
  action: string
  detail: string
}

export interface PayoutBatch {
  id: string
  merchantId: string
  merchantName: string
  merchantTier: 'Enterprise' | 'Growth'
  corridor: Corridor
  amount: number // positive for payout, negative for fee/clawback adjustment
  currency: 'USD'
  reference: string
  status: BatchStatus
  rail: PayoutRail
  createdAt: string // ISO timestamp
  relativeTime: string
  settlementFee: number
  destinationBank: string
  failureReason?: string
  auditLog: AuditEvent[]
}

export interface MerchantOption {
  id: string
  name: string
  tier: 'Enterprise' | 'Growth'
  defaultCorridor: Corridor
  destinationBank: string
  monthlyVolume: number
  activeStatus: 'Active' | 'Review'
  payoutSchedule: string
}

export interface RoutingRule {
  id: string
  name: string
  corridor: Corridor | 'All Corridors'
  condition: string
  action: string
  enabled: boolean
  lastTriggered: string
}

export interface VolumeDataPoint {
  label: string
  fullDate: string
  volume: number
  batches: number
  failed: number
}

export interface NewPayoutInput {
  merchantId: string
  corridor: Corridor
  amount: number
  rail: PayoutRail
  reference: string
}
