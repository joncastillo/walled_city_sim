// Cheap motion for anything that hangs: garments, curtains, towels, sheets and valances. Gusts travel downwind and
// stir one piece after another, a character who walks in drapes the cloth round their body, and it swings back and
// settles. Mark a piece with suspend() or drape() while the scene is built, then call fabricMotion() once after
// static batching. See docs/shared-code.md.
//
// The model: cloth hangs from its pinned top edge. A small grid of points over each piece (columns across, a few
// rows down) says how far the cloth there is out of its plane ('push') and along it ('slide'). Wind is worked out
// directly from the time, so a calm piece is exactly as modelled; bodies drive damped springs on the grid. Every
// vertex reads the grid, then is moved out of any body it would be inside and stopped at any wall beside it.
import * as T from 'three'
import { entities } from './entities'

type Fabric = { pinned: number, breeze: number, heft: number }
// How hard it blows, 0 for the usual light breeze and 1 for a full storm. Weather sets it each frame.
export const wind = { force: 0 }

// How far a point of cloth can swing out of its plane: never more than 'mostSway' metres, and never more than
// 'swayShare' of its free length below the pinned edge.
const mostSway = .5, swayShare = .9
// Swinging out by 'bend' lifts a point by free - sqrt(free^2 - bend^2). With the two limits above that is at
// most this share of the room the piece has to swing in.
const liftShare = 1 / swayShare - Math.sqrt(1 / swayShare ** 2 - 1)
// How far cloth dragged by a walker can slide along its own length.
const mostSlide = .18
// Rows of the grid from the pinned edge to the hem.
const rows = 6

// Marks every mesh under root as one hanging piece. pinned is the height in metres below the top that stays put.
// breeze is how far its hem stirs, in metres. heft is its weight: 1 for a shirt, about 2 for a wet towel, sheet or
// denim (slower, smaller swings), below 1 for net and other thin stuff.
export function suspend(root: T.Object3D, _width: number, _drop: number, pinned = .035, breeze = .02, heft = 1) {
  root.userData.fabric = { pinned, breeze, heft } satisfies Fabric
  root.userData.live = true
  root.traverse(o => { if (o instanceof T.Mesh) o.geometry.userData.live = true })
}

// Marks the cloth among a prop's meshes, leaving its rail, wire and pegs still. The cloth moves into its own group.
export function drape(prop: T.Object3D, isCloth: (mesh: T.Mesh) => boolean, pinned = .05, breeze = .012, heft = 1) {
  prop.updateWorldMatrix(true, true)
  const found: T.Mesh[] = []
  // Cloth a part inside has already marked is left in its own group.
  const marked = (o: T.Object3D) => {
    for (let p: T.Object3D | null = o; p && p !== prop; p = p.parent) if (p.userData.fabric) return true
    return false
  }
  prop.traverse(o => { if (o instanceof T.Mesh && !(o instanceof T.SkinnedMesh) && !marked(o) && isCloth(o)) found.push(o) })
  if (!found.length) return
  const cloth = new T.Group()
  cloth.name = 'hanging cloth'
  prop.add(cloth)
  for (const mesh of found) {
    mesh.userData.doc ??= mesh.parent?.userData.doc
    cloth.attach(mesh)
  }
  suspend(cloth, 0, 0, pinned, breeze, heft)
}

// Long triangles cannot bend round a body, so split every edge longer than `limit` metres.
function refine(source: T.BufferGeometry, world: T.Matrix4, limit = .16) {
  const names = Object.keys(source.attributes)
  const data = names.map(name => {
    const a = source.getAttribute(name)
    const out: number[] = []
    for (let i = 0; i < a.count; i++) for (let c = 0; c < a.itemSize; c++) out.push(a.getComponent(i, c))
    return { name, size: a.itemSize, out }
  })
  const position = data.find(d => d.name === 'position')!
  let index = source.index ? Array.from(source.index.array) : Array.from({ length: source.getAttribute('position').count }, (_, i) => i)
  const a = new T.Vector3(), b = new T.Vector3()
  for (let pass = 0; pass < 6; pass++) {
    const made = new Map<string, number>()
    const middle = (i: number, j: number) => {
      const key = i < j ? i + ',' + j : j + ',' + i
      let m = made.get(key)
      if (m !== undefined) return m
      a.fromArray(position.out, i * 3).applyMatrix4(world)
      b.fromArray(position.out, j * 3).applyMatrix4(world)
      if (a.distanceTo(b) <= limit) m = -1
      else {
        m = position.out.length / 3
        for (const d of data) for (let c = 0; c < d.size; c++) d.out.push((d.out[i * d.size + c] + d.out[j * d.size + c]) / 2)
      }
      made.set(key, m)
      return m
    }
    const next: number[] = []
    let split = false
    for (let t = 0; t < index.length; t += 3) {
      const v = [index[t], index[t + 1], index[t + 2]]
      const m = [middle(v[0], v[1]), middle(v[1], v[2]), middle(v[2], v[0])]
      const count = m.filter(x => x >= 0).length
      if (!count) { next.push(...v); continue }
      split = true
      if (count === 3) next.push(v[0], m[0], m[2], m[0], v[1], m[1], m[2], m[1], v[2], m[0], m[1], m[2])
      else {
        // Turn the triangle so its first edge is split and, with two splits, its second.
        let r = 0
        while (!(m[r] >= 0 && (count === 1 || m[(r + 1) % 3] >= 0))) r++
        const [p, q, s] = [v[r], v[(r + 1) % 3], v[(r + 2) % 3]], x = m[r], y = m[(r + 1) % 3]
        if (count === 1) next.push(p, x, s, x, q, s)
        else next.push(x, q, y, p, x, y, p, y, s)
      }
    }
    index = next
    if (!split) break
  }
  const geometry = new T.BufferGeometry()
  for (const d of data) geometry.setAttribute(d.name, new T.Float32BufferAttribute(d.out, d.size))
  geometry.setIndex(index)
  geometry.userData = { ...source.userData, live: true }
  return geometry
}

