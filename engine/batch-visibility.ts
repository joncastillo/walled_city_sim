import * as T from 'three'
import type { Occlusion } from './occlusion-cull'

// The graphics card's own check of what is hidden (occlusion-cull.ts). The app hands it in, so a tool can load this file alone.
let hiddenCheck: Occlusion | null = null
export function useOcclusion(check: Occlusion | null) { hiddenCheck = check }

// Keep the solid panels before batching removes their individual shapes.
// Each box stays separate, so gaps between panels remain open.
const walls = new WeakMap<T.Scene, Panel[]>()
type Panel = { axis: 'x' | 'y' | 'z', bounds: T.Box3, area: number, score: number }

// earlier: the panels of stretches a phone merged before the rest was built (wallPanels).
export function rememberWalls(scene: T.Scene, shell: T.Group, earlier: Panel[] = []) {
  walls.set(scene, [...earlier, ...wallPanels(shell)])
}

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
const panes = new WeakMap<T.Camera,T.Mesh>()
export function reflectThrough(pane: T.Mesh & { camera: T.Camera }) {
  panes.set(pane.camera,pane)
}

// A wet street mirrors the scene from below. Its picture is small and blurred, so it leaves out small
// things and anything far from the viewer. Without this the mirror draws more than the view itself.
// 'spread' is how far the water's shader reads from the mirrored point, as a share of the picture. With it,
// things whose reflection no wet ground can read are left out too.
type Ground = { mirror: T.Mesh, reach: number, smallest: number, spread: T.Vector2 | null }
const grounds = new WeakMap<T.Camera, Ground>(), groundList: Ground[] = []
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

