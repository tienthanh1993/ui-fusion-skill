import { useEffect, useMemo, useRef, useState } from 'react'

type Region = 'all' | 'us-east' | 'eu-central' | 'ap-northeast'
type WindowRange = '1h' | '6h' | '24h'

interface Deployment {
  id: string
  service: string
  sha: string
  region: Exclude<Region, 'all'>
  p95Ms: number
  errorRate: string
  status: 'Healthy' | 'Canary' | 'Rolled back'
  tone: 'ok' | 'warn' | 'err'
  deployed: string
  author: string
  log: string
}

const INITIAL_DEPLOYMENTS: Deployment[] = [
  {
    id: 'rel-814',
    service: 'edge-router',
    sha: '8f3c91a',
    region: 'us-east',
    p95Ms: 18,
    errorRate: '0.01%',
    status: 'Healthy',
    tone: 'ok',
    deployed: '12m ago',
    author: 'Nadia Chen',
    log: '11:42:08  promoted rel-814 to 100% traffic\n11:42:11  health probe 200 OK across 24 PoPs\n11:42:14  p95 settled at 18 ms (budget 35 ms)',
  },
  {
    id: 'rel-813',
    service: 'auth-gateway',
    sha: '4d20be7',
    region: 'eu-central',
    p95Ms: 42,
    errorRate: '0.18%',
    status: 'Canary',
    tone: 'warn',
    deployed: '28m ago',
    author: 'Jonas Lind',
    log: '11:26:40  canary shifted to 15% eu-central\n11:27:05  token cache warm ratio 94.2%\n11:28:12  watching p95 tail (42 ms)',
  },
  {
    id: 'rel-812',
    service: 'billing-worker',
    sha: 'c91a44f',
    region: 'us-east',
    p95Ms: 24,
    errorRate: '0.00%',
    status: 'Healthy',
    tone: 'ok',
    deployed: '1h ago',
    author: 'Priya Nair',
    log: '10:51:03  worker pool drained old revision\n10:51:22  queue depth steady at 14 jobs\n10:51:30  zero retry spikes observed',
  },
  {
    id: 'rel-811',
    service: 'media-proxy',
    sha: '1a77c02',
    region: 'ap-northeast',
    p95Ms: 31,
    errorRate: '0.03%',
    status: 'Healthy',
    tone: 'ok',
    deployed: '2h ago',
    author: 'Kenji Sato',
    log: '09:44:10  tokyo edge pool verified\n09:44:19  avif transcode cache hit 97.4%\n09:44:28  p95 stabilized at 31 ms',
  },
  {
    id: 'rel-810',
    service: 'search-ranker',
    sha: 'e55081d',
    region: 'eu-central',
    p95Ms: 89,
    errorRate: '1.42%',
    status: 'Rolled back',
    tone: 'err',
    deployed: '4h ago',
    author: 'Tomas Novak',
    log: '07:18:02  elevated 502 rate on shard eu-03\n07:18:19  auto-rollback triggered to rel-808\n07:18:31  traffic restored to healthy baseline',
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

export function App() {
  const [deployments, setDeployments] = useState<Deployment[]>(INITIAL_DEPLOYMENTS)
  const [region, setRegion] = useState<Region>('all')
  const [range, setRange] = useState<WindowRange>('1h')
  const [query, setQuery] = useState('')
  const [env, setEnv] = useState('production')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [deployNotice, setDeployNotice] = useState(false)
  const drawerRef = useRef<HTMLDialogElement>(null)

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

  const filtered = useMemo(() => {
    return deployments.filter((d) => {
      if (region !== 'all' && d.region !== region) return false
      if (query.trim()) {
        const q = query.toLowerCase()
        return d.service.toLowerCase().includes(q) || d.sha.toLowerCase().includes(q)
      }
      return true
    })
  }, [deployments, region, query])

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

  const handleRollback = (id: string) => {
    setDeployments((list) =>
      list.map((item) =>
        item.id === id
          ? {
              ...item,
              status: 'Rolled back',
              tone: 'err',
              p95Ms: 19,
              errorRate: '0.01%',
            }
          : item
      )
    )
  }

  const handleTriggerDeploy = () => {
    setDeployNotice(true)
    setTimeout(() => setDeployNotice(false), 2000)
  }

  return (
    <>
      <header className="mr-bar">
        <div className="mr-bar__inner">
          <div className="mr-bar__left">
            <a href="#" className="mr-brand" data-brand>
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
              type="button"
              className="mr-btn-primary"
              onClick={handleTriggerDeploy}
            >
              {deployNotice ? 'Canary queued' : 'New release'}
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
                  onClick={() => setRegion(r)}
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
              {avgP95} ms
            </span>
            <span className="mr-kpi__sub">
              {avgP95 > 35 ? 'Above 35 ms SLO' : 'Within 35 ms SLO'}
            </span>
          </div>
          <div className="mr-kpi">
            <span className="mr-kpi__label">Requests per second</span>
            <span className="mr-kpi__val" data-stat>48.2k req/s</span>
            <span className="mr-kpi__sub">24 active PoPs</span>
          </div>
          <div className="mr-kpi">
            <span className="mr-kpi__label">Cache hit ratio</span>
            <span className="mr-kpi__val" data-stat>96.8%</span>
            <span className="mr-kpi__sub">+0.4% prior window</span>
          </div>
          <div className="mr-kpi">
            <span className="mr-kpi__label">Active revisions</span>
            <span className="mr-kpi__val" data-stat>{filtered.length} services</span>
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
                    <span>{r.label}</span>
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
              placeholder="Filter service or commit..."
              aria-label="Filter deployments by service or commit"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>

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
                  <th scope="col">Service</th>
                  <th scope="col">Commit</th>
                  <th scope="col">Region</th>
                  <th scope="col" className="mr-col-num">p95 latency</th>
                  <th scope="col" className="mr-col-num">Error rate</th>
                  <th scope="col">Status</th>
                  <th scope="col" className="mr-col-num">Deployed</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((item) => (
                  <tr
                    key={item.id}
                    onClick={() => setSelectedId(item.id)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault()
                        setSelectedId(item.id)
                      }
                    }}
                    tabIndex={0}
                  >
                    <th scope="row">{item.service}</th>
                    <td>
                      <code className="mr-sha" data-code>{item.sha}</code>
                    </td>
                    <td>{item.region}</td>
                    <td className="mr-num">{item.p95Ms} ms</td>
                    <td className="mr-num">{item.errorRate}</td>
                    <td>
                      <span
                        className="mr-status"
                        data-tone={item.tone}
                        data-semantic-status
                      >
                        {item.status}
                      </span>
                    </td>
                    <td className="mr-num">{item.deployed}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </main>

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
                  <dd>{selected.p95Ms} ms</dd>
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
