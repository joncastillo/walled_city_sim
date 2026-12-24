// Pictures painted in code, one row at a time. Painting them all at start-up costs seconds, so a game can
// ask for a small copy first and the full picture only near the player, a few milliseconds a frame.
// Tools that never call deferPaintedMaps get every picture in full at once, as before.
import * as T from 'three'

// Writes row j of a w by h picture into each layer, four bytes a texel.
export type PaintRow = (layers: Uint8Array[], w: number, h: number, j: number) => void
type Picture = { data: Uint8Array[], w: number, h: number }
type Job = {
  maps: T.DataTexture[], row: PaintRow, full: Picture | null, small: Picture, size: [number, number],
  box: T.Box3 | null, work: Picture | null, next: number }

const jobs: Job[] = []
let limit = 0, started = false, spent = 0, made = 0
const last = new T.Vector3(), box = new T.Box3()

// Call before the scene is built. 'longest' caps the longer side of a full picture.
export function deferPaintedMaps(longest = Infinity) { limit = longest }

const blank = (layers: number, w: number, h: number): Picture =>
  ({ data: Array.from({ length: layers }, () => new Uint8Array(w * h * 4)), w, h })
function whole(layers: number, w: number, h: number, row: PaintRow) {
  const from = performance.now()
  const picture = blank(layers, w, h)
  for (let j = 0; j < h; j++) row(picture.data, w, h, j)
  spent += performance.now() - from
  return picture
}
function show(job: Job, picture: Picture) {
  for (const [i, map] of job.maps.entries()) {
    // The size changes, so the copy on the graphics card has to go first.
    map.dispose()
    map.image = { data: picture.data[i], width: picture.w, height: picture.h }
    map.needsUpdate = true
  }
}

// One texture for each layer of a picture. Set wrapping and filtering on them afterwards.
export function paintedMaps(layers: number, width: number, height: number, row: PaintRow, shrink = 8) {
  const scale = limit ? Math.min(1, limit / Math.max(width, height)) : 1
  const size: [number, number] = [Math.max(1, Math.round(width * scale)), Math.max(1, Math.round(height * scale))]
  const first = limit
    ? whole(layers, Math.max(4, Math.ceil(width / shrink)), Math.max(4, Math.ceil(height / shrink)), row)
    : whole(layers, width, height, row)
  const maps = first.data.map(data => new T.DataTexture(data, first.w, first.h))
  made++
  if (limit && first.w * first.h < size[0] * size[1])
    jobs.push({ maps, row, full: null, small: first, size, box: null, work: null, next: 0 })
  return maps
}

// Find where each picture is used, once the scene is built and before any geometry is released.
export function placePaintedMaps(scene: T.Object3D) {
  if (!jobs.length) return
  const owner = new Map<T.Texture, Job>()
  for (const job of jobs) for (const map of job.maps) owner.set(map, job)
  scene.traverse(o => {
    const mesh = o as T.Mesh
    if (!mesh.isMesh) return
    for (const skin of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) {
      const m = skin as T.MeshStandardMaterial
      const job = owner.get(m.map!) ?? owner.get(m.bumpMap!) ?? owner.get(m.roughnessMap!)
      if (!job) continue
      const instanced = mesh as T.InstancedMesh
      if (instanced.isInstancedMesh) {
        if (!instanced.boundingBox) instanced.computeBoundingBox()
        box.copy(instanced.boundingBox!)
      } else {
        if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox()
        box.copy(mesh.geometry.boundingBox!)
      }
      if (box.isEmpty()) continue
      box.applyMatrix4(mesh.matrixWorld)
      job.box = job.box ? job.box.union(box) : box.clone()
    }
  })
}

// Paints rows of one picture until it is finished or 'more' says stop. True when it is finished and shown.
function paintRows(job: Job, more: () => boolean) {
  const [w, h] = job.size, from = performance.now()
  job.work ??= blank(job.maps.length, w, h)
  do job.row(job.work.data, w, h, job.next++)
  while (job.next < h && more())
  spent += performance.now() - from
  if (job.next < h) return false
  show(job, job.full = job.work)
  job.work = null
  job.next = 0
  return true
}

// Call every frame. Paints the nearest unfinished picture within 'range' metres of the eye and goes back to
// the small copy beyond 'drop' metres. After a jump the pictures around the eye are finished at once.
export function updatePaintedMaps(eye: T.Vector3, range = Infinity, drop = Infinity, now: () => number = () => performance.now()) {
  if (!jobs.length) return 0
  const jumped = !started || eye.distanceToSquared(last) > 9
  started = true
  last.copy(eye)
  let waiting = 0
  for (;;) {
    let best: Job | undefined, near = Infinity
    waiting = 0
    for (const job of jobs) {
      // A picture no mesh uses yet is painted last and kept.
      const d = job.box ? job.box.distanceToPoint(eye) : Math.min(range, 1e6)
      if (d > drop) {
        if (job.full) show(job, job.small)
        job.full = job.work = null
        job.next = 0
      }
      if (job.full) continue
      waiting++
      if (d <= range && d < near) { near = d; best = job }
    }
    if (!best) return waiting
    const hurry = jumped && near < 6
    const until = hurry ? Infinity : now() + (near < .5 ? 14 : near < 6 ? 8 : 4)
    if (!paintRows(best, () => now() < until)) return waiting
    if (!hurry) return waiting - 1
  }
}

// Finishes the pictures beyond the frame's range, nearest first, while the browser has nothing else to do,
// so a frame never pays for them. For a game that never goes back to the small copies ('drop' left out).
type Idle = { timeRemaining(): number }
export function paintWhenIdle(spare = 2) {
  const wait = (globalThis as { requestIdleCallback?: (run: (idle: Idle) => void) => void }).requestIdleCallback
  if (!wait) return
  const step = (idle: Idle) => {
    let best: Job | undefined, near = Infinity
    for (const job of jobs) {
      if (job.full) continue
      const d = job.box ? job.box.distanceToPoint(last) : 1e6
      if (d < near) { near = d; best = job }
    }
    if (!best) return
    if (idle.timeRemaining() > spare) paintRows(best, () => idle.timeRemaining() > spare)
    wait(step)
  }
  wait(step)
}

// 'pictures' counts the ones that started small; 'made' counts all, and 'paintMs' the time spent painting so far.
export const paintedMapsInfo = () => ({
  pictures: jobs.length, full: jobs.filter(job => job.full).length, placed: jobs.filter(job => job.box).length,
  made, paintMs: Math.round(spent) })
