import * as T from 'three'
import { coverPicture } from './cover-picture.ts'
import { treeChanges } from './still-scene.ts'
import { drawsTogether } from './entities.ts'

// Leaves out of the player's view what stands behind solid surfaces, for a street that arrives in pieces while she walks.
// The picture does not change. The check in occlusion-cull.ts lists its walls once, when play starts, so it knows none of
// the pieces that come later. At the butcher's this leaves out about four fifths of 1,400 things (2026-12-27).
//
// 'group' holds the pieces. One counts from the moment it is shown until it leaves the group. Only what never moves in it
// is cover. What moves, there and in the rest of the scene, is judged by where it is just now.
// 'sent' says whether the graphics card holds a mesh already. The others are drawn once all the same, so that nothing has
// to be sent at the very moment it comes into view. With deferCovered, the WebGPU shader queue handles that work instead.

// Square metres of a triangle that is worth using as cover.
const large = .12
// The width of the picture of distances, and milliseconds a frame to take in new pieces.
const columns = 128, share = 2
// Where little is covered the work costs more than it saves: in the alley it made a phone's frame longer (2026-12-27).
// Milliseconds that one drawing takes a phone, about, and milliseconds of rest before it tries again.
const perDrawing = .012, rest = 1000
type Still = { mesh: T.Mesh, box: Float32Array }
// 'box' holds all that never moves. A box is its middle and half its size, six numbers.
type Piece = { root: T.Object3D, box: Float32Array, still: Still[], moving: T.Mesh[], covers: { mesh: T.Mesh, corners: Float32Array, twoSided: boolean }[] }

const solid = (one: T.Material) => {
  const m = one as T.MeshStandardMaterial
  return m.visible && !m.transparent && m.opacity >= 1 && !m.alphaTest && !m.alphaToCoverage && m.depthWrite && m.depthTest &&
    m.colorWrite && m.side !== T.BackSide && !m.alphaMap && !m.displacementMap && !m.wireframe
}
const onTop = (m: T.Material) => !m.depthTest

// The large triangles of a solid mesh, placed in the world, nine numbers each. A walk brings millions of triangles and a few
// thousand are large, so the small ones are passed over in the mesh's own numbers.
const spot = new T.Vector3()
const batch = 2048 * 3
export function largeSurfaces(mesh: T.Mesh, least = large) {
  const steps = scanSurfaces(mesh, least)
  let result = steps.next()
  while (!result.done) result = steps.next()
  return result.value
}

// Pause inside a large mesh as well as between meshes. Publish cover only after the scan finishes.
function* scanSurfaces(mesh: T.Mesh, least: number) {
  const { index, attributes: { position }, drawRange } = mesh.geometry, corners: number[] = [], { matrixWorld } = mesh
  if (!(position instanceof T.BufferAttribute)) return new Float32Array(0)
  const to = Math.min(index ? index.count : position.count, drawRange.start + drawRange.count)
  const raw = position.array, list = index?.array, turned = matrixWorld.determinant() < 0
  // One of the mesh's own numbers is at most this many metres.
  const unit = matrixWorld.getMaxScaleOnAxis() * (position.normalized ? T.MathUtils.denormalize(1, raw as Int16Array) : 1)
  const enough = (least * 2 / unit ** 2) ** 2 * .999
  for (let start = drawRange.start; start + 2 < to; start += batch) {
    scan(start, Math.min(start + batch, to))
    if (start + batch < to) yield
  }
  return Float32Array.from(corners)

  function scan(start: number, end: number) {
    for (let i = start; i + 2 < end; i += 3) {
      const a = (list ? list[i] : i) * 3, b = (list ? list[i + 1] : i + 1) * 3, c = (list ? list[i + 2] : i + 2) * 3
      const ax = raw[a], ay = raw[a + 1], az = raw[a + 2]
      const ux = raw[b] - ax, uy = raw[b + 1] - ay, uz = raw[b + 2] - az, vx = raw[c] - ax, vy = raw[c + 1] - ay, vz = raw[c + 2] - az
      const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx
      if (x * x + y * y + z * z < enough) continue
      for (const corner of turned ? [a, c, b] : [a, b, c])
        corners.push(...spot.fromBufferAttribute(position, corner / 3).applyMatrix4(matrixWorld).toArray())
    }
  }
}

