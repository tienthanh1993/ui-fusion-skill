import { useEffect, useState } from 'react'
import { Pause, Play, Terminal } from 'lucide-react'
import { useReducedMotion } from '@uifusion/kit'
import { KestrelStage } from './KestrelStage'

type TabId = 'pr' | 'flame' | 'cli'

const WORKFLOW_TABS: { id: TabId; label: string; meta: string; note: string }[] = [
  {
    id: 'pr',
    label: 'PR check',
    meta: '4 endpoints checked',
    note: 'Every pull request runs against anonymized local production traces so regressions fail before code review starts.',
  },
  {
    id: 'flame',
    label: 'Flamegraph',
    meta: 'checkout.ts:94',
    note: 'Stack frames align directly against your base branch, highlighting added database round trips and serialization spikes.',
  },
  {
    id: 'cli',
    label: 'CLI output',
    meta: 'exit 0 in 1.4s',
    note: 'Run the exact same binary in CI or offline on a flight. No hosted agents, no sidecar daemon, no telemetry uploads.',
  },
]

export function App() {
  const reducedMotion = useReducedMotion()
  const [scrolled, setScrolled] = useState(false)
  const [paused, setPaused] = useState(false)
  const [tab, setTab] = useState<TabId>('pr')
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  const activeTab = WORKFLOW_TABS.find((t) => t.id === tab)!

  const handleCopy = () => {
    navigator.clipboard?.writeText('brew install kestrel-cli/tap/kestrel').catch(() => {})
    setCopied(true)
    setTimeout(() => setCopied(false), 1800)
  }

  return (
    <>
      <header className="ks-header" data-scrolled={scrolled}>
        <div className="ks-header__inner">
          <a href="#" className="ks-brand" data-brand translate="no">
            <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">
              <path d="M3 15L9.5 4H14L7.5 15H3Z" fill="#0f52ba" />
              <path d="M10.5 15L14.5 8.2H17.5L13.5 15H10.5Z" fill="#111412" />
            </svg>
            <span>Kestrel</span>
          </a>

          <nav className="ks-nav" aria-label="Primary">
            <a href="#capabilities">Capabilities</a>
            <a href="#workflow">Workflow</a>
            <a href="#install">Install</a>
          </nav>

          <a href="#install" className="ks-nav-cta">
            Install CLI
          </a>
        </div>
      </header>

      <main>
        <section className="ks-hero" data-hero>
          <div className="ks-hero__inner">
            <h1>Catch latency regressions before they merge.</h1>
            <p className="ks-hero__lead">
              Kestrel replays production traces locally on every pull request and pinpoints the exact function that slowed down.
            </p>
            <div className="ks-hero__actions">
              <a href="#install" className="ks-btn-primary">
                <Terminal size={16} strokeWidth={2} aria-hidden="true" />
                <span>Install CLI</span>
              </a>
              {!reducedMotion && (
                <button
                  type="button"
                  className="ks-playback-link"
                  onClick={() => setPaused((p) => !p)}
                >
                  {paused ? <Play size={14} aria-hidden="true" /> : <Pause size={14} aria-hidden="true" />}
                  <span>{paused ? 'Play demo' : 'Pause demo'}</span>
                </button>
              )}
            </div>

            <div className="ks-stage-frame">
              <KestrelStage paused={paused} />
            </div>
          </div>
        </section>

        <section id="capabilities" className="ks-section">
          <div className="ks-section__head">
            <h2>Built for speed budgets you can prove locally.</h2>
            <p>
              Inspect database queries, memory allocations, and render spans against your main branch without waiting on staging deploys.
            </p>
          </div>

          <div className="ks-bento">
            <article className="ks-tile ks-tile--hero">
              <div className="ks-tile__copy">
                <h3>Diff spans directly against main.</h3>
                <p>
                  Added round trips surface at the exact line of code that introduced the regression.
                </p>
              </div>
              <div className="ks-flame-crop" aria-label="Flamegraph span comparison">
                <div className="ks-flame-row">
                  <span className="ks-flame-name" data-code title="resolveCart()">resolveCart()</span>
                  <div className="ks-flame-track">
                    <div className="ks-flame-bar ks-flame-bar--base" style={{ left: '0%', width: '48%' }}>
                      19 ms
                    </div>
                  </div>
                </div>
                <div className="ks-flame-row">
                  <span className="ks-flame-name" data-code title="loadTaxRate()">loadTaxRate()</span>
                  <div className="ks-flame-track">
                    <div className="ks-flame-bar ks-flame-bar--hot" style={{ left: '14%', width: '74%' }}>
                      +68 ms (14 queries)
                    </div>
                  </div>
                </div>
                <div className="ks-flame-row">
                  <span className="ks-flame-name" data-code title="batchTaxCache()">batchTaxCache()</span>
                  <div className="ks-flame-track">
                    <div className="ks-flame-bar ks-flame-bar--fixed" style={{ left: '14%', width: '18%' }}>
                      7 ms
                    </div>
                  </div>
                </div>
              </div>
            </article>

            <article className="ks-tile ks-tile--subtle">
              <div className="ks-stat-block">
                <span className="ks-stat-lead">Median replay</span>
                <div className="ks-stat-figure" data-display-stat>
                  14 ms
                </div>
              </div>
              <div className="ks-tile__copy">
                <h3>Faster than your unit tests.</h3>
                <p>
                  Warm snapshots run inside a deterministic local worker pool.
                </p>
              </div>
            </article>

            <article className="ks-tile">
              <div className="ks-tile__copy">
                <h3>Enforce route budgets automatically.</h3>
                <p>
                  Fail merges only when p95 latency crosses the threshold you own.
                </p>
              </div>
              <div className="ks-control-crop">
                <div className="ks-control-row">
                  <strong>Block over budget</strong>
                  <span className="ks-switch-visual" aria-hidden="true" />
                </div>
                <div className="ks-control-row">
                  <span>p95 ceiling</span>
                  <span className="ks-control-val">40 ms</span>
                </div>
              </div>
            </article>

            <article className="ks-tile">
              <div className="ks-tile__copy">
                <h3>Trace waterfall without noise.</h3>
                <p>
                  Collapse healthy spans so only the critical path stays in view.
                </p>
              </div>
              <svg
                className="ks-diagram-svg"
                viewBox="0 0 320 112"
                fill="none"
                aria-hidden="true"
              >
                <line x1="0" y1="20" x2="320" y2="20" stroke="#d8dcd5" strokeWidth="1" />
                <line x1="0" y1="56" x2="320" y2="56" stroke="#d8dcd5" strokeWidth="1" />
                <line x1="0" y1="92" x2="320" y2="92" stroke="#d8dcd5" strokeWidth="1" />
                <rect x="8" y="10" width="96" height="20" rx="4" fill="#111412" />
                <rect x="108" y="46" width="132" height="20" rx="4" fill="#0f52ba" />
                <rect x="244" y="82" width="68" height="20" rx="4" fill="#5d6560" />
                <path d="M104 20H116V46" stroke="#111412" strokeWidth="1.5" />
                <path d="M240 56H252V82" stroke="#0f52ba" strokeWidth="1.5" />
              </svg>
            </article>

            <article className="ks-tile ks-tile--accent">
              <p className="ks-statement-quote">
                Zero trace uploads. Every span stays on your workstation.
              </p>
              <div className="ks-tile__copy">
                <p>
                  Built for regulated codebases that cannot ship production payloads to third-party SaaS dashboards.
                </p>
              </div>
            </article>
          </div>
        </section>

        <section id="workflow" className="ks-section ks-section--ruled">
          <div className="ks-workflow">
            <div className="ks-workflow__left">
              <h2>Inspect every bottleneck in plain sight.</h2>
              <p>
                Switch views to verify pull requests, drill into call stacks, or wire budget gates directly into your terminal scripts.
              </p>

              <div className="ks-segmented" role="tablist" aria-label="Workflow views">
                {WORKFLOW_TABS.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    role="tab"
                    aria-selected={tab === item.id}
                    className="ks-segmented__btn"
                    onClick={() => setTab(item.id)}
                  >
                    {item.label}
                  </button>
                ))}
              </div>

              <p className="ks-workflow__note">{activeTab.note}</p>
            </div>

            <div className="ks-workflow__panel" role="tabpanel">
              <div className="ks-workflow__panel-bar">
                <span>{activeTab.label}</span>
                <span className="ks-workflow__panel-meta">{activeTab.meta}</span>
              </div>

              <div className="ks-workflow__body">
                {tab === 'pr' && (
                  <ul className="ks-pr-list">
                    <li className="ks-pr-item">
                      <span className="ks-pr-route">POST /v2/orders</span>
                      <span className="ks-pr-delta ks-pr-delta--ok">-68 ms</span>
                      <span className="ks-pr-ms">26 ms p95</span>
                    </li>
                    <li className="ks-pr-item">
                      <span className="ks-pr-route">GET /v2/catalog/prices</span>
                      <span className="ks-pr-delta ks-pr-delta--ok">-2 ms</span>
                      <span className="ks-pr-ms">11 ms p95</span>
                    </li>
                    <li className="ks-pr-item">
                      <span className="ks-pr-route">POST /v2/shipping/quote</span>
                      <span className="ks-pr-delta ks-pr-delta--warn">+19 ms</span>
                      <span className="ks-pr-ms">44 ms p95</span>
                    </li>
                    <li className="ks-pr-item">
                      <span className="ks-pr-route">GET /v2/accounts/balance</span>
                      <span className="ks-pr-delta ks-pr-delta--ok">0 ms</span>
                      <span className="ks-pr-ms">8 ms p95</span>
                    </li>
                  </ul>
                )}

                {tab === 'flame' && (
                  <pre className="ks-code-block" data-code>
                    <code>{`checkoutHandler()              26.4 ms  (base 94.2 ms)
├─ validateSession()            2.1 ms  (+0.0 ms)
├─ batchTaxCache()              7.0 ms  (-61.2 ms)
└─ writeOrderLedger()          14.8 ms  (-6.6 ms)`}</code>
                  </pre>
                )}

                {tab === 'cli' && (
                  <pre className="ks-code-block" data-code>
                    <code>{`$ kestrel verify --base main --traces ./traces/prod.klog
Replayed 320 traces in 1.4s (4 local workers)
  PASS  POST /v2/orders          26 ms <= 40 ms
  PASS  GET  /v2/catalog/prices  11 ms <= 25 ms
All latency budgets satisfied.`}</code>
                  </pre>
                )}
              </div>
            </div>
          </div>
        </section>

        <section id="install" className="ks-closing">
          <div className="ks-closing__inner">
            <div>
              <h2>Run your first replay in two minutes.</h2>
              <p>
                Install the standalone binary for macOS, Linux, or Windows and compare your current branch against main.
              </p>
            </div>
            <div className="ks-install-cmd">
              <code data-code>brew install kestrel-cli/tap/kestrel</code>
              <button type="button" className="ks-copy-btn" onClick={handleCopy}>
                {copied ? 'Copied' : 'Copy'}
              </button>
            </div>
          </div>
        </section>
      </main>

      <footer className="ks-footer">
        <span className="ks-brand" data-brand>
          Kestrel
        </span>
        <div className="ks-footer__links">
          <a href="#capabilities">Capabilities</a>
          <a href="#workflow">Workflow</a>
          <a href="#install">Changelog</a>
        </div>
        <span>Local-first trace verification</span>
      </footer>
    </>
  )
}