// One mesh's share of a piece. Only the vertices below the pinned edge are listed, as they alone move.
type Part = { geometry: T.BufferGeometry, p: T.BufferAttribute, rest: Float32Array,
  // The piece's out, across and up directions in the mesh's own frame.
  out: T.Vector3, across: T.Vector3, up: T.Vector3,
  ids: Uint32Array,
  // Per vertex, in the piece's frame: across, out of the plane, and length of free cloth above it.
  u: Float32Array, n: Float32Array, free: Float32Array,
  // Where it sits in the grid: the point up and left of it, and how far it is toward the next column and row.
  cell: Uint16Array, right: Float32Array, down: Float32Array,
  // The least length of free cloth over any vertex, which bounds how far up the part's box must reach.
  highest: number }
type Grid = { push: Float32Array, pushSpeed: Float32Array, slide: Float32Array, slideSpeed: Float32Array,
  // What a body asks of each point, and what each point shows after the wind is added.
  want: Float32Array, drag: Float32Array, bend: Float32Array, shift: Float32Array }
// How one body stands to one piece: which way it pushes the cloth, and whether it has gone too far through for
// the cloth to stay ahead of it, so that the cloth slides back over its head and shoulders.
type Contact = { side: number, over: boolean }
type Touch = Contact & { u: number, n: number, radius: number, head: number, feet: number, height: number,
  alongSpeed: number, outSpeed: number }
type Piece = { centre: T.Vector3, across: T.Vector3, out: T.Vector3, top: number, width: number, drop: number,
  pinned: number, breeze: number, heft: number, phase: number, mean: number, columns: number, grid: Grid,
  // Room to swing toward +out and -out for each column, and how open to the wind the spot is.
  ahead: Float32Array, behind: Float32Array, exposure: number,
  parts: Part[], contacts: Map<Actor, Contact>, last: number, root: T.Object3D,
  size: number, sphere: T.Sphere, bent: boolean,
  // Exactly as modelled: nothing to write until something moves it.
  still: boolean, sprung: boolean }
type Actor = { node: T.Object3D, radius: number, height: number, upright: boolean, at: T.Vector3, shown: boolean,
  moved: boolean, vx: number, vz: number }

// Meshes under one root that hang apart (two curtains in one model) each get their own frame.
function islands(root: T.Object3D, limit: number) {
  type Island = { box: T.Box3, mesh: T.Mesh, ids: number[] }
  const found: Island[] = [], v = new T.Vector3()
  root.traverse(o => {
    if (!(o instanceof T.Mesh) || o instanceof T.SkinnedMesh || o instanceof T.InstancedMesh) return
    // Cloned props can share the original geometry.
    const geometry = o.geometry = refine(o.geometry, o.matrixWorld, limit)
    const count = geometry.getAttribute('position').count, index = geometry.index!
    const parent = Array.from({ length: count }, (_, i) => i)
    const find = (i: number): number => { while (parent[i] !== i) i = parent[i] = parent[parent[i]]; return i }
    for (let t = 0; t < index.count; t += 3) for (const k of [1, 2]) parent[find(index.getX(t + k))] = find(index.getX(t))
    const own = new Map<number, Island>()
    for (let i = 0; i < count; i++) {
      const at = find(i)
      let island = own.get(at)
      if (!island) own.set(at, island = { box: new T.Box3(), mesh: o, ids: [] })
      island.ids.push(i)
      island.box.expandByPoint(v.fromBufferAttribute(geometry.getAttribute('position') as T.BufferAttribute, i).applyMatrix4(o.matrixWorld))
    }
    found.push(...own.values())
  })
  let groups = found.map(i => ({ box: i.box.clone().expandByScalar(.025), members: [i] }))
  for (let merged = true; merged;) {
    merged = false
    const next: typeof groups = []
    for (const g of groups) {
      const into = next.find(n => n.box.intersectsBox(g.box))
      if (into) { into.box.union(g.box); into.members.push(...g.members); merged = true }
      else next.push(g)
    }
    groups = next
  }
  return groups
}

const newGrid = (size: number): Grid => ({ push: new Float32Array(size), pushSpeed: new Float32Array(size),
  slide: new Float32Array(size), slideSpeed: new Float32Array(size), want: new Float32Array(size),
  drag: new Float32Array(size), bend: new Float32Array(size), shift: new Float32Array(size) })

