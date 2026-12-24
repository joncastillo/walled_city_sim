// Cheap motion for anything that hangs: garments, curtains, towels, sheets and valances. A piece sways in a light
// breeze, is pushed aside by any character who walks into it, and settles. Mark a piece with suspend() or drape()
// while the scene is built, then call fabricMotion() once after static batching. See docs/shared-code.md.
//
// The model: the cloth hangs from its top edge. Each column across its width is a damped spring that swings out
// of the plane, more the lower down. A body is an upright cylinder; no cloth point is left inside it. Nothing
// swings further than its own length allows, or into a wall or cupboard found beside it when the scene starts.
import * as T from 'three'
import { entities } from './entities'

type Fabric = { pinned: number, breeze: number }
// How hard it blows, 0 for the usual light breeze and 1 for a full storm. Weather sets it each frame.
export const wind = { force: 0 }

// How far a point of cloth can swing out of its plane: never more than 'mostSway' metres, and never more than
// 'swayShare' of its free length below the pinned edge.
const mostSway = .5, swayShare = .9
// Swinging out by 'bend' lifts a point by free - sqrt(free^2 - bend^2). With the two limits above that is at
// most this share of the room the piece has to swing in.
const liftShare = 1 / swayShare - Math.sqrt(1 / swayShare ** 2 - 1)

// Marks every mesh under root as one hanging piece. pinned is the height in metres below the top that stays put.
export function suspend(root: T.Object3D, _width: number, _drop: number, pinned = .035, breeze = .02) {
  root.userData.fabric = { pinned, breeze } satisfies Fabric
  root.userData.live = true
  root.traverse(o => { if (o instanceof T.Mesh) o.geometry.userData.live = true })
}

// Marks the cloth among a prop's meshes, leaving its rail, wire and pegs still. The cloth moves into its own group.
export function drape(prop: T.Object3D, isCloth: (mesh: T.Mesh) => boolean, pinned = .05, breeze = .012) {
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
  suspend(cloth, 0, 0, pinned, breeze)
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

type Part = { geometry: T.BufferGeometry, p: T.BufferAttribute, rest: Float32Array, back: T.Matrix3, ids: number[],
  // Per vertex, in the piece's frame: across, out of the plane, and depth below the top.
  u: Float32Array, n: Float32Array, d: Float32Array }
type Piece = { centre: T.Vector3, across: T.Vector3, out: T.Vector3, top: number, width: number, drop: number,
  pinned: number, breeze: number, phase: number, mean: number, push: Float32Array, speed: Float32Array,
  ahead: Float32Array, behind: Float32Array, parts: Part[], side: Map<Actor, number>, last: number, root: T.Object3D,
  size: number, sphere: T.Sphere, bent: boolean }
type Actor = { node: T.Object3D, radius: number, height: number, at: T.Vector3, shown: boolean, moved?: boolean }

// Meshes under one root that hang apart (two curtains in one model) each get their own frame.
function pieces(root: T.Object3D, { pinned, breeze }: Fabric, limit: number) {
  root.updateWorldMatrix(true, true)
  type Island = { box: T.Box3, mesh: T.Mesh, ids: number[] }
  const islands: Island[] = [], v = new T.Vector3()
  // Where a mesh's points lie before any motion: one copy for the whole mesh, shared by its parts and only
  // read. A bead curtain is hundreds of parts, and a copy for each part held 186 MB on a phone (2026-12-24).
  const restPlaces = new Map<T.BufferGeometry, Float32Array>()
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
    islands.push(...own.values())
  })
  let groups = islands.map(i => ({ box: i.box.clone().expandByScalar(.025), members: [i] }))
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
  return groups.map(({ box, members }): Piece => {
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
    const columns = Math.max(2, Math.min(16, Math.ceil(width / .11) + 1))
    let mean = 0
    const parts: Part[] = members.map(m => {
      const geometry = m.mesh.geometry, p = geometry.getAttribute('position') as T.BufferAttribute
      let rest = restPlaces.get(geometry)
      if (!rest) restPlaces.set(geometry, rest = p.array.slice() as Float32Array)
      const u = new Float32Array(m.ids.length), n = new Float32Array(m.ids.length), d = new Float32Array(m.ids.length)
      m.ids.forEach((id, k) => {
        v.fromBufferAttribute(p, id).applyMatrix4(m.mesh.matrixWorld).sub(centre)
        u[k] = v.dot(across); n[k] = v.dot(out); d[k] = top - centre.y - v.y
        mean += n[k] / points.length
      })
      return { geometry, p, rest, ids: m.ids, u, n, d, back: new T.Matrix3().setFromMatrix4(m.mesh.matrixWorld).invert() }
    })
    centre.y = top
    const sphere = box.getBoundingSphere(new T.Sphere())
    sphere.radius += .3
    return { centre, across, out, top, width, drop, pinned: Math.min(pinned, drop * .4), breeze, mean, parts, root,
      size: members.reduce((sum, m) => sum + m.ids.length, 0), sphere, bent: false,
      phase: centre.x * 2.2 + centre.z * 1.7, side: new Map(), last: -1,
      push: new Float32Array(columns), speed: new Float32Array(columns),
      ahead: new Float32Array(columns).fill(mostSway), behind: new Float32Array(columns).fill(mostSway) }
  })
}

