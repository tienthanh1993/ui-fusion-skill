import { useEffect, useMemo, useRef, useState } from 'react'

type Region = 'all' | 'us-east' | 'eu-central' | 'ap-northeast'
type WindowRange = '1h' | '6h' | '24h'
type SortKey = 'service' | 'p95Ms' | 'errorRate' | 'deployedAt'
type SortDir = 'asc' | 'desc'

interface Deployment {
  id: string
  service: string
  sha: string
  region: Exclude<Region, 'all'>
  p95Ms: number
  latencyDeltaMs: number | null
  errorRate: number // fraction (e.g. 0.0001 -> 0.01%)
  status: 'Healthy' | 'Canary' | 'Rolled back'
  tone: 'ok' | 'warn' | 'err'
  deployedAt: string // ISO-8601 UTC timestamp
  deployedOffsetMin: number
  author: string
  log: string
}

interface ToastItem {
  id: number
  tone: 'ok' | 'info'
  message: string
  onUndo?: () => void
}

const LOCALE =
  (typeof navigator !== 'undefined' && (navigator.languages?.[0] || navigator.language)) || 'en-US'
const REFERENCE_NOW = Date.parse('2026-12-10T12:00:00Z')

const intFmt = new Intl.NumberFormat(LOCALE)
const compactFmt = new Intl.NumberFormat(LOCALE, {
  notation: 'compact',
  maximumFractionDigits: 1,
})
const pctFmt = new Intl.NumberFormat(LOCALE, {
  style: 'percent',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})
const pctShortFmt = new Intl.NumberFormat(LOCALE, {
  style: 'percent',
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
})
const signedNumFmt = new Intl.NumberFormat(LOCALE, {
  signDisplay: 'exceptZero',
})
const fullDateFmt = new Intl.DateTimeFormat(LOCALE, {
  dateStyle: 'medium',
  timeStyle: 'short',
  timeZone: 'UTC',
})
const relTimeFmt = new Intl.RelativeTimeFormat(LOCALE, { numeric: 'auto', style: 'short' })

function formatRelativeMinutes(offsetMin: number): string {
  if (offsetMin < 60) return relTimeFmt.format(-offsetMin, 'minute')
  const hours = Math.round(offsetMin / 60)
  if (hours < 24) return relTimeFmt.format(-hours, 'hour')
  return relTimeFmt.format(-Math.round(hours / 24), 'day')
}

function makeIso(offsetMin: number): string {
  return new Date(REFERENCE_NOW - offsetMin * 60_000).toISOString()
}

