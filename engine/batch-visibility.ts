import * as T from 'three'
import type { Occlusion } from './occlusion-cull'
import type { Slice } from './shared-shapes'
import { drawAhead } from './mirrors-ahead.ts'

// Leaves out, for each view that is drawn, the objects that cannot show in it. The picture does not change.
// Three.js only tests an object's ball against the edge of the picture. This file tests boxes, and knows more:
//
// 1. Rooms (registerRoom): from inside a closed room, only what shows through its openings.
// 2. Mirror panes (reflectThrough): a mirror only needs what shows through its pane.
// 3. Wet ground (reflectGround, readsGround): the street's reflection leaves out small and far things, and
//    what no wet ground in sight can show.
// 4. Wall panels (rememberWalls): a large solid box hides what stands wholly behind it.
// 5. The graphics card's answers (useOcclusion, occlusion-cull.ts): where that check is on, it stands in for
//    rule 4 and for the edge of the picture, for every object it was asked about.
// 6. Flat lists (still-scene.ts): what the card rules out is then only marked, not switched off.
//
// 'batchVisibility' sets all of this up once the scene is built. What it switches off for a view it switches
// on again after that view. The file goes in this order: wall panels, mirror panes and wet ground, rooms,
// what a scene holds, and last the step that runs before each view.
//
// Node tests load this file alone. An import of a value from another engine file must name it in full (.ts).

// The graphics card's own check of what is hidden. The app hands it in, so a tool can load this file alone.
let hiddenCheck: Occlusion | null = null
export function useOcclusion(check: Occlusion | null) { hiddenCheck = check }

// Keep the solid panels before batching removes their individual shapes.
// Each box stays separate, so gaps between panels remain open.
const walls = new WeakMap<T.Scene, Panel[]>()
export type Panel = { axis: 'x' | 'y' | 'z', bounds: T.Box3, area: number, score: number }

// earlier: the panels of stretches a phone merged before the rest was built (wallPanels).
export function rememberWalls(scene: T.Scene, shell: T.Group, earlier: Panel[] = []) {
  walls.set(scene, [...earlier, ...wallPanels(shell)])
}
export const wallsOf = (scene: T.Scene) => walls.get(scene) ?? []

// The solid box panels under a root that are large enough to hide what stands behind them.
export function wallPanels(shell: T.Object3D) {
  const panels: Panel[] = []
  const size = new T.Vector3()
  shell.updateMatrixWorld(true)
  shell.traverseVisible(o => {
    if (!(o instanceof T.Mesh) || !(o.geometry instanceof T.BoxGeometry) || o instanceof T.InstancedMesh) return
    const g = o.geometry, m = o.material
    if (Array.isArray(m) || !m.visible || m.transparent || m.alphaTest || m.alphaMap || !m.depthWrite ||
        m.side === T.BackSide || m.wireframe || m.displacementMap || g.index?.count !== 36 ||
        g.attributes.position.count !== 24 || g.drawRange.start !== 0 || g.drawRange.count < 36) return
    for (let p: T.Object3D | null = o; p; p = p.parent) if (p.userData.live) return
    const e = o.matrixWorld.elements
    if (e[1] || e[2] || e[4] || e[6] || e[8] || e[9]) return
    const {width:w,height:h,depth:d} = g.parameters
    if (Math.max(w*h,w*d,h*d) < 1.2) return
    // Reject deformed boxes and panels with cut or displaced corners.
    const p = g.attributes.position
    for (let i = 0; i < p.count; i++)
      if (Math.abs(Math.abs(p.getX(i))*2-w) > .0001 || Math.abs(Math.abs(p.getY(i))*2-h) > .0001 ||
          Math.abs(Math.abs(p.getZ(i))*2-d) > .0001) return
    if (o.children.length) return
    const bounds = new T.Box3().setFromObject(o)
    bounds.getSize(size)
    const axis = size.x <= size.y && size.x <= size.z ? 'x' : size.y <= size.z ? 'y' : 'z'
    const area = Math.max(size.x*size.y, size.x*size.z, size.z*size.x)
    if (size[axis] < .04 || area < 1.2) return
    panels.push({axis,bounds,area,score:0})
  })
  return panels
}

class OccludedVolume {
  planes = Array.from({length:5}, () => new T.Plane())
  corners = Array.from({length:4}, () => new T.Vector3())
  center = new T.Vector3()