function pieces(root: T.Object3D, { pinned, breeze, heft }: Fabric, limit: number) {
  root.updateWorldMatrix(true, true)
  // Where a mesh's points lie before any motion: one copy for the whole mesh, shared by its parts and only
  // read. A bead curtain is hundreds of parts, and a copy for each part held 186 MB on a phone (2026-12-24).
  const restPlaces = new Map<T.BufferGeometry, Float32Array>()
  return islands(root, limit).map(({ box, members }): Piece => {
    // The frame follows the cloth's own direction: the longer horizontal axis of its points.
    const points: T.Vector3[] = []
    for (const m of members) {
      const p = m.mesh.geometry.getAttribute('position') as T.BufferAttribute
      for (const i of m.ids) points.push(new T.Vector3().fromBufferAttribute(p, i).applyMatrix4(m.mesh.matrixWorld))
    }
    const mid = points.reduce((s, p) => s.add(p), new T.Vector3()).divideScalar(points.length)
    let xx = 0, xz = 0, zz = 0
    for (const p of points) { const x = p.x - mid.x, z = p.z - mid.z; xx += x * x; xz += x * z; zz += z * z }
    const turn = .5 * Math.atan2(2 * xz, xx - zz)
    const across = new T.Vector3(Math.cos(turn), 0, Math.sin(turn)), out = new T.Vector3(-across.z, 0, across.x)
    let low = Infinity, high = -Infinity
    for (const p of points) { const u = p.x * across.x + p.z * across.z; low = Math.min(low, u); high = Math.max(high, u) }
    const centre = mid.clone()
    centre.addScaledVector(across, (low + high) / 2 - mid.dot(across))
    const top = box.max.y - .025, width = high - low, drop = Math.max(.1, top - box.min.y - .025)
    const held = Math.min(pinned, drop * .4)
    const columns = Math.max(2, Math.min(16, Math.ceil(width / .11) + 1))
    let mean = 0
    const parts: Part[] = members.map(m => {
      const geometry = m.mesh.geometry, p = geometry.getAttribute('position') as T.BufferAttribute
      let rest = restPlaces.get(geometry)
      if (!rest) restPlaces.set(geometry, rest = p.array.slice() as Float32Array)
      const ids: number[] = [], u: number[] = [], n: number[] = [], free: number[] = []
      const cell: number[] = [], right: number[] = [], down: number[] = []
      let highest = drop
      const v = new T.Vector3()
      for (const id of m.ids) {
        v.fromBufferAttribute(p, id).applyMatrix4(m.mesh.matrixWorld).sub(centre)
        const along = v.dot(across), off = v.dot(out), loose = top - centre.y - v.y - held
        mean += off / points.length
        highest = Math.min(highest, Math.max(0, loose))
        if (loose <= 0) continue
        const c = T.MathUtils.clamp((along / width + .5) * (columns - 1), 0, columns - 1.001)
        const r = T.MathUtils.clamp(loose / (drop - held) * (rows - 1), 0, rows - 1.001)
        ids.push(id); u.push(along); n.push(off); free.push(loose)
        cell.push((r | 0) * columns + (c | 0)); right.push(c % 1); down.push(r % 1)
      }
      const back = new T.Matrix3().setFromMatrix4(m.mesh.matrixWorld).invert()
      return { geometry, p, rest, highest,
        out: out.clone().applyMatrix3(back), across: across.clone().applyMatrix3(back),
        up: new T.Vector3(0, 1, 0).applyMatrix3(back),
        ids: Uint32Array.from(ids), u: Float32Array.from(u), n: Float32Array.from(n), free: Float32Array.from(free),
        cell: Uint16Array.from(cell), right: Float32Array.from(right), down: Float32Array.from(down) }
    })
    centre.y = top
    const sphere = box.getBoundingSphere(new T.Sphere())
    sphere.radius += .3
    return { centre, across, out, top, width, drop, pinned: held, breeze, heft, mean, columns, parts, root,
      size: members.reduce((sum, m) => sum + m.ids.length, 0), sphere, bent: false, still: true, sprung: false,
      phase: centre.x * 2.2 + centre.z * 1.7, contacts: new Map(), last: -1, exposure: 1,
      grid: newGrid(columns * rows),
      ahead: new Float32Array(columns).fill(mostSway), behind: new Float32Array(columns).fill(mostSway) }
  })
}

const moving = (o: T.Object3D) => { for (let p: T.Object3D | null = o; p; p = p.parent) if (p.userData.live) return true; return false }
const shown = (o: T.Object3D) => { for (let p: T.Object3D | null = o; p; p = p.parent) if (!p.visible) return false; return true }

// Calls visit with a key for every grid square a range of x, y and z touches.
const cell = 2
function cells(box: T.Box3, flat: boolean, visit: (key: number) => void) {
  for (let x = Math.floor(box.min.x / cell); x <= Math.floor(box.max.x / cell); x++)
    for (let y = flat ? 0 : Math.floor(box.min.y / cell); y <= (flat ? 0 : Math.floor(box.max.y / cell)); y++)
      for (let z = Math.floor(box.min.z / cell); z <= Math.floor(box.max.z / cell); z++) visit(x + 512 * (y + 512 * z))
}
function file(grid: Map<number, Piece[]>, key: number, piece: Piece) {
  const list = grid.get(key)
  if (list) list.push(piece)
  else grid.set(key, [piece])
}

// Wind is free on a roof and weak down in the lanes; anything under a ceiling or a slab barely stirs.
const sheltered = .3
const openness = (height: number) => T.MathUtils.clamp(.9 + (height - 3) / 12, .9, 2.4)
// How far above a piece a floor or ceiling still counts as cover.
const coverReach = 3.5

