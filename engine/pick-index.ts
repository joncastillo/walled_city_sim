import * as T from 'three'

// Finds what a ray hits among many meshes, with the answers Three's Raycaster.intersectObjects gives.
// Every hit comes from Three's own triangle test. This file only leaves out work that cannot give a hit:
//
// 1. Meshes that never move are sorted into a tree of boxes once, so a ray looks only at the ones near it.
// 2. A mesh with many triangles gets a tree of its own triangles, so a ray does not test them all.
// 3. A loose mesh or a person out of the ray's reach is left out before Three does any work on it.
//    A large loose mesh gets a tree too, once it has stayed put for a while.
// 4. Trees are built a little each frame, for the large meshes near a place and for those a ray has asked about.
//    No ray waits for a tree. Until it is ready, a rough list of boxes is made in its place, which takes a moment.
//
// Use: const cast = pickIndex(meshes), then cast(raycaster) for each ray. For several rays in a row, with
// nothing moving in between, cast.still(() => { ... }) measures the loose meshes once for all of them.
// Call cast.buildAhead(place, milliseconds) every frame. Without it the rough lists are used for good.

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
  // Split once per level instead of sorting the whole street at every branch.
  const middle = all.min[axis] + all.max[axis]
  const left: FixedMesh[] = [], right: FixedMesh[] = []
  for (const item of items) {
    const box = item.bounds
    if (box.min[axis] + box.max[axis] < middle) left.push(item)
    else right.push(item)
  }
  // Overlapping walls and piles of identical objects must still make balanced progress.
  const skewed = Math.min(left.length, right.length) < items.length / 8
  const half = items.length >> 1
  const lower = groupFixedMeshes(skewed ? items.slice(0, half) : left)
  const upper = groupFixedMeshes(skewed ? items.slice(half) : right)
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

// What a tree was built from, to notice when the mesh has changed since: which shape, how often its corners
// were written, how many corners, and where the mesh stood.
type State = { geometry: T.BufferGeometry, stamp: number, cornerCount: number, placedAt: Float64Array }

type TriangleTree = State & {
  // Node n has its box in bounds[n * 6] to bounds[n * 6 + 5]: lowest x, y, z, then highest x, y, z.
  bounds: number[],
  // A leaf has count[n] triangles, listed in 'triangles' from place first[n] on.
  // Any other node has count[n] = 0 and two smaller nodes, numbered first[n] and first[n] + 1.
  first: number[], count: number[],
  triangles: Uint32Array,
}
// Null: the mesh was looked at and gets no tree.
const trees = new WeakMap<T.Mesh, TriangleTree | null>()
const corner = new T.Vector3(), box = new T.Box3()

const cornerCount = (geometry: T.BufferGeometry) =>
  geometry.index ? geometry.index.count : geometry.attributes.position?.count ?? 0

// A number that changes when the mesh's corners or their order are written again.
function geometryStamp(geometry: T.BufferGeometry) {
  const position = geometry.attributes.position as (T.BufferAttribute & { data?: { version: number } }) | undefined
  const corners = position ? position.data?.version ?? position.version ?? 0 : 0
  return corners + (geometry.index?.version ?? 0)
}

const stateOf = (mesh: T.Mesh): State => ({ geometry: mesh.geometry, stamp: geometryStamp(mesh.geometry),
  cornerCount: cornerCount(mesh.geometry), placedAt: Float64Array.from(mesh.matrixWorld.elements) })

// False once the mesh has another shape, or stands somewhere else, than the state says.
function stillFits(state: State, mesh: T.Mesh) {
  const geometry = mesh.geometry
  const sameShape = state.geometry === geometry && state.stamp === geometryStamp(geometry) && state.cornerCount === cornerCount(geometry)
  if (!sameShape) return false
  const placed = mesh.matrixWorld.elements
  for (let i = 0; i < 16; i++) if (placed[i] !== state.placedAt[i]) return false
  return true
}