const INITIAL_DEPLOYMENTS: Deployment[] = [
  {
    id: 'rel-814',
    service: 'edge-router',
    sha: '8f3c91a',
    region: 'us-east',
    p95Ms: 18,
    latencyDeltaMs: -4,
    errorRate: 0.0001,
    status: 'Healthy',
    tone: 'ok',
    deployedAt: makeIso(12),
    deployedOffsetMin: 12,
    author: 'Nadia Chen',
    log: '11:42:08  promoted rel-814 to 100% traffic\n11:42:11  health probe 200 OK across 24 PoPs\n11:42:14  p95 settled at 18 ms (budget 35 ms)',
  },
  {
    id: 'rel-813',
    service: 'auth-gateway',
    sha: '4d20be7',
    region: 'eu-central',
    p95Ms: 42,
    latencyDeltaMs: 11,
    errorRate: 0.0018,
    status: 'Canary',
    tone: 'warn',
    deployedAt: makeIso(28),
    deployedOffsetMin: 28,
    author: 'Jonas Lind',
    log: '11:26:40  canary shifted to 15% eu-central\n11:27:05  token cache warm ratio 94.2%\n11:28:12  watching p95 tail (42 ms)',
  },
  {
    id: 'rel-812',
    service: 'billing-worker',
    sha: 'c91a44f',
    region: 'us-east',
    p95Ms: 24,
    latencyDeltaMs: -2,
    errorRate: 0,
    status: 'Healthy',
    tone: 'ok',
    deployedAt: makeIso(65),
    deployedOffsetMin: 65,
    author: 'Priya Nair',
    log: '10:51:03  worker pool drained old revision\n10:51:22  queue depth steady at 14 jobs\n10:51:30  zero retry spikes observed',
  },
  {
    id: 'rel-811',
    service: 'media-proxy',
    sha: '1a77c02',
    region: 'ap-northeast',
    p95Ms: 31,
    latencyDeltaMs: null,
    errorRate: 0.0003,
    status: 'Healthy',
    tone: 'ok',
    deployedAt: makeIso(120),
    deployedOffsetMin: 120,
    author: 'Kenji Sato',
    log: '09:44:10  tokyo edge pool verified\n09:44:19  avif transcode cache hit 97.4%\n09:44:28  p95 stabilized at 31 ms',
  },
  {
    id: 'rel-810',
    service: 'search-ranker',
    sha: 'e55081d',
    region: 'eu-central',
    p95Ms: 89,
    latencyDeltaMs: 37,
    errorRate: 0.0142,
    status: 'Rolled back',
    tone: 'err',
    deployedAt: makeIso(240),
    deployedOffsetMin: 240,
    author: 'Tomas Novak',
    log: '07:18:02  elevated 502 rate on shard eu-03\n07:18:19  auto-rollback triggered to rel-808\n07:18:31  traffic restored to healthy baseline',
  },
  {
    id: 'rel-809',
    service: 'session-broker',
    sha: '7b44f1e',
    region: 'us-east',
    p95Ms: 21,
    latencyDeltaMs: -5,
    errorRate: 0.0002,
    status: 'Healthy',
    tone: 'ok',
    deployedAt: makeIso(310),
    deployedOffsetMin: 310,
    author: 'Claire Dupont',
    log: '06:50:12  session table compaction finished\n06:50:29  p95 dropped 5 ms across us-east',
  },
  {
    id: 'rel-808',
    service: 'webhook-dispatcher',
    sha: '9c11d8a',
    region: 'ap-northeast',
    p95Ms: 29,
    latencyDeltaMs: -1,
    errorRate: 0.0004,
    status: 'Healthy',
    tone: 'ok',
    deployedAt: makeIso(420),
    deployedOffsetMin: 420,
    author: 'Minh Tran',
    log: '05:00:08  retry backoff policy synced\n05:00:19  delivery success 99.96%',
  },
  {
    id: 'rel-807',
    service: 'tls-terminator',
    sha: '3e88c2b',
    region: 'eu-central',
    p95Ms: 16,
    latencyDeltaMs: -3,
    errorRate: 0,
    status: 'Healthy',
    tone: 'ok',
    deployedAt: makeIso(540),
    deployedOffsetMin: 540,
    author: 'Henrik Holm',
    log: '03:00:05  OCSP stapling bundle refreshed\n03:00:14  handshake p95 steady at 16 ms',
  },
  {
    id: 'rel-806',
    service: 'rate-limiter',
    sha: '6a210f4',
    region: 'us-east',
    p95Ms: 14,
    latencyDeltaMs: 0,
    errorRate: 0.0001,
    status: 'Healthy',
    tone: 'ok',
    deployedAt: makeIso(690),
    deployedOffsetMin: 690,
    author: 'Devon Brooks',
    log: '00:30:02  token bucket shard rebalance done\n00:30:11  zero false throttling reports',
  },
  {
    id: 'rel-805',
    service: 'image-optimizer',
    sha: '5f09e7c',
    region: 'ap-northeast',
    p95Ms: 38,
    latencyDeltaMs: 6,
    errorRate: 0.0009,
    status: 'Canary',
    tone: 'warn',
    deployedAt: makeIso(840),
    deployedOffsetMin: 840,
    author: 'Yuki Tanaka',
    log: '22:00:10  WebP encoder v4 canary at 20%\n22:00:32  watching decode queue depth',
  },
  {
    id: 'rel-804',
    service: 'geo-resolver',
    sha: '2d71a55',
    region: 'eu-central',
    p95Ms: 22,
    latencyDeltaMs: -2,
    errorRate: 0.0001,
    status: 'Healthy',
    tone: 'ok',
    deployedAt: makeIso(1080),
    deployedOffsetMin: 1080,
    author: 'Sofia Rossi',
    log: '18:00:04  MaxMind ASN dataset v2026.12 loaded\n18:00:17  lookup cache warm 99.1%',
  },
  {
    id: 'rel-803',
    service: 'audit-ingestor',
    sha: '0b93f61',
    region: 'us-east',
    p95Ms: 27,
    latencyDeltaMs: -3,
    errorRate: 0,
    status: 'Healthy',
    tone: 'ok',
    deployedAt: makeIso(1440),
    deployedOffsetMin: 1440,
    author: 'Omar Farouk',
    log: '12:00:00  partition compactor upgraded\n12:00:19  ingest lag below 120 ms',
  },
]

const SERIES: Record<WindowRange, number[]> = {
  '1h': [28, 29, 32, 31, 37, 45, 43, 38, 36, 42, 41, 41],
  '6h': [26, 28, 34, 52, 46, 38, 34, 33, 36, 40, 42, 41],
  '24h': [24, 23, 25, 31, 39, 58, 49, 36, 32, 35, 39, 41],
}

const AXIS_TICKS: Record<WindowRange, [string, string, string, string]> = {
  '1h': ['13:00', '13:20', '13:40', '14:00'],
  '6h': ['08:00', '10:00', '12:00', '14:00'],
  '24h': ['14:00 -1d', '22:00', '06:00', '14:00'],
}

const REGION_LATENCY = [
  { id: 'us-east', label: 'us-east (Virginia)', ms: 18, pct: 30, warn: false },
  { id: 'us-west', label: 'us-west (Oregon)', ms: 24, pct: 40, warn: false },
  { id: 'ap-northeast', label: 'ap-northeast (Tokyo)', ms: 31, pct: 52, warn: false },
  { id: 'eu-west', label: 'eu-west (Dublin)', ms: 34, pct: 57, warn: false },
  { id: 'eu-central', label: 'eu-central (Frankfurt)', ms: 54, pct: 90, warn: true },
]

const EXACT_RPS = 48214
const VALID_PAGE_SIZES = [5, 10, 25] as const
const VALID_SORT_KEYS: SortKey[] = ['service', 'p95Ms', 'errorRate', 'deployedAt']

function readInitialQueryState() {
  const params = new URLSearchParams(window.location.search)
  const rawRegion = params.get('region') as Region | null
  const region: Region =
    rawRegion && ['all', 'us-east', 'eu-central', 'ap-northeast'].includes(rawRegion)
      ? rawRegion
      : 'all'
  const query = params.get('q') || ''
  const rawPage = Number(params.get('page') || '1')
  const page = Number.isInteger(rawPage) && rawPage >= 1 ? rawPage : 1
  const rawSize = Number(params.get('pageSize') || '5')
  const pageSize = (VALID_PAGE_SIZES as readonly number[]).includes(rawSize) ? rawSize : 5
  const rawSort = params.get('sort') || 'deployedAt:desc'
  const [sk, sd] = rawSort.split(':')
  const sortKey: SortKey = VALID_SORT_KEYS.includes(sk as SortKey) ? (sk as SortKey) : 'deployedAt'
  const sortDir: SortDir = sd === 'asc' || sd === 'desc' ? sd : 'desc'
  return { region, query, page, pageSize, sortKey, sortDir }
}

