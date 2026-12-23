import * as T from 'three'

// Broad phase for the regular inspection ray. Only index baked world-space
// leaves. Moving items still use Three's current transforms and raycast.
export function pickIndex(meshes: T.Mesh[]) {
  const fixed: {mesh:T.Mesh, bounds:T.Box3}[] = [], moving: T.Mesh[] = []
  for (const mesh of meshes) {
    if (mesh.matrixWorldAutoUpdate || mesh.userData.partsOwner !== mesh.uuid ||
        mesh.geometry.userData.live || mesh instanceof T.InstancedMesh || mesh instanceof T.SkinnedMesh) {
      moving.push(mesh)
      continue
    }
    if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox()
    fixed.push({mesh,bounds:mesh.geometry.boundingBox!.clone().applyMatrix4(mesh.matrixWorld).expandByScalar(.002)})
  }
  const hits: T.Mesh[] = [], near: T.Mesh[] = []
  const ball = new T.Sphere(), box = new T.Box3(), at = new T.Vector3()
  // Three tests every triangle of a person whose rough ball the ray crosses, and places each corner by
  // its bones first. Leave out people past the end of the ray or outside its path.
  function reached(mesh: T.Mesh, caster: T.Raycaster) {
    if (!(mesh instanceof T.SkinnedMesh)) return true
    if (!mesh.boundingSphere) mesh.computeBoundingSphere()
    if (!mesh.boundingBox) mesh.computeBoundingBox()
    ball.copy(mesh.boundingSphere!).applyMatrix4(mesh.matrixWorld)
    if (ball.center.distanceTo(caster.ray.origin) - ball.radius > caster.far) return false
    return !!caster.ray.intersectBox(box.copy(mesh.boundingBox!).applyMatrix4(mesh.matrixWorld), at) &&
      (box.containsPoint(caster.ray.origin) || at.distanceTo(caster.ray.origin) <= caster.far)
  }
  type Visit = (ray:T.Ray) => void
  function split(items: typeof fixed): Visit {
    const box = new T.Box3()
    for (const item of items) box.union(item.bounds)
    if (items.length <= 12) return ray => {
      if (ray.intersectsBox(box)) for (const item of items)
        if (ray.intersectsBox(item.bounds)) hits.push(item.mesh)
    }
    const s = box.getSize(new T.Vector3())
    const axis = s.x > s.y && s.x > s.z ? 'x' : s.y > s.z ? 'y' : 'z'
    items.sort(({bounds:a},{bounds:b}) => (a.min[axis]+a.max[axis]) - (b.min[axis]+b.max[axis]))
    const mid = items.length >> 1
    const left = split(items.slice(0,mid)), right = split(items.slice(mid))
    return ray => {
      if (ray.intersectsBox(box)) { left(ray); right(ray) }
    }
  }
  const visit = split(fixed)
  return (caster: T.Raycaster) => {
    hits.length = 0
    visit(caster.ray)
    near.length = 0
    for (const mesh of moving) if (reached(mesh, caster)) near.push(mesh)
    const results = caster.intersectObjects(near,false)
    return hits.length ? caster.intersectObjects(hits,false,results) : results
  }
}
