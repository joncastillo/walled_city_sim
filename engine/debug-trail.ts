import type * as T from 'three'

// Notes on what the game was doing, kept in storage that outlives the page.
// A phone ends a page that uses too much memory without any error. So each step is noted before it starts,
// and the next visit can read where the last one stopped. engine/debug-send.ts shows and sends the notes.

// One step of a visit. The sizes are rough counts of what the scene holds, in megabytes.
export type Step = { at: number, step: string, meshes?: number, meshMB?: number, pictureMB?: number, paintedMB?: number, heapMB?: number }
// costMs is the time the notes themselves took, so a report shows what they add to a load.
export type Visit = {
  began: string, address: string, device: Record<string, unknown>, steps: Step[], said: string[], closed: boolean,
  costMs: number, lastState?: unknown }

const THIS_VISIT = 'debug-visit', EARLIER_VISITS = 'debug-visits-before'
const MOST_STEPS = 250, MOST_SAID = 30, EARLIER_KEPT = 2, EARLIER_STEPS = 60
const megabytes = (bytes: number) => Math.round(bytes / 2 ** 20)

function read<Kind>(key: string): Kind | null {
  try { return JSON.parse(localStorage.getItem(key) || 'null') } catch { return null /* Storage can be blocked. */ }
}
function keep(key: string, value: unknown) {
  try { localStorage.setItem(key, JSON.stringify(value)) } catch { /* Storage can be blocked or full. */ }
}

// A retry loads the game's files under fresh addresses, and the launcher and the game can then each get their
// own copy of this file. So the notes live in one place on the page, which every copy shares.
type Notes = {
  visit: Visit | null, earlier: Visit[], frames: number, countedFrom: number,
  weigh: ((building: T.Object3D | null) => Partial<Step>) | null, building: T.Object3D | null,
}
const page = globalThis as { kowloonDebugNotes?: Notes }
const notes = page.kowloonDebugNotes ??= { visit: null, earlier: [], frames: 0, countedFrom: 0, weigh: null, building: null }

function device() {
  const browser = navigator as Navigator & { deviceMemory?: number, standalone?: boolean }
  return { browser: browser.userAgent, platform: browser.platform, touchPoints: browser.maxTouchPoints, cores: browser.hardwareConcurrency,
    memoryGB: browser.deviceMemory, screen: screen.width + 'x' + screen.height, window: innerWidth + 'x' + innerHeight,
    pixelRatio: devicePixelRatio, language: browser.language, homeScreenApp: browser.standalone }
}

// Call once, as early as the page can. Sets the last visit aside and starts the notes of this one.
export function beginVisit() {
  if (notes.visit) return
  const last = read<Visit>(THIS_VISIT)
  let earlier = read<Visit[]>(EARLIER_VISITS) ?? []
  if (last?.steps) {
    // Where a visit stopped is at its end, so the end is what is kept. The crash note is the phone's last state in play.
    earlier = [{ ...last, steps: last.steps.slice(-EARLIER_STEPS), lastState: read('crash-note') }, ...earlier].slice(0, EARLIER_KEPT)
    keep(EARLIER_VISITS, earlier)
  }
  notes.earlier = earlier
  notes.visit = { began: new Date().toISOString(), address: location.href, device: device(), steps: [], said: [], closed: false, costMs: 0 }
  note('page opened')
  listen()
}

function listen() {
  addEventListener('error', event =>
    note('error: ' + event.message + ' (' + String(event.filename).split('/').pop() + ':' + event.lineno + ')'))
  addEventListener('unhandledrejection', event => note('error: ' + String(event.reason?.message ?? event.reason)))
  document.addEventListener('visibilitychange', () => note(document.hidden ? 'page hidden' : 'page shown'))
  // A page that is closed or left says so. One that the phone ends does not.
  const closed = (now: boolean) => {
    notes.visit!.closed = now
    keep(THIS_VISIT, notes.visit)
  }
  addEventListener('pagehide', () => closed(true))
  addEventListener('pageshow', () => closed(false))
  // Warnings often name the cause. In development the console keeps its own line numbers instead.
  if (import.meta.env.DEV) return
  for (const kind of ['warn', 'error'] as const) {
    const plain = console[kind].bind(console)
    console[kind] = (...words: unknown[]) => {
      said(kind + ': ' + words.map(String).join(' '))
      plain(...words)
    }
  }
}

function said(words: string) {
  const visit = notes.visit
  if (!visit) return
  const message = ' ' + words.slice(0, 200)
  if (visit.said.at(-1)?.endsWith(message)) return
  // Keep early setup messages and the most recent warnings. Otherwise a
  // noisy asset can fill every slot long before the graphics device fails.
  if (visit.said.length >= MOST_SAID) visit.said.splice(Math.floor(MOST_SAID / 3), 1)
  visit.said.push(Math.round(performance.now()) + message)
  keep(THIS_VISIT, visit)
}