const moving = (o: T.Object3D) => { for (let p: T.Object3D | null = o; p; p = p.parent) if (p.userData.live) return true; return false }
const shown = (o: T.Object3D) => { for (let p: T.Object3D | null = o; p; p = p.parent) if (!p.visible) return false; return true }

// Finds how far each column may swing before it meets something still: a wall, a cupboard, a bed end.
function clearances(scene: T.Scene, all: Piece[]) {
  const reach = mostSway
  const spaces = all.map(piece => new T.Box3().setFromCenterAndSize(
    new T.Vector3(piece.centre.x, piece.top - piece.drop / 2, piece.centre.z),
    new T.Vector3(piece.width + 2 * reach, piece.drop, piece.width + 2 * reach)))
  // Pieces by the square of space they swing in, so each triangle is tried against only those close to it.
  const cell = 2, grid = new Map<number, Piece[]>(), whole = new T.Box3()
  const cells = (box: T.Box3, visit: (key: number) => void) => {
    for (let x = Math.floor(box.min.x / cell); x <= Math.floor(box.max.x / cell); x++)
      for (let y = Math.floor(box.min.y / cell); y <= Math.floor(box.max.y / cell); y++)
        for (let z = Math.floor(box.min.z / cell); z <= Math.floor(box.max.z / cell); z++) visit(x + 512 * (y + 512 * z))
  }
  all.forEach((piece, i) => {
    whole.union(spaces[i])
    cells(spaces[i], key => { const list = grid.get(key); if (list) list.push(piece); else grid.set(key, [piece]) })
  })
  const tri = new T.Box3(), near = new Set<Piece>()
  const bounds = new T.Box3(), v = [new T.Vector3(), new T.Vector3(), new T.Vector3()], w = new T.Vector3(), face = new T.Triangle()
  scene.traverse(o => {
    if (!(o instanceof T.Mesh) || o instanceof T.SkinnedMesh || o instanceof T.InstancedMesh || moving(o)) return
    const g = o.geometry, p = g.getAttribute('position') as T.BufferAttribute | undefined
    if (!p?.array.length) return
    if (!g.boundingBox) g.computeBoundingBox()
    bounds.copy(g.boundingBox!).applyMatrix4(o.matrixWorld)
    if (!whole.intersectsBox(bounds) || !spaces.some(space => space.intersectsBox(bounds))) return
    const index = g.index, count = index ? index.count : p.count
    for (let t = 0; t < count; t += 3) {
      for (let k = 0; k < 3; k++) v[k].fromBufferAttribute(p, index ? index.getX(t + k) : t + k).applyMatrix4(o.matrixWorld)
      tri.makeEmpty().expandByPoint(v[0]).expandByPoint(v[1]).expandByPoint(v[2])
      const low = tri.min.y, high = tri.max.y
      near.clear()
      // A very large face would cover many cells; test it against every piece.
      if ((tri.max.x - tri.min.x + tri.max.z - tri.min.z + high - low) > 3 * cell) for (const piece of all) near.add(piece)
      else cells(tri, key => grid.get(key)?.forEach(piece => near.add(piece)))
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
        const columns = piece.push.length, step = piece.width / (columns - 1)
        const from = Math.max(0, Math.ceil((u0 + piece.width / 2) / step - .5))
        const to = Math.min(columns - 1, Math.floor((u1 + piece.width / 2) / step + .5))
        for (let c = from; c <= to; c++) {
          if (n0 > 0) piece.ahead[c] = Math.min(piece.ahead[c], Math.max(0, n0 - .02))
          else piece.behind[c] = Math.min(piece.behind[c], Math.max(0, -n1 - .02))
        }
      }
    }
  })
}

