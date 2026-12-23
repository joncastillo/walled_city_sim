import * as T from 'three'

// Finds what a ray hits among many meshes, with the answers Three's Raycaster.intersectObjects gives.
// Every hit comes from Three's own triangle test. This file only leaves out work that cannot give a hit:
//
// 1. Meshes that never move are sorted into a tree of boxes once, so a ray looks only at the ones near it.
// 2. A fixed mesh with many triangles gets a tree of its own triangles, so a ray does not test them all.
// 3. A loose mesh or a person too far away for the ray is left out before Three does any work on it.
//
// Use: const cast = pickIndex(meshes), then cast(raycaster) for each ray.

// Three's own triangle test for a plain mesh. Only meshes tested this way take the short cuts in 2 and 3.
const threeRaycast = T.Mesh.prototype.raycast

// ---- 1. A tree of the meshes that never move ----

type FixedMesh = { mesh: T.Mesh, bounds: T.Box3 }
type Visit = (ray: T.Ray, far: number, found: T.Mesh[]) => void
const entry = new T.Vector3()

// The static batcher has frozen such a mesh in place, so its box in the world is final.
const neverMoves = (mesh: T.Mesh) => !mesh.matrixWorldAutoUpdate && mesh.userData.partsOwner === mesh.uuid &&
  !mesh.geometry.userData.live && !(mesh instanceof T.InstancedMesh) && !(mesh instanceof T.SkinnedMesh)

// True when the ray gets into the box before its end. Three's ray.intersectsBox follows the ray's whole
// line, however far along, and Three would then test every triangle of a mesh the ray never reaches.
function boxWithinReach(ray: T.Ray, bounds: T.Box3, far: number) {
  if (far === Infinity) return ray.intersectsBox(bounds)
  if (bounds.containsPoint(ray.origin)) return true
  return !!ray.intersectBox(bounds, entry) && entry.distanceToSquared(ray.origin) <= far * far
}

// Halves the meshes along the longest side of their common box, again and again, down to groups of 12.
// The result is a function that adds the meshes whose boxes a ray reaches to 'found'.
function groupFixedMeshes(items: FixedMesh[]): Visit {
  const all = new T.Box3()
  for (const item of items) all.union(item.bounds)
  if (items.length <= 12) return (ray, far, found) => {
    if (!boxWithinReach(ray, all, far)) return
    for (const item of items) if (boxWithinReach(ray, item.bounds, far)) found.push(item.mesh)
  }
  const size = all.getSize(new T.Vector3())
  const axis = size.x > size.y && size.x > size.z ? 'x' : size.y > size.z ? 'y' : 'z'
  const middle = (box: T.Box3) => box.min[axis] + box.max[axis]
  items.sort((a, b) => middle(a.bounds) - middle(b.bounds))
  const half = items.length >> 1
  const lower = groupFixedMeshes(items.slice(0, half)), upper = groupFixedMeshes(items.slice(half))
  return (ray, far, found) => {
    if (!boxWithinReach(ray, all, far)) return
    lower(ray, far, found)
    upper(ray, far, found)
  }
}

// ---- 2. A tree of one large mesh's triangles ----

// A mesh needs this many triangles to be worth a tree. A leaf of the tree holds up to 'leafSize' of them.
const worthATree = 1500, leafSize = 24
// Triangle boxes are this much larger, in metres. Three tests a triangle in the mesh's own space, where the
// last digits can differ from the world-space numbers used here.
const slack = 1e-4
// Triangles this close together in the mesh's list go to Three in one run.
const oneRun = 16

type TriangleTree = {
  // What the tree was built from, to notice when the mesh has changed since.
  geometry: T.BufferGeometry, stamp: number, cornerCount: number, placedAt: Float64Array,
  // Node n has its box in bounds[n * 6] to bounds[n * 6 + 5]: lowest x, y, z, then highest x, y, z.
  bounds: number[],
  // A leaf has count[n] triangles, listed in 'triangles' from place first[n] on.
  // Any other node has count[n] = 0 and two smaller nodes, numbered first[n] and first[n] + 1.
  first: number[], count: number[],
  triangles: Uint32Array,
}
// Null: the mesh was looked at and gets no tree.
const trees = new WeakMap<T.Mesh, TriangleTree | null>()
const corner = new T.Vector3()

const cornerCount = (geometry: T.BufferGeometry) =>
  geometry.index ? geometry.index.count : geometry.attributes.position?.count ?? 0