// A mesh with several materials is tested group by group, so its order is left to Three.
const mayUseTree = (mesh: T.Mesh) => mesh.raycast === threeRaycast && !Array.isArray(mesh.material)
const isLarge = (mesh: T.Mesh) => mayUseTree(mesh) && cornerCount(mesh.geometry) >= worthATree * 3

// The boxes, in the world, of the triangles from 'from' up to 'to'. Box b holds the triangles from b * perBox on, and
// has its lowest x, y, z in lows[b * 3] to lows[b * 3 + 2] and its highest in highs.
function boxTriangles(mesh: T.Mesh, from: number, to: number, lows: Float64Array, highs: Float64Array, perBox = 1) {
  const position = mesh.geometry.attributes.position as T.BufferAttribute, order = mesh.geometry.index?.array
  // Read from the list itself where it holds plain numbers. That is many times quicker for a large mesh.
  const plain = position.isBufferAttribute && position.itemSize === 3 && !position.normalized ? position.array : null
  const m = mesh.matrixWorld.elements
  for (let t = from; t < to; t++) {
    const box = Math.floor(t / perBox) * 3
    for (let k = 0; k < 3; k++) {
      const vertex = order ? order[t * 3 + k] : t * 3 + k
      if (plain) corner.set(plain[vertex * 3], plain[vertex * 3 + 1], plain[vertex * 3 + 2])
      else corner.fromBufferAttribute(position, vertex)
      const x = m[0] * corner.x + m[4] * corner.y + m[8] * corner.z + m[12]
      const y = m[1] * corner.x + m[5] * corner.y + m[9] * corner.z + m[13]
      const z = m[2] * corner.x + m[6] * corner.y + m[10] * corner.z + m[14]
      if (x - slack < lows[box]) lows[box] = x - slack
      if (y - slack < lows[box + 1]) lows[box + 1] = y - slack
      if (z - slack < lows[box + 2]) lows[box + 2] = z - slack
      if (x + slack > highs[box]) highs[box] = x + slack
      if (y + slack > highs[box + 1]) highs[box + 1] = y + slack
      if (z + slack > highs[box + 2]) highs[box + 2] = z + slack
    }
  }
}

// Leave unusual shapes to Three: ones that morph, and draw ranges or groups that do not start on a triangle.
// Small ones are not worth a tree.
function getsNoTree(geometry: T.BufferGeometry) {
  return !geometry.attributes.position || !!geometry.morphAttributes.position || geometry.drawRange.start % 3 !== 0 ||
    geometry.groups.some(group => group.start % 3 !== 0) || Math.floor(cornerCount(geometry) / 3) < worthATree
}

// Building the tree of a mesh with half a million triangles takes long enough to be felt as a pause. So the
// work comes in steps: this hands back control each time it has handled 'stepSize' triangles, and goes on
// when asked again. The result is the tree, or null for a mesh that gets none.
const stepSize = 1024
type TreeSteps = Generator<void, TriangleTree | null | undefined, void>

