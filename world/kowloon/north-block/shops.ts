import { lots } from './lots'
import { alleyBMetres, alleyWidth, fromPlan, type Plan } from './plan'
import { walkable } from '../studies/hairdresser/layout'
import * as T from 'three'
import { settle } from './settle'
import { box, glow, light, random, rod } from '../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { salon, barberSpot } from '../kwong-ming/workshop/salon'
import { foldGate } from '../kwong-ming/workshop/fold-gate'
import { modelFittings as fixtures } from '../kwong-ming/workshop/plan'

// Shops carved into the ground floor of lots along alley B. Each has a frame on its lane face: origin at the middle of
// the opening, +z (nx, nz) into the lot and +x (tx, tz) along the facade.
export type Shop = { lot: number, kind: 'cycle' | 'barber' | 'store' | 'dentist' | 'provisions' | 'noodle' | 'repair' | 'stair', x: number, z: number, nx: number, nz: number, tx: number, tz: number, edge: number, width: number, depth: number, lane: number, out: number, side?: { corner: Plan, along: Plan } }

// Each shop takes the edge of its lot nearest `face`; `at` places it along that edge. Lot 7 has the longest straight face on
// alley B: the hairdresser (at its cross lane corner), Uncle Keung's and the noodle factory stand in one row there, and `at`
// is metres from that corner. The clinic takes lot 1's road face, where the pavement gives its standpipe and steps room.
export const rowLot = 7
export const shopSites: { lot: number, kind: Shop['kind'], at: number, face: Plan }[] = [
  { lot: 3, kind: 'cycle', at: .5, face: [-2.05, 10.35] },
  { lot: rowLot, kind: 'barber', at: 2.54, face: [3.3, 23.4] },
  { lot: 13, kind: 'store', at: .39, face: [1.7, 32.9] },
  { lot: 1, kind: 'dentist', at: .5, face: [6, .08] }, // a tall clinic (P17)
  { lot: rowLot, kind: 'provisions', at: 6.14, face: [3.3, 23.4] },
  { lot: rowLot, kind: 'noodle', at: 9.34, face: [3.3, 23.4] },
  { lot: 2, kind: 'repair', at: .5, face: [-1.47, 3.35] },
  { lot: 1, kind: 'stair', at: .5, face: [1.4, 9] },
]
// Keung's and the noodle factory share one frontage width; their older rooms are narrower, so piers make up the rest.
// Keung's back store is cut off (keung-shop.ts) so the room fits the lot.
const sizes = { cycle: [3.4, 3.9], barber: [4.0, 2.85], store: [3.2, 3.8], dentist: [6.2, 4.8], provisions: [3.2, 4.2], noodle: [3.2, 4.25], repair: [2.6, 4.1], stair: [.8, 2.6] } as const

// Where the older lane's models sit in their shop frames: model x = into + x, model z = z - sideways.
export const noodle = { x: 1.45, z: -1.8 }
export const repair = { x: 1.6, z: -4.2 }
// Fittings inside one of the older rooms, from the older lane's own list.
const fitted = (z0: number, z1: number) => fixtures.filter(([a, , c, d]) => a >= 1.6 && c >= z0 && d <= z1)
const noodleFittings = fitted(-2.95, -.7), repairFittings = fitted(-5.35, -3.05)
const blocked = (list: number[][], x: number, z: number, r: number) => list.some(([a, b, c, d]) => x > a - r && x < b + r && z > c - r && z < d + r)

// Frontage line and centre line of the provisions model (kwong-ming/workshop/provisions.ts).
export const keung = { front: 1.07, middle: 1.22 }

function inside(p: Plan, poly: Plan[]) {
  let c = false
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, zi] = poly[i], [xj, zj] = poly[j]
    if (zi > p[1] !== zj > p[1] && p[0] < (xj - xi) * (p[1] - zi) / (zj - zi) + xi) c = !c
  }
  return c
}

