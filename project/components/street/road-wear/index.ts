import * as T from 'three'
import { random } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { lightGraphics } from '../../../../engine/quality'
import { crack, wearAtlas } from './atlas'

// What years of use leave on a street, laid flat just above its asphalt and slabs: three draws for the
// carriageway (broad tone, marks, standing water) and the marks' share of one of them for the pavements.
// The caller owns the places: where vehicles stand, where the stalls are, where the paving lies.

let atlas: ReturnType<typeof wearAtlas> | undefined
const marksAtlas = () => atlas ??= wearAtlas()

// Heights above the surface. Nothing here writes depth, so the order of drawing decides what lies on what.
const height = { tone: .0014, mark: .0026, water: .0042 }

/** Flat pictures from the shared atlas, gathered into one mesh. */
export function marks() {
  const position: number[] = [], uv: number[] = [], colour: number[] = []
  let laid = 0
  return {
    /** `w` along x and `d` along z before turning by `yaw`; `flip` mirrors the picture so repeats differ. */
    lay(name: string, x: number, z: number, w: number, d: number, yaw = 0, alpha = 1, flip = false, shade = 1) {
      const [u0, v0, u1, v1] = marksAtlas().cell(name)
      const c = Math.cos(yaw), s = Math.sin(yaw), y = height.mark + (laid++ % 7) * .00006
      // Corners: far left, far right, near left, near right. The picture's top edge lies toward -z.
      const corner = [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => {
        const dx = a * w / 2, dz = b * d / 2
        return [x + dx * c + dz * s, y, z - dx * s + dz * c, (a < 0) !== flip ? u0 : u1, b < 0 ? v1 : v0]
      })
      for (const i of [0, 2, 1, 1, 2, 3]) {
        const [px, py, pz, pu, pv] = corner[i]
        position.push(px, py, pz); uv.push(pu, pv); colour.push(shade, shade, shade, alpha)
      }
    },
    mesh() {
      const geometry = new T.BufferGeometry()
      geometry.setAttribute('position', new T.Float32BufferAttribute(position, 3))
      geometry.setAttribute('normal', new T.Float32BufferAttribute(position.map((_, i) => i % 3 === 1 ? 1 : 0), 3))
      geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
      geometry.setAttribute('color', new T.Float32BufferAttribute(colour, 4))
      const mesh = new T.Mesh(geometry, new T.MeshLambertMaterial({ map: marksAtlas().map, vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }))
      mesh.renderOrder = -2
      return mesh
    },
  }
}
export type Marks = ReturnType<typeof marks>

export type Standing = { x: number, z: number, nose: 1 | -1, length: number }
export type Road = {
  west: number, east: number
  /** The city kerb line (the larger z) and the far kerb line. */
  curb: number, farCurb: number
  /** Centre line of each lane. */
  lanes: number[]
  standing: Standing[]
}