// Long pipes and walls have bounding spheres extending far beyond the mesh.
// Test their boxes after Three updates transforms, before it queues draws.
export function batchVisibility(scene: T.Scene, player?: T.Camera) {
  const walls = wallVisibility(scene), reflection = reflectionView(), room = roomView(scene)
  const levels: T.LOD[] = []
  const detail: ((eye: T.Vector3) => void)[] = [], eye = new T.Vector3()
  const casters: T.Light[] = []
  const fixed = new Map<T.Mesh, T.Box3>()
  const actors: T.SkinnedMesh[] = []
  const batches: T.Mesh[] = [], hidden: T.Mesh[] = []
  // Hanging cloth. A reflection has always shown it whole, however small or far, and still does.
  const cloth = new Set<T.Mesh>()
  // Where each object's answer sits when the graphics card reports what cannot show. -1: never asked.
  const cull = hiddenCheck, actorSlots: number[] = [], batchSlots: number[] = []
  // Drawn over everything, so no wall hides it.
  const onTop = (o: T.Mesh) => [o.material].flat().some(m => !m || !m.depthTest)
  // A part moved while the view is being drawn has left its place after the question was asked. Never ask about it.
  const live = (o: T.Object3D) => { for (let p: T.Object3D | null = o; p; p = p.parent) if (p.userData.movedInDraw) return true; return false }
  let unasked = 0
  scene.traverse(o => {
    if (o.userData.updateDetail) detail.push(o.userData.updateDetail)
    if (o instanceof T.Light && o.castShadow && o.shadow) casters.push(o)
    // Select the level before culling, or Three will turn hidden meshes back on.
    if (o instanceof T.LOD && o.autoUpdate) {
      levels.push(o)
      o.autoUpdate = false
    }
    // Only use explicit animation envelopes. A rest-pose box can lose a
    // moving hand or head at the edge of an opening.
    if (o instanceof T.SkinnedMesh && o.frustumCulled && !o.children.length && o.boundingSphere) {
      actors.push(o)
      actorSlots.push(cull && !onTop(o) && !live(o) ? cull.add(o, () => o.boundingSphere) : NaN)
    }
    if (!(o instanceof T.Mesh) || o.children.length || o.morphTargetInfluences || o.onBeforeRender !== T.Object3D.prototype.onBeforeRender ||
        !o.frustumCulled || o instanceof T.SkinnedMesh) return
    const g = o.geometry
    // A shape that is rewritten while the game runs can only be judged when its box is known to hold all of
    // its motion. Hanging cloth says so (engine/cloth.ts). Such a mesh is never treated as still, or as cover.
    const rewritten = !!g.userData.live
    if (rewritten && !g.userData.boxHoldsMotion) return
    if (rewritten) cloth.add(o)
    if (o instanceof T.InstancedMesh && !o.boundingBox) o.computeBoundingBox()
    if (!g.boundingBox) g.computeBoundingBox()
    if (!rewritten && !o.matrixWorldAutoUpdate && o.userData.partsOwner === o.uuid && !(o instanceof T.InstancedMesh))
      fixed.set(o, g.boundingBox!.clone().applyMatrix4(o.matrixWorld).expandByScalar(.02))
    batches.push(o)
    const asked = !!cull && !onTop(o) && !live(o), still = fixed.get(o)
    // Wall panels stay in use for what is drawn over everything, as before.
    if (cull && onTop(o)) unasked++
    batchSlots.push(asked ? cull.add(o, still ?? (() => o instanceof T.InstancedMesh ? o.boundingBox : o.geometry.boundingBox)) : NaN)
    // A still, solid batch with large surfaces also serves as cover for what stands behind it.
    if (asked && still) cull.cover(o, scene, still)
  })
  // Wet ground is asked about too, in strips, and so is anything else that reads its reflection. The reflection
  // then only needs what the strips in sight can show, and is not drawn at all when none is in sight.
  const within = (o: T.Object3D) => { let top = o; while (top.parent) top = top.parent; return top === scene }
  const strips = new Map<Ground, { whole: T.Box3, parts: { slot: number, box: T.Box3 }[], seen: T.Box3, fresh: boolean, shown: number }>()
  const lookers: { mesh: T.Mesh, spread: T.Vector2, slot: number }[] = []
  if (cull) {
    for (const ground of groundList) {
      const mesh = ground.mirror
      if (!ground.spread || !within(mesh)) continue
      mesh.updateWorldMatrix(true, false)
      if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox()
      const whole = mesh.geometry.boundingBox!.clone().applyMatrix4(mesh.matrixWorld), size = whole.getSize(new T.Vector3())
      const axis = size.x > size.z ? 'x' : 'z', count = Math.max(1, Math.ceil(size[axis] / 1.5)), parts = []
      for (let i = 0; i < count; i++) {
        const part = whole.clone().expandByScalar(.01)
        part.min[axis] = whole.min[axis] + size[axis] * i / count - .01
        part.max[axis] = whole.min[axis] + size[axis] * (i + 1) / count + .01
        parts.push({ slot: cull.add(mesh, part), box: part })
      }
      strips.set(ground, { whole, parts, seen: new T.Box3(), fresh: false, shown: -1 })
    }
    for (const other of readers) if (within(other.mesh)) {
      if (!other.mesh.geometry.boundingBox) other.mesh.geometry.computeBoundingBox()
      lookers.push({ ...other, slot: cull.add(other.mesh, () => other.mesh.geometry.boundingBox) })
    }
  }
  // Every reader must be known here, or the strips are not used.
  const known = lookers.length === readers.length ? readers.length : -1
  scene.userData.wallGround = () => ({ readers: readers.length, lookers: lookers.length, strips: [...strips.values()].map(s => [s.parts.length, s.shown]) })
  if (cull) {
    scene.userData.wallInfo = cull.info
    scene.userData.wallCover = cull.sources
    // For tests: the box last tested for a mesh.
    scene.userData.wallBox = (mesh: T.Mesh) => {
      const i = batches.indexOf(mesh), j = actors.indexOf(mesh as T.SkinnedMesh), slot = i >= 0 ? batchSlots[i] : j >= 0 ? actorSlots[j] : -1
      return slot < 0 ? null : cull.box(slot, new T.Box3())
    }
    cull.seal()
    for (const list of [actorSlots, batchSlots]) for (let i = 0; i < list.length; i++) list[i] = Number.isNaN(list[i]) ? -1 : cull.slot(list[i])
    for (const strip of strips.values()) for (const part of strip.parts) part.slot = cull.slot(part.slot)
    for (const looker of lookers) looker.slot = cull.slot(looker.slot)
  }
  const box = new T.Box3(), clip = new T.Matrix4(), view = new T.Frustum(), viewer = new T.Vector3(), spot = new T.Vector3()
  const wet = new T.Box3(), reader = new T.Box3(), spread = new T.Vector2(), drawing = new T.Vector2()
  const before = scene.onBeforeRender, after = scene.onAfterRender
  let passes = 0, placed = -1
  // With flat lists (engine/still-scene.ts) an object that cannot show is only marked here and never touched.
  // Reaching for 30,000 objects to switch them off, and on again, took longer than drawing the rest.
  const marks = new Uint8Array(batches.length)
  let marked = false
  scene.userData.leftOut = { marks, batches }
  function restore() {
    if (marked) marks.fill(0)
    marked = false
    for (const mesh of hidden) mesh.visible = true
    hidden.length = 0
  }
  // Asks the graphics card which objects cannot show in this view.
  function ask(renderer: T.WebGLRenderer, camera: T.PerspectiveCamera, ground?: Ground) {
    const target = renderer.getRenderTarget()
    const width = target ? target.width : renderer.getDrawingBufferSize(drawing).x, height = target ? target.height : drawing.y
    // Boxes are placed once for each time Three has moved the scene's objects.
    const moved = placed !== moves
    placed = moves
    if (!ground) return cull!.test(camera, width, height, undefined, moved)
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
    return cull!.test(camera, width, height, { level, viewer, reach: ground.reach, smallest: ground.smallest, wet: read ? wet : null, spread }, moved)
  }
  let moves = 0
  scene.onBeforeRender = function (...args) {
    restore()
    // The loading screen draws one frame with nothing left out, to send every mesh to the graphics card
    // before play (engine/send-all.ts).
    if (scene.userData.nothingHidden) return before.apply(this, args)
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
    // The player's view asks before its reflection is drawn, so the answer does not wait for that drawing.
    if (camera === player || !player) moves++
    let answers = walling && !ground && !shadowed() ? ask(renderer, camera as T.PerspectiveCamera) : null
    if (answers) for (const [wetGround, strip] of strips) {
      const mesh = wetGround.mirror
      strip.fresh = false
      strip.shown = -1
      // The water must still lie where its strips were measured.
      if (readers.length !== known || !mesh.visible || !wet.copy(mesh.geometry.boundingBox!).applyMatrix4(mesh.matrixWorld).equals(strip.whole)) continue
      strip.seen.makeEmpty()
      strip.shown = 0
      for (const part of strip.parts) if (!answers[part.slot * 4]) { strip.seen.union(part.box); strip.shown++ }
      for (const looker of lookers) if (!answers[looker.slot * 4]) strip.seen.union(cull!.box(looker.slot, reader))
      strip.fresh = true
      if (!strip.seen.isEmpty()) continue
      // No wet ground in sight: neither the water nor its reflection is drawn.
      mesh.visible = false
      hidden.push(mesh)
    }
    before.apply(this, args)
    for (const strip of strips.values()) strip.fresh = false
    if (passes !== pass) {
      // The reflection was drawn in between, and chose levels for its own camera.
      eye.setFromMatrixPosition(camera.matrixWorld)
      for (const lod of levels) lod.update(camera)
    }
    if (shadowed()) return
    view.setFromProjectionMatrix(clip.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse))
    if (walling && ground) answers = ask(renderer, camera as T.PerspectiveCamera, ground)
    const inside = room.update(camera,eye,view)
    if (inside) {
      for (const mesh of actors) {
        if (!mesh.visible || !mesh.boundingSphere) continue
        mesh.boundingSphere.getBoundingBox(box).applyMatrix4(mesh.matrixWorld)
        if (!room.outside(box)) continue
        mesh.visible = false
        hidden.push(mesh)
      }
    }
    reflection.update(camera,eye)
    // With answers, wall panels are only still needed for the few objects that were never asked.
    if (answers && !unasked) walls.clear()
    else walls.update(camera, view, !!ground)
    if (ground) viewer.copy(eye).setY(2 * ground.mirror.matrixWorld.elements[13] - eye.y)
    const lost = (b: T.Box3) => !!ground && (Math.max(b.max.x - b.min.x, b.max.y - b.min.y, b.max.z - b.min.z) < ground.smallest ||
      b.distanceToPoint(viewer) > ground.reach)
    if (ground) for (const mesh of actors) {
      if (!mesh.visible || !mesh.boundingSphere) continue
      if (viewer.distanceTo(spot.setFromMatrixPosition(mesh.matrixWorld)) < ground.reach * .6) continue
      mesh.visible = false
      hidden.push(mesh)
    }
    // A test can ask which objects were left out and why, to check that none of them would have shown.
    const report = scene.userData.onWalled as ((camera: T.Camera, mesh: T.Mesh, why: number) => void) | undefined
    let walled = 0
    if (answers) for (let i = 0; i < actors.length; i++) {
      const slot = actorSlots[i], mesh = actors[i]
      if (slot < 0 || !mesh.visible || !answers[slot * 4]) continue
      mesh.visible = false
      hidden.push(mesh)
      walled++
      report?.(camera, mesh, answers[slot * 4])
    }
    const mark = !!scene.userData.flatLists && !renderer?.shadowMap.enabled && !report && !scene.userData.onHidden
    for (let i = 0; i < batches.length; i++) {
      if (mark && answers && batchSlots[i] >= 0 && answers[batchSlots[i] * 4]) {
        marks[i] = 1
        marked = true
        walled++
        continue
      }
      const mesh = batches[i]
      // A zero mask marks a mesh that a loading mode has unloaded.
      if (!mesh.visible || !mesh.layers.mask) continue
      const slot = batchSlots[i]
      if (answers && slot >= 0) {
        // The graphics card has already checked the edges of the picture and what stands in front.
        const why = answers[slot * 4]
        if (why) {
          walled++
          report?.(camera, mesh, why)
        } else if (!inside && !ground) continue
        else {
          cull!.box(slot, box)
          if (!room.outside(box) && !(lost(box) && !cloth.has(mesh))) continue
        }
        mesh.visible = false
        hidden.push(mesh)
        continue
      }
      const bounds = fixed.get(mesh)
      let shown = false
      if (bounds) shown = view.intersectsBox(bounds) && !room.outside(bounds) && !reflection.outside(bounds) && !walls.blocked(bounds) && !lost(bounds)
      else if (view.intersectsObject(mesh)) {
        const local = mesh instanceof T.InstancedMesh ? mesh.boundingBox : mesh.geometry.boundingBox
        if (!local) continue
        box.copy(local).applyMatrix4(mesh.matrixWorld).expandByScalar(.02)
        shown = view.intersectsBox(box) && !room.outside(box) && !reflection.outside(box) && !walls.blocked(box) &&
          !(lost(box) && !cloth.has(mesh))
      }
      if (shown) continue
      mesh.visible = false
      hidden.push(mesh)
    }
    if (camera === player) scene.userData.walled = walled
    // A test can ask for everything this view leaves out.
    ;(scene.userData.onHidden as ((camera: T.Camera, hidden: T.Mesh[]) => void) | undefined)?.(camera, hidden)
  }
  scene.onAfterRender = function (...args) {
    restore()
    after.apply(this, args)
  }
}