export function lotMetres(id: number): Plan[] {
  const found = lots.find(l => l.id === id)!
  let poly = found.poly.map(fromPlan)
  const area = poly.reduce((s, p, i) => { const q = poly[(i + 1) % poly.length]; return s + p[0] * q[1] - q[0] * p[1] }, 0)
  if (area < 0) poly = poly.reverse()
  return poly
}

// The nearest point of alley B's centre line.
function onLane(p: Plan) {
  let best: Plan = alleyBMetres[0], near = 1e9
  for (let i = 0; i < alleyBMetres.length - 1; i++) {
    const [ax, az] = alleyBMetres[i], [bx, bz] = alleyBMetres[i + 1], dx = bx - ax, dz = bz - az
    const t = Math.max(0, Math.min(1, ((p[0] - ax) * dx + (p[1] - az) * dz) / (dx * dx + dz * dz || 1)))
    const d = Math.hypot(p[0] - ax - t * dx, p[1] - az - t * dz)
    if (d < near) { near = d; best = [ax + t * dx, az + t * dz] }
  }
  return best
}

export const shops: Shop[] = shopSites.map(({ lot, kind, at, face }) => {
  const poly = lotMetres(lot)
  let best = -1, score = 1e9
  poly.forEach((a, i) => {
    const b = poly[(i + 1) % poly.length], d = Math.hypot((a[0] + b[0]) / 2 - face[0], (a[1] + b[1]) / 2 - face[1])
    if (d < score) { score = d; best = i }
  })
  const a = poly[best], b = poly[(best + 1) % poly.length], L = Math.hypot(b[0] - a[0], b[1] - a[1])
  const tx = (b[0] - a[0]) / L, tz = (b[1] - a[1]) / L
  let nx = -tz, nz = tx
  const f = lot === rowLot ? .5 : at // in the row, at is in metres
  const mid: Plan = [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]
  if (!inside([mid[0] + nx * .3, mid[1] + nz * .3], poly)) { nx = -nx; nz = -nz }
  if (lot === rowLot) {
    // One straight front for the row, on the lane's building line. The corner is where it meets the lot's cross lane side.
    const [from, to] = [.5, 10.9].map(u => onLane([a[0] + tx * u, a[1] + tz * u]))
    const run = Math.hypot(to[0] - from[0], to[1] - from[1]), fx = (to[0] - from[0]) / run, fz = (to[1] - from[1]) / run
    const turn = -fz * nx + fx * nz > 0 ? 1 : -1, ix = -fz * turn, iz = fx * turn
    const px = from[0] + ix * alleyWidth / 2, pz = from[1] + iz * alleyWidth / 2
    const back = poly[(best + poly.length - 1) % poly.length], deep = Math.hypot(back[0] - a[0], back[1] - a[1])
    const along: Plan = [(back[0] - a[0]) / deep, (back[1] - a[1]) / deep]
    const k = ((px - a[0]) * ix + (pz - a[1]) * iz) / (along[0] * ix + along[1] * iz)
    const corner: Plan = [a[0] + along[0] * k, a[1] + along[1] * k]
    const x = corner[0] + fx * at, z = corner[1] + fz * at, width = sizes[kind][0]
    const side = kind === 'barber' ? { corner, along } : undefined
    return { lot, kind, x, z, nx: ix, nz: iz, tx: fx, tz: fz, edge: best, width, depth: sizes[kind][1], lane: side ? at - width / 2 : 0, out: (a[0] - x) * ix + (a[1] - z) * iz, side }
  }
  // The cycle shop and Wah Sing stand forward on the lane's building line, not back on their lot's edge, and
  // turned to run with the lane. out: how far the front moved.
  if (kind === 'cycle' || kind === 'store') {
    const half = sizes[kind][0] / 2
    const [from, to] = [-half, half].map(u => onLane([mid[0] + tx * u, mid[1] + tz * u]))
    const run = Math.hypot(to[0] - from[0], to[1] - from[1]), fx = (to[0] - from[0]) / run, fz = (to[1] - from[1]) / run
    const turn = -fz * nx + fx * nz > 0 ? 1 : -1, ix = -fz * turn, iz = fx * turn
    const x = (from[0] + to[0]) / 2 + ix * alleyWidth / 2, z = (from[1] + to[1]) / 2 + iz * alleyWidth / 2
    return { lot, kind, x, z, nx: ix, nz: iz, tx: fx, tz: fz, edge: best, width: sizes[kind][0], depth: sizes[kind][1], lane: 0, out: (mid[0] - x) * ix + (mid[1] - z) * iz }
  }
  // The clinic model's ledge and jambs lie on its own front plane, so it stands 15 mm proud of the lot wall or they flicker.
  const out = kind === 'dentist' ? .015 : 0
  return { lot, kind, x: mid[0] - nx * out, z: mid[1] - nz * out, nx, nz, tx, tz, edge: best, width: sizes[kind][0], depth: sizes[kind][1], lane: 0, out }
})

