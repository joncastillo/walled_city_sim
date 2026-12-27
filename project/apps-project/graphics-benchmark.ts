const key = 'kowloon-graphics-benchmark-v1'
const mib = 1024 ** 2
export const benchmarkParam = 'graphics-benchmark'

type Renderer = 'webgl' | 'webgpu'
type Tier = 'mid' | 'high'
type Run = {
  renderer: Renderer, tier: Tier, phase: 'queued' | 'running' | 'finished' | 'interrupted',
  budget: number, confirmed: number, loaded: number, heap: number | null, frame: number | null,
  samples: { seconds: number, budget: number, loaded: number, heap: number | null, areas: number }[],
}

export function benchmarkResult(): Run | null {
  try { return JSON.parse(localStorage.getItem(key) ?? 'null') } catch { return null }
}

function save(run: Run) {
  try { localStorage.setItem(key, JSON.stringify(run)); return true } catch { return false }
}

export function queueBenchmark(renderer: Renderer, tier: Tier) {
  return save({ renderer, tier, phase: 'queued', budget: 0, confirmed: 0, loaded: 0, heap: null, frame: null, samples: [] })
}

export function beginBenchmark() {
  const run = benchmarkResult()
  if (run?.phase === 'queued') return save({ ...run, phase: 'running' })
  if (run?.phase === 'running') save({ ...run, phase: 'interrupted' })
  return false
}

export function measureGraphics(base: number, resize: (room: number) => void) {
  const run = benchmarkResult()
  if (run?.phase !== 'running') return null
  run.samples ??= []
  const panel = document.createElement('aside')
  panel.id = 'graphics-benchmark-run'
  const status = document.createElement('p'), stop = document.createElement('button')
  stop.textContent = 'Finish benchmark'
  panel.append(status, stop)
  document.body.append(panel)
  let started = 0, windowFrom = 0, last = 0, saved = 0, gaps: number[] = []
  let finished = false
  function finish() {
    if (finished) return
    finished = true
    save({ ...run!, phase: 'finished' })
    const url = new URL(location.href)
    url.searchParams.delete(benchmarkParam)
    url.searchParams.set('graphics', 'setup')
    location.replace(url.href)
  }
  stop.onclick = finish
  return (time: number, used: number, areas: number, full: boolean) => {
    if (finished || document.hidden) { last = 0; return }
    if (!started) {
      started = windowFrom = time
      run.budget = base
      save(run)
    }
    if (last && time > last) gaps.push(time - last)
    last = time
    run.loaded = Math.round(used)
    const heap = (performance as Performance & { memory?: { usedJSHeapSize: number } }).memory?.usedJSHeapSize
    run.heap = heap === undefined ? null : Math.round(heap / mib)
    if (time - saved >= 1000) {
      saved = time
      run.samples.push({ seconds: Math.round((time - started) / 1000), budget: run.budget, loaded: run.loaded, heap: run.heap, areas })
      if (run.samples.length > 120) run.samples.shift()
      save(run)
      status.textContent = `${areas} areas. Estimated assets: ${run.loaded} of ${run.budget} MiB. Stable: ${run.confirmed || 'measuring'}.`
    }
    if (time - windowFrom < 8000 || gaps.length < 20) return
    const times = gaps.sort((a, b) => a - b)
    run.frame = Math.round(times[Math.floor((times.length - 1) * .95)])
    if (run.frame <= 50 && (full || time - windowFrom >= 16000)) {
      run.confirmed = full ? run.budget : Math.min(run.budget, Math.max(base, Math.ceil(run.loaded / 256) * 256))
      if (!full || run.budget >= base * 2) return finish()
      run.budget = Math.min(base * 2, run.budget + 256)
      save(run)
      resize(run.budget)
    } else if (run.frame > 50 || time - started >= 120000) return finish()
    else return
    gaps = []
    windowFrom = time
  }
}
