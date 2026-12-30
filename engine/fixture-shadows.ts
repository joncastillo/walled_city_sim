import * as T from 'three'

// Two fixed slots in the existing light pool. A shadow follows the lamp that
// made it, even when moving the camera changes the order of the bright lamps.
type Source = { light: T.PointLight, score: number }
const layer = 30
const strength = .68

// The six faces of a fixture share a centre and far plane. Walk the scene
// once, after the normal view has restored its layer masks. Three still
// tests each candidate against each face. A cube includes the far corners.
export function fixtureCandidates(scene: T.Scene, camera: T.PerspectiveCamera) {
  const list: T.Object3D[] = []
  const sphere = new T.Sphere(), centre = camera.position
  function visit(one: T.Object3D) {
    if (!one.visible) return
    if (one.layers.test(camera.layers)) {
      // Preserve hierarchy, clipping and draw order in special groups.
      if (!(one instanceof T.Mesh) || one.children.length || !one.frustumCulled) {
        list.push(one)
        return
      }
      const shape = one instanceof T.InstancedMesh ? one : one.geometry
      if (!shape.boundingSphere) shape.computeBoundingSphere()
      sphere.copy(shape.boundingSphere!).applyMatrix4(one.matrixWorld)
      const reach = camera.far + sphere.radius
      if (Math.abs(sphere.center.x - centre.x) <= reach && Math.abs(sphere.center.y - centre.y) <= reach &&
          Math.abs(sphere.center.z - centre.z) <= reach) list.push(one)
      return
    }
    for (const child of one.children) visit(child)
  }
  for (const child of scene.children) visit(child)
  return list
}
const updates = new WeakMap<T.Scene, (bounds: number[], added?: T.Object3D) => void>()

// Called for streamed geometry only. A camera turn never invalidates a map.
export function fixtureAreaChanged(scene: T.Scene, bounds: number[], added?: T.Object3D) {
  updates.get(scene)?.(bounds, added)
}

// Moving people and rats have their own live shadows. Only solid, stationary
// surfaces go into these cached depth maps. Leave the normal view layers alone.
function include(root: T.Object3D) {
  root.traverse(mesh => {
    if (!(mesh instanceof T.Mesh) || mesh.matrixAutoUpdate || mesh.matrixWorldAutoUpdate ||
        !mesh.castShadow || mesh instanceof T.SkinnedMesh || mesh.userData.live || !mesh.layers.mask) return
    const m = mesh.material
    if (Array.isArray(m) || !m.visible || !m.depthWrite || m.transparent || m.opacity < 1 ||
        m.alphaMap || m.alphaTest || m.userData.lamp || m.wireframe) return
    for (let p = mesh.parent; p; p = p.parent) if (p.userData.live) return
    mesh.layers.enable(layer)
  })
}

export function fixtureShadows(scene: T.Scene, pool: T.PointLight[], prepare: (lamp: T.PointLight) => void) {
  const slots = pool.slice(0, 2).map(lamp => {
    lamp.castShadow = true
    const shadow = lamp.shadow
    shadow.autoUpdate = false
    shadow.intensity = 0
    shadow.camera.layers.set(layer)
    shadow.camera.userData.fixtureView = true
    shadow.camera.near = .05
    shadow.mapSize.set(512, 512)
    shadow.bias = -.001
    shadow.normalBias = .008
    shadow.radius = 3
    prepare(lamp)
    return { shadow, source: undefined as T.PointLight | undefined, point: new T.Vector3(), dirty: false }
  })
  include(scene)
  const area = new T.Box3()
  updates.set(scene, (bounds, added) => {
    if (added) include(added)
    area.min.fromArray(bounds)
    area.max.fromArray(bounds, 3)
    for (const slot of slots) {
      if (slot.source && area.distanceToPoint(slot.point) <= slot.source.distance) slot.dirty = true
    }
  })

  const at = new T.Vector3()
  const candidates: Source[] = []
  const priority = (s: Source) => slots.some(slot => slot.source === s.light) ? s.score * 1.3 : s.score
  return (sources: Source[], eye: T.Vector3) => {
    // Only rearrange the lights already chosen to illuminate this frame.
    // Give the current pair a small lead to avoid a switch at each footstep.
    const n = Math.min(pool.length, sources.length)
    for (let i = 0; i < n; i++) {
      const s = sources[i], l = s.light
      if (s.score > 0 && l.userData.fixture && !l.userData.sky && !l.userData.fill &&
          l.distance > 0 && l.getWorldPosition(at).distanceTo(eye) <= l.distance + 3) candidates.push(s)
    }
    candidates.sort((a, b) => priority(b) - priority(a))
    candidates.length = Math.min(slots.length, candidates.length)
    // Assign returning lights first so two lamps trading places cost no draws.
    const wanted = slots.map((slot, i) => {
      if (i >= n) return
      const index = candidates.findIndex(s => s.light === slot.source)
      return index < 0 ? undefined : candidates.splice(index, 1)[0]
    })
    let refreshed = false
    for (let i = 0; i < slots.length; i++) {
      const slot = slots[i], shadow = slot.shadow, next = wanted[i] ?? candidates.shift()
      if (!next) {
        slot.source = undefined
        slot.dirty = shadow.needsUpdate = false
        shadow.intensity = 0
        continue
      }
      const j = sources.indexOf(next)
      sources[j] = sources[i]
      sources[i] = next
      const light = next.light
      light.getWorldPosition(at)
      if (light !== slot.source || !at.equals(slot.point) || light.distance !== shadow.camera.far) {
        slot.source = light
        slot.point.copy(at)
        slot.dirty = true
      }
      if (!slot.dirty) continue
      // A point light takes six views. Refresh at most one per turn and never
      // show the depth of a previous room while a replacement waits.
      if (refreshed) {
        shadow.intensity = 0
        shadow.needsUpdate = false
        continue
      }
      refreshed = true
      shadow.camera.far = light.distance
      shadow.camera.updateProjectionMatrix()
      shadow.intensity = strength
      shadow.needsUpdate = true
      slot.dirty = false
    }
    candidates.length = 0
  }
}