// The hairdresser is widened through to the cross lane: its corner there, and how far back along that side.
export function barberSide(s: Shop) {
  return { ...s.side!, length: 2.9 + s.out }
}

// Cut the same ground-floor rooms out of the rendered building and its collision footprint.
export function groundOutline(poly: Plan[], rooms: Shop[]): Plan[] {
  let ground = poly
  // Insert the openings on an edge from its far end first, so each lands before the last.
  const ordered = [...rooms].sort((p, q) => p.edge - q.edge || (q.x - p.x) * p.tx + (q.z - p.z) * p.tz)
  for (const room of ordered) {
    const index = ground.indexOf(poly[room.edge])
    const point = (along: number, into: number): Plan => [
      room.x + room.tx * along + room.nx * into,
      room.z + room.tz * along + room.nz * into,
    ]
    const half = room.width / 2
    // Where each side of the room meets the lot's edge: the front itself, unless the shop stands forward of it.
    const a = poly[room.edge], b = poly[(room.edge + 1) % poly.length]
    const meets = (along: number) => {
      if (!room.out) return 0
      const ex = b[0] - a[0], ez = b[1] - a[1], [px, pz] = point(along, 0)
      return ((a[0] - px) * ez - (a[1] - pz) * ex) / (room.nx * ez - room.nz * ex)
    }
    if (room.kind === 'barber') {
      const { corner, along, length } = barberSide(room)
      ground = [...ground.slice(0, index), [corner[0] + along[0] * length, corner[1] + along[1] * length],
        point(half, room.depth), point(half, meets(half)), ...ground.slice(index + 1)]
      continue
    }
    ground = [...ground.slice(0, index + 1), point(-half, meets(-half)), point(-half, room.depth),
      point(half, room.depth), point(half, meets(half)), ...ground.slice(index + 1)]
  }
  return ground
}

// The clinic's standpipe basin stands out on the pavement and cannot be walked through.
export function onForecourt(x: number, z: number, r: number) {
  return shops.some(s => {
    if (s.kind !== 'dentist') return false
    const dx = x - s.x, dz = z - s.z, along = dx * s.tx + dz * s.tz, into = dx * s.nx + dz * s.nz
    return furniture.dentist!.some(([a0, a1, i0, i1]) => i0 < -.5 && along > a0 - r && along < a1 + r && into > i0 - r && into < i1 + r)
  })
}

// Is a point in the lane in front of a shop, where no extension, door or lamp may stand? reach is how far out to look.
export function abreast(x: number, z: number, pad: number, reach = 1.6) {
  return shops.some(s => {
    const dx = x - s.x, dz = z - s.z, into = dx * s.nx + dz * s.nz
    if (s.side) { // The hairdresser's window looks on the cross lane.
      const { corner: [cx, cz], along: [ax, az] } = s.side, u = (x - cx) * ax + (z - cz) * az, off = (x - cx) * az - (z - cz) * ax
      const clear = s.tx * az - s.tz * ax > 0 ? -off : off
      if (u > -.3 && u < 3.2 && clear > -.4 && clear < reach) return true
    }
    return into > -reach && into < .4 && Math.abs(dx * s.tx + dz * s.tz) < s.width / 2 + pad
  })
}