  set({axis,bounds}: Panel, eye: T.Vector3) {
    const u = axis === 'x' ? 'y' : 'x', v = axis === 'z' ? 'y' : 'z'
    const side = eye[axis] < bounds.min[axis] ? 1 : -1
    const face = side > 0 ? bounds.min[axis] : bounds.max[axis]
    const front = this.planes[0]
    front.normal.set(0,0,0)[axis] = side
    front.constant = -side * face
    bounds.getCenter(this.center)[axis] = face
    for (let i=0;i<4;i++) {
      const p = this.corners[i]
      p[axis] = face
      p[u] = i === 0 || i === 3 ? bounds.min[u] + .01 : bounds.max[u] - .01
      p[v] = i < 2 ? bounds.min[v] + .01 : bounds.max[v] - .01
    }
    for (let i=0;i<4;i++) {
      const plane = this.planes[i+1].setFromCoplanarPoints(eye,this.corners[i],this.corners[(i+1)%4])
      if (plane.distanceToPoint(this.center) < 0) plane.negate()
    }
  }

  // Even the nearest corner of the target must be inside every plane.
  contains({min,max}: T.Box3) {
    for (const {normal:n,constant} of this.planes) {
      if (n.x*(n.x<0?max.x:min.x) + n.y*(n.y<0?max.y:min.y) + n.z*(n.z<0?max.z:min.z) + constant <= .005) return false
    }
    return true
  }
}

function wallVisibility(scene: T.Scene) {
  const panels = walls.get(scene) ?? []
  const active: Panel[] = [], volumes = Array.from({length:24}, () => new OccludedVolume())
  const eye = new T.Vector3()
  let count = 0
  return {
    update(camera: T.Camera, view: T.Frustum, mirror = false) {
      eye.setFromMatrixPosition(camera.matrixWorld)
      active.length = 0
      count = 0
      // A wall hides what stands behind it from the camera under a wet street too.
      if (!(camera instanceof T.PerspectiveCamera) || (camera.near > .05 && !mirror)) return
      for (const panel of panels) {
        const {axis,bounds} = panel
        if (eye[axis] >= bounds.min[axis] - .15 && eye[axis] <= bounds.max[axis] + .15) continue
        if (!view.intersectsBox(bounds)) continue
        panel.score = Math.min(25,panel.area) / (1 + bounds.distanceToPoint(eye)**2)
        active.push(panel)
      }
      active.sort((a,b) => b.score-a.score)
      count = Math.min(active.length,volumes.length)
      for (let i=0;i<count;i++) volumes[i].set(active[i],eye)
    },
    clear() { count = 0 },
    blocked(box: T.Box3) {
      for (let i=0;i<count;i++) if (volumes[i].contains(box)) return true
      return false
    },
  }
}


// A reflection only needs geometry visible through the physical pane.
// Do not use walls behind the pane to occlude the reflected view.
const panes = new WeakMap<T.Camera,T.Mesh>(), paneList: T.Mesh[] = []
export function reflectThrough(pane: T.Mesh & { camera: T.Camera }) {
  panes.set(pane.camera,pane)
  paneList.push(pane)
}

// A wet street mirrors the scene from below. Its picture is small and blurred, so it leaves out small
// things and anything far from the viewer. Without this the mirror draws more than the view itself.
// 'spread' is how far the water's shader reads from the mirrored point, as a share of the picture. With it,
// things whose reflection no wet ground can read are left out too.
type Ground = { mirror: T.Mesh, reach: number, smallest: number, spread: T.Vector2 | null }
const grounds = new WeakMap<T.Camera, Ground>(), groundList: Ground[] = []
export function reflectionCamera(camera: T.Camera) { return panes.has(camera) || grounds.has(camera) }
export function reflectGround(mirror: T.Mesh & { camera: T.Camera }, reach = 26, smallest = .45, spread: T.Vector2 | null = null) {
  const ground = { mirror, reach, smallest, spread }
  grounds.set(mirror.camera, ground)
  groundList.push(ground)
}
// Another flat mesh on the water that reads the ground reflection, and how far off it reads.
const readers: { mesh: T.Mesh, spread: T.Vector2 }[] = []
export function readsGround(mesh: T.Mesh, spread: T.Vector2) { readers.push({ mesh, spread }) }

