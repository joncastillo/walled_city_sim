import type { WebGLRenderer } from 'three'

const key = 'kowloon-graphics-benchmark-v1'
const mib = 1024 ** 2
export const benchmarkParam = 'graphics-benchmark'

type Renderer = 'webgl' | 'webgpu'
type Tier = 'mid' | 'high'
type Outcome = 'ceiling' | 'slow' | 'timeout' | 'device' | 'manual'
type Run = {
  renderer: Renderer, tier: Tier, phase: 'queued' | 'running' | 'finished' | 'interrupted',
  budget: number, confirmed: number, loaded: number, heap: number | null, frame: number | null,
  samples: { seconds: number, budget: number, loaded: number, heap: number | null, areas: number }[],
  outcome?: Outcome,
}

export function benchmarkResult(): Run | null {
  try { return JSON.parse(localStorage.getItem(key) ?? 'null') } catch { return null }
}

export function recommendedStreamingBudget(stableMiB: number) {
  return Math.floor(stableMiB * .8 / 256) * 256
}

export function streamingTarget(requested: number, renderer: Renderer, tier: string) {
  const run = benchmarkResult()
  const matched = run?.renderer === renderer && run.tier === tier &&
    (run.phase === 'finished' || run.phase === 'interrupted') && Number.isSafeInteger(run.confirmed)
  const limit = matched ? Math.max(8192, run.confirmed) : 8192
  return Number.isSafeInteger(requested) && requested >= 512 && requested <= limit ? requested : 0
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

export async function runGraphicsBenchmark() {
  const run = benchmarkResult()
  if (run?.phase !== 'running') return
  run.samples ??= []
  const panel = document.querySelector<HTMLElement>('#graphics-benchmark-run')!
  const status = panel.querySelector('p')!, canvas = panel.querySelector('canvas')!
  const stop = panel.querySelector('button')!
  let renderer: Pick<WebGLRenderer, 'render' | 'dispose' | 'setSize'> | undefined
  let finished = false, frame = 0
  function finish(outcome: Outcome) {
    if (finished) return
    finished = true
    cancelAnimationFrame(frame)
    save({ ...run!, phase: outcome === 'device' ? 'interrupted' : 'finished', outcome })
    try { renderer?.dispose() } catch { /* Its context may already be gone. */ }
    const url = new URL(location.href)
    url.searchParams.delete(benchmarkParam)
    url.searchParams.set('graphics', 'setup')
    location.replace(url.href)
  }
  stop.onclick = () => finish('manual')
  canvas.addEventListener('webglcontextlost', () => finish('device'))
  panel.hidden = false
  try {
    const T = await import('three')
    if (run.renderer === 'webgpu') {
      const { WebGPURenderer } = await import('three/webgpu')
      const gpu = new WebGPURenderer({ canvas, powerPreference: 'high-performance' })
      gpu.onDeviceLost = () => finish('device')
      await gpu.init()
      if (!('isWebGPUBackend' in gpu.backend)) throw Error('Native WebGPU is unavailable')
      renderer = gpu
    } else renderer = new T.WebGLRenderer({ canvas, powerPreference: 'high-performance' })
    renderer.setSize(640, 360, false)
    const scene = new T.Scene(), camera = new T.PerspectiveCamera(54, 640 / 360, .1, 180)
    camera.position.set(3, 4, 13)
    camera.lookAt(0, 1, 0)
    scene.background = new T.Color('#101716')
    scene.add(new T.HemisphereLight('#fff1d5', '#554c48', 2))
    const template = new T.BoxGeometry(1, 1, 1, 12, 12, 12), textureEdge = 512
    const geometryBytes = Object.values(template.attributes).reduce((total, attr) => total + attr.array.byteLength, 0) +
      template.index!.array.byteLength
    const assetBytes = geometryBytes + textureEdge ** 2 * 4
    const started = performance.now()
    let count = 0, sampleFrom = started, last = 0, gaps: number[] = []
    const batch = 128

    function grow() {
      run!.budget = Math.ceil((count + batch) * assetBytes / mib)
      save(run!)
      for (let added = 0; added < batch; added++) {
        const i = count++, data = new Uint8Array(textureEdge ** 2 * 4)
        for (let y = 0; y < textureEdge; y++) for (let x = 0; x < textureEdge; x++) {
          const at = 4 * (y * textureEdge + x)
          data[at] = 42 + (i * 29 + x) % 130
          data[at + 1] = 36 + (i * 19 + y) % 112
          data[at + 2] = 28 + ((x ^ y) + i) % 81
          data[at + 3] = 255
        }
        const picture = new T.DataTexture(data, textureEdge, textureEdge)
        picture.needsUpdate = true
        const mesh = new T.Mesh(template.clone(), new T.MeshStandardMaterial({ map: picture }))
        mesh.position.set((i % 20) * .85 - 8, (Math.floor(i / 20) % 10) * .63 - 2, -Math.floor(i / 200) * .8)
        mesh.scale.setScalar(.66)
        mesh.frustumCulled = false
        scene.add(mesh)
      }
      run!.loaded = Math.ceil(count * assetBytes / mib)
      save(run!)
      status.textContent = `${count} independent meshes and textures. Estimated allocation: ${run!.loaded} MiB.`
    }

    function draw(time: number) {
      if (finished) return
      if (document.hidden) { last = 0; frame = requestAnimationFrame(draw); return }
      if (last) gaps.push(time - last)
      last = time
      try { renderer!.render(scene, camera) } catch { return finish('device') }
      if (time - sampleFrom >= 1800 && gaps.length >= 4) {
        gaps.sort((a, b) => a - b)
        run!.frame = Math.round(gaps[Math.floor((gaps.length - 1) * .95)])
        const heap = (performance as Performance & { memory?: { usedJSHeapSize: number } }).memory?.usedJSHeapSize
        run!.heap = heap === undefined ? null : Math.round(heap / mib)
        run!.samples.push({ seconds: Math.round((time - started) / 1000), budget: run!.budget,
          loaded: run!.loaded, heap: run!.heap, areas: count })
        if (run!.samples.length > 120) run!.samples.shift()
        if (run!.frame <= 50) {
          const suggestion = recommendedStreamingBudget(run!.loaded)
          if (suggestion >= 512) run!.confirmed = suggestion
        }
        save(run!)
        gaps = []
        sampleFrom = time
        try { grow() } catch { return finish('device') }
      }
      if (!finished) frame = requestAnimationFrame(draw)
    }
    if (finished) { renderer.dispose(); return }
    grow()
    if (!finished) frame = requestAnimationFrame(draw)
  } catch {
    finish('device')
  }
}