function getVisiblePages(current: number, total: number): (number | 'ellipsis')[] {
  if (total <= 5) return Array.from({ length: total }, (_, i) => i + 1)
  const out: (number | 'ellipsis')[] = [1]
  if (current > 3) out.push('ellipsis')
  const start = Math.max(2, current - 1)
  const end = Math.min(total - 1, current + 1)
  for (let p = start; p <= end; p++) out.push(p)
  if (current < total - 2) out.push('ellipsis')
  out.push(total)
  return out
}

export function App() {
  const initial = useMemo(() => readInitialQueryState(), [])
  const [deployments, setDeployments] = useState<Deployment[]>(INITIAL_DEPLOYMENTS)
  const [region, setRegion] = useState<Region>(initial.region)
  const [range, setRange] = useState<WindowRange>('1h')
  const [query, setQuery] = useState(initial.query)
  const [sortKey, setSortKey] = useState<SortKey>(initial.sortKey)
  const [sortDir, setSortDir] = useState<SortDir>(initial.sortDir)
  const [page, setPage] = useState(initial.page)
  const [pageSize, setPageSize] = useState(initial.pageSize)
  const [env, setEnv] = useState('production')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [deployOpen, setDeployOpen] = useState(false)
  const [deployService, setDeployService] = useState('edge-router')
  const [deployRegion, setDeployRegion] = useState<Exclude<Region, 'all'>>('us-east')
  const [deploySha, setDeploySha] = useState('')
  const [deployStrategy, setDeployStrategy] = useState<'canary' | 'full'>('canary')
  const [shaError, setShaError] = useState<string | null>(null)
  const [rpsOpen, setRpsOpen] = useState(false)
  const [alertBanner, setAlertBanner] = useState<{
    tone: 'warn' | 'err'
    title: string
    detail: string
  } | null>({
    tone: 'warn',
    title: 'Warning:',
    detail: 'eu-central tail latency reached 54 ms (above 35 ms SLO).',
  })
  const [toasts, setToasts] = useState<ToastItem[]>([])
  const [toastPaused, setToastPaused] = useState(false)
  const [pageAnnouncement, setPageAnnouncement] = useState('')
  const nextToastId = useRef(1)
  const nextReleaseNum = useRef(815)
  const drawerRef = useRef<HTMLDialogElement>(null)
  const deployDialogRef = useRef<HTMLDialogElement>(null)
  const deployTriggerRef = useRef<HTMLButtonElement>(null)
  const shaInputRef = useRef<HTMLInputElement>(null)

  const selected = deployments.find((d) => d.id === selectedId) || null

  useEffect(() => {
    const dialog = drawerRef.current
    if (!dialog) return
    if (selected && !dialog.open) {
      dialog.showModal()
    } else if (!selected && dialog.open) {
      dialog.close()
    }
  }, [selected])

  useEffect(() => {
    const dlg = deployDialogRef.current
    if (!dlg) return
    if (deployOpen && !dlg.open) {
      dlg.showModal()
    } else if (!deployOpen && dlg.open) {
      dlg.close()
    }
  }, [deployOpen])

  // Auto-dismiss non-critical success/info toasts after 5s, pausing on pointer hover or keyboard focus
  useEffect(() => {
    if (toasts.length === 0 || toastPaused) return
    const timer = window.setTimeout(() => {
      setToasts((list) => list.slice(1))
    }, 5000)
    return () => window.clearTimeout(timer)
  }, [toasts, toastPaused])

  const filtered = useMemo(() => {
    return deployments.filter((d) => {
      if (region !== 'all' && d.region !== region) return false
      if (query.trim()) {
        const q = query.toLowerCase()
        return (
          d.service.toLowerCase().includes(q) ||
          d.sha.toLowerCase().includes(q) ||
          d.author.toLowerCase().includes(q)
        )
      }
      return true
    })
  }, [deployments, region, query])

  const sorted = useMemo(() => {
    const copy = [...filtered]
    const dir = sortDir === 'asc' ? 1 : -1
    copy.sort((a, b) => {
      let cmp = 0
      if (sortKey === 'service') cmp = a.service.localeCompare(b.service)
      else if (sortKey === 'p95Ms') cmp = a.p95Ms - b.p95Ms
      else if (sortKey === 'errorRate') cmp = a.errorRate - b.errorRate
      else cmp = Date.parse(a.deployedAt) - Date.parse(b.deployedAt)
      if (cmp !== 0) return cmp * dir
      return b.id.localeCompare(a.id)
    })
    return copy
  }, [filtered, sortKey, sortDir])

  const totalItems = sorted.length
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize))
  const safePage = Math.min(page, totalPages)

  useEffect(() => {
    if (page !== safePage) setPage(safePage)
  }, [page, safePage])

  // Sync active pagination, sorting, and filtering to URL query parameters without reload
  useEffect(() => {
    const params = new URLSearchParams()
    if (region !== 'all') params.set('region', region)
    if (query.trim()) params.set('q', query.trim())
    if (sortKey !== 'deployedAt' || sortDir !== 'desc') params.set('sort', `${sortKey}:${sortDir}`)
    if (safePage > 1) params.set('page', String(safePage))
    if (pageSize !== 5) params.set('pageSize', String(pageSize))
    const qs = params.toString()
    const nextUrl = `${window.location.pathname}${qs ? `?${qs}` : ''}${window.location.hash}`
    window.history.replaceState(null, '', nextUrl)
  }, [region, query, sortKey, sortDir, safePage, pageSize])

  // Warn before navigating away with unsaved deploy modal edits
  useEffect(() => {
    if (!deployOpen || !deploySha.trim()) return
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault()
      e.returnValue = ''
    }
    window.addEventListener('beforeunload', handleBeforeUnload)
    return () => window.removeEventListener('beforeunload', handleBeforeUnload)
  }, [deployOpen, deploySha])

  const pageStartIdx = (safePage - 1) * pageSize
  const pagedRows = useMemo(
    () => sorted.slice(pageStartIdx, pageStartIdx + pageSize),
    [sorted, pageStartIdx, pageSize]
  )
  const rangeStart = totalItems === 0 ? 0 : pageStartIdx + 1
  const rangeEnd = Math.min(pageStartIdx + pageSize, totalItems)
  const visiblePages = useMemo(() => getVisiblePages(safePage, totalPages), [safePage, totalPages])

  const points = SERIES[range]
  const maxVal = 60
  const svgPoints = points
    .map((v, i) => {
      const x = (i / (points.length - 1)) * 640
      const y = 186 - (Math.min(v, maxVal) / maxVal) * 172
      return `${x.toFixed(1)},${y.toFixed(1)}`
    })
    .join(' ')

  const areaPoints = `0,186 ${svgPoints} 640,186`
  const sloY = (186 - (35 / maxVal) * 172).toFixed(1)

  const avgP95 = Math.round(
    filtered.reduce((sum, d) => sum + d.p95Ms, 0) / Math.max(filtered.length, 1)
  )

  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'))
    } else {
      setSortKey(key)
      setSortDir(key === 'service' ? 'asc' : 'desc')
    }
    setPage(1)
  }

  const handleRegionChange = (next: Region) => {
    setRegion(next)
    setPage(1)
  }

  const handleQueryChange = (val: string) => {
    setQuery(val)
    setPage(1)
  }

  const handlePageSizeChange = (size: number) => {
    setPageSize(size)
    setPage(1)
    setPageAnnouncement(`Showing up to ${size} deployments per page, starting at page 1.`)
  }

  const handleGoToPage = (target: number) => {
    const clamped = Math.max(1, Math.min(totalPages, target))
    setPage(clamped)
    setPageAnnouncement(`Page ${clamped} of ${totalPages}`)
  }

  const handleClearFilters = () => {
    setRegion('all')
    setQuery('')
    setPage(1)
  }

  const pushToast = (message: string, tone: 'ok' | 'info' = 'ok', onUndo?: () => void) => {
    const id = nextToastId.current++
    setToasts((list) => [...list.filter((t) => t.message !== message).slice(-2), { id, tone, message, onUndo }])
  }

  const handleRollback = (id: string) => {
    const target = deployments.find((d) => d.id === id)
    setDeployments((list) =>
      list.map((item) =>
        item.id === id
          ? {
              ...item,
              status: 'Rolled back',
              tone: 'err',
              p95Ms: 19,
              latencyDeltaMs: -23,
              errorRate: 0.0001,
            }
          : item
      )
    )
    if (target) {
      setAlertBanner({
        tone: 'err',
        title: 'Rollback active:',
        detail: `${target.service} (${target.id}) was reverted to the last healthy revision.`,
      })
      pushToast(`Rolled back ${target.service} (${target.id}).`, 'info', () => {
        setDeployments((list) => list.map((item) => (item.id === id ? target : item)))
        setAlertBanner(null)
      })
    }
  }

  const validateSha = (val: string): string | null => {
    const trimmed = val.trim()
    if (!trimmed) return 'Enter a 7 to 40 character hexadecimal commit SHA (for example, 9a4f2c1).'
    if (!/^[0-9a-f]{7,40}$/i.test(trimmed)) {
      return 'Use 7 to 40 hexadecimal characters (0-9, a-f) with no spaces.'
    }
    return null
  }

  const handleCloseDeployModal = () => {
    setDeployOpen(false)
    setShaError(null)
    window.requestAnimationFrame(() => {
      deployTriggerRef.current?.focus()
    })
  }

  const handleDeploySubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const err = validateSha(deploySha)
    if (err) {
      setShaError(err)
      shaInputRef.current?.focus()
      return
    }
    const relNum = nextReleaseNum.current++
    const relId = `rel-${relNum}`
    const cleanSha = deploySha.trim().slice(0, 7).toLowerCase()
    const isCanary = deployStrategy === 'canary'
    const created: Deployment = {
      id: relId,
      service: deployService,
      sha: cleanSha,
      region: deployRegion,
      p95Ms: isCanary ? 26 : 20,
      latencyDeltaMs: isCanary ? 2 : -1,
      errorRate: 0.0001,
      status: isCanary ? 'Canary' : 'Healthy',
      tone: isCanary ? 'warn' : 'ok',
      deployedAt: new Date(REFERENCE_NOW).toISOString(),
      deployedOffsetMin: 1,
      author: 'You',
      log: `12:00:00  queued ${relId} (${cleanSha}) to ${deployRegion} (${deployStrategy})\n12:00:04  health probes nominal across edge nodes`,
    }
    setDeployments((list) => [created, ...list])
    setPage(1)
    setDeploySha('')
    setShaError(null)
    setDeployOpen(false)
    pushToast(`Success: Queued ${relId} (${deployService}) for ${env}.`, 'ok', () => {
      setDeployments((list) => list.filter((item) => item.id !== relId))
    })
    window.requestAnimationFrame(() => {
      deployTriggerRef.current?.focus()
    })
  }

  const ariaSortFor = (key: SortKey): 'ascending' | 'descending' | 'none' => {
    if (sortKey !== key) return 'none'
    return sortDir === 'asc' ? 'ascending' : 'descending'
  }

  const renderSortIcon = (key: SortKey) => {
    const active = sortKey === key
    return (
      <svg
        width="12"
        height="12"
        viewBox="0 0 12 12"
        aria-hidden="true"
        className={`mr-sort-icon${active ? ' is-active' : ''}`}
      >
        {active && sortDir === 'asc' ? (
          <path d="M6 2.5L9.5 7.5H2.5L6 2.5Z" fill="currentColor" />
        ) : active && sortDir === 'desc' ? (
          <path d="M6 9.5L2.5 4.5H9.5L6 9.5Z" fill="currentColor" />
        ) : (
          <path d="M6 2L8.5 5H3.5L6 2ZM6 10L3.5 7H8.5L6 10Z" fill="currentColor" opacity="0.5" />
        )}
      </svg>
    )
  }

  const compactRps = `${compactFmt.format(EXACT_RPS)} req/s`
  const exactRps = `${intFmt.format(EXACT_RPS)} req/s`

  return (
    <>
      <header className="mr-bar">
        <div className="mr-bar__inner">
          <div className="mr-bar__left">
            <a href="#" className="mr-brand" data-brand translate="no">
              <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
                <rect x="2" y="2" width="6" height="14" rx="1.5" fill="#1d9a6c" />
                <rect x="10" y="6" width="6" height="10" rx="1.5" fill="#eef2ef" />
              </svg>
              <span>Meridian</span>
            </a>

            <nav className="mr-nav" aria-label="Workspace">
              <a href="#deployments" aria-current="page">
                Deployments
              </a>
              <a href="#regions">Edge PoPs</a>
              <a href="#traffic">Routing rules</a>
            </nav>
          </div>

          <div className="mr-bar__right">
            <select
              className="mr-env-select"
              aria-label="Environment"
              value={env}
              onChange={(e) => setEnv(e.target.value)}
            >
              <option value="production">Production</option>
              <option value="staging">Staging</option>
            </select>
            <button
              ref={deployTriggerRef}
              type="button"
              className="mr-btn-primary"
              onClick={() => setDeployOpen(true)}
            >
              New release
            </button>
          </div>
        </div>
      </header>

      <nav className="mr-mobile-subnav" aria-label="Mobile workspace sections">
        <a href="#deployments" aria-current="page">Deployments</a>
        <a href="#regions">Edge PoPs</a>
        <a href="#traffic">Routing rules</a>
      </nav>

      <main className="mr-main">
        {alertBanner && (
          <div
            role="alert"
            className="mr-alert"
            data-tone={alertBanner.tone}
          >
            <svg
              className="mr-alert__icon"
              width="16"
              height="16"
              viewBox="0 0 16 16"
              aria-hidden="true"
            >
              <path
                d="M8 1.5L14.5 13.5H1.5L8 1.5ZM7.25 6V9.5H8.75V6H7.25ZM7.25 10.75V12.25H8.75V10.75H7.25Z"
                fill="currentColor"
              />
            </svg>
            <div className="mr-alert__body">
              <strong>{alertBanner.title}</strong> {alertBanner.detail}
            </div>
            <button
              type="button"
              className="mr-alert__close"
              aria-label="Dismiss alert"
              onClick={() => setAlertBanner(null)}
            >
              <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
                <path
                  d="M3.5 3.5L10.5 10.5M10.5 3.5L3.5 10.5"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                />
              </svg>
            </button>
          </div>
        )}

        <div className="mr-toolbar">
          <h1>Edge routing overview</h1>
          <div className="mr-toolbar__controls">
            <div className="mr-segmented" role="tablist" aria-label="Filter region">
              {(['all', 'us-east', 'eu-central', 'ap-northeast'] as Region[]).map((r) => (
                <button
                  key={r}
                  type="button"
                  role="tab"
                  aria-selected={region === r}
                  onClick={() => handleRegionChange(r)}
                >
                  {r === 'all' ? 'All regions' : r}
                </button>
              ))}
            </div>
            <div className="mr-segmented" role="tablist" aria-label="Time range">
              {(['1h', '6h', '24h'] as WindowRange[]).map((w) => (
                <button
                  key={w}
                  type="button"
                  role="tab"
                  aria-selected={range === w}
                  onClick={() => setRange(w)}
                >
                  {w}
                </button>
              ))}
            </div>
          </div>
        </div>

        <section className="mr-kpi-grid" aria-label="Cluster metrics">
          <div className="mr-kpi">
            <span className="mr-kpi__label">Global p95 latency</span>
            <span
              className={`mr-kpi__val${avgP95 > 35 ? ' mr-kpi__val--warn' : ''}`}
              data-stat
            >
              {intFmt.format(avgP95)} ms
            </span>
            <span className="mr-kpi__sub">
              {avgP95 > 35 ? 'Above 35 ms SLO' : 'Within 35 ms SLO'}
            </span>
          </div>
          <div className="mr-kpi">
            <span className="mr-kpi__label">Requests per second</span>
            <span className="mr-kpi__disclosure">
              <button
                type="button"
                className="mr-kpi__val mr-kpi__trigger"
                data-stat
                data-full-value={exactRps}
                title={`Exact throughput: ${exactRps}`}
                aria-label={`${compactRps}, exact value ${exactRps}`}
                aria-describedby="rps-full-tooltip"
                aria-expanded={rpsOpen}
                onClick={() => setRpsOpen((v) => !v)}
                onBlur={() => setRpsOpen(false)}
              >
                {compactRps}
              </button>
              <span
                id="rps-full-tooltip"
                role="tooltip"
                className={`mr-tooltip${rpsOpen ? ' is-open' : ''}`}
              >
                {exactRps}
              </span>
            </span>
            <span className="mr-kpi__sub">24 active PoPs</span>
          </div>
          <div className="mr-kpi">
            <span className="mr-kpi__label">Cache hit ratio</span>
            <span className="mr-kpi__val" data-stat>{pctShortFmt.format(0.968)}</span>
            <span className="mr-kpi__sub">+0.4% prior window</span>
          </div>
          <div className="mr-kpi">
            <span className="mr-kpi__label">Active revisions</span>
            <span className="mr-kpi__val" data-stat>{intFmt.format(filtered.length)} services</span>
            <span className="mr-kpi__sub">
              {env === 'production' ? 'Production' : 'Staging'}
            </span>
          </div>
        </section>

        <section id="traffic" className="mr-panel-grid">
          <div className="mr-panel">
            <div className="mr-panel__head">
              <h2>Edge p95 latency timeline</h2>
              <span className="mr-panel__meta">Window: last {range} (SLO 35 ms)</span>
            </div>
            <div className="mr-chart-wrap">
              <div className="mr-chart-y" aria-hidden="true">
                <span>60 ms</span>
                <span>40 ms</span>
                <span>20 ms</span>
                <span>0 ms</span>
              </div>
              <div className="mr-chart-col">
                <svg
                  className="mr-chart"
                  viewBox="0 0 640 192"
                  preserveAspectRatio="none"
                  role="img"
                  aria-label={`p95 latency over the last ${range} compared against 35 ms SLO`}
                >
                  <defs>
                    <linearGradient id="mrGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#1d9a6c" stopOpacity="0.30" />
                      <stop offset="100%" stopColor="#1d9a6c" stopOpacity="0" />
                    </linearGradient>
                  </defs>
                  <line x1="0" y1="14" x2="640" y2="14" stroke="rgba(238,242,239,0.07)" />
                  <line x1="0" y1="71" x2="640" y2="71" stroke="rgba(238,242,239,0.07)" />
                  <line x1="0" y1="129" x2="640" y2="129" stroke="rgba(238,242,239,0.07)" />
                  <line x1="0" y1="186" x2="640" y2="186" stroke="rgba(238,242,239,0.12)" />
                  <line
                    x1="0"
                    y1={sloY}
                    x2="640"
                    y2={sloY}
                    stroke="#fbbf24"
                    strokeWidth="1.25"
                    strokeDasharray="5 4"
                    opacity="0.75"
                  />
                  <polygon points={areaPoints} fill="url(#mrGrad)" />
                  <polyline
                    points={svgPoints}
                    fill="none"
                    stroke="#34d399"
                    strokeWidth="2.2"
                    strokeLinejoin="round"
                    strokeLinecap="round"
                  />
                </svg>
                <div className="mr-chart-axis">
                  {AXIS_TICKS[range].map((tick) => (
                    <span key={tick}>{tick}</span>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div id="regions" className="mr-panel">
            <div className="mr-panel__head">
              <h2>Regional tail latency</h2>
              <span className="mr-panel__meta">p95 ms (5 PoPs)</span>
            </div>
            <ul className="mr-region-list">
              {REGION_LATENCY.map((r) => (
                <li key={r.id} className="mr-region-row">
                  <div className="mr-region-top">
                    <span className="mr-region-name" title={r.label}>{r.label}</span>
                    <span
                      className="mr-region-ms"
                      style={r.warn ? { color: '#fbbf24' } : undefined}
                    >
                      {r.ms} ms
                    </span>
                  </div>
                  <div className="mr-meter">
                    <div
                      className="mr-meter__fill"
                      style={{
                        width: `${r.pct}%`,
                        background: r.warn ? '#f59e0b' : undefined,
                      }}
                    />
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section id="deployments" className="mr-table-panel">
          <div className="mr-table-head">
            <h2>Recent deployments</h2>
            <input
              type="search"
              className="mr-search"
              spellCheck={false}
              placeholder="Filter service, commit, or author…"
              aria-label="Filter deployments by service, commit, or author"
              value={query}
              onChange={(e) => handleQueryChange(e.target.value)}
            />
          </div>

          {totalItems === 0 ? (
            <div className="mr-empty">
              <p>No deployments match the active region or search filter.</p>
              <button type="button" className="mr-clear-btn" onClick={handleClearFilters}>
                Clear filters
              </button>
            </div>
          ) : (
            <div
              className="mr-table-wrap"
              role="region"
              aria-labelledby="deploy-caption"
              tabIndex={0}
            >
              <table className="mr-table">
                <caption id="deploy-caption">Recent edge service deployments</caption>
                <thead>
                  <tr>
                    <th scope="col" aria-sort={ariaSortFor('service')}>
                      <button
                        type="button"
                        className="mr-sort-btn"
                        onClick={() => handleSort('service')}
                      >
                        <span>Service</span>
                        {renderSortIcon('service')}
                      </button>
                    </th>
                    <th scope="col">Commit</th>
                    <th scope="col">Region</th>
                    <th scope="col" className="mr-col-num" aria-sort={ariaSortFor('p95Ms')}>
                      <button
                        type="button"
                        className="mr-sort-btn mr-sort-btn--num"
                        onClick={() => handleSort('p95Ms')}
                      >
                        <span>p95 latency</span>
                        {renderSortIcon('p95Ms')}
                      </button>
                    </th>
                    <th scope="col" className="mr-col-num">Delta</th>
                    <th scope="col" className="mr-col-num" aria-sort={ariaSortFor('errorRate')}>
                      <button
                        type="button"
                        className="mr-sort-btn mr-sort-btn--num"
                        onClick={() => handleSort('errorRate')}
                      >
                        <span>Error rate</span>
                        {renderSortIcon('errorRate')}
                      </button>
                    </th>
                    <th scope="col">Status</th>
                    <th scope="col" className="mr-col-num" aria-sort={ariaSortFor('deployedAt')}>
                      <button
                        type="button"
                        className="mr-sort-btn mr-sort-btn--num"
                        onClick={() => handleSort('deployedAt')}
                      >
                        <span>Deployed</span>
                        {renderSortIcon('deployedAt')}
                      </button>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {pagedRows.map((item) => {
                    const exactDate = `${fullDateFmt.format(new Date(item.deployedAt))} UTC`
                    return (
                      <tr
                        key={item.id}
                        onClick={(e) => {
                          if (window.getSelection()?.toString()) return
                          if ((e.target as HTMLElement).closest('button, a, input, select')) return
                          setSelectedId(item.id)
                        }}
                      >
                        <th scope="row">
                          <button
                            type="button"
                            className="mr-row-btn"
                            translate="no"
                            onClick={() => setSelectedId(item.id)}
                          >
                            {item.service}
                          </button>
                        </th>
                        <td>
                          <code className="mr-sha" data-code translate="no">{item.sha}</code>
                        </td>
                        <td>{item.region}</td>
                        <td className="mr-num">{intFmt.format(item.p95Ms)} ms</td>
                        <td
                          className={`mr-num${
                            item.latencyDeltaMs !== null && item.latencyDeltaMs > 0
                              ? ' mr-delta-up'
                              : item.latencyDeltaMs !== null && item.latencyDeltaMs < 0
                                ? ' mr-delta-down'
                                : ''
                          }`}
                          aria-label={item.latencyDeltaMs === null ? 'No prior baseline' : undefined}
                        >
                          {item.latencyDeltaMs === null
                            ? '—'
                            : `${signedNumFmt.format(item.latencyDeltaMs)} ms`}
                        </td>
                        <td className="mr-num">{pctFmt.format(item.errorRate)}</td>
                        <td>
                          <span
                            className="mr-status"
                            data-tone={item.tone}
                            data-semantic-status
                          >
                            {item.status}
                          </span>
                        </td>
                        <td className="mr-num">
                          <time dateTime={item.deployedAt} title={exactDate}>
                            {formatRelativeMinutes(item.deployedOffsetMin)}
                          </time>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}

          <div className="mr-table-footer">
            <span className="mr-pag-context">
              {totalItems === 0
                ? 'Showing 0 deployments'
                : `Showing ${intFmt.format(rangeStart)}\u2013${intFmt.format(rangeEnd)} of ${intFmt.format(totalItems)} deployments`}
            </span>

            <div className="mr-table-footer__controls">
              <label className="mr-pagesize-label" htmlFor="mr-page-size">
                <span>Rows</span>
                <select
                  id="mr-page-size"
                  className="mr-pagesize-select"
                  value={pageSize}
                  onChange={(e) => handlePageSizeChange(Number(e.target.value))}
                >
                  {VALID_PAGE_SIZES.map((sz) => (
                    <option key={sz} value={sz}>
                      {sz} / page
                    </option>
                  ))}
                </select>
              </label>

              <nav className="mr-pagination" aria-label="Deployments pagination">
                <button
                  type="button"
                  className="mr-page-btn"
                  disabled={safePage <= 1}
                  onClick={() => handleGoToPage(safePage - 1)}
                >
                  Previous
                </button>
                <span className="mr-page-numbers">
                  {visiblePages.map((p, idx) =>
                    p === 'ellipsis' ? (
                      <span key={`e-${idx}`} className="mr-page-ellipsis" aria-hidden="true">
                        …
                      </span>
                    ) : (
                      <button
                        key={p}
                        type="button"
                        className="mr-page-btn"
                        aria-current={p === safePage ? 'page' : undefined}
                        onClick={() => handleGoToPage(p)}
                      >
                        {p}
                      </button>
                    )
                  )}
                </span>
                <span className="mr-page-mobile-indicator">
                  Page {safePage} / {totalPages}
                </span>
                <button
                  type="button"
                  className="mr-page-btn"
                  disabled={safePage >= totalPages}
                  onClick={() => handleGoToPage(safePage + 1)}
                >
                  Next
                </button>
              </nav>
            </div>
            <span className="mr-sr-only" aria-live="polite">
              {pageAnnouncement}
            </span>
          </div>
        </section>
      </main>

      <div
        className="mr-toast-stack"
        onMouseEnter={() => setToastPaused(true)}
        onMouseLeave={() => setToastPaused(false)}
        onFocus={() => setToastPaused(true)}
        onBlur={() => setToastPaused(false)}
      >
        {toasts.map((toast) => (
          <div key={toast.id} role="status" className="mr-toast" data-tone={toast.tone}>
            <svg
              className="mr-toast__icon"
              width="16"
              height="16"
              viewBox="0 0 16 16"
              aria-hidden="true"
            >
              <circle cx="8" cy="8" r="7" fill="currentColor" opacity="0.2" />
              <path
                d="M5 8.2L7.1 10.3L11.2 5.8"
                stroke="currentColor"
                strokeWidth="1.7"
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <span className="mr-toast__text">{toast.message}</span>
            {toast.onUndo && (
              <button
                type="button"
                className="mr-toast__undo"
                onClick={() => {
                  toast.onUndo?.()
                  setToasts((list) => list.filter((t) => t.id !== toast.id))
                }}
              >
                Undo
              </button>
            )}
            <button
              type="button"
              className="mr-toast__close"
              aria-label="Dismiss notification"
              onClick={() => setToasts((list) => list.filter((t) => t.id !== toast.id))}
            >
              <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
                <path
                  d="M3.5 3.5L10.5 10.5M10.5 3.5L3.5 10.5"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                />
              </svg>
            </button>
          </div>
        ))}
      </div>

      <dialog
        ref={deployDialogRef}
        className="mr-modal"
        aria-labelledby="deploy-modal-title"
        onClose={handleCloseDeployModal}
      >
        <div className="mr-drawer__head">
          <h2 id="deploy-modal-title">Queue new release</h2>
          <button
            type="button"
            className="mr-alert__close"
            aria-label="Close deploy dialog"
            onClick={() => deployDialogRef.current?.close()}
          >
            <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
              <path
                d="M3.5 3.5L10.5 10.5M10.5 3.5L3.5 10.5"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
              />
            </svg>
          </button>
        </div>

        <form className="mr-modal__form" onSubmit={handleDeploySubmit} noValidate>
          <div className="mr-form-field">
            <label htmlFor="deploy-service">Target service</label>
            <select
              id="deploy-service"
              className="mr-input"
              value={deployService}
              onChange={(e) => setDeployService(e.target.value)}
            >
              <optgroup label="Core routing">
                <option value="edge-router">edge-router</option>
                <option value="auth-gateway">auth-gateway</option>
                <option value="tls-terminator">tls-terminator</option>
              </optgroup>
              <optgroup label="Data and media">
                <option value="billing-worker">billing-worker</option>
                <option value="media-proxy">media-proxy</option>
                <option value="search-ranker">search-ranker</option>
              </optgroup>
            </select>
          </div>

          <div className="mr-form-field">
            <label htmlFor="deploy-region">Edge region</label>
            <select
              id="deploy-region"
              className="mr-input"
              value={deployRegion}
              onChange={(e) => setDeployRegion(e.target.value as Exclude<Region, 'all'>)}
            >
              <option value="us-east">us-east (Virginia)</option>
              <option value="eu-central">eu-central (Frankfurt)</option>
              <option value="ap-northeast">ap-northeast (Tokyo)</option>
            </select>
          </div>

          <div className="mr-form-field">
            <label htmlFor="deploy-sha">Commit SHA</label>
            <input
              ref={shaInputRef}
              id="deploy-sha"
              type="text"
              className="mr-input mr-input--mono"
              autoComplete="off"
              spellCheck={false}
              required
              placeholder="e.g. 9a4f2c1"
              value={deploySha}
              aria-invalid={shaError ? 'true' : undefined}
              aria-describedby={shaError ? 'deploy-sha-err' : 'deploy-sha-hint'}
              onChange={(e) => {
                const next = e.target.value
                setDeploySha(next)
                if (shaError) setShaError(validateSha(next))
              }}
              onBlur={() => setShaError(validateSha(deploySha))}
            />
            {shaError ? (
              <span id="deploy-sha-err" className="mr-field-error" role="alert">
                {shaError}
              </span>
            ) : (
              <span id="deploy-sha-hint" className="mr-field-hint">
                7 to 40 hexadecimal characters from the verified build commit.
              </span>
            )}
          </div>

          <fieldset className="mr-fieldset">
            <legend>Rollout strategy</legend>
            <div className="mr-radio-row">
              <label className="mr-radio-opt">
                <input
                  type="radio"
                  name="rollout-strategy"
                  value="canary"
                  checked={deployStrategy === 'canary'}
                  onChange={() => setDeployStrategy('canary')}
                />
                <span>Canary (15% traffic)</span>
              </label>
              <label className="mr-radio-opt">
                <input
                  type="radio"
                  name="rollout-strategy"
                  value="full"
                  checked={deployStrategy === 'full'}
                  onChange={() => setDeployStrategy('full')}
                />
                <span>Full rollout (100%)</span>
              </label>
            </div>
          </fieldset>

          <div className="mr-modal__foot">
            <button
              type="button"
              className="mr-close-btn"
              onClick={() => deployDialogRef.current?.close()}
            >
              Cancel
            </button>
            <button type="submit" className="mr-btn-primary">
              Queue release
            </button>
          </div>
        </form>
      </dialog>

      <dialog
        ref={drawerRef}
        className="mr-drawer"
        aria-labelledby="drawer-title"
        onClose={() => setSelectedId(null)}
        onClick={(e) => {
          const r = e.currentTarget.getBoundingClientRect()
          if (
            e.clientX < r.left ||
            e.clientX > r.right ||
            e.clientY < r.top ||
            e.clientY > r.bottom
          ) {
            e.currentTarget.close()
          }
        }}
      >
        {selected && (
          <>
            <div className="mr-drawer__head">
              <h2 id="drawer-title">{selected.service} ({selected.id})</h2>
              <button
                type="button"
                className="mr-close-btn"
                onClick={() => drawerRef.current?.close()}
              >
                Close
              </button>
            </div>
            <div className="mr-drawer__body">
              <dl className="mr-drawer__dl">
                <div>
                  <dt>Commit</dt>
                  <dd>
                    <code className="mr-sha" data-code>{selected.sha}</code>
                  </dd>
                </div>
                <div>
                  <dt>Region</dt>
                  <dd>{selected.region}</dd>
                </div>
                <div>
                  <dt>Author</dt>
                  <dd>{selected.author}</dd>
                </div>
                <div>
                  <dt>Tail latency</dt>
                  <dd>{intFmt.format(selected.p95Ms)} ms</dd>
                </div>
              </dl>
              <pre className="mr-drawer__log" data-code>
                <code>{selected.log}</code>
              </pre>
            </div>
            <div className="mr-drawer__foot">
              <button
                type="button"
                className="mr-btn-danger"
                onClick={() => handleRollback(selected.id)}
              >
                {selected.status === 'Rolled back' ? 'Revision rolled back' : 'Rollback release'}
              </button>
            </div>
          </>
        )}
      </dialog>
    </>
  )
}
