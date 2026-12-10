import { useEffect, useState } from 'react'

type FinishId = 'silver' | 'slate' | 'orange'
type PackId = 'baro' | 'wind' | 'polar'

const FINISHES: {
  id: FinishId
  label: string
  bezelFill: string
  bezelStroke: string
  faceFill: string
  ringAccent: string
}[] = [
  {
    id: 'silver',
    label: 'Anodized Silver',
    bezelFill: '#dfe5ec',
    bezelStroke: '#9aa8b8',
    faceFill: '#f9fbfd',
    ringAccent: '#c43912',
  },
  {
    id: 'slate',
    label: 'Baltic Slate',
    bezelFill: '#1c334a',
    bezelStroke: '#486684',
    faceFill: '#0e2236',
    ringAccent: '#e85b35',
  },
  {
    id: 'orange',
    label: 'Signal Orange',
    bezelFill: '#c43912',
    bezelStroke: '#e87855',
    faceFill: '#121d27',
    ringAccent: '#f06742',
  },
]

const DIAL_LABELS: { val: number; deg: number }[] = [
  { val: 960, deg: -125 },
  { val: 980, deg: -62.5 },
  { val: 1000, deg: 0 },
  { val: 1020, deg: 62.5 },
  { val: 1040, deg: 125 },
]

const PACKS: { id: PackId; label: string; price: number }[] = [
  { id: 'baro', label: 'Alpine Barometer', price: 420 },
  { id: 'wind', label: 'Marine Wind + Baro', price: 510 },
  { id: 'polar', label: 'Full Polar Logger', price: 590 },
]