// The broad unevenness no repeating tile can give: polished wheel tracks, the dark drip line between them, oil
// where engines stand, sealed cracks and the dirt that widens and narrows along each kerb. One picture, not tiled.
function tone({ west, east, curb, farCurb, lanes, standing }: Road) {
  const long = east - west, wide = curb - farCurb, W = 2048, H = 640
  const map = canvasMap(W, H, c => {
    const r = random(8123)
    // Work in metres: x along the road, z across it from the far kerb.
    c.scale(W / long, H / wide)
    const blot = (x: number, z: number, rx: number, rz: number, rgb: string, alpha: number) => {
      c.save(); c.translate(x - west, z - farCurb); c.scale(rx, rz)
      const f = c.createRadialGradient(0, 0, 0, 0, 0, 1)
      f.addColorStop(0, `rgba(${rgb},${alpha})`); f.addColorStop(.55, `rgba(${rgb},${alpha * .7})`); f.addColorStop(1, `rgba(${rgb},0)`)
      c.fillStyle = f; c.fillRect(-1, -1, 2, 2); c.restore()
    }
    const x = () => west + r() * long, z = () => farCurb + r() * wide
    // Old surfacing weathers in broad patches, paler and browner, darker where it has bled.
    for (let i = 0; i < 260; i++) blot(x(), z(), .5 + r() * r() * 4, .3 + r() * 1.3, ['142,128,104', '10,9,8', '92,76,54', '10,9,8'][i % 4], .1 + r() * .2)
    for (const lane of lanes) {
      for (const side of [-.82, .82]) for (let at = west; at < east; at += .5 + r() * .4) blot(at, lane + side + (r() - .5) * .12, .9, .2 + r() * .12, '150,138,118', .1 + r() * .1)
      for (let at = west; at < east; at += .12 + r() * .2) blot(at, lane + (r() - .5) * (r() < .8 ? .4 : 1), .05 + r() * r() * .3, .03 + r() * r() * .16, '8,7,5', .22 + r() * .5)
    }
    for (const car of standing) {
      // Sump and gearbox under the front half, the exhaust's soot behind.
      const engine = car.x + car.nose * car.length * .3
      blot(engine, car.z, 1.3, .7, '8,7,4', .5)
      for (let i = 0; i < 60; i++) blot(engine + (r() - .5) * r() * 2.4, car.z + (r() - .5) * r() * 1.3, .04 + r() * r() * .22, .03 + r() * r() * .16, '5,4,3', .5 + r() * .45)
      blot(car.x - car.nose * (car.length * .5 + .1), car.z + .45, .7, .3, '6,6,6', .45)
    }
    // Stopping and turning rubber.
    c.lineCap = 'round'
    for (let i = 0; i < 16; i++) {
      const at = x() - west, lane = lanes[Math.floor(r() * lanes.length)] - farCurb, run = 1.5 + r() * 5, drift = (r() - .5) * .5
      c.strokeStyle = `rgba(6,5,4,${.16 + r() * .26})`; c.lineWidth = .1 + r() * .08
      for (const side of [-.72, .72]) { c.beginPath(); c.moveTo(at, lane + side); c.quadraticCurveTo(at + run / 2, lane + side, at + run, lane + side + drift); c.stroke() }
    }
    // Cracks, many run with black sealant: along the lane joints and across where the slabs beneath have moved.
    const scale = () => { c.save(); c.translate(-west, -farCurb); c.scale(.02, .02) }
    scale()
    for (let i = 0; i < 26; i++) crack(c, r, x() * 50, (farCurb + wide * (1 + Math.floor(r() * 3)) / 4 + (r() - .5) * .3) * 50, (r() - .5) * .08, 60 + r() * 220, .6 + r() * .9, `rgba(7,6,5,${.32 + r() * .36})`)
    for (let i = 0; i < 20; i++) crack(c, r, x() * 50, (r() < .5 ? farCurb : curb - wide / 2) * 50, Math.PI / 2 + (r() - .5) * .5, 70 + r() * 260, .5 + r() * .9, `rgba(7,6,5,${.3 + r() * .35})`)
    c.restore()
    // Dirt and damp along both kerbs, never the same width twice.
    for (const [edge, inward] of [[curb, -1], [farCurb, 1]]) for (let at = west; at < east; at += .14 + r() * .22) {
      const broad = .12 + r() * r() * .42
      blot(at, edge + inward * .12, .22 + r() * .4, broad, r() < .7 ? '18,13,7' : '88,70,44', .34 + r() * .34)
      if (r() < .35) blot(at, edge + inward * (broad + r() * .2), .03 + r() * .09, .02 + r() * .05, r() < .8 ? '24,18,10' : '176,166,140', .75)
    }
    // Spilt grit, mortar and paint.
    for (let i = 0; i < 700; i++) blot(x(), z(), .012 + r() * .03, .01 + r() * .025, r() < .7 ? '6,5,4' : '172,164,146', .35 + r() * .45)
    // The next stretch has its own surface: die away into it.
    c.globalCompositeOperation = 'destination-out'
    for (const [from, to] of [[long, long - 2.4], [0, 1.4]]) {
      const f = c.createLinearGradient(from, 0, to, 0)
      f.addColorStop(0, '#000'); f.addColorStop(1, '#0000')
      c.fillStyle = f; c.fillRect(Math.min(from, to), 0, Math.abs(to - from), wide)
    }
  }, false, 512)
  map.wrapS = map.wrapT = T.ClampToEdgeWrapping
  const mesh = new T.Mesh(new T.PlaneGeometry(long, wide).rotateX(-Math.PI / 2),
    new T.MeshLambertMaterial({ map, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }))
  mesh.position.set((west + east) / 2, height.tone, (curb + farCurb) / 2)
  mesh.renderOrder = -3
  return mesh
}