function reflectionView() {
  const planes = Array.from({length:4}, () => new T.Plane())
  const corners = planes.map(() => new T.Vector3()), center = new T.Vector3()
  let active = false
  return {
    update(camera: T.Camera, eye: T.Vector3) {
      const pane = panes.get(camera)
      active = !!pane
      if (!pane) return
      if (!pane.geometry.boundingBox) pane.geometry.computeBoundingBox()
      const {min,max} = pane.geometry.boundingBox!
      center.setFromMatrixPosition(pane.matrixWorld)
      for (let i=0;i<4;i++) {
        corners[i].set(i === 0 || i === 3 ? min.x - .02 : max.x + .02,
          i < 2 ? min.y - .02 : max.y + .02,0).applyMatrix4(pane.matrixWorld)
      }
      for (let i=0;i<4;i++) {
        const plane = planes[i].setFromCoplanarPoints(eye,corners[i],corners[(i+1)%4])
        if (plane.distanceToPoint(center) < 0) plane.negate()
      }
    },
    outside(box: T.Box3) {
      if (!active) return false
      for (const plane of planes) if (plane.distanceToPoint(
        center.set(plane.normal.x < 0 ? box.min.x : box.max.x,
          plane.normal.y < 0 ? box.min.y : box.max.y,
          plane.normal.z < 0 ? box.min.z : box.max.z)) < 0) return true
      return false
    },
  }
}

// A room is an opaque world-space box except for the listed rectangular
// openings. Leave an inset near thresholds for the camera's near plane.
type Room = { bounds: T.Box3, openings: ReturnType<typeof openingView>[] }
const rooms = new WeakMap<T.Scene,Room[]>()

export function registerRoom(scene: T.Scene, bounds: T.Box3, openings: T.Box3[]) {
  const list = rooms.get(scene) ?? []
  const room = {bounds:bounds.clone(), openings:openings.map(rect => openingView(bounds,rect))}
  list.push(room)
  rooms.set(scene,list)
  return () => {
    const index = list.indexOf(room)
    if (index >= 0) list.splice(index,1)
  }
}

function openingView(bounds: T.Box3, rect: T.Box3) {
  const axes = ['x','y','z'] as const
  const [axis] = axes.filter(a => rect.min[a] === rect.max[a])
  const [u,v] = axes.filter(a => a !== axis)
  if (!axis || rect.isEmpty() || rect.min[u] === rect.max[u] || rect.min[v] === rect.max[v] ||
      !bounds.containsBox(rect) || (rect.min[axis] !== bounds.min[axis] && rect.min[axis] !== bounds.max[axis]))
    throw Error('Room opening must be a rectangle on one face')
  const center = rect.getCenter(new T.Vector3())
  const corners = Array.from({length:4}, (_,i) => {
    const p = center.clone()
    p[u] = i === 0 || i === 3 ? rect.min[u] - .02 : rect.max[u] + .02
    p[v] = i < 2 ? rect.min[v] - .02 : rect.max[v] + .02
    return p
  })
  const planes = corners.map(() => new T.Plane())
  const normal = new T.Vector3()
  normal[axis] = center[axis] === bounds.min[axis] ? -1 : 1
  const beyond = new T.Plane().setFromNormalAndCoplanarPoint(normal,center)
  const cone = new T.Frustum(...planes, beyond, beyond)
  const padded = rect.clone().expandByScalar(.02)
  let visible = false
  return {
    update(eye: T.Vector3, view: T.Frustum) {
      visible = view.intersectsBox(padded)
      if (!visible) return
      for (let i=0;i<4;i++) {
        const plane = planes[i].setFromCoplanarPoints(eye,corners[i],corners[(i+1)%4])
        if (plane.distanceToPoint(center) < 0) plane.negate()
      }
    },
    admits(box: T.Box3) { return visible && cone.intersectsBox(box) },
  }
}

function roomView(scene: T.Scene) {
  let active: Room | undefined
  const inset = new T.Box3()
  return {
    update(camera: T.Camera, eye: T.Vector3, view: T.Frustum) {
      active = undefined
      if (!(camera instanceof T.PerspectiveCamera) || panes.has(camera)) return false
      for (const room of rooms.get(scene) ?? []) {
        if (!inset.copy(room.bounds).expandByScalar(-Math.max(.08,camera.near*2)).containsPoint(eye)) continue
        active = room
        for (const opening of room.openings) opening.update(eye,view)
        return true
      }
      return false
    },
    outside(box: T.Box3) {
      if (!active || active.bounds.intersectsBox(box)) return false
      for (const opening of active.openings) if (opening.admits(box)) return false
      return true
    },
  }
}

// ---- What a scene holds ----