function note(step: string, sizes?: Partial<Step>) {
  const visit = notes.visit
  if (!visit) return
  const heap = (performance as Performance & { memory?: { usedJSHeapSize: number } }).memory?.usedJSHeapSize
  visit.steps.push({ at: Math.round(performance.now()), step: step.slice(0, 200), ...sizes, ...(heap ? { heapMB: megabytes(heap) } : {}) })
  // A long visit keeps its start and its newest steps.
  if (visit.steps.length > MOST_STEPS) visit.steps.splice(MOST_STEPS / 2, visit.steps.length - MOST_STEPS)
  keep(THIS_VISIT, visit)
}

// Notes a step of loading that is about to start, with the sizes held just before it. Sizing walks the whole scene, so
// a step that comes many times in play leaves it out with 'sized' false.
export function loadStep(step: string, sized = true) {
  const from = performance.now()
  note(step, sized ? notes.weigh?.(notes.building) : undefined)
  if (notes.visit) notes.visit.costMs += Math.round(performance.now() - from)
}

// A group that is built outside the scene is counted too. Pass null once it has joined the scene.
export function countWhileBuilding(group: T.Object3D | null) {
  notes.building = group
}

// Call for every frame the game draws, so the notes can say how many it draws a second.
export function frameDrawn() {
  notes.frames++
}

// Notes the state of play. Call every few seconds: only the newest is kept, with the frames per second since the one before.
export function playStep(state: string) {
  const visit = notes.visit
  if (!visit) return
  const now = performance.now()
  const rate = notes.countedFrom ? Math.round(notes.frames / ((now - notes.countedFrom) / 1000)) + ' frames a second, ' : ''
  notes.frames = 0
  notes.countedFrom = now
  const newest = visit.steps[visit.steps.length - 1]
  if (newest?.step.startsWith('playing: ')) visit.steps.pop()
  note('playing: ' + rate + state)
}

// Adds what only the game knows, such as the graphics setting and the name of the graphics card.
export function deviceFacts(facts: Record<string, unknown>) {
  const visit = notes.visit
  if (!visit) return
  Object.assign(visit.device, facts)
  keep(THIS_VISIT, visit)
}

// Sets how loadStep sizes the scene. The game passes sceneWeight with its own scene.
export function weighWith(count: (building: T.Object3D | null) => Partial<Step>) {
  notes.weigh = count
}

// Rough sizes of what the given objects hold in the page's memory. Each mesh list and picture is counted once.
// A picture counts four bytes a pixel. paintedMB is the share of pictures painted in code.
export function sceneWeight(...roots: T.Object3D[]) {
  const shapes = new Set<T.BufferGeometry>(), skins = new Set<T.Material>()
  let meshes = 0
  for (const root of roots) root.traverse(object => {
    const mesh = object as T.Mesh
    if (!mesh.geometry) return
    meshes++
    shapes.add(mesh.geometry)
    const material = mesh.material
    if (Array.isArray(material)) {
      for (const skin of material) if (skin) skins.add(skin)
    } else if (material) skins.add(material)
  })
  const lists = new Set<ArrayBufferLike>()
  let meshBytes = 0
  function count(list: T.BufferAttribute | T.InterleavedBufferAttribute | null) {
    const buffer = list?.array?.buffer
    if (!buffer || lists.has(buffer)) return
    lists.add(buffer)
    meshBytes += buffer.byteLength
  }
  for (const shape of shapes) {
    for (const name in shape.attributes) count(shape.attributes[name])
    count(shape.index)
  }
  const pictures = new Set<unknown>()
  let pictureBytes = 0, paintedBytes = 0
  for (const skin of skins) for (const value of Object.values(skin)) {
    const picture = (value as T.Texture | null)?.isTexture ? (value as T.Texture).image as { width?: number, height?: number } | null : null
    if (!picture?.width || !picture.height || pictures.has(picture)) continue
    pictures.add(picture)
    const bytes = picture.width * picture.height * 4
    pictureBytes += bytes
    if (typeof HTMLCanvasElement !== 'undefined' && picture instanceof HTMLCanvasElement) paintedBytes += bytes
  }
  return { meshes, meshMB: megabytes(meshBytes), pictureMB: megabytes(pictureBytes), paintedMB: megabytes(paintedBytes) }
}

// The visit before this one, or null on a first visit.
export const lastVisit = () => notes.earlier[0] ?? null

// True when the visit ended without the page being closed or put away: the phone or the browser stopped it.
export function stoppedEarly(visit: Visit) {
  return !visit.closed && visit.steps[visit.steps.length - 1]?.step !== 'page hidden'
}

// Everything the "Send debug info" button sends.
export const report = () => ({ version: 1, sent: new Date().toISOString(), visit: notes.visit, earlier: notes.earlier })