// Water lying in the gutter and in a few low spots: dark, and smooth enough to catch the lamps.
function water({ west, east, curb, farCurb, lanes }: Road) {
  const mask = canvasMap(1024, 128, c => {
    const r = random(8124)
    c.fillStyle = '#000'; c.fillRect(0, 0, 1024, 128)
    for (let i = 0; i < 170; i++) {
      const x = 60 + r() * 904, y = 64 + (r() - .5) * r() * 80, rx = 8 + r() * r() * 70, ry = 5 + r() * 20
      c.save(); c.translate(x, y); c.scale(rx, ry)
      const f = c.createRadialGradient(0, 0, .5, 0, 0, 1)
      f.addColorStop(0, 'rgba(255,255,255,.85)'); f.addColorStop(1, 'rgba(255,255,255,0)')
      c.fillStyle = f; c.fillRect(-1, -1, 2, 2); c.restore()
    }
  })
  const r = random(8125), position: number[] = [], uv: number[] = []
  const pool = (x: number, z: number, w: number, d: number) => {
    const y = height.water + r() * .0003, from = r() < .5
    const corner = [[0, 0], [1, 0], [0, 1], [1, 1]].map(([a, b]) => [x + (a - .5) * w, y, z + (b - .5) * d, from ? a : 1 - a, b])
    for (const i of [0, 2, 1, 1, 2, 3]) { const [px, py, pz, u, v] = corner[i]; position.push(px, py, pz); uv.push(u, v) }
  }
  for (const [edge, inward] of [[curb, -1], [farCurb, 1]]) for (let x = west + 1 + r() * 2; x < east - 3; x += 2.2 + r() * 3.6) {
    const w = 1.4 + r() * 2.8, d = .28 + r() * .34
    pool(x + w / 2, edge + inward * (d / 2 + .02), w, d)
    x += w * .5
  }
  for (let i = 0; i < 14; i++) pool(west + 2 + r() * (east - west - 5), lanes[Math.floor(r() * lanes.length)] + (r() < .5 ? -.8 : .8), .7 + r() * 1.5, .25 + r() * .4)
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  geometry.setAttribute('normal', new T.Float32BufferAttribute(position.map((_, i) => i % 3 === 1 ? 1 : 0), 3))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  const mesh = new T.Mesh(geometry, new T.MeshStandardMaterial({ color: '#0f100f', alphaMap: mask, roughness: .07, metalness: .25, transparent: true, opacity: .74, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }))
  mesh.renderOrder = -1
  return mesh
}