// A number that changes when the mesh's corners or their order are written again.
function geometryStamp(geometry: T.BufferGeometry) {
  const position = geometry.attributes.position as (T.BufferAttribute & { data?: { version: number } }) | undefined
  const corners = position ? position.data?.version ?? position.version ?? 0 : 0
  return corners + (geometry.index?.version ?? 0)
}

// The box of every triangle, in the world. Triangle t has its lowest x, y, z in lows[t * 3] to lows[t * 3 + 2]
// and its highest in highs.
function triangleBoxes(mesh: T.Mesh, triangleCount: number) {
  const position = mesh.geometry.attributes.position as T.BufferAttribute, index = mesh.geometry.index
  const lows = new Float64Array(triangleCount * 3).fill(Infinity)
  const highs = new Float64Array(triangleCount * 3).fill(-Infinity)
  for (let t = 0; t < triangleCount; t++) {
    for (let k = 0; k < 3; k++) {
      const vertex = index ? index.getX(t * 3 + k) : t * 3 + k
      corner.fromBufferAttribute(position, vertex).applyMatrix4(mesh.matrixWorld)
      lows[t * 3] = Math.min(lows[t * 3], corner.x - slack)
      lows[t * 3 + 1] = Math.min(lows[t * 3 + 1], corner.y - slack)
      lows[t * 3 + 2] = Math.min(lows[t * 3 + 2], corner.z - slack)
      highs[t * 3] = Math.max(highs[t * 3], corner.x + slack)
      highs[t * 3 + 1] = Math.max(highs[t * 3 + 1], corner.y + slack)
      highs[t * 3 + 2] = Math.max(highs[t * 3 + 2], corner.z + slack)
    }
  }
  return { lows, highs }
}

function buildTree(mesh: T.Mesh): TriangleTree | null {
  const geometry = mesh.geometry, triangleCount = Math.floor(cornerCount(geometry) / 3)
  // Leave unusual shapes to Three: ones that morph, and draw ranges or groups that do not start on a triangle.
  const unusual = !geometry.attributes.position || !!geometry.morphAttributes.position ||
    geometry.drawRange.start % 3 !== 0 || geometry.groups.some(group => group.start % 3 !== 0)
  if (unusual || triangleCount < worthATree) return null
  const { lows, highs } = triangleBoxes(mesh, triangleCount)
  // Twice the middle of triangle t along an axis. Only compared with each other, so the half is left out.
  const middle = (t: number, axis: number) => lows[t * 3 + axis] + highs[t * 3 + axis]

  const triangles = new Uint32Array(triangleCount)
  for (let t = 0; t < triangleCount; t++) triangles[t] = t
  const bounds: number[] = [], first: number[] = [], count: number[] = []
  const newNode = () => { bounds.push(0, 0, 0, 0, 0, 0); first.push(0); count.push(0); return first.length - 1 }

  // Each piece of work: the triangles listed from 'from' up to 'to' belong under 'node'.
  const todo = [{ node: newNode(), from: 0, to: triangleCount }]
  while (todo.length) {
    const { node, from, to } = todo.pop()!
    // The node's box holds all its triangles. Also note how far their middles spread along each axis.
    const low = [Infinity, Infinity, Infinity], high = [-Infinity, -Infinity, -Infinity]
    const middleLow = [Infinity, Infinity, Infinity], middleHigh = [-Infinity, -Infinity, -Infinity]
    for (let i = from; i < to; i++) {
      const t = triangles[i]
      for (let axis = 0; axis < 3; axis++) {
        low[axis] = Math.min(low[axis], lows[t * 3 + axis])
        high[axis] = Math.max(high[axis], highs[t * 3 + axis])
        middleLow[axis] = Math.min(middleLow[axis], middle(t, axis))
        middleHigh[axis] = Math.max(middleHigh[axis], middle(t, axis))
      }
    }
    for (let axis = 0; axis < 3; axis++) { bounds[node * 6 + axis] = low[axis]; bounds[node * 6 + 3 + axis] = high[axis] }

    // Split along the axis where the middles spread widest: those in the lower half of the spread go first.
    const spread = [middleHigh[0] - middleLow[0], middleHigh[1] - middleLow[1], middleHigh[2] - middleLow[2]]
    const axis = spread[0] >= spread[1] && spread[0] >= spread[2] ? 0 : spread[1] >= spread[2] ? 1 : 2
    const halfway = (middleLow[axis] + middleHigh[axis]) / 2
    let split = from
    if (to - from > leafSize) for (let i = from; i < to; i++) {
      if (middle(triangles[i], axis) >= halfway) continue
      const other = triangles[split]
      triangles[split++] = triangles[i]
      triangles[i] = other
    }
    // Few enough triangles, or none of them fell on one side: this node is a leaf.
    if (split === from || split === to) { first[node] = from; count[node] = to - from; continue }
    const lower = newNode(), upper = newNode()
    first[node] = lower
    todo.push({ node: lower, from, to: split }, { node: upper, from: split, to })
  }
  return { geometry, stamp: geometryStamp(geometry), cornerCount: cornerCount(geometry),
    placedAt: Float64Array.from(mesh.matrixWorld.elements), bounds, first, count, triangles }
}