// Studies what stands still round each piece: how far each column may swing before it meets a wall, a cupboard or
// a bed end, and whether something overhead shuts out the wind.
function surroundings(scene: T.Scene, all: Piece[]) {
  const reach = mostSway
  const spaces = all.map(piece => new T.Box3().setFromCenterAndSize(
    new T.Vector3(piece.centre.x, piece.top - piece.drop / 2, piece.centre.z),
    new T.Vector3(piece.width + 2 * reach, piece.drop, piece.width + 2 * reach)))
  // Pieces by the square of space they swing in, so each triangle is tried against only those close to it.
  const near3 = new Map<number, Piece[]>(), below = new Map<number, Piece[]>(), whole = new T.Box3()
  all.forEach((piece, i) => {
    piece.exposure = openness(piece.top)
    whole.union(spaces[i])
    cells(spaces[i], false, key => file(near3, key, piece))
    cells(spaces[i], true, key => file(below, key, piece))
  })
  const columnsAbove = spaces.map(space => space.clone().expandByVector(new T.Vector3(0, coverReach, 0)))
  whole.max.y += coverReach
  const tri = new T.Box3(), near = new Set<Piece>()
  const bounds = new T.Box3(), v = [new T.Vector3(), new T.Vector3(), new T.Vector3()], w = new T.Vector3(), face = new T.Triangle()
  // A level face over a piece's middle covers it.
  const covers = () => {
    const [a, b, c] = v
    cells(tri, true, key => below.get(key)?.forEach(piece => {
      const { x, z } = piece.centre
      if (piece.exposure === sheltered || tri.min.y < piece.top + .12 || tri.min.y > piece.top + coverReach) return
      const s = (b.x - a.x) * (z - a.z) - (b.z - a.z) * (x - a.x)
      const t = (c.x - b.x) * (z - b.z) - (c.z - b.z) * (x - b.x)
      const r = (a.x - c.x) * (z - c.z) - (a.z - c.z) * (x - c.x)
      if (s >= 0 && t >= 0 && r >= 0 || s <= 0 && t <= 0 && r <= 0) piece.exposure = sheltered
    }))
  }
  scene.traverse(o => {
    if (!(o instanceof T.Mesh) || o instanceof T.SkinnedMesh || o instanceof T.InstancedMesh || moving(o)) return
    const g = o.geometry, p = g.getAttribute('position') as T.BufferAttribute | undefined
    if (!p?.array.length) return
    if (!g.boundingBox) g.computeBoundingBox()
    bounds.copy(g.boundingBox!).applyMatrix4(o.matrixWorld)
    if (!whole.intersectsBox(bounds) || !columnsAbove.some(space => space.intersectsBox(bounds))) return
    const index = g.index, count = index ? index.count : p.count
    for (let t = 0; t < count; t += 3) {
      for (let k = 0; k < 3; k++) v[k].fromBufferAttribute(p, index ? index.getX(t + k) : t + k).applyMatrix4(o.matrixWorld)
      tri.makeEmpty().expandByPoint(v[0]).expandByPoint(v[1]).expandByPoint(v[2])
      const low = tri.min.y, high = tri.max.y, spread = tri.max.x - tri.min.x + tri.max.z - tri.min.z
      if (high - low < .2 && spread > .5 && spread < 40) covers()
      near.clear()
      // A very large face would cover many cells; test it against every piece.
      if (spread + high - low > 3 * cell) for (const piece of all) near.add(piece)
      else cells(tri, false, key => near3.get(key)?.forEach(piece => near.add(piece)))
      let flat: boolean | undefined
      for (const piece of near) {
        // Leave out the rail and pegs at the top, and floors and ceilings.
        if (high < piece.top - piece.drop + .05 || low > piece.top - .14) continue
        let u0 = Infinity, u1 = -Infinity, n0 = Infinity, n1 = -Infinity
        for (let k = 0; k < 3; k++) {
          w.copy(v[k]).sub(piece.centre)
          const u = w.dot(piece.across), n = w.dot(piece.out) - piece.mean
          u0 = Math.min(u0, u); u1 = Math.max(u1, u); n0 = Math.min(n0, n); n1 = Math.max(n1, n)
        }
        if (u1 < -piece.width / 2 || u0 > piece.width / 2 || n0 > reach || n1 < -reach || n0 < .015 && n1 > -.015) continue
        // Wire, hangers, rings and pegs are fittings, not obstacles: only broad faces count.
        flat ??= face.set(v[0], v[1], v[2]).getArea() < .004 || Math.abs(face.getNormal(w).y) > .75
        if (flat) continue
        const step = piece.width / (piece.columns - 1)
        const from = Math.max(0, Math.ceil((u0 + piece.width / 2) / step - .5))
        const to = Math.min(piece.columns - 1, Math.floor((u1 + piece.width / 2) / step + .5))
        for (let c = from; c <= to; c++) {
          if (n0 > 0) piece.ahead[c] = Math.min(piece.ahead[c], Math.max(0, n0 - .02))
          else piece.behind[c] = Math.min(piece.behind[c], Math.max(0, -n1 - .02))
        }
      }
    }
  })
}

// ---- Wind ----

// It comes from one quarter. A gust is a patch of harder air that travels downwind, so pieces along a line answer
// one after another, with calm between.
const downwind = { x: .8, z: .6 }, gustSpeed = 2.1
// 0 in a calm spell, up to 1 at the height of a gust, at a place 'along' metres downwind.
function gustAt(along: number, time: number) {
  const s = along - gustSpeed * time
  const air = .62 * Math.sin(s * .83) + .38 * Math.sin(s * .31 + 1.9)
  const g = Math.max(0, air + .2) / 1.2
  return g * g * (3 - 2 * g)
}