function* buildTreeInSteps(mesh: T.Mesh): TreeSteps {
  const geometry = mesh.geometry, triangleCount = Math.floor(cornerCount(geometry) / 3)
  if (getsNoTree(geometry)) return null
  // Noted before the work starts. If the mesh changes while its tree is being built, the tree no longer
  // fits this state and is not used.
  const builtFrom = stateOf(mesh)

  const lows = new Float64Array(triangleCount * 3).fill(Infinity)
  const highs = new Float64Array(triangleCount * 3).fill(-Infinity)
  for (let from = 0; from < triangleCount; from += stepSize) {
    boxTriangles(mesh, from, Math.min(triangleCount, from + stepSize), lows, highs)
    yield
    // Streaming can release the vertex data between frames. Leave changed meshes eligible for a new tree.
    if (!stillFits(builtFrom, mesh)) return undefined
  }
  // Twice the middle of triangle t along an axis. Only compared with each other, so the half is left out.
  const middle = (t: number, axis: number) => lows[t * 3 + axis] + highs[t * 3 + axis]

  const triangles = new Uint32Array(triangleCount)
  for (let t = 0; t < triangleCount; t++) triangles[t] = t
  const bounds: number[] = [], first: number[] = [], count: number[] = []
  const newNode = () => { bounds.push(0, 0, 0, 0, 0, 0); first.push(0); count.push(0); return first.length - 1 }

  // The box of the node being worked on, and how far the middles of its triangles spread along each axis.
  const low = [0, 0, 0], high = [0, 0, 0], middleLow = [0, 0, 0], middleHigh = [0, 0, 0]
  const measure = (from: number, to: number) => {
    for (let i = from; i < to; i++) {
      const t = triangles[i] * 3
      for (let axis = 0; axis < 3; axis++) {
        const lowest = lows[t + axis], highest = highs[t + axis], between = lowest + highest
        if (lowest < low[axis]) low[axis] = lowest
        if (highest > high[axis]) high[axis] = highest
        if (between < middleLow[axis]) middleLow[axis] = between
        if (between > middleHigh[axis]) middleHigh[axis] = between
      }
    }
  }
  // Moves the triangles whose middle lies below 'halfway' to the front of the node's list, from 'split' on.
  let split = 0
  const moveLowerOnesForward = (from: number, to: number, axis: number, halfway: number) => {
    for (let i = from; i < to; i++) {
      if (middle(triangles[i], axis) >= halfway) continue
      const other = triangles[split]
      triangles[split++] = triangles[i]
      triangles[i] = other
    }
  }

  // Each piece of work: the triangles listed from 'from' up to 'to' belong under 'node'.
  const todo = [{ node: newNode(), from: 0, to: triangleCount }]
  let handled = 0
  while (todo.length) {
    const { node, from, to } = todo.pop()!
    low.fill(Infinity); high.fill(-Infinity); middleLow.fill(Infinity); middleHigh.fill(-Infinity)
    for (let begin = from; begin < to; begin += stepSize) {
      measure(begin, Math.min(to, begin + stepSize))
      if ((handled += Math.min(to - begin, stepSize)) >= stepSize) { handled = 0; yield }
    }
    for (let axis = 0; axis < 3; axis++) { bounds[node * 6 + axis] = low[axis]; bounds[node * 6 + 3 + axis] = high[axis] }

    // Split along the axis where the middles spread widest: those in the lower half of the spread go first.
    const spread = [middleHigh[0] - middleLow[0], middleHigh[1] - middleLow[1], middleHigh[2] - middleLow[2]]
    const axis = spread[0] >= spread[1] && spread[0] >= spread[2] ? 0 : spread[1] >= spread[2] ? 1 : 2
    const halfway = (middleLow[axis] + middleHigh[axis]) / 2
    split = from
    if (to - from > leafSize) for (let begin = from; begin < to; begin += stepSize) {
      moveLowerOnesForward(begin, Math.min(to, begin + stepSize), axis, halfway)
      if ((handled += Math.min(to - begin, stepSize)) >= stepSize) { handled = 0; yield }
    }
    // Few enough triangles, or none of them fell on one side: this node is a leaf.
    if (split === from || split === to) { first[node] = from; count[node] = to - from; continue }
    const lower = newNode(), upper = newNode()
    first[node] = lower
    todo.push({ node: lower, from, to: split }, { node: upper, from: split, to })
  }
  return { ...builtFrom, bounds, first, count, triangles }
}

// What buildAhead(), at the end of this file, is working on: the tree of a mesh, or its rough boxes.
let underWay: { mesh: T.Mesh, steps: TreeSteps } | { mesh: null, steps: ReturnType<typeof boxBlocksInSteps> } | null = null

// The large mesh that a ray reached last without finding its tree. Its tree is built next.
let askedFor: T.Mesh | null = null

