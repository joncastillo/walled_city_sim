import * as T from 'three'

// Three.js walks every object of a scene on every frame: once to place them all, and once more for the view and
// for each reflection to list what to draw. The street has 35,000 objects, and hardly any of them move. On
// 2026-12-24 those walks took about a third of a frame on Mid.
//
// 'restScene' gives the scene two short cuts. The picture does not change.
// 1. A part of the scene that has not moved for a while rests: it is not placed again until something in it moves.
//    Resting parts are looked over in turn, so one that starts to move is noticed within a few frames. A part whose
//    own top object moves, or is shown or hidden, is noticed at once.
// 2. For each view Three.js gets a flat list of the objects that are switched on, not the whole tree.
//
// Call it last, after everything else that hooks into the scene's onBeforeRender.

// Counts every change to who is inside whom, so that the lists are made again only when needed.
let changes = 0
let watching = false
// Who was changed since the last look, so that only the parts they stand in are placed again. A phone's street changes
// every second as she walks, and each time all of it was placed anew for half a second (2026-12-26).
// Each scene has its own notes. Too many and it is told that anything may have changed.
type Notes = { touched: Set<T.Object3D>, all: boolean }
const notebooks: Notes[] = [], most = 5000
function touch(parent: T.Object3D, objects: T.Object3D[] = parent.children) {
  changes++
  for (const notes of notebooks) {
    if (notes.touched.size > most) { notes.all = true; notes.touched.clear() }
    if (notes.all) continue
    notes.touched.add(parent)
    for (const one of objects) notes.touched.add(one)
  }
}
function watchTree() {
  if (watching) return
  watching = true
  const own = T.Object3D.prototype, { add, remove, clear, attach } = own
  own.add = function (...objects) { touch(this, objects); return add.apply(this, objects) }
  own.remove = function (...objects) { touch(this, objects); return remove.apply(this, objects) }
  own.clear = function () { touch(this); return clear.call(this) }
  own.attach = function (object) { touch(this, [object]); return attach.call(this, object) }
}

// The count itself, for others who keep a list of what is in the scene.
export function treeChanges() {
  watchTree()
  return changes
}

// Objects in one resting part, at most. Frames between two looks at the same part, and still looks before it rests.
const partSize = 300, turns = 5, patience = 6

// When a part was last placed, as a count of frames. Other code can skip what stands in a part that has not been
// placed since it last looked (engine/occlusion-cull.ts).
export type Rest = { placedAt: number }
type Part = Rest & { root: T.Object3D, resting: boolean, still: number, sum: number, x: number, y: number, z: number, turn: number, shown: boolean }
// 'version' changes when the scene is split into parts anew.
export const resting = { frame: 0, version: 0 }
const known = new WeakMap<T.Object3D, Part>()
// The part an object stands in, if any.
export function restOf(object: T.Object3D): Rest | undefined {
  for (let o: T.Object3D | null = object; o; o = o.parent) {
    const part = known.get(o)
    if (part) return part
  }
}
type Stem = { node: T.Object3D, parent: number }

const plain = (o: T.Object3D) => o.updateMatrixWorld === T.Object3D.prototype.updateMatrixWorld

// One number that changes when anything in the part moves.
function sumUp(o: T.Object3D): number {
  const { position: p, quaternion: q, scale: s, children } = o
  let sum = 0
  if (o.matrixAutoUpdate) sum = p.x * 1.13 + p.y * 2.27 + p.z * 3.41 + (q as unknown as { _x: number })._x * 4.57 + (q as unknown as { _y: number })._y * 5.71 +
    (q as unknown as { _z: number })._z * 6.83 + (q as unknown as { _w: number })._w * 7.97 + s.x * 8.11 + s.y * 9.29 + s.z * 10.37
  else if (o.matrixWorldAutoUpdate) {
    const e = o.matrix.elements
    for (let i = 0; i < 16; i++) sum += e[i] * (i + 1.19)
    if (o.matrixWorldNeedsUpdate) return NaN
  }
  for (let i = 0; i < children.length; i++) sum = sum * 1.0000001 + sumUp(children[i]) * (1 + (i % 97) * .0137)
  return sum + children.length
}