// World-space acceleration at a moving piece of clothing or hair. Share the
// direction and travelling gust with the laundry. The caller supplies shelter.
export function airAt(out: [number, number, number], time: number, x: number, z: number, open: number, storm: number) {
  const gust = gustAt(x * downwind.x + z * downwind.z, time)
  const push = open * gust * 1.8 + storm * (8 + 9 * gust)
  out[0] = downwind.x * push
  out[1] = 0
  out[2] = downwind.z * push
}

// Writes the grid's out-of-plane place under this moment's wind into bend. Returns false in a dead calm.
function blowOn(piece: Piece, time: number, flutters: boolean) {
  const { columns, width, centre, across, out, heft, breeze, grid, exposure, phase } = piece
  const blow = wind.force, slow = Math.sqrt(heft)
  const face = out.x * downwind.x + out.z * downwind.z
  const start = centre.x * downwind.x + centre.z * downwind.z, run = across.x * downwind.x + across.z * downwind.z
  let stirred = false
  for (let c = 0; c < columns; c++) {
    const at = c / (columns - 1) - .5, along = start + run * at * width
    // A heavy piece takes longer to get going.
    const gust = gustAt(along, time - .22 * heft)
    const calm = gust <= 0 && blow <= 0
    const light = Math.min(.22, breeze * exposure * 3 * gust / heft)
    const storm = blow * breeze * (9 * gust + 8) * Math.max(.5, Math.min(1, exposure)) / slow
    const force = light + storm
    // The middle bellies out; the free edges flutter most.
    const belly = 1 + .35 * Math.cos(at * Math.PI), edge = 1 + 4.8 * at * at
    const twist = 1.1 * at * Math.sin(time * 1.3 / slow + phase)
    for (let r = 0; r < rows; r++) {
      const share = r / (rows - 1), weight = share * Math.sqrt(share)
      let bend = 0
      if (!calm && r) {
        stirred = true
        // The ripple runs down the cloth, so the hem answers after the middle.
        const ripple = Math.sin(time * 2.6 / slow - share * 2.4 + along * 3.1 + phase)
        bend = force * weight * (belly * (.75 * face + (.75 - .3 * Math.abs(face)) * ripple) + twist)
        if (flutters) bend += force * .3 / heft * share * share * edge *
          Math.sin(time * (9 + blow * 7) / slow - share * 5 + c * 1.9 + phase)
      }
      grid.bend[r * columns + c] = bend
    }
  }
  return stirred
}

// ---- Bodies ----

// A standing figure's half width at a share of its height: legs in stride, hips and hanging arms, shoulders, head.
const profile = [[0, 1.4], [.42, 1.3], [.52, 1.28], [.76, 1.34], [.86, .82], [1, .72]]
function girth(touch: { radius: number, height: number }, above: number, upright = true) {
  if (!upright) return touch.radius
  const share = above / touch.height
  let i = 1
  while (i < profile.length - 1 && profile[i][0] < share) i++
  const [a, wa] = profile[i - 1], [b, wb] = profile[i]
  return touch.radius * T.MathUtils.lerp(wa, wb, T.MathUtils.clamp((share - a) / (b - a), 0, 1))
}
// The widest any part of a body reaches.
const widest = (actor: Actor) => actor.radius * (actor.upright ? 1.4 : 1)

// How far out of plane the cloth can be carried by a body before it slides over it.
const carry = (piece: Piece) => Math.min(mostSway, piece.drop * .75)

// Finds the bodies in reach of a piece, and which way each one pushes it.
function touches(piece: Piece, actors: Actor[]) {
  const { width, drop, pinned, centre, across, out, contacts } = piece
  const found: (Touch & { upright: boolean })[] = [], limit = carry(piece)
  for (const actor of actors) {
    const x = actor.at.x - centre.x, z = actor.at.z - centre.z
    const u = x * across.x + z * across.z, n = x * out.x + z * out.z - piece.mean, r = widest(actor)
    // Depth below the top of the body's head and feet.
    const head = piece.top - actor.at.y - actor.height, feet = piece.top - actor.at.y
    if (!actor.shown || head > drop || feet < pinned || Math.abs(u) > width / 2 + r + .06 ||
      Math.abs(n) > (contacts.has(actor) ? limit + r : r + .06)) { contacts.delete(actor); continue }
    const alongSpeed = actor.vx * across.x + actor.vz * across.z, outSpeed = actor.vx * out.x + actor.vz * out.z
    let contact = contacts.get(actor)
    if (!contact) {
      // Cloth goes the way the body is moving; a body standing in it parts it away from itself.
      const side = Math.abs(outSpeed) > .25 ? Math.sign(outSpeed) : n > 0 ? -1 : 1
      contacts.set(actor, contact = { side, over: false })
    }
    if (contact.side * n > limit - r) contact.over = true
    // Striding arms and legs reach further than a standing body.
    const stride = actor.upright ? 1 + Math.min(.3, Math.hypot(actor.vx, actor.vz) * .22) : 1
    found.push({ ...contact, u, n, radius: actor.radius * stride, head, feet, height: actor.height, upright: actor.upright,
      alongSpeed, outSpeed })
  }
  return found
}

