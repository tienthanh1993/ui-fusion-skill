export type EnvironmentMode = 'Production' | 'Sandbox'
export type WorkspaceSection = 'settlements' | 'merchants' | 'rules'
export type Corridor = 'US → EU' | 'US → UK' | 'US → JP' | 'EU → SG'
export type BatchStatus = 'Settled' | 'Processing' | 'Failed'
export type PayoutRail = 'Standard ACH/SEPA' | 'Instant rail'
export type MerchantTier = 'Enterprise' | 'Growth'
export type TimeWindow = '7d' | '30d' | '90d'

export interface AuditEvent {
  id: string
  timestampIso: string
  actor: string
  action: string
  detail: string
}

export interface PayoutBatch {
  id: string
  merchantId: string
  merchantName: string
  merchantTier: MerchantTier
  corridor: Corridor
  amountUsd: number
  reference: string | null
  status: BatchStatus
  rail: PayoutRail
  createdAtIso: string
  failureReason?: string
  auditLog: AuditEvent[]
}

export interface MerchantRecord {
  id: string
  name: string
  tier: MerchantTier
  defaultCorridor: Corridor
  defaultRail: PayoutRail
  volume30dUsd: number
  activeStatus: 'Verified' | 'Review'
  ibanSuffix: string
}

export interface SettlementRule {
  id: string
  name: string
  scope: string
  description: string
  enabled: boolean
  triggerSummary: string
}

export interface ChartBucket {
  id: string
  labelDateIso: string
  endDateIso?: string
  volumeUsd: number
  batches: number
  successRate: number
}

// Fixed reference timestamp so relative timestamps remain deterministic and realistic
export const REFERENCE_NOW_ISO = '2026-12-10T12:00:00.000Z'
export const REFERENCE_NOW_MS = Date.parse(REFERENCE_NOW_ISO)

const MINUTE = 60 * 1000
const HOUR = 60 * MINUTE
const DAY = 24 * HOUR

function isoAgo(msAgo: number): string {
  return new Date(REFERENCE_NOW_MS - msAgo).toISOString()
}

export const CORRIDORS: Corridor[] = ['US → EU', 'US → UK', 'US → JP', 'EU → SG']

export const MERCHANTS: MerchantRecord[] = [
  {
    id: 'm-nordvik',
    name: 'Nordvik Freight Logistics',
    tier: 'Enterprise',
    defaultCorridor: 'US → EU',
    defaultRail: 'Standard ACH/SEPA',
    volume30dUsd: 312400,
    activeStatus: 'Verified',
    ibanSuffix: 'DE89 •• 4410',
  },
  {
    id: 'm-aurelia',
    name: 'Aurelia Medical Systems',
    tier: 'Enterprise',
    defaultCorridor: 'US → EU',
    defaultRail: 'Instant rail',
    volume30dUsd: 284900,
    activeStatus: 'Verified',
    ibanSuffix: 'NL20 •• 9182',
  },
  {
    id: 'm-pacific',
    name: 'Pacific Grain Exchange',
    tier: 'Enterprise',
    defaultCorridor: 'US → JP',
    defaultRail: 'Standard ACH/SEPA',
    volume30dUsd: 268500,
    activeStatus: 'Verified',
    ibanSuffix: 'JP14 •• 7021',
  },
  {
    id: 'm-caledonia',
    name: 'Caledonia Energy Grid',
    tier: 'Enterprise',
    defaultCorridor: 'US → UK',
    defaultRail: 'Instant rail',
    volume30dUsd: 194200,
    activeStatus: 'Verified',
    ibanSuffix: 'GB29 •• 3844',
  },
  {
    id: 'm-sora',
    name: 'Sora Semiconductor KK',
    tier: 'Enterprise',
    defaultCorridor: 'US → JP',
    defaultRail: 'Instant rail',
    volume30dUsd: 158600,
    activeStatus: 'Review',
    ibanSuffix: 'JP09 •• 5520',
  },
  {
    id: 'm-kuroda',
    name: 'Kuroda Precision Robotics',
    tier: 'Growth',
    defaultCorridor: 'US → JP',
    defaultRail: 'Standard ACH/SEPA',
    volume30dUsd: 88400,
    activeStatus: 'Verified',
    ibanSuffix: 'JP41 •• 1290',
  },
  {
    id: 'm-thames',
    name: 'Thames BioDiagnostics',
    tier: 'Growth',
    defaultCorridor: 'US → UK',
    defaultRail: 'Standard ACH/SEPA',
    volume30dUsd: 74350,
    activeStatus: 'Verified',
    ibanSuffix: 'GB11 •• 6674',
  },
  {
    id: 'm-helios',
    name: 'Helios Cloud Infrastructure',
    tier: 'Growth',
    defaultCorridor: 'EU → SG',
    defaultRail: 'Instant rail',
    volume30dUsd: 62800,
    activeStatus: 'Verified',
    ibanSuffix: 'SG74 •• 8801',
  },
  {
    id: 'm-meridian',
    name: 'Meridian Maritime Charter',
    tier: 'Growth',
    defaultCorridor: 'EU → SG',
    defaultRail: 'Standard ACH/SEPA',
    volume30dUsd: 54900,
    activeStatus: 'Verified',
    ibanSuffix: 'SG19 •• 3315',
  },
  {
    id: 'm-vanguard',
    name: 'Vanguard Textile Supply',
    tier: 'Growth',
    defaultCorridor: 'US → EU',
    defaultRail: 'Standard ACH/SEPA',
    volume30dUsd: 48200,
    activeStatus: 'Verified',
    ibanSuffix: 'FR76 •• 2048',
  },
]