export function carriageway(road: Road) {
  const g = new T.Group(), on = marks(), r = random(8200)
  const { west, east, curb, farCurb, lanes, standing } = road
  g.add(tone(road))
  const span = () => west + 3 + r() * (east - west - 7)
  const lane = () => lanes[Math.floor(r() * lanes.length)] + (r() - .5) * .9
  const end = east - 2
  // Service trenches: long ones beside a lane joint, and short ones crossing from the kerb to a building's main.
  const along = (name: string, from: number, long: number, z: number, wide: number) => {
    for (let at = from; at < from + long - .5; at += 4.4) {
      const piece = Math.min(4.4, from + long - at)
      on.lay(name, at + piece / 2, z, piece, wide, 0, 1, r() < .5)
    }
  }
  along('trenchOld', west + 4, 13.2, lanes[0] - 1.05, .78)
  along('trenchNew', west + 22, 8.8, lanes[1] + .42, .66)
  along('trenchOld', west + 30, 11, lanes[2] - .3, 1.0)
  for (const [name, x, wide, reach] of [['trenchNew', west + 13.6, .72, 1], ['trenchOld', west + 25.3, .9, .5], ['trenchNew', west + 37.7, .56, .5], ['trenchOld', west + 41.2, .66, 1]] as const) {
    const long = (curb - farCurb) * reach
    for (let at = 0; at < long - .2; at += 3) {
      const piece = Math.min(3, long - at)
      on.lay(name, x, curb - at - piece / 2, piece, wide, Math.PI / 2, 1, r() < .5)
    }
  }
  for (let i = 0; i < 17; i++) {
    const x = span(), z = lane(), w = .8 + r() * r() * 2.4
    on.lay(i % 3 ? 'patch' : 'patchPale', x, z, w, w * (.45 + r() * .35), (r() - .5) * .16, .75 + r() * .25, r() < .5, .8 + r() * .35)
  }
  for (let i = 0; i < 15; i++) on.lay('pothole', span(), lane(), .35 + r() * .6, .28 + r() * .4, r() * 6.3, 1, r() < .5)
  for (let i = 0; i < 24; i++) {
    const w = 1.2 + r() * 2.2
    on.lay('crazed', span(), lanes[Math.floor(r() * lanes.length)] + (r() < .5 ? -.75 : .75), w, .6 + r() * .5, (r() - .5) * .1, 1, r() < .5)
  }
  for (let i = 0; i < 46; i++) on.lay('seam', span(), farCurb + .7 + r() * (curb - farCurb - 1.4), 1.5 + r() * 3, .16, r() < .6 ? (r() - .5) * .2 : Math.PI / 2 + (r() - .5) * .3, .9, r() < .5)
  // Iron over the services, in rows where the mains run.
  for (const [x, z, round] of [[5, -.62, 1], [8.4, -.18, 0], [15.7, -.45, 1], [22.6, -.3, 1], [27.9, -.72, 0], [33.4, -.55, 1], [39.3, -.22, 0], [43.6, -.6, 1], [11.6, -1.62, 1], [29.6, -1.45, 1], [36.1, -1.7, 0]] as const) {
    if (west + x > end) continue
    on.lay(round ? 'manhole' : 'hatch', west + x, curb + z * (curb - farCurb) / 2, .98, .98, round ? r() * 6.3 : (r() - .5) * .05)
  }
  for (let i = 0; i < 16; i++) on.lay('valve', span(), r() < .5 ? curb - .4 - r() * .8 : farCurb + .4 + r() * .8, .34, .34, (r() - .5) * .5)
  for (const car of standing) {
    if (car.x < west + 1 || car.x > end) continue
    on.lay('oil', car.x + car.nose * car.length * .28, car.z + (r() - .5) * .2, 1.9, 1.05, (r() - .5) * .2, .95, r() < .5)
    // Where the one before stood.
    on.lay('oil', car.x + (r() - .5) * 3.6, car.z + (r() - .5) * .3, 1.2, .7, r() - .5, .7, r() < .5)
  }
  for (let i = 0; i < 26; i++) on.lay('oil', span(), r() < .5 ? lanes[0] + (r() - .5) * .5 : lanes[lanes.length - 1] + (r() - .5) * .5, .5 + r(), .3 + r() * .5, (r() - .5) * .6, .5 + r() * .5, r() < .5)
  for (const [edge, inward, turn] of [[curb, -1, Math.PI], [farCurb, 1, 0]]) {
    for (let x = west; x < end; x += 3.2) {
      const deep = .34 + r() * .22
      on.lay('gutter', x + 1.6, edge + inward * (deep / 2 + .004), 3.4, deep, turn, 1, r() < .5)
    }
    // The single yellow no-stopping line, broken and rubbed where tyres ride on it.
    for (let x = west; x < end; x += 3) on.lay('yellow', x + 1.5 + (r() - .5) * .1, edge + inward * .42, 2.98, .16, (r() - .5) * .006, .65 + r() * .3, r() < .5)
  }
  g.add(on.mesh())
  if (!lightGraphics) g.add(water(road))
  return g
}

