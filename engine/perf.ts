import * as T from 'three'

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
        if (image?.width && image.height) bytes += image.width * image.height * 4 * (value.generateMipmaps ? 4 / 3 : 1)
      }
  })
  return bytes / 2 ** 20
}

export type Stats = { load: Record<string, number>, fps: number, worst: number, calls: number, triangles: number,
  geometries: number, textures: number, textureMB: number, programs: number, heapMB?: number }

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
  let since = performance.now(), last = since, frames = 0, worst = 0, textureMB = textureMegabytes(scene), passes = 0
  return () => {
    const now = performance.now(), { render, memory, programs } = renderer.info
    const calls = render.calls, triangles = render.triangles
    renderer.info.reset()
    worst = Math.max(worst, now - last)
    last = now
    frames++
    if (now - since < 1000) return
    // Walking the scene for texture sizes is slow, so do it every fifth second.
    if (++passes % 5 === 0) textureMB = textureMegabytes(scene)
    const heap = (performance as Performance & { memory?: { usedJSHeapSize: number } }).memory?.usedJSHeapSize
    const result: Stats = { load, fps: Math.round(frames * 1000 / (now - since)), worst: Math.round(worst), calls, triangles,
      geometries: memory.geometries, textures: memory.textures, textureMB: Math.round(textureMB),
      programs: programs?.length ?? 0, heapMB: heap ? Math.round(heap / 2 ** 20) : undefined }
    ;(globalThis as { kowloonStats?: Stats }).kowloonStats = result
    box.textContent = 'load ' + Object.entries(load).map(([step, s]) => step + ' ' + s + 's').join(', ') +
      '\nfps ' + result.fps + ' worst frame ' + result.worst + ' ms' +
      '\ndraws ' + calls + ' triangles ' + triangles + ' programs ' + result.programs +
      '\ngeometries ' + memory.geometries + ' textures ' + memory.textures + ' about ' + result.textureMB + ' MB' +
      (result.heapMB ? '\nscript memory ' + result.heapMB + ' MB' : '')
    since = now
    frames = worst = 0
  }
}