// 14 realistic Production batches; Processing records sum to exact $48,214
export const INITIAL_PRODUCTION_BATCHES: PayoutBatch[] = [
  {
    id: 'LP-2026-8841',
    merchantId: 'm-nordvik',
    merchantName: 'Nordvik Freight Logistics',
    merchantTier: 'Enterprise',
    corridor: 'US → EU',
    amountUsd: 18450,
    reference: 'INV-SEPA-2041',
    status: 'Processing',
    rail: 'Standard ACH/SEPA',
    createdAtIso: isoAgo(14 * MINUTE),
    auditLog: [
      {
        id: 'ev-8841-1',
        timestampIso: isoAgo(14 * MINUTE),
        actor: 'Treasury scheduler',
        action: 'Batch queued',
        detail: 'Auto-batched 12 merchant invoices for SEPA clearing cycle.',
      },
      {
        id: 'ev-8841-2',
        timestampIso: isoAgo(11 * MINUTE),
        actor: 'Compliance engine',
        action: 'Liquidity & sanctions cleared',
        detail: 'USD reserve locked and beneficiary IBAN DE89 •• 4410 verified.',
      },
      {
        id: 'ev-8841-3',
        timestampIso: isoAgo(6 * MINUTE),
        actor: 'EU Clearing Gateway',
        action: 'Dispatched to SEPA rail',
        detail: 'Awaiting settlement acknowledgement from Frankfurt clearing house.',
      },
    ],
  },
  {
    id: 'LP-2026-8840',
    merchantId: 'm-kuroda',
    merchantName: 'Kuroda Precision Robotics',
    merchantTier: 'Growth',
    corridor: 'US → JP',
    amountUsd: 16920,
    reference: 'JBA-SETTLE-884',
    status: 'Processing',
    rail: 'Standard ACH/SEPA',
    createdAtIso: isoAgo(38 * MINUTE),
    auditLog: [
      {
        id: 'ev-8840-1',
        timestampIso: isoAgo(38 * MINUTE),
        actor: 'M. Lindholm (Ops)',
        action: 'Manual payout initiated',
        detail: 'Scheduled disbursement against confirmed JPY FX quote 151.42.',
      },
      {
        id: 'ev-8840-2',
        timestampIso: isoAgo(29 * MINUTE),
        actor: 'JP Corridor Monitor',
        action: 'Elevated latency flagged',
        detail: 'Correspondent clearing queue experiencing 42 minute median delay.',
      },
    ],
  },
  {
    id: 'LP-2026-8839',
    merchantId: 'm-thames',
    merchantName: 'Thames BioDiagnostics',
    merchantTier: 'Growth',
    corridor: 'US → UK',
    amountUsd: 12844,
    reference: null,
    status: 'Processing',
    rail: 'Instant rail',
    createdAtIso: isoAgo(2 * HOUR),
    auditLog: [
      {
        id: 'ev-8839-1',
        timestampIso: isoAgo(2 * HOUR),
        actor: 'API Disbursement Key',
        action: 'Batch received',
        detail: 'Submitted without external reference note via payout API v2.',
      },
      {
        id: 'ev-8839-2',
        timestampIso: isoAgo(112 * MINUTE),
        actor: 'FPS UK Connector',
        action: 'Submitted to Faster Payments',
        detail: 'Beneficiary bank processing final credit confirmation.',
      },
    ],
  },
  {
    id: 'LP-2026-8838',
    merchantId: 'm-sora',
    merchantName: 'Sora Semiconductor KK',
    merchantTier: 'Enterprise',
    corridor: 'US → JP',
    amountUsd: 34600,
    reference: 'FX-JPY-4419',
    status: 'Failed',
    rail: 'Instant rail',
    createdAtIso: isoAgo(3 * HOUR),
    failureReason:
      'Tokyo correspondent clearing window timed out during US → JP degradation. Reserve funds were safely released and the batch is eligible for immediate retry.',
    auditLog: [
      {
        id: 'ev-8838-1',
        timestampIso: isoAgo(3 * HOUR),
        actor: 'Treasury scheduler',
        action: 'Batch created',
        detail: 'Priority instant rail disbursement queued for Sora Semiconductor KK.',
      },
      {
        id: 'ev-8838-2',
        timestampIso: isoAgo(164 * MINUTE),
        actor: 'JP Clearing Gateway',
        action: 'Settlement rejected (ERR_CORR_TIMEOUT)',
        detail: 'Upstream correspondent did not acknowledge within 900s SLA window.',
      },
      {
        id: 'ev-8838-3',
        timestampIso: isoAgo(162 * MINUTE),
        actor: 'Ledger guard',
        action: 'Liquidity hold reversed',
        detail: '$34,600 returned to primary USD settlement pool pending retry.',
      },
    ],
  },
  {
    id: 'LP-2026-8837',
    merchantId: 'm-aurelia',
    merchantName: 'Aurelia Medical Systems',
    merchantTier: 'Enterprise',
    corridor: 'US → EU',
    amountUsd: 92400,
    reference: 'TREAS-EU-1182',
    status: 'Settled',
    rail: 'Instant rail',
    createdAtIso: isoAgo(4 * HOUR),
    auditLog: [
      {
        id: 'ev-8837-1',
        timestampIso: isoAgo(4 * HOUR),
        actor: 'Treasury scheduler',
        action: 'Batch created',
        detail: 'High-value European hospital supply payout initiated.',
      },
      {
        id: 'ev-8837-2',
        timestampIso: isoAgo(232 * MINUTE),
        actor: 'SEPA Instant Network',
        action: 'Settlement finalized',
        detail: 'Clearing receipt EU-9928412 confirmed in 6 minutes 14 seconds.',
      },
    ],
  },
  {
    id: 'LP-2026-8836',
    merchantId: 'm-meridian',
    merchantName: 'Meridian Maritime Charter',
    merchantTier: 'Growth',
    corridor: 'EU → SG',
    amountUsd: -1240,
    reference: 'CLAWBACK-FX-09',
    status: 'Settled',
    rail: 'Standard ACH/SEPA',
    createdAtIso: isoAgo(5 * HOUR),
    auditLog: [
      {
        id: 'ev-8836-1',
        timestampIso: isoAgo(5 * HOUR),
        actor: 'Reconciliation Engine',
        action: 'Negative fee adjustment posted',
        detail: 'Netted -$1,240 returned wire fee and FX spread clawback against merchant balance.',
      },
      {
        id: 'ev-8836-2',
        timestampIso: isoAgo(290 * MINUTE),
        actor: 'Ledger posting',
        action: 'Adjustment settled',
        detail: 'Balanced cleanly against EU → SG liquidity sub-ledger.',
      },
    ],
  },
  {
    id: 'LP-2026-8835',
    merchantId: 'm-helios',
    merchantName: 'Helios Cloud Infrastructure',
    merchantTier: 'Growth',
    corridor: 'EU → SG',
    amountUsd: 21750,
    reference: 'FAST-SG-309',
    status: 'Failed',
    rail: 'Instant rail',
    createdAtIso: isoAgo(7 * HOUR),
    failureReason:
      'Beneficiary bank gateway returned transient checksum mismatch on SG FAST clearing node. Beneficiary account details have since been re-verified.',
    auditLog: [
      {
        id: 'ev-8835-1',
        timestampIso: isoAgo(7 * HOUR),
        actor: 'A. Patel (Ops)',
        action: 'Manual payout initiated',
        detail: 'Scheduled cloud vendor settlement for Singapore regional entity.',
      },
      {
        id: 'ev-8835-2',
        timestampIso: isoAgo(405 * MINUTE),
        actor: 'SG FAST Gateway',
        action: 'Transmission failed (ERR_CHECKSUM_504)',
        detail: 'Upstream bank node unavailable during beneficiary verification.',
      },
    ],
  },
  {
    id: 'LP-2026-8834',
    merchantId: 'm-caledonia',
    merchantName: 'Caledonia Energy Grid',
    merchantTier: 'Enterprise',
    corridor: 'US → UK',
    amountUsd: 64800,
    reference: 'FPS-UK-7721',
    status: 'Settled',
    rail: 'Instant rail',
    createdAtIso: isoAgo(9 * HOUR),
    auditLog: [
      {
        id: 'ev-8834-1',
        timestampIso: isoAgo(9 * HOUR),
        actor: 'Treasury scheduler',
        action: 'Batch created',
        detail: 'Routine UK settlement batch dispatched via Faster Payments.',
      },
      {
        id: 'ev-8834-2',
        timestampIso: isoAgo(531 * MINUTE),
        actor: 'FPS UK Connector',
        action: 'Settlement finalized',
        detail: 'Funds credited to GB29 •• 3844 with zero variance.',
      },
    ],
  },
  {
    id: 'LP-2026-8833',
    merchantId: 'm-vanguard',
    merchantName: 'Vanguard Textile Supply',
    merchantTier: 'Growth',
    corridor: 'US → EU',
    amountUsd: 41250,
    reference: 'SEPA-DEC-550',
    status: 'Settled',
    rail: 'Standard ACH/SEPA',
    createdAtIso: isoAgo(12 * HOUR),
    auditLog: [
      {
        id: 'ev-8833-1',
        timestampIso: isoAgo(12 * HOUR),
        actor: 'Treasury scheduler',
        action: 'Batch created',
        detail: 'Standard SEPA disbursement for Lyon wholesale distribution.',
      },
      {
        id: 'ev-8833-2',
        timestampIso: isoAgo(10 * HOUR),
        actor: 'EU Clearing Gateway',
        action: 'Settlement finalized',
        detail: 'Settled within standard T+1 European clearing window.',
      },
    ],
  },
  {
    id: 'LP-2026-8832',
    merchantId: 'm-meridian',
    merchantName: 'Meridian Maritime Charter',
    merchantTier: 'Growth',
    corridor: 'EU → SG',
    amountUsd: 28900,
    reference: null,
    status: 'Settled',
    rail: 'Standard ACH/SEPA',
    createdAtIso: isoAgo(1 * DAY + 2 * HOUR),
    auditLog: [
      {
        id: 'ev-8832-1',
        timestampIso: isoAgo(1 * DAY + 2 * HOUR),
        actor: 'API Disbursement Key',
        action: 'Batch received',
        detail: 'Automatic weekly port charter payout submitted with empty reference.',
      },
      {
        id: 'ev-8832-2',
        timestampIso: isoAgo(23 * HOUR),
        actor: 'SG FAST Gateway',
        action: 'Settlement finalized',
        detail: 'Credited to beneficiary account SG19 •• 3315.',
      },
    ],
  },
  {
    id: 'LP-2026-8831',
    merchantId: 'm-pacific',
    merchantName: 'Pacific Grain Exchange',
    merchantTier: 'Enterprise',
    corridor: 'US → JP',
    amountUsd: 118500,
    reference: 'WIRE-TYO-208',
    status: 'Settled',
    rail: 'Standard ACH/SEPA',
    createdAtIso: isoAgo(1 * DAY + 6 * HOUR),
    auditLog: [
      {
        id: 'ev-8831-1',
        timestampIso: isoAgo(1 * DAY + 6 * HOUR),
        actor: 'Dual-Approval Gate',
        action: 'Counter-signed by R. Chen',
        detail: 'Approved payout exceeding $100,000 institutional threshold.',
      },
      {
        id: 'ev-8831-2',
        timestampIso: isoAgo(1 * DAY + 3 * HOUR),
        actor: 'JP Clearing Gateway',
        action: 'Settlement finalized',
        detail: 'Confirmed receipt on JP14 •• 7021 prior to corridor congestion.',
      },
    ],
  },
  {
    id: 'LP-2026-8830',
    merchantId: 'm-thames',
    merchantName: 'Thames BioDiagnostics',
    merchantTier: 'Growth',
    corridor: 'US → UK',
    amountUsd: -685,
    reference: 'FEE-ADJ-412',
    status: 'Settled',
    rail: 'Standard ACH/SEPA',
    createdAtIso: isoAgo(2 * DAY + 1 * HOUR),
    auditLog: [
      {
        id: 'ev-8830-1',
        timestampIso: isoAgo(2 * DAY + 1 * HOUR),
        actor: 'Reconciliation Engine',
        action: 'Chargeback fee clawback',
        detail: 'Deducted -$685 dispute settlement adjustment from merchant reserve.',
      },
      {
        id: 'ev-8830-2',
        timestampIso: isoAgo(2 * DAY),
        actor: 'Ledger posting',
        action: 'Adjustment finalized',
        detail: 'Reflected on monthly reconciliation export.',
      },
    ],
  },
  {
    id: 'LP-2026-8829',
    merchantId: 'm-nordvik',
    merchantName: 'Nordvik Freight Logistics',
    merchantTier: 'Enterprise',
    corridor: 'US → EU',
    amountUsd: 76300,
    reference: 'INV-SEPA-1998',
    status: 'Settled',
    rail: 'Standard ACH/SEPA',
    createdAtIso: isoAgo(2 * DAY + 8 * HOUR),
    auditLog: [
      {
        id: 'ev-8829-1',
        timestampIso: isoAgo(2 * DAY + 8 * HOUR),
        actor: 'Treasury scheduler',
        action: 'Batch created',
        detail: 'Scheduled freight settlement across 19 European carrier accounts.',
      },
      {
        id: 'ev-8829-2',
        timestampIso: isoAgo(2 * DAY + 5 * HOUR),
        actor: 'EU Clearing Gateway',
        action: 'Settlement finalized',
        detail: 'All carrier sub-allocations settled cleanly.',
      },
    ],
  },
  {
    id: 'LP-2026-8828',
    merchantId: 'm-aurelia',
    merchantName: 'Aurelia Medical Systems',
    merchantTier: 'Enterprise',
    corridor: 'US → UK',
    amountUsd: 53120,
    reference: 'ACH-UK-904',
    status: 'Settled',
    rail: 'Instant rail',
    createdAtIso: isoAgo(3 * DAY + 3 * HOUR),
    auditLog: [
      {
        id: 'ev-8828-1',
        timestampIso: isoAgo(3 * DAY + 3 * HOUR),
        actor: 'Treasury scheduler',
        action: 'Batch created',
        detail: 'UK subsidiary quarterly supplier disbursement.',
      },
      {
        id: 'ev-8828-2',
        timestampIso: isoAgo(3 * DAY + 2 * HOUR),
        actor: 'FPS UK Connector',
        action: 'Settlement finalized',
        detail: 'Confirmed credit with Faster Payments reference 8828-UK.',
      },
    ],
  },
]