/** One paving slab: the middle of its joints bounds it. */
export type Slab = { x0: number, x1: number, z0: number, z1: number }
// Where the joints run in materials/street/paving.webp, as fractions of its width from the top left:
// four courses, each with the places of its upright joints.
const courses: [number, number, number[]][] = [
  [0, 225, [95, 392, 643, 878]], [225, 465, [148, 385, 657, 933]], [465, 752, [244, 525, 730, 972]], [752, 1024, [190, 460, 757, 972]],
].map(([a, b, at]) => [(a as number) / 1024, (b as number) / 1024, (at as number[]).map(v => v / 1024)])

/** The slabs drawn on the top of a box wearing the painted paving, wherever its texture puts them. */
export function slabsOf(box: T.Mesh) {
  const { position, normal, uv } = box.geometry.attributes
  const top: number[] = []
  for (let i = 0; i < position.count && top.length < 3; i++) if (normal.getY(i) > .5) top.push(i)
  const [a, b, c] = top.map(i => ({ x: position.getX(i) + box.position.x, z: position.getZ(i) + box.position.z, u: uv.getX(i), v: uv.getY(i) }))
  // uv = M (x, z) + k, so (x, z) follows by inverting M.
  const det = (b.x - a.x) * (c.z - a.z) - (c.x - a.x) * (b.z - a.z)
  const m = [
    ((b.u - a.u) * (c.z - a.z) - (c.u - a.u) * (b.z - a.z)) / det, ((c.u - a.u) * (b.x - a.x) - (b.u - a.u) * (c.x - a.x)) / det,
    ((b.v - a.v) * (c.z - a.z) - (c.v - a.v) * (b.z - a.z)) / det, ((c.v - a.v) * (b.x - a.x) - (b.v - a.v) * (c.x - a.x)) / det,
  ]
  const inv = m[0] * m[3] - m[1] * m[2]
  const world = (u: number, v: number) => {
    const du = u - a.u, dv = v - a.v
    return [a.x + (du * m[3] - dv * m[1]) / inv, a.z + (dv * m[0] - du * m[2]) / inv]
  }
  const uvAt = (x: number, z: number) => [a.u + m[0] * (x - a.x) + m[1] * (z - a.z), a.v + m[2] * (x - a.x) + m[3] * (z - a.z)]
  /** The slab under a point. */
  return (x: number, z: number): Slab => {
    const [u, v] = uvAt(x, z), tu = Math.floor(u), tv = Math.floor(v), down = 1 - (v - tv), across = u - tu
    const [top0, bottom, joints] = courses.find(([, to]) => down <= to) ?? courses[3]
    let after = joints.findIndex(j => j > across)
    if (after < 0) after = joints.length
    const left = after ? joints[after - 1] : joints[joints.length - 1] - 1
    const right = after < joints.length ? joints[after] : joints[0] + 1
    const p = world(tu + left, tv + 1 - top0), q = world(tu + right, tv + 1 - bottom)
    return { x0: Math.min(p[0], q[0]), x1: Math.max(p[0], q[0]), z0: Math.min(p[1], q[1]), z1: Math.max(p[1], q[1]) }
  }
}