// False once the mesh has another shape, or stands somewhere else, than when its tree was built.
function stillFits(tree: TriangleTree, mesh: T.Mesh) {
  const geometry = mesh.geometry
  const sameShape = tree.geometry === geometry && tree.stamp === geometryStamp(geometry) && tree.cornerCount === cornerCount(geometry)
  if (!sameShape) return false
  const placed = mesh.matrixWorld.elements
  for (let i = 0; i < 16; i++) if (placed[i] !== tree.placedAt[i]) return false
  return true
}

// The mesh's tree, built the first time a ray reaches the mesh and again if the mesh has changed.
function treeFor(mesh: T.Mesh) {
  let tree = trees.get(mesh)
  if (tree && !stillFits(tree, mesh)) tree = undefined
  if (tree === undefined) trees.set(mesh, tree = buildTree(mesh))
  return tree
}

// Lists, in 'nearRay', the triangles in every leaf whose box the ray crosses before its end.
const nearRay: number[] = [], toVisit: number[] = []
function collectTrianglesNearRay(tree: TriangleTree, ray: T.Ray, far: number) {
  const { origin, direction } = ray, { bounds, first, count, triangles } = tree
  // One over the direction, so each box needs only multiplications.
  const perX = 1 / direction.x, perY = 1 / direction.y, perZ = 1 / direction.z
  nearRay.length = 0
  toVisit.length = 0
  toVisit.push(0)
  while (toVisit.length) {
    const node = toVisit.pop()!, b = node * 6
    // Along each axis the ray is between the box's two faces from one distance to another. It is inside the
    // box from the latest of the three entries to the earliest of the three exits.
    let one = (bounds[b] - origin.x) * perX, other = (bounds[b + 3] - origin.x) * perX
    let enters = Math.min(one, other), leaves = Math.max(one, other)
    one = (bounds[b + 1] - origin.y) * perY; other = (bounds[b + 4] - origin.y) * perY
    enters = Math.max(enters, Math.min(one, other)); leaves = Math.min(leaves, Math.max(one, other))
    one = (bounds[b + 2] - origin.z) * perZ; other = (bounds[b + 5] - origin.z) * perZ
    enters = Math.max(enters, Math.min(one, other)); leaves = Math.min(leaves, Math.max(one, other))
    // A ray that runs exactly along a face gives "not a number" here. Both tests are then false and the
    // node is kept, which is the safe side.
    const misses = leaves < Math.max(enters, 0), pastTheEnd = enters > far
    if (misses || pastTheEnd) continue
    if (count[node]) for (let i = first[node], end = i + count[node]; i < end; i++) nearRay.push(triangles[i])
    else toVisit.push(first[node], first[node] + 1)
  }
}

// Lets Three test only the triangles near the ray. Three gets one run of neighbouring triangles at a time,
// through the mesh's draw range, lowest first, so its hits come out in the order it would have found them.
function castThroughTree(mesh: T.Mesh, tree: TriangleTree, caster: T.Raycaster, hits: T.Intersection[]) {
  collectTrianglesNearRay(tree, caster.ray, caster.far)
  if (!nearRay.length) return
  nearRay.sort((a, b) => a - b)
  const range = mesh.geometry.drawRange, wholeStart = range.start, wholeCount = range.count
  try {
    for (let i = 0; i < nearRay.length;) {
      // Testing a few triangles in between costs less than another call.
      let last = i
      while (last + 1 < nearRay.length && nearRay[last + 1] - nearRay[last] <= oneRun) last++
      const from = Math.max(wholeStart, nearRay[i] * 3), to = Math.min(wholeStart + wholeCount, nearRay[last] * 3 + 3)
      if (to > from) {
        range.start = from
        range.count = to - from
        threeRaycast.call(mesh, caster, hits)
      }
      i = last + 1
    }
  } finally {
    range.start = wholeStart
    range.count = wholeCount
  }
}

