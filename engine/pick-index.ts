import * as T from 'three'

// Broad phase for the regular inspection ray. Only index baked world-space
// leaves. Moving items still use Three's current transforms and raycast.
// Every hit is found by Three's own triangle test, so the answers are Three's; this only skips work that
// cannot produce a hit.

// A fixed mesh with many triangles gets an index of its triangles' boxes the first time a ray reaches it.
// Three would test every triangle of the mesh for every ray that crosses its box.
const large = 1500, leaf = 24
type Tree = { geometry: T.BufferGeometry, version: number, indexed: number, at: Float64Array, box: number[], a: number[], b: number[], order: Uint32Array }
const trees = new WeakMap<T.Mesh, Tree | null>()
const corner = new T.Vector3()
// Changes when the mesh's corners or their order are written again.
function stamp(g: T.BufferGeometry) {
  const p = g.attributes.position as (T.BufferAttribute & { data?: { version: number } }) | undefined
  return (p ? p.data?.version ?? p.version ?? 0 : 0) + (g.index?.version ?? 0)
}

function grow(mesh: T.Mesh): Tree | null {
  const g = mesh.geometry, position = g.attributes.position as T.BufferAttribute | undefined, index = g.index
  const units = index ? index.count : position?.count ?? 0, count = Math.floor(units / 3)
  // Leave odd geometry to Three: shapes that morph, and groups or ranges that do not start on a triangle.
  if (!position || count < large || g.morphAttributes.position || g.drawRange.start % 3 || g.groups.some(group => group.start % 3)) return null
  const lo = new Float64Array(count * 3), hi = new Float64Array(count * 3), e = mesh.matrixWorld
  for (let t = 0; t < count; t++) {
    let x0 = Infinity, y0 = Infinity, z0 = Infinity, x1 = -Infinity, y1 = -Infinity, z1 = -Infinity
    for (let k = 0; k < 3; k++) {
      const v = index ? index.getX(t * 3 + k) : t * 3 + k
      corner.fromBufferAttribute(position, v).applyMatrix4(e)
      if (corner.x < x0) x0 = corner.x
      if (corner.y < y0) y0 = corner.y
      if (corner.z < z0) z0 = corner.z
      if (corner.x > x1) x1 = corner.x
      if (corner.y > y1) y1 = corner.y
      if (corner.z > z1) z1 = corner.z
    }
    // A little slack, since Three tests the triangle in the mesh's own space.
    lo[t * 3] = x0 - 1e-4; lo[t * 3 + 1] = y0 - 1e-4; lo[t * 3 + 2] = z0 - 1e-4
    hi[t * 3] = x1 + 1e-4; hi[t * 3 + 1] = y1 + 1e-4; hi[t * 3 + 2] = z1 + 1e-4
  }
  const order = new Uint32Array(count), box: number[] = [], a: number[] = [], b: number[] = []
  for (let t = 0; t < count; t++) order[t] = t
  // Each node: its box, then either two children (b >= 0) or a run of 'order' (b = -count).
  const todo: [number, number, number][] = [[0, count, 0]]
  box.length = 6; a.push(0); b.push(0)
  while (todo.length) {
    const [from, to, node] = todo.pop()!
    let x0 = Infinity, y0 = Infinity, z0 = Infinity, x1 = -Infinity, y1 = -Infinity, z1 = -Infinity
    let cx0 = Infinity, cy0 = Infinity, cz0 = Infinity, cx1 = -Infinity, cy1 = -Infinity, cz1 = -Infinity
    for (let i = from; i < to; i++) {
      const t = order[i] * 3
      if (lo[t] < x0) x0 = lo[t]
      if (lo[t + 1] < y0) y0 = lo[t + 1]
      if (lo[t + 2] < z0) z0 = lo[t + 2]
      if (hi[t] > x1) x1 = hi[t]
      if (hi[t + 1] > y1) y1 = hi[t + 1]
      if (hi[t + 2] > z1) z1 = hi[t + 2]
      const mx = lo[t] + hi[t], my = lo[t + 1] + hi[t + 1], mz = lo[t + 2] + hi[t + 2]
      if (mx < cx0) cx0 = mx
      if (my < cy0) cy0 = my
      if (mz < cz0) cz0 = mz
      if (mx > cx1) cx1 = mx
      if (my > cy1) cy1 = my
      if (mz > cz1) cz1 = mz
    }
    box[node * 6] = x0; box[node * 6 + 1] = y0; box[node * 6 + 2] = z0; box[node * 6 + 3] = x1; box[node * 6 + 4] = y1; box[node * 6 + 5] = z1
    const sx = cx1 - cx0, sy = cy1 - cy0, sz = cz1 - cz0, axis = sx >= sy && sx >= sz ? 0 : sy >= sz ? 1 : 2
    const cut = axis === 0 ? cx0 + cx1 : axis === 1 ? cy0 + cy1 : cz0 + cz1
    let mid = from
    if (to - from > leaf) {
      // Triangles whose middle lies below the middle of the spread go first.
      for (let i = from; i < to; i++) {
        const t = order[i] * 3 + axis
        if ((lo[t] + hi[t]) * 2 < cut) { const keep = order[mid]; order[mid++] = order[i]; order[i] = keep }
      }
    }
    if (mid === from || mid === to) { a[node] = from; b[node] = from - to; continue }
    const left = a.length
    a.push(0, 0); b.push(0, 0); box.length += 12
    a[node] = left; b[node] = left + 1
    todo.push([from, mid, left], [mid, to, left + 1])
  }
  return { geometry: g, version: stamp(g), indexed: units, at: Float64Array.from(e.elements), box, a, b, order }
}
function treeOf(mesh: T.Mesh) {
  let tree = trees.get(mesh)
  if (tree) {
    // The mesh was given another shape or put somewhere else since: index it again.
    const g = mesh.geometry, e = mesh.matrixWorld.elements
    let same = tree.geometry === g && tree.version === stamp(g) &&
      tree.indexed === (g.index ? g.index.count : g.attributes.position?.count ?? 0)
    for (let i = 0; same && i < 16; i++) same = e[i] === tree.at[i]
    if (!same) tree = undefined
  }
  if (tree === undefined) trees.set(mesh, tree = grow(mesh))
  return tree
}
const found: number[] = [], stack: number[] = [], plain = T.Mesh.prototype.raycast
// Runs Three's test on the triangles whose boxes the ray crosses before its end, in Three's order.
function castTree(mesh: T.Mesh, tree: Tree, caster: T.Raycaster, results: T.Intersection[]) {
  const o = caster.ray.origin, d = caster.ray.direction, far = caster.far, { box, a, b, order } = tree
  const ix = 1 / d.x, iy = 1 / d.y, iz = 1 / d.z
  found.length = 0
  stack.length = 0
  stack.push(0)
  while (stack.length) {
    const node = stack.pop()!, n = node * 6
    let t0 = (box[n] - o.x) * ix, t1 = (box[n + 3] - o.x) * ix, near = Math.min(t0, t1), end = Math.max(t0, t1)
    t0 = (box[n + 1] - o.y) * iy; t1 = (box[n + 4] - o.y) * iy
    near = Math.max(near, Math.min(t0, t1)); end = Math.min(end, Math.max(t0, t1))
    t0 = (box[n + 2] - o.z) * iz; t1 = (box[n + 5] - o.z) * iz
    near = Math.max(near, Math.min(t0, t1)); end = Math.min(end, Math.max(t0, t1))
    // A ray along a face of the box gives NaN here: keep the node then.
    if (end < Math.max(near, 0) || near > far) continue
    if (b[node] < 0) for (let i = a[node], to = a[node] - b[node]; i < to; i++) found.push(order[i])
    else stack.push(a[node], b[node])
  }
  if (!found.length) return
  found.sort((p, q) => p - q)
  const range = mesh.geometry.drawRange, start = range.start, count = range.count
  try {
    for (let i = 0; i < found.length;) {
      // Neighbours go in one call; a few triangles in between are tested too, as Three would have.
      let j = i
      while (j + 1 < found.length && found[j + 1] - found[j] <= 16) j++
      const from = Math.max(start, found[i] * 3), to = Math.min(start + count, found[j] * 3 + 3)
      if (to > from) {
        range.start = from
        range.count = to - from
        plain.call(mesh, caster, results)
      }
      i = j + 1
    }
  } finally {
    range.start = start
    range.count = count
  }
}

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
    if (!(mesh instanceof T.SkinnedMesh)) {
      // Three works out each mesh's ball in the world before it can say no. For a ray with an end, a mesh
      // whose own origin is farther away than the ray's length plus the most its ball can reach says no sooner.
      // Only for a plain mesh that Three tests its own way: there Three says no to the same ball anyway.
      const round = mesh.raycast === plain ? mesh.geometry.boundingSphere : null
      if (!round || caster.far === Infinity) return true
      const e = mesh.matrixWorld.elements, o = caster.ray.origin, x = e[12] - o.x, y = e[13] - o.y, z = e[14] - o.z
      const stretch = Math.sqrt(e[0] * e[0] + e[1] * e[1] + e[2] * e[2] + e[4] * e[4] + e[5] * e[5] + e[6] * e[6] + e[8] * e[8] + e[9] * e[9] + e[10] * e[10])
      const reach = caster.far + stretch * (round.radius + round.center.length()) + 1e-3
      return !(x * x + y * y + z * z > reach * reach)
    }
    if (!mesh.boundingSphere) mesh.computeBoundingSphere()
    if (!mesh.boundingBox) mesh.computeBoundingBox()
    ball.copy(mesh.boundingSphere!).applyMatrix4(mesh.matrixWorld)
    if (ball.center.distanceTo(caster.ray.origin) - ball.radius > caster.far) return false
    return !!caster.ray.intersectBox(box.copy(mesh.boundingBox!).applyMatrix4(mesh.matrixWorld), at) &&
      (box.containsPoint(caster.ray.origin) || at.distanceTo(caster.ray.origin) <= caster.far)
  }
  type Visit = (ray:T.Ray, far:number) => void
  // Three tests every triangle of a mesh whose box the ray's whole line crosses, however far along.
  // A box the ray enters only past its end cannot hold a hit, so leave it out.
  function reaches(ray: T.Ray, bounds: T.Box3, far: number) {
    if (far === Infinity) return ray.intersectsBox(bounds)
    if (bounds.containsPoint(ray.origin)) return true
    return !!ray.intersectBox(bounds, at) && at.distanceToSquared(ray.origin) <= far * far
  }
  function split(items: typeof fixed): Visit {
    const box = new T.Box3()
    for (const item of items) box.union(item.bounds)
    if (items.length <= 12) return (ray, far) => {
      if (reaches(ray, box, far)) for (const item of items)
        if (reaches(ray, item.bounds, far)) hits.push(item.mesh)
    }
    const s = box.getSize(new T.Vector3())
    const axis = s.x > s.y && s.x > s.z ? 'x' : s.y > s.z ? 'y' : 'z'
    items.sort(({bounds:a},{bounds:b}) => (a.min[axis]+a.max[axis]) - (b.min[axis]+b.max[axis]))
    const mid = items.length >> 1
    const left = split(items.slice(0,mid)), right = split(items.slice(mid))
    return (ray, far) => {
      if (reaches(ray, box, far)) { left(ray, far); right(ray, far) }
    }
  }
  const visit = split(fixed)
  return (caster: T.Raycaster) => {
    hits.length = 0
    visit(caster.ray, caster.far)
    near.length = 0
    for (const mesh of moving) if (reached(mesh, caster)) near.push(mesh)
    const results = caster.intersectObjects(near,false)
    if (!hits.length) return results
    // What Three's intersectObjects does, mesh by mesh, with the large ones narrowed down first.
    for (const mesh of hits) {
      if (!mesh.layers.test(caster.layers)) continue
      // A mesh with several materials is tested group by group, so leave its order to Three.
      const tree = mesh.raycast === plain && !Array.isArray(mesh.material) ? treeOf(mesh) : null
      if (tree) castTree(mesh, tree, caster, results)
      else mesh.raycast(caster, results)
    }
    return results.sort((p, q) => p.distance - q.distance)
  }
}