export type Walk = {
  west: number, east: number
  /** The far and near edges of the open paving, near < far in z. */
  near: number, far: number
  /** The edge the buildings stand on. */
  shop: number
  slabAt: (x: number, z: number) => Slab
  /** Places where food is sold or people wait: grease, spills and gum gather there. */
  busy: { x: number, z: number, reach: number }[]
  /** Cast iron already set in the paving, which needs its stain. */
  iron: { x: number, z: number, size: number }[]
  seed: number
}

export function pavement({ west, east, near, far, shop, slabAt, busy, iron, seed }: Walk) {
  const on = marks(), r = random(8300 + seed)
  const wall = Math.abs(shop - near) < Math.abs(shop - far) ? near : far, out = wall === near ? 1 : -1
  const x = () => west + .5 + r() * (east - west - 1), z = () => near + .15 + r() * (far - near - .3)
  const taken = new Set<string>()
  const relay = (name: string, sx: number, sz: number, alpha = 1, shade = 1) => {
    const s = slabAt(sx, sz), key = s.x0.toFixed(2) + ',' + s.z0.toFixed(2)
    // Whole slabs only: one the kerb or the wall cuts short keeps the tile's own face.
    if (taken.has(key) || s.z0 < near - .02 || s.z1 > far + .02 || s.x0 < west || s.x1 > east) return
    taken.add(key)
    on.lay(name, (s.x0 + s.x1) / 2, (s.z0 + s.z1) / 2, s.x1 - s.x0, s.z1 - s.z0, 0, alpha, name.startsWith('cracked') && r() < .5, shade)
  }
  const area = (east - west) * (far - near)
  for (let i = 0; i < area * .24; i++) relay('cracked' + Math.floor(r() * 3), x(), z(), .75 + r() * .25)
  // Relaid slabs come in small groups, where something was dug up.
  for (let i = 0; i < area * .055; i++) {
    const name = ['slabPale', 'slabDark', 'slabDark', 'slabRed'][Math.floor(r() * 4)]
    let sx = x(), sz = z()
    for (let k = 0, n = 1 + Math.floor(r() * r() * 5); k < n; k++) {
      relay(name, sx, sz, .7 + r() * .3, .8 + r() * .4)
      const s = slabAt(sx, sz)
      if (r() < .7) sx = s.x1 + .1
      else sz = s.z1 + .1
    }
  }
  for (let i = 0; i < (east - west) / 5; i++) {
    const w = .5 + r() * 1.3
    on.lay('cement', x(), z(), w * .8, w * (.34 + r() * .2), (r() - .5) * .12, .65 + r() * .3, r() < .5, .75 + r() * .3)
  }
  for (let i = 0; i < area * .055; i++) on.lay('gum', x(), z(), .7 + r() * .8, .7 + r() * .8, r() * 6.3, .65 + r() * .35, r() < .5)
  // Water and grime thrown out of the shop doors.
  for (let at = west + r() * 2; at < east - .5; at += 1.1 + r() * 2.6) {
    const w = .6 + r() * 1.1, d = .45 + r() * .7
    on.lay('spill', at, wall + out * (d * .42), w, d, (r() - .5) * .6, .45 + r() * .5, r() < .5)
  }
  for (const spot of busy) {
    if (spot.x < west || spot.x > east) continue
    for (let k = 0; k < 5; k++) {
      const s = .5 + r() * .9
      const sx = spot.x + (r() - .5) * spot.reach * 2, sz = Math.max(near + s * .3, Math.min(far - s * .3, spot.z + (r() - .5) * spot.reach))
      on.lay(k < 3 ? 'spill' : 'gum', sx, sz, s, s * (.7 + r() * .3), r() * 6.3, k < 3 ? .6 + r() * .4 : 1, r() < .5)
    }
  }
  for (const lid of iron) on.lay('halo', lid.x, lid.z, lid.size * 2.9, lid.size * 2.9, r() * 6.3)
  for (let i = 0; i < (east - west) / 3; i++) on.lay(r() < .6 ? 'valve' : 'hatch', x(), z(), .34 + r() * .24, .34 + r() * .24, (r() - .5) * .08)
  return on.mesh()
}
