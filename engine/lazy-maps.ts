// Pictures painted in code, one row at a time. Painting them all at start-up costs seconds, so a game can
// ask for a small copy first and the full picture only near the player, a few milliseconds a frame.
// Tools that never call deferPaintedMaps get every picture in full at once, as before.
import * as T from 'three'

// Writes row j of a w by h picture into each layer, four bytes a texel.
export type PaintRow = (layers: Uint8Array[], w: number, h: number, j: number) => void
type Picture = { data: Uint8Array[], w: number, h: number }
type Job = { maps: T.DataTexture[], row: PaintRow, full: Picture | null, small: Picture, size: [number, number], box: T.Box3 | null, work: Picture | null, next: number }

const jobs: Job[] = []
let limit = 0, started = false
const last = new T.Vector3(), box = new T.Box3()

// Call before the scene is built. 'longest' caps the longer side of a full picture.
export function deferPaintedMaps(longest = Infinity) { limit = longest }

const blank = (layers: number, w: number, h: number): Picture => ({ data: Array.from({ length: layers }, () => new Uint8Array(w * h * 4)), w, h })
function whole(layers: number, w: number, h: number, row: PaintRow) {
  const picture = blank(layers, w, h)
  for (let j = 0; j < h; j++) row(picture.data, w, h, j)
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
  const first = limit ? whole(layers, Math.max(4, Math.ceil(width / shrink)), Math.max(4, Math.ceil(height / shrink)), row) : whole(layers, width, height, row)
  const maps = first.data.map(data => new T.DataTexture(data, first.w, first.h))
  if (limit && first.w * first.h < size[0] * size[1]) jobs.push({ maps, row, full: null, small: first, size, box: null, work: null, next: 0 })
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
    const [w, h] = best.size
    best.work ??= blank(best.maps.length, w, h)
    do best.row(best.work.data, w, h, best.next++)
    while (best.next < h && now() < until)
    if (best.next < h) return waiting
    show(best, best.full = best.work)
    best.work = null
    best.next = 0
    if (!hurry) return waiting - 1
  }
}

export const paintedMapsInfo = () => ({ pictures: jobs.length, full: jobs.filter(job => job.full).length, placed: jobs.filter(job => job.box).length })