function step(piece: Piece, time: number, dt: number, actors: Actor[]) {
  const { width, drop, pinned, push, speed, centre, across, out, ahead, behind } = piece
  const columns = push.length, gap = width / (columns - 1)
  const target = new Float32Array(columns)
  const touching: { u: number, n: number, radius: number, side: number, from: number, to: number }[] = []
  const limit = Math.min(.36, drop * .75)
  for (const actor of actors) {
    if (!actor.shown) continue
    const x = actor.at.x - centre.x, z = actor.at.z - centre.z
    const u = x * across.x + z * across.z, n = x * out.x + z * out.z - piece.mean, r = actor.radius
    // Depth below the top of the body's head and feet.
    const from = piece.top - actor.at.y - actor.height, to = piece.top - actor.at.y
    if (from > drop || to < pinned || Math.abs(u) > width / 2 + r || Math.abs(n) > limit + r) { piece.side.delete(actor); continue }
    let side = piece.side.get(actor)
    if (!side) {
      if (Math.abs(n) > r + .04) continue
      piece.side.set(actor, side = n > 0 ? -1 : 1)
    }
    // Too far past to hold the cloth: it slips off and swings back behind them.
    if (side * n + r > limit && Math.abs(n) > r) { piece.side.delete(actor); continue }
    touching.push({ u, n, radius: r, side, from, to })
    // The highest cloth the body meets swings least, so it sets how far the hem must go.
    const high = T.MathUtils.clamp((Math.max(from, drop * .35) - pinned) / (drop - pinned), .25, 1)
    for (let c = 0; c < columns; c++) {
      const off = Math.max(0, Math.abs(c * gap - width / 2 - u) - gap / 2)
      if (off >= r) continue
      const need = side * n + Math.sqrt(r * r - off * off) + .015
      if (need <= 0) continue
      const want = side * Math.min(limit, need / high)
      if (Math.abs(want) > Math.abs(target[c])) target[c] = want
    }
  }
  // Neighbouring columns are pulled along.
  for (let c = 1; c < columns; c++) if (Math.abs(target[c - 1]) * .55 > Math.abs(target[c])) target[c] = target[c - 1] * .55
  for (let c = columns - 2; c >= 0; c--) if (Math.abs(target[c + 1]) * .55 > Math.abs(target[c])) target[c] = target[c + 1] * .55
  for (let i = 0; i < 4; i++) for (let c = 0; c < columns; c++) {
    speed[c] += ((target[c] - push[c]) * 70 - 6.5 * speed[c]) * dt / 4
    push[c] += speed[c] * dt / 4
  }
  // In a storm a piece leans with the wind, swings far wider and snaps about.
  const blow = wind.force, fast = 1 + blow * 2.2
  const gust = piece.breeze * ((1 + blow * 9) *
    (.7 * Math.sin(time * 1.6 * fast + piece.phase) + .3 * Math.sin(time * 2.9 * fast + piece.phase * 1.7)) + blow * 8)
  for (const part of piece.parts) {
    const { p, rest, ids, u, n, d, back } = part, e = back.elements, array = p.array as Float32Array
    for (let k = 0; k < ids.length; k++) {
      const depth = d[k], free = depth - pinned, i = ids[k] * 3
      let x = 0, y = 0, z = 0
      if (free > 0) {
        const share = free / (drop - pinned), weight = share * Math.sqrt(share)
        const place = T.MathUtils.clamp((u[k] + width / 2) / gap, 0, columns - 1.001), c = place | 0, f = place - c
        let bend = weight * (push[c] * (1 - f) + push[c + 1] * f + gust +
          piece.breeze * (.35 + blow * 3) * Math.sin(time * 3.7 * fast + u[k] * 9 - share * 4))
        for (const t of touching) {
          if (depth < t.from || depth > t.to) continue
          const off = Math.abs(u[k] - t.u)
          if (off >= t.radius) continue
          const want = t.side * (t.n + piece.mean - n[k]) + Math.sqrt(t.radius * t.radius - off * off) + .012
          if (want > 0 && t.side * bend < want) bend = t.side * want
        }
        const f1 = f < .5 ? c : c + 1
        // boxTheMotion() below relies on this limit.
        bend = T.MathUtils.clamp(bend, -Math.min(behind[f1], free * swayShare), Math.min(ahead[f1], free * swayShare))
        const lift = free - Math.sqrt(free * free - bend * bend)
        const wx = out.x * bend, wz = out.z * bend
        x = e[0] * wx + e[3] * lift + e[6] * wz
        y = e[1] * wx + e[4] * lift + e[7] * wz
        z = e[2] * wx + e[5] * lift + e[8] * wz
      }
      array[i] = rest[i] + x; array[i + 1] = rest[i + 1] + y; array[i + 2] = rest[i + 2] + z
    }
    p.needsUpdate = true
  }
}