export function App() {
  const [scrolled, setScrolled] = useState(false)
  const [finish, setFinish] = useState<FinishId>('silver')
  const [pack, setPack] = useState<PackId>('wind')
  const [pressure, setPressure] = useState(1004)
  const [reserved, setReserved] = useState(false)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  const selectedFinish = FINISHES.find((f) => f.id === finish)!
  const selectedPack = PACKS.find((p) => p.id === pack)!

  // Map 960..1040 hPa to -125..+125 degrees
  const angle = ((pressure - 1000) / 40) * 125
  const trendLabel =
    pressure < 992
      ? 'Rapid fall, squall warning'
      : pressure < 1010
        ? 'Falling pressure, front approaching'
        : 'Steady high ridge'

  return (
    <>
      <header className="fl-header" data-scrolled={scrolled}>
        <div className="fl-header__inner">
          <a href="#" className="fl-brand" data-brand translate="no">
            <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">
              <circle cx="10" cy="10" r="8.5" fill="none" stroke="currentColor" strokeWidth="2" />
              <circle cx="10" cy="10" r="3" fill="#c43912" />
            </svg>
            <span>Fjordline</span>
          </a>

          <nav className="fl-nav" aria-label="Primary">
            <a href="#engineering">Engineering</a>
            <a href="#configure">Configure</a>
            <a href="#calibration">Calibration</a>
          </nav>

          <a href="#configure" className="fl-nav-cta">
            Order FL-4
          </a>
        </div>
      </header>

      <main>
        <section className="fl-hero" data-hero>
          <img
            src="/hero-barometer.jpg"
            alt="Fjordline FL-4 anodized aluminum alpine barometer and anemometer resting on deep Baltic navy stone"
            className="fl-hero__bg"
          />
          <div className="fl-hero__scrim" aria-hidden="true" />
          <div className="fl-hero__inner">
            <div className="fl-hero__content">
              <h1>Read every pressure drop before the squall hits.</h1>
              <p className="fl-hero__lead">
                Machined from solid marine aluminum, the FL&#8209;4 logs barometric trend, wind shear, and altitude across six-week expeditions.
              </p>
              <div className="fl-hero__action">
                <a href="#configure" className="fl-btn-primary">
                  Configure FL-4
                </a>
              </div>
            </div>
          </div>
        </section>

        <section id="engineering" className="fl-spread">
          <figure className="fl-spread__media">
            <img
              src="/detail-casing.jpg"
              alt="Macro view of CNC-milled anodized silver housing, knurled rotary bezel, and sapphire sensor port"
            />
          </figure>
          <div className="fl-spread__copy">
            <h2>Built for cold gloves and salt spray.</h2>
            <p>
              A knurled single-axis bezel cycles pressure history, gust maxima, and storm alarms without pulling off mittens or touching glass.
            </p>
            <dl className="fl-spec-list">
              <div className="fl-spec-row">
                <dt>Barometric accuracy</dt>
                <dd>±0.08 hPa</dd>
              </div>
              <div className="fl-spec-row">
                <dt>Ingress rating</dt>
                <dd>IP68 to 15 m</dd>
              </div>
              <div className="fl-spec-row">
                <dt>Operating range</dt>
                <dd>-35 °C to 60 °C</dd>
              </div>
              <div className="fl-spec-row">
                <dt>Battery endurance</dt>
                <dd>42 days continuous</dd>
              </div>
            </dl>
          </div>
        </section>

        <section id="configure" className="fl-config-band">
          <div className="fl-config">
            <div className="fl-config__head">
              <h2>Configure your field unit.</h2>
              <p>
                Choose chassis finish and sensor module, then test the storm-drop calibration directly on the dial.
              </p>
            </div>

            <div className="fl-config__grid">
              <div className="fl-dial-stage" data-finish={finish}>
                <div className="fl-dial-meta">
                  <span>FL&#8209;4 Precision Face</span>
                  <span>{selectedFinish.label}</span>
                </div>

                <svg
                  className="fl-dial-svg"
                  viewBox="0 0 280 280"
                  role="img"
                  aria-label={`Simulated barometer reading ${pressure} hectopascals in ${selectedFinish.label} bezel`}
                >
                  {/* Machined outer bezel ring reflecting selected chassis finish */}
                  <circle
                    cx="140"
                    cy="140"
                    r="130"
                    fill={selectedFinish.bezelFill}
                    stroke={selectedFinish.bezelStroke}
                    strokeWidth="2"
                  />
                  <circle
                    cx="140"
                    cy="140"
                    r="112"
                    fill={selectedFinish.faceFill}
                    stroke="currentColor"
                    strokeOpacity="0.16"
                    strokeWidth="1.5"
                  />
                  {/* Storm-drop warning arc (960 to 992 hPa) */}
                  <path
                    d="M 62 195 A 96 96 0 0 1 116 47"
                    fill="none"
                    stroke={selectedFinish.ringAccent}
                    strokeWidth="4"
                    strokeLinecap="round"
                    opacity="0.72"
                  />
                  {Array.from({ length: 21 }).map((_, idx) => {
                    const deg = -125 + idx * 12.5
                    const major = idx % 5 === 0
                    return (
                      <line
                        key={idx}
                        x1="140"
                        y1={major ? 34 : 40}
                        x2="140"
                        y2="52"
                        stroke="currentColor"
                        strokeWidth={major ? '2.4' : '1.4'}
                        opacity={major ? 0.92 : 0.45}
                        transform={`rotate(${deg} 140 140)`}
                      />
                    )
                  })}
                  {DIAL_LABELS.map(({ val, deg }) => {
                    const rad = ((deg - 90) * Math.PI) / 180
                    const lx = 140 + Math.cos(rad) * 73
                    const ly = 140 + Math.sin(rad) * 73
                    return (
                      <text
                        key={val}
                        x={lx.toFixed(1)}
                        y={ly.toFixed(1)}
                        textAnchor="middle"
                        dominantBaseline="central"
                        fill="currentColor"
                        opacity="0.82"
                        fontSize="13"
                        fontWeight="600"
                      >
                        {val}
                      </text>
                    )
                  })}
                  <text
                    x="140"
                    y="194"
                    textAnchor="middle"
                    fill="currentColor"
                    opacity="0.58"
                    fontSize="13"
                    fontWeight="500"
                  >
                    hPa
                  </text>
                  <g
                    className="fl-dial-needle"
                    style={{ transform: `rotate(${angle}deg)` }}
                  >
                    <line
                      x1="140"
                      y1="158"
                      x2="140"
                      y2="56"
                      stroke={selectedFinish.ringAccent}
                      strokeWidth="3.4"
                      strokeLinecap="round"
                    />
                    <circle cx="140" cy="140" r="8" fill={selectedFinish.ringAccent} />
                    <circle cx="140" cy="140" r="3" fill={selectedFinish.faceFill} />
                  </g>
                </svg>

                <div className="fl-dial-readout">
                  <span className="fl-dial-pressure" data-stat>
                    {pressure} hPa
                  </span>
                  <span className="fl-dial-trend">{trendLabel}</span>
                </div>
              </div>

              <div className="fl-config__controls">
                <div className="fl-field" style={{ marginTop: 0 }}>
                  <span className="fl-field__label">Chassis finish</span>
                  <div className="fl-segmented" role="tablist" aria-label="Chassis finish">
                    {FINISHES.map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        role="tab"
                        aria-selected={finish === f.id}
                        onClick={() => setFinish(f.id)}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="fl-field">
                  <fieldset className="fl-radios">
                    <legend className="fl-field__label">Sensor module</legend>
                    {PACKS.map((p) => (
                      <label key={p.id} className="fl-radio-item">
                        <span className="fl-radio-left">
                          <input
                            type="radio"
                            name="sensor-pack"
                            value={p.id}
                            checked={pack === p.id}
                            onChange={() => setPack(p.id)}
                          />
                          <span>{p.label}</span>
                        </span>
                        <span className="fl-radio-price">${p.price}</span>
                      </label>
                    ))}
                  </fieldset>
                </div>

                <div className="fl-field">
                  <label className="fl-field__label" htmlFor="pressure-slider">
                    <span>Test barometric reading</span>
                    <span>{pressure} hPa</span>
                  </label>
                  <input
                    id="pressure-slider"
                    type="range"
                    className="fl-range"
                    min={960}
                    max={1040}
                    value={pressure}
                    onChange={(e) => setPressure(Number(e.target.value))}
                  />
                </div>

                <div className="fl-checkout-row">
                  <span className="fl-total" data-stat>
                    ${selectedPack.price}
                  </span>
                  <button
                    type="button"
                    className="fl-btn-primary"
                    onClick={() => setReserved(true)}
                  >
                    {reserved ? 'Reserved for March batch' : 'Reserve batch unit'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="calibration" className="fl-closing">
          <div className="fl-closing__inner">
            <h2>Individually chamber-tested in Bergen before dispatch.</h2>
            <p>
              Every FL-4 ships with a signed thermal and pressure calibration curve across five altitude steps, backed by a ten-year mechanical service warranty.
            </p>
          </div>
        </section>
      </main>

      <footer className="fl-footer">
        <span className="fl-brand" data-brand>
          <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">
            <circle cx="10" cy="10" r="8.5" fill="none" stroke="currentColor" strokeWidth="2" />
            <circle cx="10" cy="10" r="3" fill="#c43912" />
          </svg>
          <span>Fjordline</span>
        </span>
        <div className="fl-footer__links">
          <a href="#engineering">Engineering</a>
          <a href="#configure">Configure</a>
          <a href="#calibration">Calibration</a>
        </div>
        <span>Bergen Instrument Workshop</span>
      </footer>
    </>
  )
}