export const INITIAL_SANDBOX_BATCHES: PayoutBatch[] = [
  {
    id: 'SBX-2026-0412',
    merchantId: 'm-nordvik',
    merchantName: 'Nordvik Freight Logistics',
    merchantTier: 'Enterprise',
    corridor: 'US → EU',
    amountUsd: 9400,
    reference: 'TEST-SEPA-01',
    status: 'Processing',
    rail: 'Standard ACH/SEPA',
    createdAtIso: isoAgo(18 * MINUTE),
    auditLog: [
      {
        id: 'ev-sbx-1',
        timestampIso: isoAgo(18 * MINUTE),
        actor: 'Sandbox Runner',
        action: 'Simulated batch queued',
        detail: 'Testing webhook callback payload against staging SEPA rail.',
      },
    ],
  },
  {
    id: 'SBX-2026-0411',
    merchantId: 'm-kuroda',
    merchantName: 'Kuroda Precision Robotics',
    merchantTier: 'Growth',
    corridor: 'US → JP',
    amountUsd: 5200,
    reference: 'TEST-JPY-DELAY',
    status: 'Processing',
    rail: 'Instant rail',
    createdAtIso: isoAgo(52 * MINUTE),
    auditLog: [
      {
        id: 'ev-sbx-2',
        timestampIso: isoAgo(52 * MINUTE),
        actor: 'Sandbox Runner',
        action: 'Latency fault injected',
        detail: 'Simulating elevated JBA corridor delay behavior.',
      },
    ],
  },
  {
    id: 'SBX-2026-0410',
    merchantId: 'm-helios',
    merchantName: 'Helios Cloud Infrastructure',
    merchantTier: 'Growth',
    corridor: 'EU → SG',
    amountUsd: 11800,
    reference: 'TEST-FAIL-RETRY',
    status: 'Failed',
    rail: 'Instant rail',
    createdAtIso: isoAgo(4 * HOUR),
    failureReason: 'Simulated gateway 504 timeout for retry workflow verification.',
    auditLog: [
      {
        id: 'ev-sbx-3',
        timestampIso: isoAgo(4 * HOUR),
        actor: 'Sandbox Runner',
        action: 'Simulated rejection',
        detail: 'Returned synthetic ERR_SIM_TIMEOUT to validate ops retry button.',
      },
    ],
  },
  {
    id: 'SBX-2026-0409',
    merchantId: 'm-aurelia',
    merchantName: 'Aurelia Medical Systems',
    merchantTier: 'Enterprise',
    corridor: 'US → EU',
    amountUsd: 42000,
    reference: null,
    status: 'Settled',
    rail: 'Instant rail',
    createdAtIso: isoAgo(1 * DAY),
    auditLog: [
      {
        id: 'ev-sbx-4',
        timestampIso: isoAgo(1 * DAY),
        actor: 'Sandbox Runner',
        action: 'Simulated settlement finalized',
        detail: 'Completed end-to-end mock settlement.',
      },
    ],
  },
  {
    id: 'SBX-2026-0408',
    merchantId: 'm-meridian',
    merchantName: 'Meridian Maritime Charter',
    merchantTier: 'Growth',
    corridor: 'EU → SG',
    amountUsd: -420,
    reference: 'TEST-CLAWBACK',
    status: 'Settled',
    rail: 'Standard ACH/SEPA',
    createdAtIso: isoAgo(2 * DAY),
    auditLog: [
      {
        id: 'ev-sbx-5',
        timestampIso: isoAgo(2 * DAY),
        actor: 'Sandbox Runner',
        action: 'Mock fee adjustment settled',
        detail: 'Verified negative ledger balancing.',
      },
    ],
  },
  {
    id: 'SBX-2026-0407',
    merchantId: 'm-caledonia',
    merchantName: 'Caledonia Energy Grid',
    merchantTier: 'Enterprise',
    corridor: 'US → UK',
    amountUsd: 38500,
    reference: 'TEST-FPS-88',
    status: 'Settled',
    rail: 'Standard ACH/SEPA',
    createdAtIso: isoAgo(3 * DAY),
    auditLog: [
      {
        id: 'ev-sbx-6',
        timestampIso: isoAgo(3 * DAY),
        actor: 'Sandbox Runner',
        action: 'Simulated settlement finalized',
        detail: 'Verified GBP corridor formatting and settlement webhooks.',
      },
    ],
  },
]