export function restScene(scene: T.Scene, flatten = true) {
  watchTree()
  const notes: Notes = { touched: new Set(), all: true }
  notebooks.push(notes)
  let stems: Stem[] = [], parts: { part: Part, stem: number }[] = [], placedAt = -1, frame = 0
  function split() {
    placedAt = changes
    resting.version++
    stems = [{ node: scene, parent: -1 }]
    parts = []
    const woken = new Set<Part>()
    for (const one of notes.touched) for (let o: T.Object3D | null = one; o; o = o.parent) {
      const part = known.get(o)
      if (part) woken.add(part)
    }
    const all = notes.all
    notes.touched.clear()
    notes.all = false
    const size = (o: T.Object3D): number => { let n = 1; for (const child of o.children) n += size(child); return n }
    for (let s = 0; s < stems.length; s++) for (const child of stems[s].node.children) {
      if (plain(child) && size(child) > partSize) { stems.push({ node: child, parent: s }); continue }
      let part = known.get(child)
      if (!part) known.set(child, part = { root: child, resting: false, still: 0, sum: NaN, x: 0, y: 0, z: 0, turn: 0, shown: true, placedAt: 0 })
      // Something may have been put into it.
      if (all || woken.has(part)) { part.resting = false; part.still = 0 }
      parts.push({ part, stem: s })
    }
  }

  const place = scene.updateMatrixWorld, was = new T.Matrix4()
  scene.updateMatrixWorld = function (force) {
    if (force) { place.call(scene, force); return }
    if (placedAt !== changes) split()
    frame++
    resting.frame++
    const moved: boolean[] = []
    for (let s = 0; s < stems.length; s++) {
      const { node, parent } = stems[s]
      was.copy(node.matrixWorld)
      if (node.matrixAutoUpdate) node.updateMatrix()
      if (node.matrixWorldAutoUpdate) {
        if (parent < 0) node.matrixWorld.copy(node.matrix)
        else node.matrixWorld.multiplyMatrices(stems[parent].node.matrixWorld, node.matrix)
      }
      node.matrixWorldNeedsUpdate = false
      moved.push((parent >= 0 && moved[parent]) || !was.equals(node.matrixWorld))
    }
    for (let i = 0; i < parts.length; i++) {
      const { part, stem } = parts[i], { root } = part, p = root.position, turn = root.quaternion.y
      if (moved[stem] || p.x !== part.x || p.y !== part.y || p.z !== part.z || turn !== part.turn || root.visible !== part.shown) {
        part.x = p.x; part.y = p.y; part.z = p.z; part.turn = turn; part.shown = root.visible
        part.resting = false
        part.still = 0
      }
      if ((i + frame) % turns === 0) {
        const sum = sumUp(root)
        if (sum === part.sum) { if (++part.still >= patience) part.resting = true }
        else { part.sum = sum; part.still = 0; part.resting = false }
      }
      if (part.resting) continue
      root.updateMatrixWorld(moved[stem])
      part.placedAt = resting.frame
    }
  }

  // What Three.js would draw, without the groups around it. An object keeps its own children.
  // 'batch' is an object's number among those that engine/batch-visibility.ts judges, or -1.
  let drawn: T.Object3D[] = [], batch = new Int32Array(0), groupOf: number[] = [], groups: T.Object3D[] = [], over: number[] = [], listedAt = -1
  scene.userData.restInfo = () => ({
    parts: parts.length, resting: parts.filter(p => p.part.resting).length,
    stems: stems.length, drawn: drawn.length, groups: groups.length, changes,
  })
  // The flat list's shadow handling relies on the WebGL shadow pass.
  if (!flatten) return
  function list() {
    listedAt = changes
    drawn = []; groupOf = []; groups = [scene]; over = [-1]
    const visit = (o: T.Object3D, group: number) => {
      const kind = o as T.Object3D & Record<string, unknown>
      const whole = kind.isMesh || kind.isLine || kind.isPoints || kind.isSprite || kind.isLight || (kind.isLOD && (o as T.LOD).autoUpdate) || (kind.isGroup && o.renderOrder)
      if (whole) { drawn.push(o); groupOf.push(group); return }
      if (!o.children.length) return
      const at = groups.push(o) - 1
      over.push(group)
      for (const child of o.children) visit(child, at)
    }
    for (const child of scene.children) visit(child, 0)
    batch = Int32Array.from(drawn, o => numbers.get(o) ?? -1)
  }

  const leftOut = scene.userData.leftOut as { marks: Uint8Array, batches: T.Object3D[] } | undefined
  const marks = leftOut?.marks ?? new Uint8Array(0), numbers = new Map(leftOut?.batches.map((o, i) => [o, i]))
  // A test can set this to false: every view then walks the whole tree, to compare the two pictures.
  scene.userData.flatLists = true
  const before = scene.onBeforeRender, after = scene.onAfterRender
  let real: T.Object3D[] | null = null
  const open: boolean[] = []
  function putBack() {
    if (real) scene.children = real
    real = null
  }
  // A lamp sees things that the view does not, so its shadow is drawn from the whole tree. Three.js draws the
  // shadows of a view after it has listed what the view shows, so the tree can be lent for just that step.
  const lent = new WeakSet<T.WebGLShadowMap>()
  function shadowsFromTree(shadows: T.WebGLShadowMap) {
    if (lent.has(shadows)) return
    lent.add(shadows)
    const draw = shadows.render
    shadows.render = function (lamps, world, camera) {
      if (world !== scene || !real) return draw.call(this, lamps, world, camera)
      const flat = scene.children
      scene.children = real
      try { draw.call(this, lamps, world, camera) } finally { scene.children = flat }
    }
  }
  scene.onBeforeRender = function (...args) {
    putBack()
    before.apply(this, args)
    if (!scene.userData.flatLists) return
    if (args[0]?.shadowMap.enabled) shadowsFromTree(args[0].shadowMap)
    if (listedAt !== changes) list()
    for (let g = 0; g < groups.length; g++) open[g] = groups[g].visible && (g === 0 || open[over[g]])
    const now: T.Object3D[] = []
    for (let i = 0; i < drawn.length; i++) {
      if (!open[groupOf[i]] || (batch[i] >= 0 && marks[batch[i]])) continue
      if (drawn[i].visible) now.push(drawn[i])
    }
    real = scene.children
    scene.children = now
  }
  scene.onAfterRender = function (...args) {
    putBack()
    after.apply(this, args)
  }
}
