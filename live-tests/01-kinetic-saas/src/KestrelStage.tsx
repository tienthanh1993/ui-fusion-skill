import {
  Badge,
  Bar,
  Button,
  Collapse,
  Count,
  Popover,
  Roll,
  Row,
  Stage,
  Window,
  type Act,
} from '@uifusion/kit'
import './KestrelStage.css'

type S = {
  selected: boolean
  inspectOpen: boolean
  fixed: boolean
  p95: number
}

const initial: S = {
  selected: false,
  inspectOpen: false,
  fixed: false,
  p95: 94,
}

const POSTER: S = {
  selected: true,
  inspectOpen: false,
  fixed: true,
  p95: 26,
}

const REST = {
  wide: { x: 560, y: 120 },
  compact: { x: 250, y: 108 },
}

async function script(a: Act<S>) {
  // Hold crisp calm opening frame before first gesture so initial view is never mid-fade
  await a.wait(1250)
  a.mark('select')
  await a.move({ at: 'slow-row', x: 0.65, y: 0.55 })
  await a.wait(220)
  await a.click()
  await a.set({ selected: true, inspectOpen: true })
  await a.wait(950)

  a.mark('apply-fix')
  await a.move({ at: 'apply-btn', x: 0.78, y: 0.55 })
  await a.wait(220)
  await a.click()
  await a.set({ fixed: true, p95: 26 })
  await a.wait(360)
  await a.set({ inspectOpen: false })
  await a.move(REST[a.layout])
  await a.wait(2200)

  // Visible cause reset via toolbar button
  a.mark('reset')
  await a.move({ at: 'replay-btn', x: 0.78, y: 0.55 })
  await a.wait(220)
  await a.click()
  await a.set({ selected: false, fixed: false, p95: 94 })
  await a.move(REST[a.layout])
  await a.wait(800)
}