// What the bodies ask of each grid point: hold the cloth out past themselves, and drag it along with them.
function wrap(piece: Piece, found: ReturnType<typeof touches>) {
  const { columns, width, drop, pinned, grid } = piece
  const { want, drag } = grid, gap = width / (columns - 1), limit = carry(piece)
  want.fill(0)
  drag.fill(0)
  for (const t of found) {
    if (t.over) continue
    // Where the cloth meets the body: head, shoulders and hips, as depths below the top.
    const meets = [.93, .72, .42].map(share => {
      const depth = t.feet - share * t.height
      return { depth, radius: girth(t, share * t.height, t.upright) }
    }).filter(m => m.depth > pinned && m.depth < drop + .1)
    // A low line: the cloth meets the body at its hem.
    if (!meets.length) meets.push({ depth: drop, radius: girth(t, t.feet - drop, t.upright) })
    const past = t.side * t.n + Math.max(0, t.side * t.outSpeed) * .07
    for (let c = 0; c < columns; c++) {
      const beside = Math.max(0, Math.abs(c * gap - width / 2 - t.u) - gap / 2)
      for (const { depth, radius } of meets) {
        // Past the body's side the cloth eases back over a hand's breadth or two.
        const need = beside < radius ? past + Math.sqrt(radius * radius - beside * beside) + .015
          : past * Math.max(0, 1 - (beside - radius) / .35) ** 2
        const near = Math.max(0, 1 - beside / (radius + .3))
        for (let r = 1; r < rows; r++) {
          const at = pinned + r / (rows - 1) * (drop - pinned), i = r * columns + c
          // A straight fall from the pegs to the body, and below it the cloth hangs on down.
          const hang = at < depth ? (at - pinned) / (depth - pinned) : 1 - .15 * Math.min(1, (at - depth) / .6)
          const out = t.side * Math.min(limit, need * hang)
          if (need > 0 && Math.abs(out) > Math.abs(want[i])) want[i] = out
          if (past > -radius) {
            const along = T.MathUtils.clamp(t.alongSpeed * .12, -mostSlide, mostSlide) * near * Math.min(1, hang)
            if (Math.abs(along) > Math.abs(drag[i])) drag[i] = along
          }
        }
      }
    }
  }
}

// Damped springs from where the grid points are to where the bodies want them. Loose enough to swing past rest.
// Returns whether anything is still off rest.
function spring(piece: Piece, dt: number) {
  const { columns, heft, grid } = piece
  const { push, pushSpeed, slide, slideSpeed, want, drag } = grid
  const steps = Math.max(1, Math.ceil(dt / .017)), h = dt / steps
  let live = false
  for (let r = 1; r < rows; r++) {
    // Lower cloth answers later, so the hem trails and swings on after the top has stopped.
    const loose = (1 - .45 * r / (rows - 1)) / heft
    for (let c = 0; c < columns; c++) {
      const i = r * columns + c, held = want[i] !== 0
      const stiff = held ? 190 * loose : 55 * loose, damp = held ? 17 * Math.sqrt(loose) : 4.6 * Math.sqrt(loose)
      let x = push[i], v = pushSpeed[i], y = slide[i], s = slideSpeed[i]
      for (let k = 0; k < steps; k++) {
        v += ((want[i] - x) * stiff - damp * v) * h
        x += v * h
        s += ((drag[i] - y) * 45 * loose - 6 * s) * h
        y += s * h
      }
      if (!held && Math.abs(x) < .001 && Math.abs(v) < .01) x = v = 0
      if (!drag[i] && Math.abs(y) < .001 && Math.abs(s) < .01) y = s = 0
      push[i] = x; pushSpeed[i] = v; slide[i] = y; slideSpeed[i] = s
      if (x || v || y || s) live = true
    }
  }
  return live
}

// ---- Vertices ----

// A smooth step from 0 to 1.
const ease = (v: number) => v <= 0 ? 0 : v >= 1 ? 1 : v * v * (3 - 2 * v)
// How far to each side of a body the cloth is drawn up as it slides over.
const wide = .45

// Moves every loose vertex to what the grid says, then out of the bodies and short of the walls.
function shape(piece: Piece, found: ReturnType<typeof touches>) {
  const { columns, ahead, behind, pinned, top, grid, mean } = piece
  const { bend, shift } = grid, limit = carry(piece)
  for (const part of piece.parts) {
    const { p, rest, ids, u, n, free, cell, right, down, out, across, up } = part, array = p.array as Float32Array
    for (let k = 0; k < ids.length; k++) {
      const a = cell[k], b = a + columns, f = right[k], g = down[k], loose = free[k]
      const upper = bend[a] + (bend[a + 1] - bend[a]) * f
      let x = upper + (bend[b] + (bend[b + 1] - bend[b]) * f - upper) * g
      const high = shift[a] + (shift[a + 1] - shift[a]) * f
      let along = high + (shift[b] + (shift[b + 1] - shift[b]) * f - high) * g
      // The wall beside the nearest column. surroundings() measured it, and boxTheMotion() relies on these limits.
      const column = a % columns + (f < .5 ? 0 : 1), most = loose * swayShare
      const front = Math.min(ahead[column], most), rear = -Math.min(behind[column], most)
      x = x > front ? front : x < rear ? rear : x
      const slip = Math.min(mostSlide, loose * .5)
      along = along > slip ? slip : along < -slip ? -slip : along
      let lift = 0
      for (const t of found) {
        // Depth below the top, and so which part of the body is level with this point.
        const depth = loose + pinned
        if (depth < t.head || depth > t.feet) continue
        const radius = girth(t, t.feet - depth, t.upright), du = u[k] + along - t.u
        if (Math.abs(du) >= radius + wide) continue
        const off = t.n + mean - n[k]
        let cover = 0
        if (t.over) {
          // Sliding back over the shoulders and head. Cloth well to the side is drawn up too, so none of it tears.
          // It goes by where the body stands, not by where each point has swung to, or the hem comes up ragged.
          cover = ease(1 - (Math.abs(du) - radius) / wide) * ease(1 - (Math.abs(off) - radius - .12) / .28)
        } else if (radius - Math.hypot(du, x - off) > 0) {
          // Wrapped: pushed out ahead of the body.
          const need = t.side * off + Math.sqrt(Math.max(0, radius * radius - du * du)) + .012
          if (t.side * x < need) x = Math.max(rear, Math.min(front, t.side * Math.min(need, limit)))
          // Where it cannot get out of the way, it rides up over the body instead.
          cover = ease((radius - Math.hypot(du, x - off) - .01) / .05)
        }
        if (cover) lift = Math.max(lift, Math.min(loose, Math.max(0, depth - t.head) * .96 + .03) * cover)
      }
      lift = Math.max(lift, loose - Math.sqrt(loose * loose - x * x))
      const i = ids[k] * 3
      array[i] = rest[i] + out.x * x + across.x * along + up.x * lift
      array[i + 1] = rest[i + 1] + out.y * x + across.y * along + up.y * lift
      array[i + 2] = rest[i + 2] + out.z * x + across.z * along + up.z * lift
    }
    p.needsUpdate = true
  }
}