// The objects of a scene that this file judges, sorted once when batchVisibility is called.
// A slot is the place of an object's answer when the graphics card reports what cannot show. -1: never asked.
type Stock = {
  // Each says how much detail to show, given the place of the eye.
  detail: ((eye: T.Vector3) => void)[]
  levels: T.LOD[]
  // Lamps that cast shadows.
  casters: T.Light[]
  // People and animals whose ball holds all of their motion.
  actors: T.SkinnedMesh[]
  actorSlots: number[]
  // Every other mesh that can be judged by its box.
  batches: T.Mesh[]
  batchSlots: number[]
  // The box in the world of each batch that never moves.
  fixed: Map<T.Mesh, T.Box3>
  // Hanging cloth. A reflection has always shown it whole, however small or far, and still does.
  cloth: Set<T.Mesh>
  // Batches the card is never asked about because they are drawn over everything. Wall panels stay in use for them.
  unasked: number
}

// Drawn over everything, so no wall hides it.
const onTop = (o: T.Mesh) => [o.material].flat().some(m => !m || !m.depthTest)

// A part moved while the view is being drawn has left its place after the question was asked. Never ask about it.
function movedInDraw(o: T.Object3D) {
  for (let p: T.Object3D | null = o; p; p = p.parent) if (p.userData.movedInDraw) return true
  return false
}

// Walks the scene once. With a graphics card check, also lists there every object it may be asked about.
function takeStock(scene: T.Scene, cull: Occlusion | null): Stock {
  const stock: Stock = { detail: [], levels: [], casters: [], actors: [], actorSlots: [], batches: [], batchSlots: [],
    fixed: new Map(), cloth: new Set(), unasked: 0 }
  scene.traverse(o => {
    if (o.userData.updateDetail) stock.detail.push(o.userData.updateDetail)
    // The WebGPU fixture pass restores the hidden objects before it starts.
    // Other shadows need the main view to leave offscreen casters in place.
    if (o instanceof T.Light && o.castShadow && o.shadow && !o.shadow.camera.userData.fixtureView) stock.casters.push(o)
    // Select the level before culling, or Three will turn hidden meshes back on.
    if (o instanceof T.LOD && o.autoUpdate) {
      stock.levels.push(o)
      o.autoUpdate = false
    }
    // Only use explicit animation envelopes. A rest-pose box can lose a
    // moving hand or head at the edge of an opening.
    if (o instanceof T.SkinnedMesh && o.frustumCulled && !o.children.length && o.boundingSphere) {
      stock.actors.push(o)
      stock.actorSlots.push(cull && !onTop(o) && !movedInDraw(o) ? cull.add(o, () => o.boundingSphere) : NaN)
    }
    if (!(o instanceof T.Mesh) || o.children.length || o.morphTargetInfluences || !o.frustumCulled || o instanceof T.SkinnedMesh ||
        o.onBeforeRender !== T.Object3D.prototype.onBeforeRender) return
    const g = o.geometry
    // A shape that is rewritten while the game runs can only be judged when its box is known to hold all of
    // its motion. Hanging cloth says so (engine/cloth.ts). Such a mesh is never treated as still, or as cover.
    const rewritten = !!g.userData.live
    if (rewritten && !g.userData.boxHoldsMotion) return
    if (rewritten) stock.cloth.add(o)
    if (o instanceof T.InstancedMesh && !o.boundingBox) o.computeBoundingBox()
    if (!g.boundingBox) g.computeBoundingBox()
    if (!rewritten && !o.matrixWorldAutoUpdate && o.userData.partsOwner === o.uuid && !(o instanceof T.InstancedMesh))
      stock.fixed.set(o, g.boundingBox!.clone().applyMatrix4(o.matrixWorld).expandByScalar(.02))
    stock.batches.push(o)
    const asked = !!cull && !onTop(o) && !movedInDraw(o), still = stock.fixed.get(o)
    if (cull && onTop(o)) stock.unasked++
    const ownBox = () => o instanceof T.InstancedMesh ? o.boundingBox : o.geometry.boundingBox
    stock.batchSlots.push(asked ? cull.add(o, still ?? ownBox) : NaN)
    // A long mesh with a slice of a shared shape is also asked about piece by piece.
    const pieces = asked && still && (o as T.Mesh & { slice?: Slice }).slice?.pieces
    if (pieces) for (const [i, one] of pieces.boxes.entries()) { const slot = cull.add(o, one); if (!i) pieces.slot = slot }
    // A still, solid batch with large surfaces also serves as cover for what stands behind it.
    if (asked && still) cull.cover(o, scene, still)
  })
  return stock
}