// Where all of a mesh is just now, written into 'to'. False where that is not known. A person's ball may have been measured
// in one pose only, so he gets room to move his arms.
const middle = new T.Vector3(), half = new T.Vector3(), reach = .3
function placeOf(mesh: T.Mesh, to: Float32Array) {
  const { geometry } = mesh, person = mesh as T.SkinnedMesh, many = mesh as T.InstancedMesh, e = mesh.matrixWorld.elements
  if (person.isSkinnedMesh) {
    if (!person.boundingSphere) return false
    middle.copy(person.boundingSphere.center)
    half.setScalar(person.boundingSphere.radius)
  } else {
    const whose = many.isInstancedMesh ? many : geometry
    if (!whose.boundingBox) whose.computeBoundingBox()
    whose.boundingBox!.getCenter(middle)
    whose.boundingBox!.getSize(half).multiplyScalar(.5)
  }
  for (let n = 0; n < 3; n++) {
    to[n] = e[n] * middle.x + e[4 + n] * middle.y + e[8 + n] * middle.z + e[12 + n]
    to[3 + n] = Math.abs(e[n]) * half.x + Math.abs(e[4 + n]) * half.y + Math.abs(e[8 + n]) * half.z + (person.isSkinnedMesh ? reach : .02)
  }
  return true
}
// The same rules as in batch-visibility.ts: cloth says of its box that it holds all of its motion.
function judged(mesh: T.Mesh) {
  if (!mesh.isMesh || !mesh.frustumCulled || !mesh.geometry.attributes.position) return false
  const { live, boxHoldsMotion } = mesh.geometry.userData
  if (!(mesh as T.SkinnedMesh).isSkinnedMesh && (mesh.morphTargetInfluences || live && !boxHoldsMotion)) return false
  for (let one: T.Object3D | null = mesh; one; one = one.parent) if (one.userData.movedInDraw) return false
  return ![mesh.material].flat().some(onTop)
}

// Use the first view's solid surfaces to avoid compiling rooms behind walls.
// Only changes preload order. A later view still asks for every mesh normally.
export async function coveredAtStart(visible: T.Mesh[], clip: T.Matrix4) {
  const picture = coverPicture(256, 160)
  picture.begin(clip.elements)
  const boxes = new Map<T.Mesh, Float32Array>()
  let start = performance.now()
  for (const mesh of visible) {
    if (!judged(mesh)) continue
    const box = new Float32Array(6)
    if (!placeOf(mesh, box)) continue
    boxes.set(mesh, box)
    if (mesh instanceof T.InstancedMesh || mesh instanceof T.SkinnedMesh || mesh.geometry.userData.live ||
        mesh.matrixAutoUpdate && mesh.matrixWorldAutoUpdate) continue
    const finishes = [mesh.material].flat()
    if (!finishes.every(solid)) continue
    const scan = scanSurfaces(mesh, large)
    for (;;) {
      const step = scan.next()
      if (performance.now() - start > 10) {
        await new Promise(resolve => setTimeout(resolve, 0))
        start = performance.now()
      }
      if (!step.done) continue
      picture.add(step.value, finishes.some(m => m.side === T.DoubleSide))
      break
    }
  }
  picture.end()
  const covered = new Set<T.Mesh>()
  for (const [mesh, b] of boxes) {
    if (picture.hides(b[0] - b[3], b[1] - b[4], b[2] - b[5], b[0] + b[3], b[1] + b[4], b[2] + b[5])) covered.add(mesh)
  }
  return covered
}

function* takeIn(root: T.Object3D): Generator<void, Piece> {
  const candidates: { mesh: T.Mesh, twoSided: boolean }[] = []
  const piece: Piece = { root, box: new Float32Array(6), still: [], moving: [], covers: [] }, all = new T.Box3()
  root.updateWorldMatrix(true, true)
  root.traverse(object => {
    const mesh = object as T.Mesh, many = mesh as T.InstancedMesh
    if (!judged(mesh)) return
    const moves = mesh.matrixWorldAutoUpdate || (mesh as T.SkinnedMesh).isSkinnedMesh || mesh.geometry.userData.live
    if (moves) { piece.moving.push(mesh); return }
    const finishes = [mesh.material].flat(), box = new Float32Array(6)
    placeOf(mesh, box)
    all.expandByPoint(middle.set(box[0] - box[3], box[1] - box[4], box[2] - box[5]))
    all.expandByPoint(middle.set(box[0] + box[3], box[1] + box[4], box[2] + box[5]))
    piece.still.push({ mesh, box })
    if (many.isInstancedMesh || !finishes.every(solid)) return
    // No triangle in a box is larger than this.
    const [, second, first] = box.slice(3).sort()
    if (first * second * 4 * .87 < large) return
    candidates.push({ mesh, twoSided: finishes.some(finish => finish.side === T.DoubleSide) })
  })
  for (const { mesh, twoSided } of candidates) {
    const corners = yield* scanSurfaces(mesh, large)
    if (corners.length) piece.covers.push({ mesh, corners, twoSided })
    yield
  }
  if (piece.still.length) {
    all.getCenter(middle).toArray(piece.box)
    all.getSize(half).multiplyScalar(.5).toArray(piece.box, 3)
  }
  return piece
}

