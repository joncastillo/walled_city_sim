import * as T from 'three'
import { pickIndex } from './pick-index'
import { docParts, subjectAt, subjectOf, type Subject } from './tag'

// Aim at individual parts, then use the actual surface in front of the camera.
// Both the camera and the walker must have a clear view in third person.
export function nearbyObjects(scene: T.Scene, camera: T.Camera, walker: T.Object3D,
  eligible: (subject: Subject) => boolean, reach = 2.3, lettered?: (subject: Subject) => boolean, sight = 8) {
  const feet = new T.Vector3()
  let meshes: T.Mesh[] = [], listed = -Infinity, cast = pickIndex([])
  const anchors: { mesh: T.Mesh, local: T.Vector3, key: string }[] = []
  function refresh() {
    if (performance.now() - listed < 4000) return
    listed = performance.now()
    const current: T.Mesh[] = []
    // A hit on the walker never counts, here or in the callers, so her meshes are not worth a ray.
    const gather = (o: T.Object3D) => {
      if (o === walker) return
      if (o instanceof T.Mesh) current.push(o)
      for (const child of o.children) gather(child)
    }
    gather(scene)
    if (current.length === meshes.length && current.every((o,i) => o === meshes[i])) return
    meshes = current
    cast = pickIndex(meshes)
    anchors.length = 0
    for (const mesh of meshes) {
      const parts = docParts(mesh)
      if (parts) {
        for (const [, id, local, references] of parts) if (eligible({id, references}))
          anchors.push({ mesh, local, key: id ?? references?.join() ?? mesh.uuid })
      } else {
        const subject = subjectOf(mesh)
        if (!eligible(subject)) continue
        const g = mesh.geometry
        if (!g.boundingSphere) g.computeBoundingSphere()
        anchors.push({ mesh, local: g.boundingSphere!.center, key: subject.id ?? subject.references?.join() ?? mesh.uuid })
      }
    }
  }
  function shown(node: T.Object3D | null) {
    for (; node; node = node.parent) {
      if (!node.visible || node === walker) return false
      if (node === scene) return true
    }
    return false
  }
  function intersections(ray: T.Raycaster) {
    refresh()
    return cast(ray)
  }
  function first(ray: T.Raycaster) {
    ray.layers.mask = camera.layers.mask
    return intersections(ray).find(hit => {
      if (!shown(hit.object)) return false
      const m = (hit.object as T.Mesh).material
      const material = Array.isArray(m) ? m[hit.face?.materialIndex ?? 0] : m
      if (!material?.visible || (material.transparent && !material.opacity)) return false
      if (material.transparent && !material.depthWrite) {
        const s = subjectAt(hit.object, hit.faceIndex ?? undefined)
        return !!s.id || eligible(s)
      }
      return true
    })
  }
  const eye = new T.Vector3(), probe = new T.Raycaster(), fromEye = new T.Raycaster()
  const spot = new T.Vector3(), screen = new T.Vector3()
  function seen(ray: T.Raycaster) {
    const hit = first(ray)
    if (!hit) return
    const subject = subjectAt(hit.object, hit.faceIndex ?? undefined)
    // A sign is read from across the street or from under it; anything else has to be within reach.
    if (hit.point.distanceToSquared(eye) > (lettered?.(subject) ? sight : reach) ** 2) return
    if (eye.distanceToSquared(ray.ray.origin) > .04) {
      fromEye.ray.origin.copy(eye)
      fromEye.far = fromEye.ray.direction.subVectors(hit.point, eye).length() - .02
      fromEye.ray.direction.normalize()
      const obstacle = first(fromEye)
      if (obstacle && (obstacle.object !== hit.object || docParts(hit.object))) return
    }
    return { ...subject, distance: hit.point.distanceToSquared(eye) }
  }
  function prepare() {
    walker.getWorldPosition(eye)
    eye.y += 1.2
    refresh()
  }
  let found: ReturnType<typeof look> = [], looked = -Infinity
  // Sight lines test every triangle of a person in the way, so look ten times a second, not every frame.
  function around() {
    if (performance.now() - looked < 100) return found
    looked = performance.now()
    return found = look()
  }
  function look() {
    prepare()
    const candidates = new Map<string, {point: T.Vector3, distance: number}>()
    for (const {mesh, local, key} of anchors) {
      spot.copy(local).applyMatrix4(mesh.matrixWorld)
      const distance = spot.distanceToSquared(eye)
      if (distance > (reach + .5) ** 2 || distance >= (candidates.get(key)?.distance ?? Infinity)) continue
      screen.copy(spot).project(camera)
      if (Math.abs(screen.x) > 1 || Math.abs(screen.y) > 1 || Math.abs(screen.z) > 1 || !shown(mesh)) continue
      candidates.set(key, {point: spot.clone(), distance})
    }
    const visible = []
    // Bound the number of sight lines even in a densely furnished shop.
    for (const {point} of [...candidates.values()].sort((a,b) => a.distance - b.distance).slice(0, 6)) {
      probe.ray.origin.setFromMatrixPosition(camera.matrixWorld)
      probe.ray.direction.subVectors(point, probe.ray.origin).normalize()
      probe.far = probe.ray.origin.distanceTo(eye) + reach
      const subject = seen(probe)
      if (subject && eligible(subject)) visible.push(subject)
    }
    return visible.sort((a,b) => a.distance - b.distance)
  }
  // Call every frame with a few milliseconds to spare. Large meshes near the walker get their triangle index
  // ahead of time, so the first sight line to reach one does not pause the game to build it.
  function prepareAhead(forMs: number) {
    cast.buildAhead(feet.setFromMatrixPosition(walker.matrixWorld), forMs)
  }
  return { around, intersections, prepareAhead, pick(ray: T.Raycaster) { prepare(); return seen(ray) } }
}