// Wet ground is asked about too, in strips, and so is anything else that reads its reflection. The reflection
// then only needs what the strips in sight can show, and is not drawn at all when none is in sight.
// 'seen' is the part of the wet ground in sight, 'fresh' says that it belongs to the view being drawn, and
// 'shown' counts the strips in sight, for tests: -1 when the strips could not be used.
type Strip = { whole: T.Box3, parts: { slot: number, box: T.Box3 }[], seen: T.Box3, fresh: boolean, shown: number }
type Looker = { mesh: T.Mesh, spread: T.Vector2, slot: number }

function wetStrips(scene: T.Scene, cull: Occlusion | null) {
  const strips = new Map<Ground, Strip>(), lookers: Looker[] = []
  if (!cull) return { strips, lookers }
  for (const ground of groundList) {
    const mesh = ground.mirror
    if (!ground.spread || !within(scene, mesh)) continue
    mesh.updateWorldMatrix(true, false)
    if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox()
    const whole = mesh.geometry.boundingBox!.clone().applyMatrix4(mesh.matrixWorld), size = whole.getSize(new T.Vector3())
    // Strips of about a metre and a half along the longer side.
    const axis = size.x > size.z ? 'x' : 'z', count = Math.max(1, Math.ceil(size[axis] / 1.5)), parts = []
    for (let i = 0; i < count; i++) {
      const part = whole.clone().expandByScalar(.01)
      part.min[axis] = whole.min[axis] + size[axis] * i / count - .01
      part.max[axis] = whole.min[axis] + size[axis] * (i + 1) / count + .01
      parts.push({ slot: cull.add(mesh, part), box: part })
    }
    strips.set(ground, { whole, parts, seen: new T.Box3(), fresh: false, shown: -1 })
  }
  for (const other of readers) if (within(scene, other.mesh)) {
    if (!other.mesh.geometry.boundingBox) other.mesh.geometry.computeBoundingBox()
    lookers.push({ ...other, slot: cull.add(other.mesh, () => other.mesh.geometry.boundingBox) })
  }
  return { strips, lookers }
}

// A mirror draws the whole scene once more. It is asked about like anything else, so that one behind a wall does not.
type Glass = { mesh: T.Mesh, slot: number }
function mirrorPanes(scene: T.Scene, cull: Occlusion | null) {
  const glasses: Glass[] = []
  if (cull) for (const mesh of paneList) {
    if (!within(scene, mesh)) continue
    if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox()
    glasses.push({ mesh, slot: cull.add(mesh, () => mesh.geometry.boundingBox) })
  }
  return glasses
}
function within(scene: T.Scene, object: T.Object3D) {
  let top = object
  while (top.parent) top = top.parent
  return top === scene
}

// ---- Before each view ----

// The card's answers for one view: four numbers an object, the first of them 0 when the object is to be drawn.
type Answers = NonNullable<ReturnType<Occlusion['test']>>
type Report = (camera: T.Camera, mesh: T.Mesh, why: number) => void