// The lane wall across one step of an extension, in runs along it: a door run starts above a shop's opening.
export function laneRuns(x: number, z: number, dx: number, dz: number, half: number, ox: number, oz: number) {
  // A shop still back on its lot's edge keeps the whole step open below.
  const behind = shops.some(s => {
    const into = (x - s.x) * s.nx + (z - s.z) * s.nz
    return !s.out && into > -1.6 && into < .4 && Math.abs((x - s.x) * s.tx + (z - s.z) * s.tz) < s.width / 2 + .65
  })
  if (behind) return [{ from: -half, to: half, door: true }]
  const runs: { from: number, to: number, door: boolean }[] = []
  for (let v = -half; v < half - .001; v += .04) {
    const to = Math.min(half, v + .04), px = x + dx * (v + to) / 2, pz = z + dz * (v + to) / 2
    // The box is .8 deep and may sit at a slant to the shop, so its back must clear the room as well as its face.
    const door = shops.some(s => s.out && [0, .4, .86].some(deep => {
      const qx = px + ox * deep - s.x, qz = pz + oz * deep - s.z, into = qx * s.nx + qz * s.nz
      return into > -.5 && into < 1.1 && Math.abs(qx * s.tx + qz * s.tz) < s.width / 2 + .04
    }))
    const last = runs[runs.length - 1]
    if (last && last.door === door) last.to = to
    else runs.push({ from: v, to, door })
  }
  return runs
}

// How far a shop front sits back from the edge of the lane.
export function recess(s: Shop) {
  let near = 1e9
  for (let i = 0; i < alleyBMetres.length - 1; i++) {
    const [ax, az] = alleyBMetres[i], [bx, bz] = alleyBMetres[i + 1], dx = bx - ax, dz = bz - az
    const t = Math.max(0, Math.min(1, ((s.x - ax) * dx + (s.z - az) * dz) / (dx * dx + dz * dz || 1)))
    near = Math.min(near, Math.hypot(s.x - ax - t * dx, s.z - az - t * dz))
  }
  return Math.max(0, near - alleyWidth / 2)
}

// Counters and heavy furniture that stop walking, as [along0, along1, into0, into1] in the shop's frame.
export const furniture: Partial<Record<Shop['kind'], [number, number, number, number][]>> = {
  // Counter and chair, then the sacks, crates and cartons along both side walls.
  store: [[-1.1, .5, 1.74, 2.9], [1.2, 1.7, 1.2, 3.4], [-1.7, -1.1, 1.2, 3.4], [-1.7, -.8, 1.2, 1.55], [1.4, 1.7, .58, .86]],
  // Along runs the opposite way to the model's x: case, chair and stool, unit and tank, cabinet of casts, wall cabinet,
  // spittoon, partition counter.
  // The first two are the street front either side of the door.
  dentist: [[-3.1, .35, -.14, .16], [1.25, 3.1, -.14, .16], [-1.2, .25, 1.4, 1.8], [1.6, 3.05, .2, .8], [-1.4, -.45, 1.7, 2.75], [-.2, .1, 2.45, 2.75], [-2.75, -1.75, 1.55, 2.85], [2.55, 3.1, 2.35, 3.85], [-3.1, -2.55, 2.55, 4.15], [-2.05, .9, 3.85, 4.8], [-1.96, .34, -1.4, -.14]],
}

// Is (x, z) inside a shop room, with a clearance of r?
// How high a shop's opening runs before the floors above start.
export const groundHeight = (lot: number) => shops.some(s => s.lot === lot && s.kind === 'dentist') ? 5.2 : 3.0

// Inside a fitted room, its furniture and clearances decide where Mei can stand.
export function onShopFloor(x: number, z: number) {
  return shops.some(room => {
    const dx = x - room.x, dz = z - room.z
    const into = dx * room.nx + dz * room.nz
    return into > 0 && into < room.depth && Math.abs(dx * room.tx + dz * room.tz) < room.width / 2
  })
}

export function insideShop(x: number, z: number, r: number) {
  return shopAt(x, z, r) !== undefined
}