// The mesh's tree. Null: it gets none. Undefined: it is not ready, and is built as soon as buildAhead gets to it.
function treeFor(mesh: T.Mesh) {
  const tree = trees.get(mesh)
  if (tree === null || (tree && stillFits(tree, mesh))) return tree
  if (getsNoTree(mesh.geometry)) { trees.set(mesh, null); return null }
  askedFor = mesh
  return undefined
}

// Until a tree is ready: one box round every 'blockSize' triangles, in the order of the mesh's list. Neighbours in that
// list mostly lie together, as a merged mesh holds one part after another. Building a whole tree on the spot
// stopped the game for up to 1.5 s on the stairs (2026-12-27). This takes a few hundredths of that.
const blockSize = 128
type Blocks = State & { lows: Float64Array, highs: Float64Array }
const roughly = new WeakMap<T.Mesh, Blocks>()

const hasBlocks = (mesh: T.Mesh) => { const had = roughly.get(mesh); return !!had && stillFits(had, mesh) }

function* boxBlocksInSteps(mesh: T.Mesh): Generator<void, void, void> {
  const triangleCount = Math.floor(cornerCount(mesh.geometry) / 3), size = Math.ceil(triangleCount / blockSize) * 3
  const blocks = { ...stateOf(mesh), lows: new Float64Array(size).fill(Infinity), highs: new Float64Array(size).fill(-Infinity) }
  for (let from = 0; from < triangleCount; from += stepSize) {
    boxTriangles(mesh, from, Math.min(triangleCount, from + stepSize), blocks.lows, blocks.highs, blockSize)
    yield
    if (!stillFits(blocks, mesh)) return
  }
  roughly.set(mesh, blocks)
}