export function hideCovered(scene: T.Scene, player: T.PerspectiveCamera, group: T.Object3D,
  sent: (mesh: T.Mesh) => boolean, keepActors = false, deferCovered = false) {
  const pieces = new Map<T.Object3D, Piece>(), hidden: T.Mesh[] = [], masks: number[] = [], lens = new T.Matrix4(), size = new T.Vector2()
  // Everything outside the group, such as the things that hang and swing. It is listed anew now and then, as the rest of the
  // scene hardly changes.
  let others: T.Mesh[] = [], listedOthers = -Infinity
  let picture: ReturnType<typeof coverPicture> | null = null, rows = 0, listed = -1, fresh: T.Object3D[] = []
  const scans = new WeakMap<T.Object3D, ReturnType<typeof takeIn>>()
  const before = scene.onBeforeRender, after = scene.onAfterRender
  const near: Piece[] = [], place = new Float32Array(6)
  // Of the views since the last decision: how many, what they saved and what they cost, in milliseconds.
  let views = 0, saved = 0, spent = 0, restUntil = 0
  const info = { pieces: 0, judged: 0, hidden: 0, covers: 0, ms: 0 }

  function restore() {
    for (let i = 0; i < hidden.length; i++) hidden[i].layers.mask = masks[i]
    hidden.length = masks.length = 0
  }
  function follow(now: number) {
    if (now - listedOthers > 5000) {
      listedOthers = now
      others = []
      const visit = (one: T.Object3D) => {
        if (one === group) return
        if (judged(one as T.Mesh)) others.push(one as T.Mesh)
        for (const child of one.children) visit(child)
      }
      for (const child of scene.children) visit(child)
    }
    if (listed !== treeChanges()) {
      listed = treeChanges()
      const there = new Set(group.children)
      for (const root of pieces.keys()) if (!there.has(root)) pieces.delete(root)
      for (const root of fresh) if (!there.has(root)) scans.delete(root)
      fresh = group.children.filter(root => !pieces.has(root))
    }
    const until = now + share
    // One that still waits for its shaders is not drawn, so it covers nothing yet.
    for (let i = 0; i < fresh.length && performance.now() < until;) {
      if (!fresh[i].visible) { i++; continue }
      const root = fresh[i]
      let scan = scans.get(root)
      if (!scan) scans.set(root, scan = takeIn(root))
      const result = scan.next()
      if (!result.done) continue
      scans.delete(root)
      pieces.set(root, result.value)
      fresh.splice(i, 1)
    }
  }
  function judge(renderer: T.WebGLRenderer) {
    renderer.getDrawingBufferSize(size)
    const wanted = Math.max(16, Math.min(256, Math.round(columns * size.y / Math.max(1, size.x))))
    if (!picture || rows !== wanted) picture = coverPicture(columns, rows = wanted)
    picture.begin(lens.multiplyMatrices(player.projectionMatrix, player.matrixWorldInverse).elements)
    info.judged = info.covers = 0
    const { outside, hides, add } = picture, beside = (b: Float32Array) => outside(b[0], b[1], b[2], b[3], b[4], b[5])
    const behind = (b: Float32Array) => hides(b[0] - b[3], b[1] - b[4], b[2] - b[5], b[0] + b[3], b[1] + b[4], b[2] + b[5])
    near.length = 0
    for (const piece of pieces.values()) if (piece.still.length && !beside(piece.box)) near.push(piece)
    for (const { covers } of near) for (const { mesh, corners, twoSided } of covers) {
      if (!mesh.visible || !(mesh.layers.mask & player.layers.mask) || !sent(mesh)) continue
      add(corners, twoSided)
      info.covers += corners.length / 9
    }
    picture.end()
    // What is beside the view is left to Three.js, which does not draw it either.
    const leaveOut = (mesh: T.Mesh) => {
      if ((!deferCovered && !sent(mesh)) || (keepActors && drawsTogether(mesh))) return
      hidden.push(mesh)
      masks.push(mesh.layers.mask)
      mesh.layers.mask = 0
    }
    const judgeMoving = (mesh: T.Mesh) => {
      info.judged++
      if (mesh.visible && mesh.layers.mask && placeOf(mesh, place) && !beside(place) && behind(place)) leaveOut(mesh)
    }
    others.forEach(judgeMoving)
    for (const { moving } of pieces.values()) moving.forEach(judgeMoving)
    for (const { root, box, still } of near) {
      if (root.userData.keepDrawn) continue
      const all = behind(box)
      info.judged += still.length
      for (const { mesh, box: b } of still) if (mesh.visible && mesh.layers.mask && !beside(b) && (all || behind(b))) leaveOut(mesh)
    }
  }

  scene.onBeforeRender = function (...args) {
    // Another view, such as a reflection, is drawn whole. By then Three.js has listed what the player's view shows.
    restore()
    before.apply(this, args)
    if (args[2] !== player || scene.userData.nothingHidden || scene.userData.showCovered) return
    const from = performance.now()
    follow(from)
    if (from < restUntil && scene.userData.showCovered !== false) return
    const start = performance.now()
    judge(args[0])
    const ms = performance.now() - start
    Object.assign(info, { pieces: pieces.size, hidden: hidden.length, ms })
    saved += hidden.length * perDrawing
    spent += ms
    if (++views < 5) return
    if (saved < spent) restUntil = from + rest
    views = saved = spent = 0
  }
  scene.onAfterRender = function (...args) {
    restore()
    after.apply(this, args)
  }
  scene.userData.coveredInfo = info
}
