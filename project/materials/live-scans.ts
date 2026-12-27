import type { Texture } from 'three'
import { isTiny } from '../../engine/view-pictures'

declare const __SURFACE_HASHES__: Record<string, string>

export function watchScans(textures: Map<string, Texture>) {
  const current = { ...__SURFACE_HASHES__ }
  let busy = false
  async function refresh() {
    if (document.hidden || busy || !navigator.onLine) return
    busy = true
    try {
      const response = await fetch('/surfaces/version.json', { cache: 'no-store' })
      if (!response.ok) return
      const latest = await response.json()
      const changes = []
      for (const [path, map] of textures) {
        const hash = latest[path]
        if (current[path] === hash || !/^[0-9a-f]{16}$/.test(hash)) continue
        // Not fetched yet. A later check updates it.
        if (isTiny(map)) continue
        const image = new Image()
        image.src = path + '?v=' + hash
        await image.decode()
        if (map.image?.width !== image.width || map.image?.height !== image.height) return
        changes.push({ path, hash, map, image })
      }
      // Keep the old material intact until the entire replacement set has decoded.
      for (const { path, hash, map, image } of changes) {
        map.image = image
        map.needsUpdate = true
        current[path] = hash
      }
    } catch {
      // A transient network failure can wait for the next check.
    } finally {
      busy = false
    }
  }
  document.addEventListener('visibilitychange', refresh)
  window.setInterval(refresh, 60000)
}