function blocksFor(mesh: T.Mesh) {
  if (!hasBlocks(mesh)) for (const _ of boxBlocksInSteps(mesh));
  return roughly.get(mesh)!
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
// 'runs' holds the first triangle of each run and the one after its last.
const runs: number[] = []
function castRuns(mesh: T.Mesh, caster: T.Raycaster, hits: T.Intersection[]) {
  const range = mesh.geometry.drawRange, wholeStart = range.start, wholeCount = range.count
  try {
    for (let i = 0; i < runs.length; i += 2) {
      const from = Math.max(wholeStart, runs[i] * 3), to = Math.min(wholeStart + wholeCount, runs[i + 1] * 3)
      if (to <= from) continue
      range.start = from
      range.count = to - from
      threeRaycast.call(mesh, caster, hits)
    }
  } finally {
    range.start = wholeStart
    range.count = wholeCount
  }
}

function castThroughTree(mesh: T.Mesh, tree: TriangleTree, caster: T.Raycaster, hits: T.Intersection[]) {
  collectTrianglesNearRay(tree, caster.ray, caster.far)
  nearRay.sort((a, b) => a - b)
  runs.length = 0
  for (const triangle of nearRay) {
    // Testing a few triangles in between costs less than another call.
    if (runs.length && triangle - runs[runs.length - 1] < oneRun) runs[runs.length - 1] = triangle + 1
    else runs.push(triangle, triangle + 1)
  }
  castRuns(mesh, caster, hits)
}

function castThroughBlocks(mesh: T.Mesh, { lows, highs }: Blocks, caster: T.Raycaster, hits: T.Intersection[]) {
  const last = Math.floor(cornerCount(mesh.geometry) / 3)
  runs.length = 0
  for (let b = 0; b < lows.length; b += 3) {
    box.min.set(lows[b], lows[b + 1], lows[b + 2])
    box.max.set(highs[b], highs[b + 1], highs[b + 2])
    if (!boxWithinReach(caster.ray, box, caster.far)) continue
    const from = b / 3 * blockSize, to = Math.min(last, from + blockSize)
    if (runs[runs.length - 1] === from) runs[runs.length - 1] = to
    else runs.push(from, to)
  }
  castRuns(mesh, caster, hits)
}

// The same hits as mesh.raycast(caster, hits), for a mesh that may have a tree.
function castLarge(mesh: T.Mesh, caster: T.Raycaster, hits: T.Intersection[]) {
  const tree = treeFor(mesh)
  if (tree) castThroughTree(mesh, tree, caster, hits)
  else if (tree === null) mesh.raycast(caster, hits)
  else castThroughBlocks(mesh, blocksFor(mesh), caster, hits)
}

// ---- 3. Loose meshes ----

const ball = new T.Sphere(), point = new T.Vector3()

// Three tests every triangle of a person whose rough ball the ray's line crosses, and places each corner by
// its bones first. Leave out people past the end of the ray or outside its path. Their box is a closer fit
// than their ball, so this follows the ball test for the few people that pass it.
function personWithinReach(person: T.SkinnedMesh, caster: T.Raycaster) {
  if (!person.boundingSphere) person.computeBoundingSphere()
  if (!person.boundingBox) person.computeBoundingBox()
  ball.copy(person.boundingSphere!).applyMatrix4(person.matrixWorld)
  if (ball.center.distanceTo(caster.ray.origin) - ball.radius > caster.far) return false
  box.copy(person.boundingBox!).applyMatrix4(person.matrixWorld)
  if (!caster.ray.intersectBox(box, point)) return false
  return box.containsPoint(caster.ray.origin) || point.distanceTo(caster.ray.origin) <= caster.far
}

// Three starts on a mesh or a person by working out its ball in the world, and says no when the ray misses
// the ball or ends before it. The same no comes from less work here: the balls of all loose meshes are
// measured into one list of numbers, four for each mesh, and a ray is held against that list. A ball in the
// list is never smaller than Three's, so every no given here is one Three would give too.

// Writes the middle of the mesh's ball in the world, and its radius, to balls[at] and the three after.
// A radius of -1 stands for a mesh with no early no: one tested its own way, or not yet measured by Three.
function measureBall(mesh: T.Mesh, balls: Float64Array, at: number) {
  const person = mesh instanceof T.SkinnedMesh
  if (person && !mesh.boundingSphere) mesh.computeBoundingSphere()
  const round = person ? mesh.boundingSphere : mesh.raycast === threeRaycast ? mesh.geometry.boundingSphere : null
  if (!round) { balls[at + 3] = -1; return }
  const m = mesh.matrixWorld.elements, middle = round.center
  balls[at] = m[0] * middle.x + m[4] * middle.y + m[8] * middle.z + m[12]
  balls[at + 1] = m[1] * middle.x + m[5] * middle.y + m[9] * middle.z + m[13]
  balls[at + 2] = m[2] * middle.x + m[6] * middle.y + m[10] * middle.z + m[14]
  // The mesh's matrix stretches no direction by more than this.
  const largestStretch = Math.sqrt(m[0] * m[0] + m[1] * m[1] + m[2] * m[2] + m[4] * m[4] + m[5] * m[5] + m[6] * m[6] +
    m[8] * m[8] + m[9] * m[9] + m[10] * m[10])
  balls[at + 3] = largestStretch * round.radius + 1e-3
}

function ballWithinReach(balls: Float64Array, at: number, caster: T.Raycaster) {
  const radius = balls[at + 3]
  if (radius < 0) return true
  const { origin, direction } = caster.ray
  // From the start of the ray to the middle of the ball.
  const dx = balls[at] - origin.x, dy = balls[at + 1] - origin.y, dz = balls[at + 2] - origin.z
  const away = dx * dx + dy * dy + dz * dz
  // The ray starts inside the ball.
  if (away <= radius * radius) return true
  // The whole ball lies past the end of the ray.
  if (caster.far !== Infinity && away > (caster.far + radius) * (caster.far + radius)) return false
  // The ball lies behind the start of the ray, or to the side of its line.
  const along = dx * direction.x + dy * direction.y + dz * direction.z
  return along >= 0 && away - along * along <= radius * radius
}

// A loose mesh may move at any time. It gets a tree only after it has kept its place and shape this long,
// in milliseconds, and loses the tree when it changes. So a mesh that keeps moving is never given one.
const restBeforeTree = 1000
const rests = new WeakMap<T.Mesh, State & { since: number }>()

function atRest(mesh: T.Mesh, now: number) {
  const rest = rests.get(mesh)
  if (rest && stillFits(rest, mesh)) return now - rest.since >= restBeforeTree
  rests.set(mesh, { ...stateOf(mesh), since: now })
  if (trees.get(mesh)) trees.delete(mesh)
  return false
}

// ---- 4. All together, and building ahead ----

// Trees are built ahead for large meshes this near the given place, in metres, nearest first.
const aheadRadius = 9
// Rough boxes take far less work, so they are made for a wider ring, and first.
const roughRadius = 25
// When nothing near needs a tree, look again after this many milliseconds.
const lookAgainAfter = 250

// Streaming inserts or removes whole runs of meshes. Reuse unchanged runs even
// when their position in the list shifts. Only the current scene owns the cache.
export function fixedStreetIndex() {
  type Block = { items: FixedMesh[], visit: Visit }
  let previous = new Map<T.Mesh, Block>()
  return (items: FixedMesh[]): Visit => {
    const current = new Map<T.Mesh, Block>()
    const visits: Visit[] = []
    for (let i = 0; i < items.length;) {
      const start = items[i].mesh
      let block = previous.get(start)
      if (!block || !block.items.every(({ mesh, bounds }, j) =>
        items[i + j]?.mesh === mesh && bounds.equals(items[i + j].bounds))) {
        let end = i + 1
        while (end < items.length && end - i < 256 && !previous.has(items[end].mesh)) end++
        const part = items.slice(i, end)
        block = { items: part, visit: groupFixedMeshes(part) }
      }
      current.set(start, block)
      visits.push(block.visit)
      i += block.items.length
    }
    previous = current
    return (ray, far, found) => {
      for (const visit of visits) visit(ray, far, found)
    }
  }
}

export function pickIndex(meshes: T.Mesh[], clock: () => number = () => performance.now(), index = groupFixedMeshes) {
  const fixed: FixedMesh[] = [], loose: T.Mesh[] = []
  for (const mesh of meshes) {
    if (!neverMoves(mesh)) { loose.push(mesh); continue }
    if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox()
    fixed.push({ mesh, bounds: mesh.geometry.boundingBox!.clone().applyMatrix4(mesh.matrixWorld).expandByScalar(.002) })
  }
  const largeLoose = new Set(loose.filter(isLarge))
  // Large fixed meshes that have no tree yet.
  let waiting = fixed.filter(item => isLarge(item.mesh) && trees.get(item.mesh) === undefined)
  const visitFixed = index(fixed)
  const fixedNearRay: T.Mesh[] = []

  // The balls of the loose meshes, in the order of 'loose'. Loose meshes may move at any time, so the balls
  // are measured again for every ray, unless the caller says that nothing moves: see still().
  const balls = new Float64Array(loose.length * 4)
  const measureLoose = () => { for (let i = 0; i < loose.length; i++) measureBall(loose[i], balls, i * 4) }
  let nothingMoves = false

  // From here on this is what Three's intersectObjects does, mesh by mesh, then sorted by distance, except
  // that meshes out of reach are left out and a large mesh is narrowed down to the triangles near the ray.
  const cast = (caster: T.Raycaster) => {
    const hits: T.Intersection[] = [], now = clock()
    if (!nothingMoves) measureLoose()
    for (let i = 0; i < loose.length; i++) {
      if (!ballWithinReach(balls, i * 4, caster)) continue
      const mesh = loose[i]
      // A person near the ray gets a closer look before Three places every corner by its bones.
      if (mesh instanceof T.SkinnedMesh && !personWithinReach(mesh, caster)) continue
      if (!mesh.layers.test(caster.layers)) continue
      if (largeLoose.has(mesh) && atRest(mesh, now)) castLarge(mesh, caster, hits)
      else mesh.raycast(caster, hits)
    }
    fixedNearRay.length = 0
    visitFixed(caster.ray, caster.far, fixedNearRay)
    for (const mesh of fixedNearRay) {
      if (!mesh.layers.test(caster.layers)) continue
      if (mayUseTree(mesh)) castLarge(mesh, caster, hits)
      else mesh.raycast(caster, hits)
    }
    return hits.sort((a, b) => a.distance - b.distance)
  }

  // Runs 'work', which may cast any number of rays, and measures the loose meshes once for all of them.
  // Only for work during which nothing in the scene moves: rays cast one after another in the same frame.
  function still<Result>(work: () => Result) {
    measureLoose()
    nothingMoves = true
    try { return work() } finally { nothingMoves = false }
  }

  // The nearest large fixed mesh within 'roughRadius' that a ray would find with neither a tree nor rough boxes.
  function nextToBox(near: T.Vector3) {
    let nearest: T.Mesh | null = null, distance = roughRadius
    for (const { mesh, bounds } of waiting) {
      const away = bounds.distanceToPoint(near)
      if (away >= distance || trees.get(mesh) !== undefined || hasBlocks(mesh) || getsNoTree(mesh.geometry)) continue
      nearest = mesh
      distance = away
    }
    return nearest
  }

  // The mesh a ray asked about, or else the nearest large one within 'aheadRadius' of 'near' that has no tree yet.
  function nextToBuild(near: T.Vector3 | null, now: number) {
    const asked = askedFor
    askedFor = null
    if (asked && treeFor(asked) === undefined) { askedFor = null; return asked }
    if (!near) return null
    let nearest: T.Mesh | null = null, distance = aheadRadius
    waiting = waiting.filter(item => trees.get(item.mesh) === undefined)
    for (const item of waiting) {
      const away = item.bounds.distanceToPoint(near)
      if (away < distance) { nearest = item.mesh; distance = away }
    }
    for (const mesh of largeLoose) {
      const tree = trees.get(mesh)
      if (tree === null || (tree && stillFits(tree, mesh)) || !mesh.geometry.boundingSphere) continue
      const away = ball.copy(mesh.geometry.boundingSphere).applyMatrix4(mesh.matrixWorld).distanceToPoint(near)
      if (away < distance && atRest(mesh, now)) { nearest = mesh; distance = away }
    }
    return nearest
  }

  // Spends up to 'forMs' milliseconds on trees for large meshes near 'near'. Call it every frame: the first
  // ray to reach a large mesh then mostly finds its tree ready. With null for 'near' it only builds what rays asked
  // about, which takes the least memory.
  // Returns false when no mesh near needs a tree.
  let lookAgainAt = -Infinity
  function buildAhead(near: T.Vector3 | null, forMs: number) {
    const stopAt = clock() + forMs
    do {
      if (!underWay) {
        const now = clock()
        if (now < lookAgainAt && !askedFor) return false
        const toBox = near && !askedFor ? nextToBox(near) : null, mesh = toBox ? null : nextToBuild(near, now)
        if (toBox) underWay = { mesh: null, steps: boxBlocksInSteps(toBox) }
        else if (mesh) underWay = { mesh, steps: buildTreeInSteps(mesh) }
        else { lookAgainAt = now + lookAgainAfter; return false }
      }
      if (!underWay.mesh) { if (underWay.steps.next().done) underWay = null; continue }
      const step = underWay.steps.next()
      if (!step.done) continue
      // A tree for a mesh that changed while it was being built is thrown away.
      if (step.value === null || (step.value && stillFits(step.value, underWay.mesh))) trees.set(underWay.mesh, step.value)
      roughly.delete(underWay.mesh)
      underWay = null
    } while (clock() < stopAt)
    return true
  }

  return Object.assign(cast, { still, buildAhead })
}