export function KestrelStage({ paused }: { paused: boolean }) {
  return (
    <div className="uf-bridge ks-stage">
      <Stage
        width={920}
        height={420}
        compact={{ below: 620, width: 358, height: 340 }}
        initial={initial}
        poster={POSTER}
        script={paused ? undefined : script}
        cursor={{ at: REST, ripple: true }}
        greys="cool"
        accent="#0f52ba"
        fidelity="standard"
      >
        {(s, _rect, layout) => {
          const compact = layout === 'compact'

          return (
            <>
              <Window
                title="PR #418 Trace Diff"
                body={{ 'data-crop': true }}
                sidebar={
                  compact ? undefined : (
                    <div className="ks-side">
                      <div className="ks-side-item" data-active="true">
                        <span>Checkout API</span>
                      </div>
                      <div className="ks-side-item">
                        <Bar w={84} h={7} tone={3} />
                      </div>
                      <div className="ks-side-item">
                        <Bar w={68} h={7} tone={2} />
                      </div>
                      <div className="ks-side-divider" />
                      <div className="ks-side-item">
                        <Bar w={76} h={7} tone={2} />
                      </div>
                      <div className="ks-side-item">
                        <Bar w={58} h={7} tone={2} />
                      </div>
                      <div className="ks-side-item">
                        <Bar w={70} h={7} tone={2} />
                      </div>
                    </div>
                  )
                }
                sidebarWidth={168}
                toolbar={
                  <Button
                    data-target="replay-btn"
                    data-cursor="pointer"
                    size="small"
                    variant="secondary"
                  >
                    {s.fixed ? 'Reset trace' : 'Replay PR'}
                  </Button>
                }
                className="ks-win"
              >
                <div className="ks-body">
                  <div className="ks-top">
                    <div className="ks-top-meta">
                      <span className="ks-p95-label">p95 replay</span>
                      <span className="ks-p95-num">
                        <Count value={s.p95} format={(v) => `${Math.round(v)} ms`} />
                      </span>
                    </div>
                    <Badge tone={s.fixed ? 'success' : 'danger'} dot>
                      <Roll>{s.fixed ? 'Within cap' : 'Over cap'}</Roll>
                    </Badge>
                  </div>

                  {compact && (
                    <div className="ks-compact-gate" data-ok={s.fixed}>
                      <span>
                        <Roll>{s.fixed ? 'Local gate passed' : 'Local gate blocked'}</Roll>
                      </span>
                      <span className="ks-compact-delta">
                        <Roll align="end">{s.fixed ? '-68 ms' : '+54 ms'}</Roll>
                      </span>
                    </div>
                  )}

                  <div className="ks-rows">
                    <Row
                      data-target="slow-row"
                      data-cursor="pointer"
                      selected={s.selected}
                      title="POST /v2/orders"
                      subtitle={
                        <Roll>
                          {s.fixed
                            ? 'Batch lookup cached (1 query)'
                            : 'N+1 tax query inside line loop'}
                        </Roll>
                      }
                      meta={
                        <span
                          className="ks-row-metric"
                          data-hot={!s.fixed}
                          data-ok={s.fixed}
                        >
                          <Roll align="end">{s.fixed ? '26 ms' : '94 ms'}</Roll>
                        </span>
                      }
                    />

                    {/* On compact 358px mobile, expand inline so it never crashes over the row below */}
                    {compact && (
                      <Collapse open={s.inspectOpen} reveal="drop">
                        <div className="ks-inline-inspect">
                          <div className="ks-pop-head">Hot span in checkout.ts:94</div>
                          <div className="ks-pop-line">loadTaxRate() x 14 (+68 ms)</div>
                          <div className="ks-pop-actions">
                            <Button
                              data-target="apply-btn"
                              data-cursor="pointer"
                              size="small"
                              variant="primary"
                            >
                              {s.fixed ? 'Applied' : 'Apply fix'}
                            </Button>
                          </div>
                        </div>
                      </Collapse>
                    )}

                    <Row
                      title="GET /v2/catalog/prices"
                      subtitle="Redis snapshot hit"
                      meta={<span className="ks-row-metric">11 ms</span>}
                    />
                    <Row
                      title={<Bar w={132} h={8} tone={4} />}
                      subtitle={<Bar w={178} h={6} tone={2} />}
                      meta={<Bar w={38} h={7} tone={3} />}
                    />
                    <Row
                      title={<Bar w={118} h={8} tone={3} />}
                      subtitle={<Bar w={156} h={6} tone={2} />}
                      meta={<Bar w={34} h={7} tone={2} />}
                    />
                    <Row
                      title={<Bar w={144} h={8} tone={3} />}
                      subtitle={<Bar w={164} h={6} tone={2} />}
                      meta={<Bar w={36} h={7} tone={2} />}
                    />
                    <Row
                      title={<Bar w={122} h={8} tone={2} />}
                      subtitle={<Bar w={140} h={6} tone={2} />}
                      meta={<Bar w={32} h={7} tone={2} />}
                    />
                  </div>
                </div>
              </Window>

              {!compact && (
                <Popover
                  show={s.inspectOpen}
                  origin="top left"
                  className="ks-pop"
                  style={{ left: 532, top: 196 }}
                >
                  <div className="ks-pop-inner">
                    <div className="ks-pop-head">Hot span in checkout.ts:94</div>
                    <div className="ks-pop-line">loadTaxRate() x 14 (+68 ms)</div>
                    <div className="ks-pop-actions">
                      <Button
                        data-target="apply-btn"
                        data-cursor="pointer"
                        size="small"
                        variant="primary"
                      >
                        {s.fixed ? 'Applied' : 'Apply fix'}
                      </Button>
                    </div>
                  </div>
                </Popover>
              )}

              {!compact && (
                <div className="ks-sat" data-ok={s.fixed}>
                  <div className="ks-sat-title">
                    <Roll>{s.fixed ? 'Local gate passed' : 'Local gate blocked'}</Roll>
                  </div>
                  <div className="ks-sat-sub">
                    320 replayed traces vs 40 ms p95 budget cap.
                  </div>
                  <div className="ks-sat-foot">
                    <span>Delta</span>
                    <span>
                      <Roll align="end">{s.fixed ? '-68 ms' : '+54 ms'}</Roll>
                    </span>
                  </div>
                </div>
              )}
            </>
          )
        }}
      </Stage>
    </div>
  )
}