// A mesh with several materials is tested group by group, so its order is left to Three.
const mayUseTree = (mesh: T.Mesh) => mesh.raycast === threeRaycast && !Array.isArray(mesh.material)

// ---- 3. Meshes too far away for the ray ----

const ball = new T.Sphere(), box = new T.Box3(), point = new T.Vector3()

// Three tests every triangle of a person whose rough ball the ray's line crosses, and places each corner by
// its bones first. Leave out people past the end of the ray or outside its path.
function personWithinReach(person: T.SkinnedMesh, caster: T.Raycaster) {
  if (!person.boundingSphere) person.computeBoundingSphere()
  if (!person.boundingBox) person.computeBoundingBox()
  ball.copy(person.boundingSphere!).applyMatrix4(person.matrixWorld)
  if (ball.center.distanceTo(caster.ray.origin) - ball.radius > caster.far) return false
  box.copy(person.boundingBox!).applyMatrix4(person.matrixWorld)
  if (!caster.ray.intersectBox(box, point)) return false
  return box.containsPoint(caster.ray.origin) || point.distanceTo(caster.ray.origin) <= caster.far
}

// For a plain mesh Three first works out the mesh's ball in the world, and says no when the ray cannot reach
// it. A mesh whose own origin is farther away than the ray's length plus the most its ball can stick out is
// out for certain, and finding that needs no ball. With thousands of loose meshes this is most of the saving.
function looseMeshWithinReach(mesh: T.Mesh, caster: T.Raycaster) {
  // Only for a ray with an end, and a mesh that Three tests its own way and has measured before.
  const round = mesh.raycast === threeRaycast ? mesh.geometry.boundingSphere : null
  if (!round || caster.far === Infinity) return true
  const m = mesh.matrixWorld.elements, origin = caster.ray.origin
  const dx = m[12] - origin.x, dy = m[13] - origin.y, dz = m[14] - origin.z
  // The mesh's matrix stretches no direction by more than this.
  const largestStretch = Math.sqrt(m[0] * m[0] + m[1] * m[1] + m[2] * m[2] + m[4] * m[4] + m[5] * m[5] + m[6] * m[6] +
    m[8] * m[8] + m[9] * m[9] + m[10] * m[10])
  const reach = caster.far + largestStretch * (round.radius + round.center.length()) + 1e-3
  return !(dx * dx + dy * dy + dz * dz > reach * reach)
}

// ---- All together ----

export function pickIndex(meshes: T.Mesh[]) {
  const fixed: FixedMesh[] = [], loose: T.Mesh[] = []
  for (const mesh of meshes) {
    if (!neverMoves(mesh)) { loose.push(mesh); continue }
    if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox()
    fixed.push({ mesh, bounds: mesh.geometry.boundingBox!.clone().applyMatrix4(mesh.matrixWorld).expandByScalar(.002) })
  }
  const visitFixed = groupFixedMeshes(fixed)
  const fixedNearRay: T.Mesh[] = [], looseInReach: T.Mesh[] = []
  return (caster: T.Raycaster) => {
    looseInReach.length = 0
    for (const mesh of loose) {
      const inReach = mesh instanceof T.SkinnedMesh ? personWithinReach(mesh, caster) : looseMeshWithinReach(mesh, caster)
      if (inReach) looseInReach.push(mesh)
    }
    const hits = caster.intersectObjects(looseInReach, false)
    fixedNearRay.length = 0
    visitFixed(caster.ray, caster.far, fixedNearRay)
    if (!fixedNearRay.length) return hits
    // From here on this is what Three's intersectObjects does, mesh by mesh, except that a large mesh is
    // narrowed down to the triangles near the ray first.
    for (const mesh of fixedNearRay) {
      if (!mesh.layers.test(caster.layers)) continue
      const tree = mayUseTree(mesh) ? treeFor(mesh) : null
      if (tree) castThroughTree(mesh, tree, caster, hits)
      else mesh.raycast(caster, hits)
    }
    return hits.sort((a, b) => a.distance - b.distance)
  }
}