// Chart series reconciled exactly: 30d buckets sum to $1,482,650 in Production!
export const CHART_SERIES: Record<EnvironmentMode, Record<TimeWindow, ChartBucket[]>> = {
  Production: {
    '7d': [
      { id: 'p7-1', labelDateIso: '2026-12-04T00:00:00Z', volumeUsd: 168400, batches: 18, successRate: 0.996 },
      { id: 'p7-2', labelDateIso: '2026-12-05T00:00:00Z', volumeUsd: 192350, batches: 21, successRate: 0.995 },
      { id: 'p7-3', labelDateIso: '2026-12-06T00:00:00Z', volumeUsd: 141200, batches: 15, successRate: 0.992 },
      { id: 'p7-4', labelDateIso: '2026-12-07T00:00:00Z', volumeUsd: 214800, batches: 24, successRate: 0.997 },
      { id: 'p7-5', labelDateIso: '2026-12-08T00:00:00Z', volumeUsd: 188900, batches: 19, successRate: 0.994 },
      { id: 'p7-6', labelDateIso: '2026-12-09T00:00:00Z', volumeUsd: 236500, batches: 26, successRate: 0.995 },
      { id: 'p7-7', labelDateIso: '2026-12-10T00:00:00Z', volumeUsd: 204900, batches: 22, successRate: 0.991 },
    ],
    '30d': [
      { id: 'p30-1', labelDateIso: '2026-11-11T00:00:00Z', volumeUsd: 124500, batches: 14, successRate: 0.993 },
      { id: 'p30-2', labelDateIso: '2026-11-14T00:00:00Z', volumeUsd: 138900, batches: 16, successRate: 0.995 },
      { id: 'p30-3', labelDateIso: '2026-11-17T00:00:00Z', volumeUsd: 151200, batches: 18, successRate: 0.994 },
      { id: 'p30-4', labelDateIso: '2026-11-20T00:00:00Z', volumeUsd: 132450, batches: 15, successRate: 0.991 },
      { id: 'p30-5', labelDateIso: '2026-11-23T00:00:00Z', volumeUsd: 146800, batches: 17, successRate: 0.996 },
      { id: 'p30-6', labelDateIso: '2026-11-26T00:00:00Z', volumeUsd: 162300, batches: 19, successRate: 0.995 },
      { id: 'p30-7', labelDateIso: '2026-11-29T00:00:00Z', volumeUsd: 144100, batches: 16, successRate: 0.993 },
      { id: 'p30-8', labelDateIso: '2026-12-02T00:00:00Z', volumeUsd: 158700, batches: 18, successRate: 0.996 },
      { id: 'p30-9', labelDateIso: '2026-12-06T00:00:00Z', volumeUsd: 171200, batches: 21, successRate: 0.995 },
      { id: 'p30-10', labelDateIso: '2026-12-10T00:00:00Z', volumeUsd: 152500, batches: 19, successRate: 0.992 },
    ],
    '90d': [
      { id: 'p90-1', labelDateIso: '2026-09-18T00:00:00Z', volumeUsd: 412000, batches: 48, successRate: 0.991 },
      { id: 'p90-2', labelDateIso: '2026-09-28T00:00:00Z', volumeUsd: 448500, batches: 52, successRate: 0.993 },
      { id: 'p90-3', labelDateIso: '2026-10-08T00:00:00Z', volumeUsd: 436200, batches: 51, successRate: 0.994 },
      { id: 'p90-4', labelDateIso: '2026-10-18T00:00:00Z', volumeUsd: 489400, batches: 56, successRate: 0.995 },
      { id: 'p90-5', labelDateIso: '2026-10-28T00:00:00Z', volumeUsd: 465800, batches: 54, successRate: 0.994 },
      { id: 'p90-6', labelDateIso: '2026-11-07T00:00:00Z', volumeUsd: 512300, batches: 59, successRate: 0.996 },
      { id: 'p90-7', labelDateIso: '2026-11-17T00:00:00Z', volumeUsd: 494700, batches: 57, successRate: 0.995 },
      { id: 'p90-8', labelDateIso: '2026-11-27T00:00:00Z', volumeUsd: 531200, batches: 62, successRate: 0.994 },
      { id: 'p90-9', labelDateIso: '2026-12-10T00:00:00Z', volumeUsd: 518900, batches: 60, successRate: 0.994 },
    ],
  },
  Sandbox: {
    '7d': [
      { id: 's7-1', labelDateIso: '2026-12-04T00:00:00Z', volumeUsd: 16200, batches: 4, successRate: 0.96 },
      { id: 's7-2', labelDateIso: '2026-12-05T00:00:00Z', volumeUsd: 22400, batches: 5, successRate: 0.97 },
      { id: 's7-3', labelDateIso: '2026-12-06T00:00:00Z', volumeUsd: 14800, batches: 3, successRate: 0.95 },
      { id: 's7-4', labelDateIso: '2026-12-07T00:00:00Z', volumeUsd: 26100, batches: 6, successRate: 0.98 },
      { id: 's7-5', labelDateIso: '2026-12-08T00:00:00Z', volumeUsd: 19500, batches: 4, successRate: 0.97 },
      { id: 's7-6', labelDateIso: '2026-12-09T00:00:00Z', volumeUsd: 24900, batches: 5, successRate: 0.97 },
      { id: 's7-7', labelDateIso: '2026-12-10T00:00:00Z', volumeUsd: 18900, batches: 4, successRate: 0.96 },
    ],
    '30d': [
      { id: 's30-1', labelDateIso: '2026-11-11T00:00:00Z', volumeUsd: 11800, batches: 3, successRate: 0.96 },
      { id: 's30-2', labelDateIso: '2026-11-14T00:00:00Z', volumeUsd: 14200, batches: 4, successRate: 0.97 },
      { id: 's30-3', labelDateIso: '2026-11-17T00:00:00Z', volumeUsd: 13600, batches: 4, successRate: 0.96 },
      { id: 's30-4', labelDateIso: '2026-11-20T00:00:00Z', volumeUsd: 12900, batches: 3, successRate: 0.95 },
      { id: 's30-5', labelDateIso: '2026-11-23T00:00:00Z', volumeUsd: 15400, batches: 5, successRate: 0.98 },
      { id: 's30-6', labelDateIso: '2026-11-26T00:00:00Z', volumeUsd: 16100, batches: 5, successRate: 0.97 },
      { id: 's30-7', labelDateIso: '2026-11-29T00:00:00Z', volumeUsd: 13800, batches: 4, successRate: 0.97 },
      { id: 's30-8', labelDateIso: '2026-12-02T00:00:00Z', volumeUsd: 14900, batches: 4, successRate: 0.98 },
      { id: 's30-9', labelDateIso: '2026-12-06T00:00:00Z', volumeUsd: 15700, batches: 5, successRate: 0.97 },
      { id: 's30-10', labelDateIso: '2026-12-10T00:00:00Z', volumeUsd: 14400, batches: 4, successRate: 0.96 },
    ],
    '90d': [
      { id: 's90-1', labelDateIso: '2026-09-18T00:00:00Z', volumeUsd: 38200, batches: 11, successRate: 0.95 },
      { id: 's90-2', labelDateIso: '2026-09-28T00:00:00Z', volumeUsd: 42100, batches: 12, successRate: 0.96 },
      { id: 's90-3', labelDateIso: '2026-10-08T00:00:00Z', volumeUsd: 41600, batches: 12, successRate: 0.96 },
      { id: 's90-4', labelDateIso: '2026-10-18T00:00:00Z', volumeUsd: 45800, batches: 14, successRate: 0.97 },
      { id: 's90-5', labelDateIso: '2026-10-28T00:00:00Z', volumeUsd: 44300, batches: 13, successRate: 0.97 },
      { id: 's90-6', labelDateIso: '2026-11-07T00:00:00Z', volumeUsd: 49200, batches: 15, successRate: 0.97 },
      { id: 's90-7', labelDateIso: '2026-11-17T00:00:00Z', volumeUsd: 46900, batches: 14, successRate: 0.96 },
      { id: 's90-8', labelDateIso: '2026-11-27T00:00:00Z', volumeUsd: 51100, batches: 16, successRate: 0.98 },
      { id: 's90-9', labelDateIso: '2026-12-10T00:00:00Z', volumeUsd: 48400, batches: 15, successRate: 0.97 },
    ],
  },
}

