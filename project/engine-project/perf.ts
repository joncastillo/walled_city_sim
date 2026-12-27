import { gpuTime } from '../../engine/gpu-time'
import * as T from 'three'
import { frameSamples } from '../../engine/frame-samples'

// Load and frame numbers for setting a budget. Add ?stats to the address to show them on screen.
const marks: [string, number][] = []
// Call when a load step ends. Times count from the start of navigation.
export const mark = (step: string) => { marks.push([step, performance.now()]) }

// Decoded size on the graphics card, not file size. Render targets and compressed maps are not counted.
export function textureMegabytes(scene: T.Scene) {
  const seen = new Set<T.Texture>()
  let bytes = 0
  scene.traverse(object => {
    const material = (object as T.Mesh).material
    for (const skin of Array.isArray(material) ? material : material ? [material] : [])
      for (const value of Object.values(skin)) {
        if (!(value instanceof T.Texture) || seen.has(value)) continue
        seen.add(value)
        const image = value.image as { width?: number, height?: number } | undefined
        const pixels = image?.width && image.height ? image.width * image.height : value.userData.uploadedPixels
        if (pixels) bytes += pixels * 4 * (value.generateMipmaps ? 4 / 3 : 1)
      }
  })
  return bytes / 2 ** 20
}

export type Stats = { samples: ReturnType<ReturnType<typeof frameSamples>>, load: Record<string, number>, fps: number, worst: number, calls: number, triangles: number,
  geometries: number, textures: number, textureMB: number, programs: number, heapMB?: number, cpuMs: number, gpuMs?: number }

// Returns a function to call after each frame is drawn. Does nothing unless the address has ?stats.
export function stats(renderer: T.WebGLRenderer, scene: T.Scene) {
  if (!new URLSearchParams(location.search).has('stats')) return null
  const box = document.createElement('pre')
  box.style.cssText = 'position:fixed;left:8px;top:8px;z-index:99;margin:0;padding:6px 8px;border-radius:6px;' +
    'background:#000c;color:#eee;font:11px/1.35 monospace;pointer-events:none'
  document.body.append(box)
  // Seconds each load step took.
  const load: Record<string, number> = {}
  marks.forEach(([step, at], i) => { load[step] = +((at - (marks[i - 1]?.[1] ?? 0)) / 1000).toFixed(2) })
  // The lens draws several passes per frame. Count them all.
  renderer.info.autoReset = false
  renderer.info.reset() // Exclude the frame drawn before measurement started.
  const collect = frameSamples()
  document.addEventListener('visibilitychange', () => collect(performance.now(), true))
  let textureMB = textureMegabytes(scene), textureCount = renderer.info.memory.textures
  let since = performance.now(), last = since, frames = 0, worst = 0
  const timer = gpuTime(renderer.getContext() as WebGL2RenderingContext)
  let started = 0, cpu = 0, gpu = 0, completed = 0
  const begin = () => {
    started = performance.now()
    const elapsed = timer?.begin()
    if (elapsed !== undefined) {
      completed++
      gpu += elapsed
    }
  }
  const end = () => {
    timer?.end()
    const now = performance.now(), { render, memory, programs } = renderer.info
    const samples = collect(now, document.hidden)
    const calls = render.calls, triangles = render.triangles
    renderer.info.reset()
    cpu += now - started
    worst = Math.max(worst, now - last)
    last = now
    frames++
    if (now - since < 1000) return
    // Keep expensive texture inventory walks out of the timed route.
    if (samples.length === 3 && memory.textures !== textureCount) {
      textureMB = textureMegabytes(scene)
      textureCount = memory.textures
    }
    const heap = (performance as Performance & { memory?: { usedJSHeapSize: number } }).memory?.usedJSHeapSize
    const result: Stats = { cpuMs: +(cpu/frames).toFixed(2), gpuMs: completed ? +(gpu/completed).toFixed(2) : undefined,
      samples, load, fps: Math.round(frames * 1000 / (now - since)), worst: Math.round(worst), calls, triangles,
      geometries: memory.geometries, textures: memory.textures, textureMB: Math.round(textureMB),
      programs: programs?.length ?? 0, heapMB: heap ? Math.round(heap / 2 ** 20) : undefined }
    ;(globalThis as { kowloonStats?: Stats }).kowloonStats = result
    box.textContent = 'load ' + Object.entries(load).map(([step, s]) => step + ' ' + s + 's').join(', ') +
      '\nfps ' + result.fps + ' worst frame ' + result.worst + ' ms' +
      '\nCPU update + submit ' + result.cpuMs + ' ms, GPU ' + (result.gpuMs === undefined ? 'n/a' : result.gpuMs + ' ms') +
      '\nroute ' + samples.length + '/3 (fps, p50, p95, worst ms)' +
      samples.map(s => '\n' + [s.fps, s.p50, s.p95, s.worst].join('  ')).join('') +
      '\ndraws ' + calls + ' triangles ' + triangles + ' programs ' + result.programs +
      '\ngeometries ' + memory.geometries + ' textures ' + memory.textures + ' about ' + result.textureMB + ' MB' +
      (result.heapMB ? '\nscript memory ' + result.heapMB + ' MB' : '')
    const sweep = (window as {kowloonSweep?: {degrees:number, p95:number}[]}).kowloonSweep
    if (sweep?.length) {
      const slow = sweep.reduce((a,b) => a.p95 >= b.p95 ? a : b)
      box.textContent += '\nViews ' + sweep.length + '/8, slowest +' + slow.degrees + ' deg, p95 ' + slow.p95 + ' ms'
    }
    since = now
    frames = worst = cpu = gpu = completed = 0
  }
  return { begin, end }
}
