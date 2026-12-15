import { cadence } from './verification.mjs'

// Injected instead of (not alongside) the geometry recorder in --timing-probe.
// No timers, generated items or extrapolated ticks. Discovery still checks the
// selected stage box, but the probe never walks its contents.
export function recordTiming(stage, { key }) {
  const state = window.__ssVerification
  const entry = state.stages[key]
  const tick = (raf) => {
    if (state.stopped || !stage.isConnected) return
    try {
      window.__ssCheckClock()
      const end = performance.now()
      entry.frames.push({ t: end - entry.startedAt, end, raf, mark: stage.dataset.mark })
      requestAnimationFrame(tick)
    } catch (error) {
      state.errors.push(`timing ${key}: ${error.message}`)
      state.stopped = true
    }
  }
  requestAnimationFrame(tick)
}

// Cadence uses every callback, including startup, as in the original scan.
// Independently check the requested window: a long setup must not make up
// for an early stop, a stale last frame or late discovery of a stage.
export function motionDiagnostics(stage, { start, stop, slow, phases = [] }) {
  const frames = stage.frames
  const native = cadence(frames.map(({ raf }) => ({ t: raf })))
  const reasons = native.reasons.map(reason => `native rAF: ${reason}`)
  const windowMs = stop - start
  if (!Number.isFinite(windowMs) || windowMs < 0) reasons.push('invalid browser capture interval')
  const first = frames[0], last = frames.at(-1)
  const headMs = first ? Math.max(0, first.end - start) : windowMs
  const tailMs = last ? Math.max(0, stop - last.end) : windowMs
  if (frames.some(frame => !Number.isFinite(frame.end) || !Number.isFinite(frame.raf))) reasons.push('missing live browser timestamps')
  // Use wall-clock cadence at the boundaries as well as in the interior.
  const limit = native.medianMs * 1.6
  if (headMs > limit || tailMs > limit) reasons.push(`unobserved capture boundary: ${headMs.toFixed(1)}ms at start, ${tailMs.toFixed(1)}ms at end`)
  const callbacks = frames.reduce((n, f) => n + Number(f.end >= start && f.end <= stop), 0)
  if (!callbacks) reasons.push('no callbacks inside capture interval')
  const samples = cadence(frames)
  const spans = [{ phase: 'startup', start: 0, stop: start }, ...phases]
  const totals = {}
  for (const { phase, start: a, stop: b } of spans) {
    const row = totals[phase] ??= { count: 0, elapsedMs: 0, callbacks: 0, overlaps: 0, largestGapMs: 0 }
    row.count++
    row.elapsedMs += b - a
  }
  totals.other = { callbacks: 0, overlaps: 0, largestGapMs: 0 }
  // The probe's timed hold starts after --at and --delay. Setup callbacks
  // cannot be credited toward this interval. Retain the full trace above.
  const hold = phases.find(s => s.phase === 'probe')
  let playback
  if (hold) {
    const inHold = frames.filter(f => f.end >= hold.start && f.end <= hold.stop)
    const requestedMs = hold.stop - hold.start
    playback = cadence(inHold, { requestedMs, slow })
    reasons.push(...playback.reasons.map(reason => `probe window: ${reason}`))
  }
  let spanIndex = 0
  const gaps = []
  // Operations are serialized, so assigning callbacks is a single pass.
  let maxReadMs = 0
  const marks = []
  for (const [i, frame] of frames.entries()) {
    while (spanIndex < spans.length && frame.end >= spans[spanIndex].stop) spanIndex++
    const current = spans[spanIndex]
    totals[current && frame.end >= current.start ? current.phase : 'other'].callbacks++
    if (frame.workMs != null) maxReadMs = Math.max(maxReadMs, frame.workMs)
    // Marks are sampled, not interpolated.
    const prev = frames[i - 1]
    if (frame.mark && frame.mark !== prev?.mark) marks.push({ mark: frame.mark, atMs: frame.end - start })
    if (!prev) continue
    const rafMs = frame.raf - prev.raf, sampleMs = frame.t - prev.t
    const nativeLate = rafMs > limit, sampleLate = sampleMs > samples.medianMs * 1.6
    if (!nativeLate && !sampleLate) continue
    // Overlap, not a causal claim. Keep labels and both intervals. A gap can
    // intersect more than one operation, so counts are not additive.
    const hits = spans.filter(s => (nativeLate && s.start < frame.raf && s.stop > prev.raf) || (sampleLate && s.start < frame.end && s.stop > prev.end))
    const phases = [...new Set(hits.map(s => s.phase))]
    if (!phases.length) phases.push('other')
    for (const phase of phases) {
      totals[phase].overlaps++
      totals[phase].largestGapMs = Math.max(totals[phase].largestGapMs, rafMs, sampleMs)
    }
    gaps.push({ atMs: prev.end - start, rafMs, sampleMs, phases, shots: [...new Set(hits.map(s => s.label).filter(Boolean))] })
  }
  return { windowMs, sceneMs: windowMs / slow, callbacks, headMs, tailMs, native, maxReadMs: first?.workMs == null ? null : maxReadMs,
    watcherMaxMs: stage.motion?.maxWorkMs ?? null, marks, totals, gaps, reasons, playback }
  // playback is diagnostic only and never replaces full-trace coverage.
}

export function printTiming(key, info) {
  const { native, callbacks, windowMs, totals, maxReadMs, watcherMaxMs, tailMs } = info
  const ms = n => `${n.toFixed(1)}ms`
  console.log(`timing ${key}: ${callbacks} callbacks in ${ms(windowMs)} wall; native rAF (incl. setup) median ${ms(native.medianMs)}, max ${ms(native.maxGapMs)}, tail ${ms(tailMs)}`)
  if (maxReadMs != null) console.log(`  peak per-frame work: geometry ${ms(maxReadMs)}, watcher ${watcherMaxMs == null ? 'unavailable' : ms(watcherMaxMs)}`)
  for (const [phase, row] of Object.entries(totals)) {
    console.log(`  ${phase}${row.count ? ` (${row.count} ×, ${ms(row.elapsedMs)} total)` : ''}: ${row.callbacks} callbacks, ${row.overlaps} gap overlaps, largest ${ms(row.largestGapMs)}`)
    // A callback is assigned by its delivery timestamp, not its paint time.
  }
}

export function probeInterval({ states, statesFor, count, every, slow }) {
  const ms = (states ? statesFor : (count - 1) * every) * slow
  if (!Number.isFinite(ms) || ms <= 0 || ms > 2147483647) throw new Error('--timing-probe needs a positive finite window (use --count >= 2 or --states --states-for N) within the timer range')
  return ms
}

// A probe is only evidence about scheduling. Absence of motion findings is
// not evidence of absence, even if the cadence itself was complete.
export const probeLimit = 'timing probe only: no geometry, motion checks or images; rerun film without --timing-probe'

// End of motion diagnostics.