export const INITIAL_RULES: SettlementRule[] = [
  {
    id: 'rule-dual-approval',
    name: 'Dual treasury sign-off above $100,000',
    scope: 'All corridors',
    description: 'Requires a second finance ops approver before locking USD liquidity for large batches.',
    enabled: true,
    triggerSummary: 'Amount > $100,000',
  },
  {
    id: 'rule-jp-throttle',
    name: 'Corridor latency advisory for US → JP',
    scope: 'US → JP',
    description: 'Surfaces an operational alert when Tokyo correspondent clearing exceeds 30 minutes median.',
    enabled: true,
    triggerSummary: 'Latency > 30m',
  },
  {
    id: 'rule-clawback-netting',
    name: 'Automatic negative fee and clawback netting',
    scope: 'Enterprise & Growth',
    description: 'Deducts returned wire charges and FX variance adjustments from the active settlement cycle.',
    enabled: true,
    triggerSummary: 'Dispute or return event',
  },
  {
    id: 'rule-instant-fallback',
    name: 'Fallback from Instant rail to Standard ACH/SEPA',
    scope: 'US → EU, US → UK',
    description: 'Reroutes timed-out instant disbursements to the next T+1 clearing window instead of failing.',
    enabled: false,
    triggerSummary: 'Gateway timeout > 10m',
  },
]

