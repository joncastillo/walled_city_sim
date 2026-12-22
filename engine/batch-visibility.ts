import * as T from 'three'

// Keep the solid panels before batching removes their individual shapes.
// Each box stays separate, so gaps between panels remain open.
const walls = new WeakMap<T.Scene, Panel[]>()
type Panel = { axis: 'x' | 'y' | 'z', bounds: T.Box3, area: number, score: number }

export function rememberWalls(scene: T.Scene, shell: T.Group) {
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
  walls.set(scene,panels)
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
const grounds = new WeakMap<T.Camera, { mirror: T.Object3D, reach: number, smallest: number }>()
export function reflectGround(mirror: T.Mesh & { camera: T.Camera }, reach = 26, smallest = .45) {
  grounds.set(mirror.camera, { mirror, reach, smallest })
}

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
    if (o instanceof T.SkinnedMesh && o.frustumCulled && !o.children.length && o.boundingSphere)
      actors.push(o)
    if (!(o instanceof T.Mesh) || o.children.length || o.morphTargetInfluences || o.onBeforeRender !== T.Object3D.prototype.onBeforeRender ||
        !o.frustumCulled || o.geometry.userData.live || o instanceof T.SkinnedMesh) return
    const g = o.geometry
    if (o instanceof T.InstancedMesh && !o.boundingBox) o.computeBoundingBox()
    if (!g.boundingBox) g.computeBoundingBox()
    if (!o.matrixWorldAutoUpdate && o.userData.partsOwner === o.uuid && !(o instanceof T.InstancedMesh))
      fixed.set(o, g.boundingBox!.clone().applyMatrix4(o.matrixWorld).expandByScalar(.02))
    batches.push(o)
  })
  const box = new T.Box3(), clip = new T.Matrix4(), view = new T.Frustum(), viewer = new T.Vector3(), spot = new T.Vector3()
  const before = scene.onBeforeRender, after = scene.onAfterRender
  function restore() {
    for (const mesh of hidden) mesh.visible = true
    hidden.length = 0
  }
  scene.onBeforeRender = function (...args) {
    restore()
    before.apply(this, args)
    const camera = args[2]
    view.setFromProjectionMatrix(clip.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse))
    eye.setFromMatrixPosition(camera.matrixWorld)
    if (!player || player === camera) for (const update of detail) update(eye)
    for (const lod of levels) lod.update(camera)
    // An off-camera building can still cast a shadow into the view.
    if (args[0]?.shadowMap.enabled && !panes.has(camera) &&
        casters.some(o => o.visible && o.layers.test(camera.layers) && (o.shadow!.autoUpdate || o.shadow!.needsUpdate))) return
    if (room.update(camera,eye,view)) {
      for (const mesh of actors) {
        if (!mesh.visible || !mesh.boundingSphere) continue
        mesh.boundingSphere.getBoundingBox(box).applyMatrix4(mesh.matrixWorld)
        if (!room.outside(box)) continue
        mesh.visible = false
        hidden.push(mesh)
      }
    }
    reflection.update(camera,eye)
    // The mirror camera sits as far below the water as the viewer stands above it.
    const ground = grounds.get(camera)
    walls.update(camera, view, !!ground)
    if (ground) viewer.copy(eye).setY(2 * ground.mirror.matrixWorld.elements[13] - eye.y)
    const lost = (b: T.Box3) => !!ground && (Math.max(b.max.x - b.min.x, b.max.y - b.min.y, b.max.z - b.min.z) < ground.smallest ||
      b.distanceToPoint(viewer) > ground.reach)
    if (ground) for (const mesh of actors) {
      if (!mesh.visible || !mesh.boundingSphere) continue
      if (viewer.distanceTo(spot.setFromMatrixPosition(mesh.matrixWorld)) < ground.reach * .6) continue
      mesh.visible = false
      hidden.push(mesh)
    }
    for (const mesh of batches) {
      // A zero mask marks a mesh that a loading mode has unloaded.
      if (!mesh.visible || !mesh.layers.mask) continue
      const bounds = fixed.get(mesh)
      if (bounds) {
        if (view.intersectsBox(bounds) && !room.outside(bounds) && !reflection.outside(bounds) && !walls.blocked(bounds) && !lost(bounds)) continue
      } else if (view.intersectsObject(mesh)) {
        const local = mesh instanceof T.InstancedMesh ? mesh.boundingBox : mesh.geometry.boundingBox
        if (!local) continue
        box.copy(local).applyMatrix4(mesh.matrixWorld).expandByScalar(.02)
        if (view.intersectsBox(box) && !room.outside(box) && !reflection.outside(box) && !walls.blocked(box) && !lost(box)) continue
      }
      mesh.visible = false
      hidden.push(mesh)
    }
  }
  scene.onAfterRender = function (...args) {
    restore()
    after.apply(this, args)
  }
}