export function shopAt(x: number, z: number, r: number) {
  return shops.find(s => {
    const dx = x - s.x, dz = z - s.z
    const along = dx * s.tx + dz * s.tz, into = dx * s.nx + dz * s.nz
    // The north block salon is mirrored (mirrorSalon), so its own collision is read with the sideways axis flipped.
    if (s.kind === 'barber') {
      const x = salon.advance - into, z = -along
      if (Math.hypot(x - (barberSpot.x - salon.x), z - (barberSpot.z - salon.z)) < barberSpot.radius + r) return false
      // The one door, in the cross lane side; the front is closed and the basin stands against it.
      const { corner: [cx, cz], along: [ax, az] } = s.side!, d = (dx + s.x - cx) * ax + (dz + s.z - cz) * az
      const off = ((dx + s.x - cx) * az - (dz + s.z - cz) * ax) * Math.sign(s.tx * az - s.tz * ax)
      if (d > .12 + r && d < 1.02 - r && off > -.6 && off < 1.1) return true
      if (along > -.69 - r && along < .3 + r && into < .62 + r) return false
      return into > .16 + r && walkable(x, z, r, salon.advance)
    }
    if (s.kind === 'stair') return false // Nobody climbs it.
    if (furniture[s.kind]?.some(([a0, a1, i0, i1]) => along > a0 - r && along < a1 + r && into > i0 - r && into < i1 + r)) return false
    if (s.kind === 'noodle') {
      const mx = into + noodle.x, mz = noodle.z - (dx * s.nz - dz * s.nx)
      // Through the door beside the serving window, then the whole room.
      if (into < .35) return into > -.3 && mz > -2.55 + r && mz < -1.55 - r
      return mz > -2.94 + r && mz < -.68 - r && mx < 5.5 - r && !blocked(noodleFittings, mx, mz, r)
    }
    if (s.kind === 'repair') {
      const mx = into + repair.x, mz = repair.z - (dx * s.nz - dz * s.nx)
      return into > -.3 && mz > -5.33 + r && mz < -3.06 - r && mx < 5.5 - r && !blocked(repairFittings, mx, mz, r)
    }
    if (s.kind === 'provisions') {
      // The shop model's own frame: x runs in from the frontage at 1.07, z across it. Shelves line z < .4, the counter z > 1.28.
      const x = into + keung.front, z = -dx * s.nz + dz * s.nx + keung.middle
      if (x > .6 && x < 1.5) return z > .1 + r && z < 1.14 - r
      return x >= 1.5 && x < 4.4 - r && z > .38 + r && z < 1.27 - r
    }
    // The cycle shop's bicycles stand a little proud of its doorway, so its open floor starts further out.
    return Math.abs(along) < s.width / 2 - r - .12 && into > (s.kind === 'cycle' ? -.55 : -.3) && into < s.depth - r - .1
  })
}