// Intl-first formatters (consistent en-US treasury locale)
const LOCALE = 'en-US'

const currencyExactFmt = new Intl.NumberFormat(LOCALE, {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0,
})

const currencyPreciseFmt = new Intl.NumberFormat(LOCALE, {
  style: 'currency',
  currency: 'USD',
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
})

const currencyCompactFmt = new Intl.NumberFormat(LOCALE, {
  style: 'currency',
  currency: 'USD',
  notation: 'compact',
  maximumFractionDigits: 1,
})

const percentFmt = new Intl.NumberFormat(LOCALE, {
  style: 'percent',
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
})

const numberFmt = new Intl.NumberFormat(LOCALE)

const exactUtcFmt = new Intl.DateTimeFormat(LOCALE, {
  dateStyle: 'medium',
  timeStyle: 'short',
  timeZone: 'UTC',
})

const chartDateFmt = new Intl.DateTimeFormat(LOCALE, {
  month: 'short',
  day: 'numeric',
  timeZone: 'UTC',
})

const relTimeNarrowFmt = new Intl.RelativeTimeFormat(LOCALE, {
  numeric: 'always',
  style: 'narrow',
})

export function formatCurrency(amount: number): string {
  return Number.isInteger(amount)
    ? currencyExactFmt.format(amount)
    : currencyPreciseFmt.format(amount)
}