// Makes each cloth mesh's box hold every place step() can put its points, and says so on the geometry with
// userData.boxHoldsMotion. A mesh whose box cannot show in a picture can then be left out of it, like any
// still mesh. Without this, cloth is drawn whenever it is roughly in view, also behind walls.
//
// step() moves a point from its rest place by 'bend' along the piece's 'out' direction, either way, and by
// 'lift' straight up. bend never exceeds the room the piece has on either side, and lift never exceeds
// liftShare of that. Call this while the points are at rest and the room to swing is known.
function boxTheMotion(all: Piece[]) {
  const outward = new T.Vector3(), upward = new T.Vector3(), grow = new T.Vector3()
  const growth = new Map<T.BufferGeometry, T.Vector3>()
  for (const piece of all) {
    const sway = Math.max(...piece.ahead, ...piece.behind), lift = sway * liftShare
    for (const part of piece.parts) {
      // The two directions in the mesh's own frame, turned the same way step() turns them.
      outward.copy(piece.out).applyMatrix3(part.back)
      upward.set(0, 1, 0).applyMatrix3(part.back)
      grow.set(Math.abs(outward.x) * sway + Math.abs(upward.x) * lift,
        Math.abs(outward.y) * sway + Math.abs(upward.y) * lift,
        Math.abs(outward.z) * sway + Math.abs(upward.z) * lift)
      // A mesh with two pieces of cloth takes the larger growth of the two.
      const most = growth.get(part.geometry)
      if (most) most.max(grow)
      else growth.set(part.geometry, grow.clone())
    }
  }
  for (const [geometry, most] of growth) {
    geometry.computeBoundingBox()
    // A millimetre more, for rounding where the points are stored.
    geometry.boundingBox!.expandByVector(most.addScalar(.001))
    geometry.userData.boxHoldsMotion = true
  }
}

// Still swinging, or someone close enough to touch it is on the move. Cloth resting against a person who sits
// still has settled and waits its turn like the rest.
function stirred(piece: Piece, actors: Actor[]) {
  if (piece.speed.some(s => Math.abs(s) > .02)) return true
  return actors.some(a => a.moved && a.shown && a.at.y < piece.top && a.at.y + a.height > piece.top - piece.drop &&
    Math.hypot(a.at.x - piece.centre.x, a.at.z - piece.centre.z) < piece.width / 2 + a.radius + .1)
}

// Bind after the scene's static batching. Only cloth on the viewer's storey, in view and near is moved: within 8 m
// at 30 Hz, on phones 5 m at 15 Hz. Cloth being touched comes first; the rest takes its turn at the breeze within
// a budget of points each time, without new normals, as it barely turns.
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
    root.userData.flick = () => { for (const piece of own) piece.speed.fill(.9) }
  }
  const framed = performance.now()
  clearances(scene, all)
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
      const feet = node.getWorldPosition(new T.Vector3()).y
      const tall = size.isEmpty() ? 1.3 : T.MathUtils.clamp(size.max.y - feet, .2, 1.8)
      known.set(node, { node, radius: kind === 'animal' ? .09 : .17, height: tall, at: new T.Vector3(), shown: true })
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
    for (const actor of actors) {
      const { x, y, z } = actor.at
      actor.node.getWorldPosition(actor.at)
      actor.moved = Math.abs(actor.at.x - x) + Math.abs(actor.at.y - y) + Math.abs(actor.at.z - z) > .002
      // The player's model hides itself when the camera is inside it, and still pushes.
      actor.shown = actor.node === player || shown(actor.node)
    }
    viewer.getWorldPosition(eye)
    const turned = new Set<T.BufferGeometry>(), idle: Piece[] = []
    stats.active = stats.vertices = 0
    if (viewer instanceof T.Camera) view.setFromProjectionMatrix(clip.multiplyMatrices(viewer.projectionMatrix, viewer.matrixWorldInverse))
    const move = (piece: Piece) => {
      step(piece, time, Math.min(.066, Math.max(0, piece.last < 0 ? every : time - piece.last)), actors)
      piece.last = time
      stats.active++
      stats.vertices += piece.size
    }
    for (const piece of all) {
      if (eye.y > piece.top + 1.2 || eye.y < piece.top - piece.drop - 1.8 || eye.distanceToSquared(piece.centre) > range * range ||
        viewer instanceof T.Camera && !view.intersectsSphere(piece.sphere) || !shown(piece.root)) continue
      if (!stirred(piece, actors)) { idle.push(piece); continue }
      move(piece)
      piece.bent = true
      for (const part of piece.parts) turned.add(part.geometry)
    }
    idle.sort((a, b) => a.last - b.last)
    let spent = 0
    for (const piece of idle) {
      // On a phone a very fine piece does not sway on its own; it still gives way when touched.
      if (spent && spent + piece.size > budget || low && piece.size > 2 * budget && !piece.bent) continue
      spent += piece.size
      move(piece)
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