// Extra fit-out for the north block cycle shop only. openShop and cycleClutter are shared with other shops, so the
// changes are made here: the half-drawn flower gate is swapped for one bunched at the jamb (it hid the room from the
// road), the bare concrete gets painted walls and a tube hangs near the door.
export function cycleRoom(room: T.Group, low: boolean) {
  // The shared shop comes with its own raised shutter and flower gates. All of it goes: build.ts hangs one new shutter.
  const [shell] = room.children
  for (const front of [...room.children]) if (front !== shell && front.position.z < .25) room.remove(front)
  for (const part of [...shell.children]) if (part.position.z < .2) shell.remove(part)
  const paint = canvasMap(512, 512, c => {
    const r = random(6301), dado = 512 * (1 - 1.15 / 2.95)
    c.fillStyle = '#bdb598'; c.fillRect(0, 0, 512, dado)
    c.fillStyle = '#5f7d6c'; c.fillRect(0, dado, 512, 512 - dado)
    c.fillStyle = '#7a3a2c'; c.fillRect(0, dado - 4, 512, 8)
    // Soft hand grime low down, faint water runs from the top and a few chips down to the plaster.
    const blot = (x: number, y: number, size: number, ink: string) => {
      const g = c.createRadialGradient(x, y, 0, x, y, size)
      g.addColorStop(0, `rgba(${ink})`); g.addColorStop(1, 'rgba(60,48,30,0)')
      c.fillStyle = g; c.fillRect(x - size, y - size, size * 2, size * 2)
    }
    for (let i = 0; i < 420; i++) {
      const low = i % 3 > 0, y = low ? 512 - r() * r() * 300 : r() * dado
      blot(r() * 512, y, 5 + r() * 34, `48,38,24,${.08 + r() * .14}`)
    }
    for (let i = 0; i < 10; i++) {
      const x = r() * 512, run = c.createLinearGradient(0, 0, 0, 90 + r() * 260)
      run.addColorStop(0, 'rgba(86,64,36,.22)'); run.addColorStop(1, 'rgba(86,64,36,0)')
      c.fillStyle = run; c.fillRect(x, 0, 3 + r() * 10, 350)
    }
    for (let i = 0; i < 90; i++) { c.fillStyle = r() < .5 ? '#a59c86' : '#6e6a5e'; c.fillRect(r() * 512, 300 + r() * 210, 1 + r() * 5, 1 + r() * 3) }
  })
  // A little of its own colour stands in for bounce light, so the walls still read from the road on Low.
  const wall = new T.MeshStandardMaterial({ map: paint, emissive: '#ffffff', emissiveMap: paint, emissiveIntensity: .05, roughness: .9 })
  for (const [x, z, w, yaw] of [[0, 3.72, 3.36, Math.PI], [1.69, 1.95, 3.8, -Math.PI / 2], [-1.69, 1.95, 3.8, Math.PI / 2]] as const) {
    const m = new T.Mesh(new T.PlaneGeometry(w, 2.95), wall)
    m.position.set(x, 1.475, z)
    m.rotation.y = yaw
    room.add(m)
  }
  // Spares over the counter: two plank shelves of labelled part cartons and banded oil tins (G83).
  const r = random(6302), stock = new T.Group()
  const label = (ground: string, ink: string, words: string, small: string) => new T.MeshStandardMaterial({ roughness: .8, map: canvasMap(128, 128, c => {
    c.fillStyle = ground; c.fillRect(0, 0, 128, 128)
    c.fillStyle = ink; c.fillRect(8, 16, 112, 5); c.fillRect(8, 104, 112, 5)
    c.textAlign = 'center'; c.font = 'bold 34px sans-serif'; c.fillText(words, 64, 64)
    c.font = '18px sans-serif'; c.fillText(small, 64, 92)
    for (let i = 0; i < 260; i++) { c.fillStyle = `rgba(60,44,24,${r() * .12})`; c.fillRect(r() * 128, r() * 128, 1 + r() * 7, 1 + r() * 4) }
  }) })
  const cartons = [
    label('#b99b68', '#5a3416', '\u{8ECA}\u{93C8}', 'CHAIN'), label('#d9cfae', '#8a2a1e', '\u{9234}', 'BELL'), label('#a5855a', '#203c5e', '\u{5167}\u{80CE}', 'TUBE 26'),
    label('#c7b58a', '#2e4a34', '\u{5239}\u{8ECA}', 'BRAKE'), label('#8f3426', '#eadcb4', '\u{8EF8}\u{627F}', 'BEARING'),
  ]
  const tins = [label('#35536b', '#e8e0c4', '\u{6A5F}\u{6CB9}', 'OIL'), label('#b49a4a', '#4a2410', '\u{9EC3}\u{6CB9}', 'GREASE')]
  const put = (geometry: T.BufferGeometry, material: T.Material, x: number, y: number, z: number) => {
    const m = new T.Mesh(geometry, material)
    m.position.set(x, y, z)
    stock.add(m)
    return m
  }
  for (const y of [1.34, 1.76]) {
    box(room, [-1.53, y, 1.9], [.3, .035, 2.5], '#5c4630')
    for (const z of [.75, 1.9, 3.05]) box(room, [-1.6, y - .08, z], [.16, .12, .025], '#3a2e22')
    for (let z = .72; z < 3.05;) {
      const w = .11 + r() * .09, h = .09 + r() * .13
      if (r() < .68) {
        const face = cartons[Math.floor(r() * cartons.length)], stack = r() < .3 && h < .15 ? 2 : 1
        for (let k = 0; k < stack; k++) put(new T.BoxGeometry(.2, h, w), face, -1.53 + r() * .03, y + .018 + h * (k + .5), z + w / 2).rotation.y = r() * .16 - .08
        z += w + .012
      } else {
        put(new T.CylinderGeometry(.05, .05, h, 12), tins[Math.floor(r() * 2)], -1.5, y + .018 + h / 2, z + .05).rotation.y = -r() * 2
        z += .115
      }
    }
  }
  // Rims and coiled tube hang from nails on the side wall; a board of spanners hangs by the calendar.
  const rubber = new T.MeshStandardMaterial({ color: '#17161a', roughness: .85 }), steel = new T.MeshStandardMaterial({ color: '#9ca0a2', roughness: .4, metalness: .7 })
  for (const z of [1.35, 2.15]) {
    put(new T.TorusGeometry(.29, .012, 6, 40), steel, 1.64, 2.0, z).rotation.y = Math.PI / 2
    put(new T.CylinderGeometry(.025, .025, .09, 10), steel, 1.63, 2.0, z).rotation.z = Math.PI / 2
    for (let k = 0; k < 9; k++) put(new T.CylinderGeometry(.0025, .0025, .57, 4), steel, 1.64, 2.0, z).rotation.x = k * Math.PI / 9
  }
  for (let k = 0; k < 4; k++) put(new T.TorusGeometry(.13 + k * .006, .014, 6, 28), rubber, 1.64 - k * .012, 1.62 - k * .008, 2.85).rotation.y = Math.PI / 2
  box(room, [.32, 1.88, 3.7], [.62, .5, .02], '#6b5234')
  for (let k = 0; k < 7; k++) {
    const x = .08 + k * .08, long = .34 - k * .025
    put(new T.BoxGeometry(.018, long, .008), steel, x, 2.06 - long / 2, 3.682)
    for (const end of [2.07, 2.05 - long]) put(new T.TorusGeometry(.022, .009, 5, 12, Math.PI * 1.5), steel, x, end, 3.682).rotation.z = end > 2 ? -Math.PI / 4 : Math.PI * .75
  }
  settle(stock)
  room.add(stock)
  box(room, [.95, 2.2, 3.7], [.36, .52, .012], '#d8d0b8')
  box(room, [.95, 2.4, 3.69], [.36, .12, .012], '#a02d22')
  for (let i = 0; i < 20; i++) box(room, [.82 + (i % 5) * .065, 2.26 - Math.floor(i / 5) * .075, 3.69], [.03, .035, .008], '#4a463c')
  // A fascia closes the gap over the gate head, behind the name board.
  box(room, [0, 2.79, .03], [3.36, .42, .04], '#34362f')
  box(room, [0, 2.66, 1.05], [1.24, .05, .1], '#5a5c56')
  rod(room, [-.6, 2.62, 1.05], [.6, 2.62, 1.05], .024, glow('#e8f0ff', 1.1))
  if (!low) light(room, [0, 2.45, 1.0], '#eefce8', 6, 5)
}

// The pleated steel shutter across a road shop, in the shop's frame (origin mid-opening, +z into the lot). It folds sideways to one jamb
// and its top band is cut through with diamonds (study-4, study-14). The road shops push it right back.
export function shopGate(s: Shop) {
  const gate = new T.Group()
  const side = -1
  foldGate(gate, side, 0, 2.5, s.width - (s.kind === 'repair' ? .35 : .1), s.kind === 'repair' ? .6 : 1, s.kind === 'cycle' ? '#9aa19a' : '#6b7a70')
  gate.position.set(0, 0, -.1 - 1.43)
  gate.rotation.y = -side * Math.PI / 2
  return gate
}