export function formatCompactCurrency(amount: number): string {
  return currencyCompactFmt.format(amount)
}

export function formatPercent(ratio: number): string {
  return percentFmt.format(ratio)
}

export function formatNumber(value: number): string {
  return numberFmt.format(value)
}

export function formatExactUtc(iso: string): string {
  return `${exactUtcFmt.format(new Date(iso))} UTC`
}

export function formatChartDate(iso: string): string {
  return chartDateFmt.format(new Date(iso))
}

export function formatRelativeTime(iso: string, nowMs: number = REFERENCE_NOW_MS): string {
  const diffMs = Date.parse(iso) - nowMs
  const absMs = Math.abs(diffMs)
  if (absMs < 45 * 1000) {
    return 'Just now'
  }
  if (absMs < HOUR) {
    const mins = Math.round(diffMs / MINUTE)
    return relTimeNarrowFmt.format(mins, 'minute')
  }
  if (absMs < DAY) {
    const hours = Math.round(diffMs / HOUR)
    return relTimeNarrowFmt.format(hours, 'hour')
  }
  const days = Math.round(diffMs / DAY)
  return relTimeNarrowFmt.format(days, 'day')
}

export function normalizeCorridorQuery(input: string): string {
  return input.toLowerCase().replace(/->/g, '→').replace(/\s+/g, ' ').trim()
}
