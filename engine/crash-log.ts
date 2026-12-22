import * as T from 'three'

// Phones kill a page that uses too much memory without any error. Keep a note of the last state so the next
// visit can show it. The note is only written while the page is open and cleared when it is hidden normally.
const key = 'crash-note'

type Note = { running: boolean, at: number, tier: string, x: number, y: number, z: number, calls: number,
  triangles: number, geometries: number, textures: number, programs: number }

export function crashLog(renderer: T.WebGLRenderer, camera: T.Camera, tier: string) {
  let before: Note | null = null
  try { before = JSON.parse(localStorage.getItem(key) || 'null') } catch { /* Storage can be blocked. */ }
  if (before?.running) {
    const box = document.createElement('div')
    box.style.cssText = 'position:fixed;left:8px;right:8px;bottom:8px;z-index:99;padding:8px 10px;border-radius:6px;' +
      'background:#000c;color:#eee;font:12px/1.4 monospace;white-space:pre-wrap'
    box.textContent = 'The last visit ended without closing. Last state (tap to hide):\n' +
      'tier ' + before.tier + ' at ' + before.x.toFixed(1) + ', ' + before.y.toFixed(1) + ', ' + before.z.toFixed(1) +
      '\ndraws ' + before.calls + ' triangles ' + before.triangles + '\ngeometries ' + before.geometries +
      ' textures ' + before.textures + ' programs ' + before.programs
    box.onclick = () => box.remove()
    document.body.append(box)
  }
  // A visible tab can disappear well after startup, without a context loss
  // event. Keep the recovery signal private to this tab.
  const active = () => {
    if (tier !== 'low') return
    try {
      if (document.hidden) sessionStorage.removeItem('walking-graphics')
      else sessionStorage.setItem('walking-graphics',
        new URL(location.href).searchParams.get('safe') === '1' ? 'safe' : 'low')
    } catch { /* Storage can be blocked. */ }
  }
  active()
  addEventListener('pageshow', active)
  document.addEventListener('visibilitychange', active)
  addEventListener('pagehide', () => {
    try { sessionStorage.removeItem('walking-graphics') } catch { /* Optional. */ }
  })
  const save = (running: boolean) => {
    const { render, memory, programs } = renderer.info
    const note: Note = { running, at: Date.now(), tier, x: camera.position.x, y: camera.position.y, z: camera.position.z,
      calls: render.calls, triangles: render.triangles, geometries: memory.geometries, textures: memory.textures,
      programs: programs?.length ?? 0 }
    try { localStorage.setItem(key, JSON.stringify(note)) } catch { /* Storage can be blocked. */ }
  }
  addEventListener('pagehide', () => save(false))
  document.addEventListener('visibilitychange', () => save(document.visibilityState === 'visible'))
  setInterval(() => { if (!document.hidden) save(true) }, 1500)
}