// Moves one piece on to this moment. 'fine' is off for a piece that is only updated now and then, which would
// show a flutter as a jitter.
function step(piece: Piece, time: number, dt: number, actors: Actor[], fine: boolean) {
  const found = actors.length ? touches(piece, actors) : []
  const { grid } = piece
  const windy = blowOn(piece, time, fine)
  if (found.length || piece.sprung) {
    wrap(piece, found)
    piece.sprung = spring(piece, dt)
  }
  if (!windy && !piece.sprung && !found.length && piece.still) return false
  for (let i = 0; i < grid.bend.length; i++) {
    // Wind does not blow cloth back into the body that is holding it.
    grid.bend[i] = grid.want[i] ? grid.push[i] : grid.bend[i] + grid.push[i]
    grid.shift[i] = grid.slide[i]
  }
  shape(piece, found)
  piece.still = !windy && !piece.sprung && !found.length
  return true
}

// Makes each cloth mesh's box hold every place step() can put its points, and says so on the geometry with
// userData.boxHoldsMotion. A mesh whose box cannot show in a picture can then be left out of it, like any
// still mesh. Without this, cloth is drawn whenever it is roughly in view, also behind walls.
//
// shape() moves a point from its rest place along the piece's 'out' direction by no more than the room the piece
// has on either side, along 'across' by no more than mostSlide, and up: by at most liftShare of that room from the
// swing, or over a body, never higher than the pinned edge. Call this while the points are at rest and the room to
// swing is known.
function boxTheMotion(all: Piece[]) {
  const grow = new T.Vector3()
  const growth = new Map<T.BufferGeometry, { both: T.Vector3, up: T.Vector3 }>()
  for (const piece of all) {
    const sway = Math.max(...piece.ahead, ...piece.behind), lift = sway * liftShare
    for (const { geometry, out, across, up, highest } of piece.parts) {
      grow.set(Math.abs(out.x) * sway + Math.abs(across.x) * mostSlide + Math.abs(up.x) * lift,
        Math.abs(out.y) * sway + Math.abs(across.y) * mostSlide + Math.abs(up.y) * lift,
        Math.abs(out.z) * sway + Math.abs(across.z) * mostSlide + Math.abs(up.z) * lift)
      // A mesh with two pieces of cloth takes the larger growth of the two.
      let most = growth.get(geometry)
      if (!most) growth.set(geometry, most = { both: new T.Vector3(), up: new T.Vector3() })
      most.both.max(grow)
      if (highest * up.length() > most.up.length()) most.up.copy(up).multiplyScalar(highest)
    }
  }
  const raised = new T.Box3()
  for (const [geometry, { both, up }] of growth) {
    geometry.computeBoundingBox()
    const box = geometry.boundingBox!
    raised.copy(box).translate(up)
    box.union(raised)
    // A millimetre more, for rounding where the points are stored.
    box.expandByVector(both.addScalar(.001))
    geometry.userData.boxHoldsMotion = true
  }
}

// Still swinging from a touch, or someone close enough to touch it is on the move. Cloth resting against a person
// who sits still has settled and waits its turn like the rest.
function stirred(piece: Piece, actors: Actor[]) {
  if (piece.sprung && (piece.grid.pushSpeed.some(s => Math.abs(s) > .02) || piece.grid.slideSpeed.some(s => Math.abs(s) > .02)))
    return true
  return actors.some(a => a.moved && a.shown && a.at.y < piece.top && a.at.y + a.height > piece.top - piece.drop &&
    Math.hypot(a.at.x - piece.centre.x, a.at.z - piece.centre.z) < piece.width / 2 + widest(a) + .1)
}

// Follows where each character is and how fast it goes.
function follow(actors: Actor[], player: T.Object3D, dt: number) {
  for (const actor of actors) {
    const { x, y, z } = actor.at
    actor.node.getWorldPosition(actor.at)
    const dx = actor.at.x - x, dz = actor.at.z - z
    actor.moved = Math.abs(dx) + Math.abs(actor.at.y - y) + Math.abs(dz) > .002
    // A jump to another place is not a speed.
    const jumped = Math.hypot(dx, dz) > .6 || dt <= 0
    actor.vx = jumped ? 0 : (actor.vx + dx / dt) / 2
    actor.vz = jumped ? 0 : (actor.vz + dz / dt) / 2
    // The player's model hides itself when the camera is inside it, and still pushes.
    actor.shown = actor.node === player || shown(actor.node)
  }
}

