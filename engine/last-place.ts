// Remembers where she stands, so that a page the browser closed opens there again and not at the start.
// A visit the player ended, with a reload or a link, starts from the beginning as before.
const key = 'last-place', every = 2000, fresh = 30 * 60_000, settled = 60_000, most = 2
export type Place = { x: number, y: number, z: number, yaw: number, pitch: number }
// 'open' until the page is left on purpose. 'start' is the address she began at, as another link means another place.
// 'tries' counts the visits that went back there and ended again within a minute.
type Kept = Place & { open: boolean, at: number, played: number, tries: number, start: string }
// Tests and pictures always begin where their address says.
const fixed = ['walk', 'stats', 'studyCapture', 'make', 'sweep', 'preview']

function kept(): Kept | null {
  try {
    const query = new URLSearchParams(location.search)
    if (fixed.some(name => query.has(name))) return null
    const last: Kept | null = JSON.parse(localStorage.getItem(key) ?? 'null')
    if (!last?.open || Date.now() - last.at > fresh || last.tries >= most || last.start !== (query.get('start') ?? '')) return null
    return [last.x, last.y, last.z, last.yaw, last.pitch].every(Number.isFinite) ? last : null
  } catch { return null }
}

let tries = 0
// Where to begin, or null for the usual start. It counts as a try at once, as the page can also be closed while it loads.
export function lastPlace(): Place | null {
  const last = kept()
  if (!last) return null
  tries = last.tries + 1
  try { localStorage.setItem(key, JSON.stringify({ ...last, tries, played: 0 })) } catch { /* Optional. */ }
  return last
}
// The page was closed after it had run well for a minute, so opening it again by itself cannot go round in circles.
export const ranWell = () => (kept()?.played ?? 0) >= settled

// For a page that stops itself (engine/one-copy.ts): where she stands now, and how to begin there later.
let here: Kept | null = null
export const leftPlace = (): Place | null => here
export function returnTo({ x, y, z, yaw, pitch }: Place) {
  const start = new URLSearchParams(location.search).get('start') ?? ''
  const back: Kept = { x, y, z, yaw, pitch, open: true, at: Date.now(), played: 0, tries: 0, start }
  try { localStorage.setItem(key, JSON.stringify(back)) } catch { /* The usual start. */ }
}

// Returns what to call every frame of play. 'canvas' tells when the graphics are lost: she has not left then.
export function keepPlace(canvas: HTMLCanvasElement) {
  const query = new URLSearchParams(location.search)
  if (fixed.some(name => query.has(name))) return () => {}
  let saved = 0, last = 0, played = 0, lost = false, now: Kept | null = null
  const save = () => { try { localStorage.setItem(key, JSON.stringify(now)) } catch { /* Not remembered. */ } }
  canvas.addEventListener('webglcontextlost', () => { lost = true })
  addEventListener('pagehide', () => {
    if (!now || lost) return
    // Another tab has saved its own place since (engine/one-copy.ts).
    try { if (JSON.parse(localStorage.getItem(key) ?? 'null')?.at !== now.at) return } catch { /* Not remembered. */ }
    now.open = false
    save()
  })
  return (time: number, at: Place) => {
    if (lost) return
    played += Math.min(100, time - last)
    last = time
    if (now && time - saved < every) return
    saved = time
    const { x, y, z, yaw, pitch } = at
    now = { x, y, z, yaw, pitch, open: true, at: Date.now(), played, start: query.get('start') ?? '',
      tries: played < settled ? tries : 0 }
    here = now
    save()
  }
}
