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
    update(camera: T.Camera, view: T.Frustum) {
      eye.setFromMatrixPosition(camera.matrixWorld)
      active.length = 0
      count = 0
      if (!(camera instanceof T.PerspectiveCamera) || camera.near > .05) return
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


// Long pipes and walls have bounding spheres extending far beyond the mesh.
// Test their boxes after Three updates transforms, before it queues draws.
export function batchVisibility(scene: T.Scene, region?: (eye: T.Vector3, view: T.Frustum) =>
  { blocked(box: T.Box3): boolean } | undefined) {
  const walls = wallVisibility(scene)
  const shadows: T.LightShadow[] = []
  const eye = new T.Vector3()
  const levels: T.LOD[] = []
  const batches: T.Mesh[] = [], hidden: T.Mesh[] = []
  scene.traverse(o => {
    if (o instanceof T.Light && o.castShadow && o.shadow) shadows.push(o.shadow)
    // Select the level before culling, or Three will turn hidden meshes back on.
    if (o instanceof T.LOD && o.autoUpdate) {
      levels.push(o)
      o.autoUpdate = false
    }
    if (!(o instanceof T.Mesh) || o.children.length || o.morphTargetInfluences || o.onBeforeRender !== T.Object3D.prototype.onBeforeRender ||
        !o.frustumCulled || o.geometry.userData.live || o instanceof T.SkinnedMesh) return
    const g = o.geometry
    if (o instanceof T.InstancedMesh && !o.boundingBox) o.computeBoundingBox()
    if (!g.boundingBox) g.computeBoundingBox()
    batches.push(o)
  })
  const box = new T.Box3(), clip = new T.Matrix4(), view = new T.Frustum()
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
    for (const lod of levels) lod.update(camera)
    // Cached shop shadows must see off-camera casters on their first draw.
    if (args[0].shadowMap.enabled && shadows.some(s => s.autoUpdate || s.needsUpdate)) return
    const area = region?.(eye.setFromMatrixPosition(camera.matrixWorld), view)
    walls.update(camera, view)
    for (const mesh of batches) {
      if (!mesh.visible) continue
      if (view.intersectsObject(mesh)) {
        const local = mesh instanceof T.InstancedMesh ? mesh.boundingBox : mesh.geometry.boundingBox
        if (!local) continue
        box.copy(local).applyMatrix4(mesh.matrixWorld).expandByScalar(.02)
        if (view.intersectsBox(box) && !area?.blocked(box) && !walls.blocked(box)) continue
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