// Bind after the scene's static batching. Only cloth on the viewer's storey, in view and near is moved: within 8 m
// at 30 Hz, on phones 5 m at 15 Hz. Cloth being touched comes first; the rest takes its turn at the wind within a
// budget of points each time, without new normals, as it barely turns.
export function fabricMotion(scene: T.Scene, player: T.Object3D, viewer: T.Object3D, low: boolean) {
  const all: Piece[] = [], roots: T.Object3D[] = [], began = performance.now()
  scene.updateMatrixWorld()
  if (new URLSearchParams(globalThis.location?.search).get('cloth') !== 'off')
    scene.traverse(node => { if (node.userData.fabric) roots.push(node) })
  for (const root of roots) {
    // Phones take coarser cloth: fewer points to move.
    const own = pieces(root, root.userData.fabric, low ? .24 : .16)
    all.push(...own)
    // A tap on a towel or a shirt sets it swinging.
    root.userData.flick = () => { for (const piece of own) { piece.grid.pushSpeed.fill(.9, piece.columns); piece.sprung = true } }
  }
  const framed = performance.now()
  surroundings(scene, all)
  const cleared = performance.now()
  boxTheMotion(all)
  const geometries = new Set(all.flatMap(piece => piece.parts.map(part => part.geometry)))
  for (const g of geometries) {
    (g.getAttribute('position') as T.BufferAttribute).setUsage(T.DynamicDrawUsage)
    g.computeBoundingSphere()
    g.boundingSphere!.radius += .4
  }
  const known = new Map<T.Object3D, Actor>(), size = new T.Box3()
  function cast() {
    for (const { node, kind } of [...entities(scene, 'character'), { node: player, kind: 'person' }]) {
      if (!node || known.has(node)) continue
      size.setFromObject(node)
      const at = node.getWorldPosition(new T.Vector3())
      const tall = size.isEmpty() ? 1.3 : T.MathUtils.clamp(size.max.y - at.y, .2, 1.8)
      const animal = kind === 'animal'
      known.set(node, { node, radius: animal ? .09 : .17, height: tall, upright: !animal && tall > .9, at,
        shown: true, moved: false, vx: 0, vz: 0 })
    }
  }
  const eye = new T.Vector3()
  const stats = { pieces: all.length, active: 0, vertices: 0, ms: 0, worst: 0, frames: 0, total: 0,
    bindMs: Math.round(performance.now() - began),
    framesMs: Math.round(framed - began), wallsMs: Math.round(cleared - framed) }
  Object.assign(window, { clothStats: stats, clothPieces: all, clothActors: known })
  const range = low ? 5 : 8, every = 1 / (low ? 15 : 30), budget = low ? 2500 : 7000
  const view = new T.Frustum(), clip = new T.Matrix4()
  let cued = -10, last = -1
  return (time: number) => {
    if (time - cued > 5 || time < cued) { cued = time; cast() }
    const elapsed = time - last
    if (elapsed >= 0 && elapsed < every - .004) return
    last = time
    const started = performance.now(), actors = [...known.values()]
    follow(actors, player, elapsed > 0 && elapsed < .5 ? elapsed : 0)
    viewer.getWorldPosition(eye)
    const turned = new Set<T.BufferGeometry>(), idle: { piece: Piece, due: number }[] = []
    stats.active = stats.vertices = 0
    if (viewer instanceof T.Camera) view.setFromProjectionMatrix(clip.multiplyMatrices(viewer.projectionMatrix, viewer.matrixWorldInverse))
    const move = (piece: Piece, fine: boolean) => {
      const dt = Math.min(.066, Math.max(0, piece.last < 0 ? every : time - piece.last))
      piece.last = time
      if (!step(piece, time, dt, actors, fine)) return false
      stats.active++
      stats.vertices += piece.size
      return true
    }
    for (const piece of all) {
      const far = eye.distanceToSquared(piece.centre)
      if (eye.y > piece.top + 1.2 || eye.y < piece.top - piece.drop - 1.8 || far > range * range ||
        viewer instanceof T.Camera && !view.intersectsSphere(piece.sphere) || !shown(piece.root)) continue
      // The nearer a piece, the sooner its turn comes round again.
      if (!stirred(piece, actors)) { idle.push({ piece, due: (time - piece.last) / (1 + far / 6) }); continue }
      if (!move(piece, true)) continue
      piece.bent = true
      for (const part of piece.parts) turned.add(part.geometry)
    }
    idle.sort((a, b) => b.due - a.due)
    let spent = 0
    for (const { piece } of idle) {
      // On a phone a very fine piece does not sway on its own; it still gives way when touched.
      if (spent && spent + piece.size > budget || low && piece.size > 2 * budget && !piece.bent) continue
      // A piece in a calm spell costs next to nothing and leaves the budget to the others.
      if (!move(piece, time - piece.last < .12)) continue
      spent += piece.size
      // Once it has come to rest, its normals are made good.
      if (piece.bent) for (const part of piece.parts) turned.add(part.geometry)
      piece.bent = false
    }
    for (const g of turned) g.computeVertexNormals()
    stats.ms = performance.now() - started
    stats.total += stats.ms
    stats.frames++
    stats.worst = Math.max(stats.worst, stats.ms)
  }
}