// Call once the scene is built. 'player' is the camera of the player's own view.
// Long pipes and walls have bounding spheres extending far beyond the mesh.
// Test their boxes after Three updates transforms, before it queues draws.
export function batchVisibility(scene: T.Scene, player?: T.Camera) {
  const panels = wallVisibility(scene), reflection = reflectionView(), room = roomView(scene)
  const cull = hiddenCheck
  const { detail, levels, casters, actors, actorSlots, batches, batchSlots, fixed, cloth, unasked } = takeStock(scene, cull)
  for (const pane of paneList) drawAhead(pane)
  const { strips, lookers } = wetStrips(scene, cull), glasses = mirrorPanes(scene, cull)
  // Every reader must be known here, or the strips are not used.
  const known = lookers.length === readers.length ? readers.length : -1
  scene.userData.wallGround = () =>
    ({ readers: readers.length, lookers: lookers.length, strips: [...strips.values()].map(s => [s.parts.length, s.shown]) })
  if (cull) {
    scene.userData.wallInfo = cull.info
    scene.userData.wallCover = cull.sources
    // For tests: the box last tested for a mesh.
    scene.userData.wallBox = (mesh: T.Mesh) => {
      const i = batches.indexOf(mesh), j = actors.indexOf(mesh as T.SkinnedMesh)
      const slot = i >= 0 ? batchSlots[i] : j >= 0 ? actorSlots[j] : -1
      return slot < 0 ? null : cull.box(slot, new T.Box3())
    }
    // No more objects can be listed. From here on a slot is the place of an object's answer.
    cull.seal()
    for (const list of [actorSlots, batchSlots])
      for (let i = 0; i < list.length; i++) list[i] = Number.isNaN(list[i]) ? -1 : cull.slot(list[i])
    for (const strip of strips.values()) for (const part of strip.parts) part.slot = cull.slot(part.slot)
    for (const looker of lookers) looker.slot = cull.slot(looker.slot)
    for (const glass of glasses) glass.slot = cull.slot(glass.slot)
  }

  // The pieces of each long mesh that the card is asked about, in the order of 'batches'.
  const pieces = batches.map(mesh => { const own = (mesh as T.Mesh & { slice?: Slice }).slice?.pieces; return own && own.slot >= 0 ? own : null })
  function noPieceInSight(i: number, answers: Answers) {
    const own = pieces[i]
    if (!own) return 0
    for (let k = 0; k < own.ends.length; k++) if (!answers[(own.slot + k) * 4]) return 0
    return answers[own.slot * 4]
  }

  // Kept between views, so that a view makes no new objects.
  const eye = new T.Vector3(), viewer = new T.Vector3(), spot = new T.Vector3()
  const box = new T.Box3(), wet = new T.Box3(), reader = new T.Box3()
  const clip = new T.Matrix4(), view = new T.Frustum(), spread = new T.Vector2(), drawing = new T.Vector2()
  // 'passes' counts views. 'moves' counts the times Three has moved the scene's objects, and 'placed' is the
  // count at which the card's boxes were last placed.
  let passes = 0, moves = 0, placed = -1

  // What this view has switched off, to switch on again after it.
  const hidden: T.Mesh[] = []
  function hide(mesh: T.Mesh) {
    mesh.visible = false
    hidden.push(mesh)
  }
  // With flat lists (engine/still-scene.ts) an object that cannot show is only marked here and never touched.
  // Reaching for 30,000 objects to switch them off, and on again, took longer than drawing the rest.
  // still-scene.ts keeps hold of both lists, so they stay the same objects for the whole visit.
  const marks = new Uint8Array(batches.length)
  let marked = false
  scene.userData.leftOut = { marks, batches }
  function restore() {
    if (marked) marks.fill(0)
    marked = false
    for (const mesh of hidden) mesh.visible = true
    hidden.length = 0
  }

  // What the card needs to know about a wet street's reflection: where the water lies, and which part of the
  // wet ground can read it.
  function mirrorFacts(ground: Ground) {
    const level = ground.mirror.matrixWorld.elements[13]
    // The mirror camera sits as far below the water as the viewer stands above it.
    viewer.copy(eye).setY(2 * level - eye.y)
    let read = !!ground.spread
    const strip = strips.get(ground)
    if (ground.spread && strip?.fresh) {
      // The player's view has just said which of the wet ground is in sight.
      wet.copy(strip.seen)
      // The rule follows rays to the wet ground, so a reader high above the water switches it off.
      if (wet.max.y > level + .02) read = false
      spread.copy(ground.spread)
      for (const other of lookers) spread.max(other.spread)
    } else if (ground.spread) {
      if (!ground.mirror.geometry.boundingBox) ground.mirror.geometry.computeBoundingBox()
      wet.copy(ground.mirror.geometry.boundingBox!).applyMatrix4(ground.mirror.matrixWorld)
      spread.copy(ground.spread)
      for (const other of readers) {
        if (!other.mesh.geometry.boundingBox) other.mesh.geometry.computeBoundingBox()
        reader.copy(other.mesh.geometry.boundingBox!).applyMatrix4(other.mesh.matrixWorld)
        // The rule follows rays to the wet ground, so a reader high above the water switches it off.
        if (reader.max.y > level + .02) read = false
        wet.union(reader)
        spread.max(other.spread)
      }
    }
    return { level, viewer, reach: ground.reach, smallest: ground.smallest, wet: read ? wet : null, spread }
  }

  // Asks the graphics card which objects cannot show in this view. 'ground' is given for a wet street's reflection.
  function ask(renderer: T.WebGLRenderer, camera: T.PerspectiveCamera, ground?: Ground) {
    const target = renderer.getRenderTarget()
    const width = target ? target.width : renderer.getDrawingBufferSize(drawing).x, height = target ? target.height : drawing.y
    // Boxes are placed once for each time Three has moved the scene's objects.
    const moved = placed !== moves
    placed = moves
    return cull!.test(camera, width, height, ground ? mirrorFacts(ground) : undefined, moved)
  }

  // From the answers for the player's view: which strips of wet ground are in sight. The reflection, drawn next,
  // then only needs what those can show.
  function wetGroundInSight(answers: Answers) {
    for (const [wetGround, strip] of strips) {
      const mesh = wetGround.mirror
      strip.fresh = false
      strip.shown = -1
      // The water must still lie where its strips were measured.
      if (readers.length !== known || !mesh.visible) continue
      if (!wet.copy(mesh.geometry.boundingBox!).applyMatrix4(mesh.matrixWorld).equals(strip.whole)) continue
      strip.seen.makeEmpty()
      strip.shown = 0
      for (const part of strip.parts) if (!answers[part.slot * 4]) { strip.seen.union(part.box); strip.shown++ }
      for (const looker of lookers) if (!answers[looker.slot * 4]) strip.seen.union(cull!.box(looker.slot, reader))
      strip.fresh = true
      // No wet ground in sight: neither the water nor its reflection is drawn.
      if (strip.seen.isEmpty()) hide(mesh)
    }
  }

  // People in another room that no opening shows.
  function hideActorsOutsideRoom() {
    for (const mesh of actors) {
      if (!mesh.visible || !mesh.boundingSphere) continue
      mesh.boundingSphere.getBoundingBox(box).applyMatrix4(mesh.matrixWorld)
      if (room.outside(box)) hide(mesh)
    }
  }

  // A wet street's reflection shows people only near the viewer. 'viewer' is the eye, mirrored under the water.
  function hideActorsFarFromMirror(ground: Ground) {
    for (const mesh of actors) {
      if (!mesh.visible || !mesh.boundingSphere) continue
      if (viewer.distanceTo(spot.setFromMatrixPosition(mesh.matrixWorld)) < ground.reach * .6) continue
      hide(mesh)
    }
  }

  // People the card's answers rule out. Returns how many.
  function hideActorsByAnswer(answers: Answers, camera: T.Camera, report?: Report) {
    let count = 0
    for (let i = 0; i < actors.length; i++) {
      const slot = actorSlots[i], mesh = actors[i]
      if (slot < 0 || !mesh.visible || !answers[slot * 4]) continue
      hide(mesh)
      count++
      report?.(camera, mesh, answers[slot * 4])
    }
    return count
  }

  // A wet street's picture is small and blurred, so it leaves out small things and anything far from the viewer.
  // Hanging cloth is the exception.
  const lost = (mesh: T.Mesh, b: T.Box3, ground: Ground | undefined) => !!ground && !cloth.has(mesh) &&
    (Math.max(b.max.x - b.min.x, b.max.y - b.min.y, b.max.z - b.min.z) < ground.smallest || b.distanceToPoint(viewer) > ground.reach)

  // Every rule that needs no graphics card, for a box in the world: the edge of the picture, the room the eye is
  // in, the pane a mirror looks through, wall panels, and a wet street's own limits.
  const inSight = (mesh: T.Mesh, b: T.Box3, ground: Ground | undefined) => view.intersectsBox(b) && !room.outside(b) &&
    !reflection.outside(b) && !panels.blocked(b) && !lost(mesh, b, ground)

  // The same for a batch the card was not asked about.
  function shownWithoutCard(mesh: T.Mesh, ground: Ground | undefined) {
    const bounds = fixed.get(mesh)
    if (bounds) return inSight(mesh, bounds, ground)
    // Three's own test of the ball comes first, as it is quick.
    if (!view.intersectsObject(mesh)) return false
    const local = mesh instanceof T.InstancedMesh ? mesh.boundingBox : mesh.geometry.boundingBox
    if (!local) return true
    return inSight(mesh, box.copy(local).applyMatrix4(mesh.matrixWorld).expandByScalar(.02), ground)
  }

  // Decides for every batch whether this view draws it. Returns how many the card's answers ruled out.
  // 'inside' says that the eye is in a registered room, and 'mark' that flat lists are in use.
  function judgeBatches(camera: T.Camera, answers: Answers | null, inside: boolean, ground: Ground | undefined,
    mark: boolean, report?: Report) {
    let count = 0
    for (let i = 0; i < batches.length; i++) {
      const slot = batchSlots[i], asked = !!answers && slot >= 0
      const why = asked ? answers![slot * 4] || noPieceInSight(i, answers!) : 0
      if (mark && why) {
        marks[i] = 1
        marked = true
        count++
        continue
      }
      const mesh = batches[i]
      // A zero mask marks a mesh that a loading mode has unloaded.
      if (!mesh.visible || !mesh.layers.mask) continue
      if (why) {
        count++
        report?.(camera, mesh, why)
        hide(mesh)
      } else if (asked) {
        // The graphics card has already checked the edges of the picture and what stands in front. Only a room's
        // walls and a wet street's own limits are left, and they need the box the card tested.
        if (!inside && !ground) continue
        cull!.box(slot, box)
        if (room.outside(box) || lost(mesh, box, ground)) hide(mesh)
      } else if (!shownWithoutCard(mesh, ground)) hide(mesh)
    }
    return count
  }

  const before = scene.onBeforeRender, after = scene.onAfterRender
  // The renderer leaves out the pieces of a long mesh by the answers for the view it is drawing (tools/three-patch.ts).
  // A mirror is drawn in the middle of another view, whose answers count again after it.
  type Pieced = { pieceAnswers?: Answers | null }
  const answersBefore: (Answers | null)[] = []
  scene.onBeforeRender = function (...args) {
    const pieced = args[0] as unknown as Pieced | undefined
    answersBefore.push(pieced?.pieceAnswers ?? null)
    if (pieced) pieced.pieceAnswers = null
    restore()
    // The loading screen draws one frame with nothing left out, to send every mesh to the graphics card
    // before play (engine/send-all.ts).
    if (scene.userData.nothingHidden || args[2].userData.fixtureView) return before.apply(this, args)
    const renderer = args[0], camera = args[2], pass = ++passes
    const ground = grounds.get(camera)
    // The player's view and the wet street's reflection ask the graphics card. A test can switch that off.
    const walling = !!cull && !scene.userData.noWalls && camera instanceof T.PerspectiveCamera && (camera === player || !!ground)
    eye.setFromMatrixPosition(camera.matrixWorld)
    if (!player || player === camera) for (const update of detail) update(eye)
    for (const lod of levels) lod.update(camera)
    // An off-camera building can still cast a shadow into the view.
    const shadowed = () => !!renderer?.shadowMap.enabled && !panes.has(camera) &&
      casters.some(o => o.visible && o.layers.test(camera.layers) && (o.shadow!.autoUpdate || o.shadow!.needsUpdate))
    if (camera === player || !player) moves++

    // 1. The player's view asks the card before its reflection is drawn, so the answer does not wait for that drawing.
    let answers = walling && !ground && !shadowed() ? ask(renderer, camera as T.PerspectiveCamera) : null
    if (answers) wetGroundInSight(answers)

    // 2. The steps set up before this one. The wet street's reflection is drawn in here, as a view of its own.
    before.apply(this, args)
    for (const strip of strips.values()) strip.fresh = false
    if (passes !== pass) {
      // The reflection was drawn in between, and chose levels for its own camera.
      eye.setFromMatrixPosition(camera.matrixWorld)
      for (const lod of levels) lod.update(camera)
    }
    if (shadowed()) return

    // 3. Set each rule up for this view.
    // WebGPU clips at zero. Treating the near plane as -1 admits walls behind
    // the glass and lets them hide the whole room from the reflected eye.
    view.setFromProjectionMatrix(clip.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse), camera.coordinateSystem)
    if (walling && ground) answers = ask(renderer, camera as T.PerspectiveCamera, ground)
    const inside = room.update(camera,eye,view)
    if (inside) hideActorsOutsideRoom()
    reflection.update(camera,eye)
    // With answers, wall panels are only still needed for the few objects that were never asked.
    if (answers && !unasked) panels.clear()
    else panels.update(camera, view, !!ground)
    if (ground) {
      viewer.copy(eye).setY(2 * ground.mirror.matrixWorld.elements[13] - eye.y)
      hideActorsFarFromMirror(ground)
    }

    // 4. Judge every object.
    // A test can ask which objects were left out and why, to check that none of them would have shown.
    const report = scene.userData.onWalled as Report | undefined
    let walled = answers ? hideActorsByAnswer(answers, camera, report) : 0
    if (answers && !ground) for (const { mesh, slot } of glasses) if (mesh.visible && answers[slot * 4]) hide(mesh)
    const mark = !!scene.userData.flatLists && !report && !scene.userData.onHidden
    walled += judgeBatches(camera, answers, inside, ground, mark, report)
    if (camera === player) scene.userData.walled = walled
    if (pieced) pieced.pieceAnswers = answers
    // A test can ask for everything this view leaves out.
    ;(scene.userData.onHidden as ((camera: T.Camera, hidden: T.Mesh[]) => void) | undefined)?.(camera, hidden)
  }
  scene.onAfterRender = function (...args) {
    if (args[0]) (args[0] as unknown as Pieced).pieceAnswers = answersBefore.pop() ?? null
    restore()
    after.apply(this, args)
  }
}
