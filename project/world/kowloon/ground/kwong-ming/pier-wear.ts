import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { box, random, rod } from '../../../../../engine/objects'
import { tag } from '../../../../../engine/tag'
import { crack, spall } from '../../../../components/architecture/wall-decay'
import { plinth } from '../../../../components/architecture/wall-decay/plinth'
import { bare, broken, dark, mortar } from '../../../../components/architecture/wall-decay/finishes'
import { tier } from '../../../../../engine/quality'
import { laneHeight } from './grade'
import { aged } from '../../../../materials/oxidation'
import { wallFinish } from '../../../../materials/wall-finish'
import { services } from './pier-cables'
import { noise, peel, split } from './pier-damage'

// A point of one level of a casting: where it lies, what the face from it to the next point is made of, and how
// much dirt has dulled it there.
type Point = { lift?: number, x: number, z: number, skin: number, tone: [number, number, number] }
// A block lofted through its levels, every level with the same count of points running round it. Faces are flat.
// One geometry for each material (skin), so that broken places can show what is under the coat.
function loft(levels: number[], ring: (y: number) => Point[], skins: number, top = false) {
  const made = Array.from({ length: skins }, () => ({ position: [] as number[], uv: [] as number[], color: [] as number[] }))
  const put = (skin: number, p: Point, y: number, u: number, v: number) => {
    made[skin].position.push(p.x, y + (p.lift ?? 0), p.z)
    made[skin].uv.push(u, v + (p.lift ?? 0))
    made[skin].color.push(...p.tone)
  }
  const rings = levels.map(y => ring(y))
  // A level that the levels either side of it already draw, to the millimetre and the shade, is left out.
  const drawn = (from: number, to: number) => rings.slice(from + 1, to).every((points, n) => {
    const t = (levels[from + 1 + n] - levels[from]) / (levels[to] - levels[from])
    return points.every((p, i) => {
      const a = rings[from][i], b = rings[to][i], near = (u: number, v: number, w: number, most: number) =>
        Math.abs(T.MathUtils.lerp(u, v, t) - w) < most
      return p.lift === undefined && p.skin === a.skin && p.skin === b.skin && near(a.x, b.x, p.x, .0012) && near(a.z, b.z, p.z, .0012)
        && p.tone.every((tone, c) => near(a.tone[c], b.tone[c], tone, .045))
    })
  })
  for (let from = 0, to = 1; to < levels.length; from = to++) {
    while (to + 1 < levels.length && levels[to + 1] - levels[from] < .2 && drawn(from, to + 1)) to++
    const y0 = levels[from], y1 = levels[to], low = rings[from], high = rings[to]
    let along = 0, above = 0
    for (let i = 0; i < low.length; i++) {
      const k = (i + 1) % low.length, a = low[i], b = low[k], c = high[k], e = high[i]
      const skin = Math.max(a.skin, e.skin), u0 = along, u1 = along += Math.hypot(b.x - a.x, b.z - a.z)
      const v0 = above, v1 = above += Math.hypot(c.x - e.x, c.z - e.z)
      put(skin, a, y0, u0, y0); put(skin, b, y0, u1, y0); put(skin, c, y1, v1, y1)
      put(skin, a, y0, u0, y0); put(skin, c, y1, v1, y1); put(skin, e, y1, v0, y1)
    }
  }
  if (top) {
    const rim = rings[rings.length - 1], y = levels[levels.length - 1]
    const centre: Point = { x: 0, z: 0, skin: 0, tone: [.65, .64, .6] }
    rim.forEach((p, i) => {
      for (const v of [centre, p, rim[(i + 1) % rim.length]]) put(0, v, y, v.x, v.z)
    })
  }
  return made.map(({ position, uv, color }) => {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(position, 3))
    g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    g.setAttribute('color', new T.Float32BufferAttribute(color, 3))
    g.computeVertexNormals()
    return g
  })
}

const step = T.MathUtils.smoothstep

// Where carts and shoulders have knocked pieces off the pier's four arrises: how far each is cut back on the face
// before the corner and on the face after it. The two differ, so a break has no ruled edge. The first two face the lane.
function knocks(seed: number, d: number, keep: [from: number, to: number, most: number][]) {
  const r = random(seed + 90), rough = noise(seed + 91)
  const corners = [0, 1, 2, 3].map(corner => {
    const lane = d > 0 ? corner < 2 : corner > 1
    // A few long breaks, then many small chips, so that no stretch of arris stays ruled.
    return Array.from({ length: lane ? 30 : 10 }, (_, i) => {
      const big = lane ? i < 9 : i < 3
      return {
        at: i < 16 && lane ? .15 + r() * 1.15 : .15 + r() * 2.95, half: big ? .03 + r() ** 2 * .14 : .009 + r() * .018,
        deep: big ? (lane ? .013 : .008) + r() * .02 : .007 + r() * .008,
        // A break runs further into one face than the other.
        lean: .45 + r() * 1.1,
      }
    })
  })
  return (y: number) => corners.map((bites, corner) => [0, 1].map(face => {
    let cut = .0028 + .0042 * rough(y * 13 + corner * 7 + face * 29)
    for (const { at, half, deep, lean } of bites) {
      const t = Math.abs(y - at) / half
      if (t < 1) cut = Math.max(cut, deep * (face ? lean : 1.9 - lean) * (1 - t ** 4) * (.05 + .9 * rough(y * 19 + corner * 31 + face * 13) + .5 * rough(y * 67 + corner * 17 + face * 41)))
    }
    cut = Math.min(cut, .024)
    for (const [from, to, most] of keep) if (y > from && y < to) cut = Math.min(cut, most)
    return cut
  }))
}

// Cover blown off the steel: a ragged hollow in one flank, from its foot at low to its head at low + long.
type Hollow = { low: number, long: number, mid: number, wide: number, deep: number }

// One level of the shaft, 160 by 180 mm. h is the height over the lane, foot is the mesh origin.
function shaftRing(seed: number, d: number, hollows: Hollow[], keep: Parameters<typeof knocks>[2], foot: number) {
  const cuts = knocks(seed, d, keep), edge = noise(seed + 7), mottle = noise(seed + 8), streak = noise(seed + 9)
  const half = .09, deepest = .08
  return (h: number, collar = false): Point[] => {
    const y = h + foot, cut = cuts(y)
    // Dirt: damp and splash at the foot, the grease of passing hands, soot under the cap, rust running from the
    // strap on the side the drain leaks, and the general blotching of old paint.
    const tone = (x: number, z: number, hollow = 0, below = 0): Point['tone'] => {
      const lane = step(x * d, .02, .075), column = x * 61 + z * 97
      let shade = .86 + .26 * mottle(y * 4.3 + column) * (.6 + .4 * mottle(y * 17 + column * 2))
      shade *= 1 - .2 * lane * step(y, .7, .95) * (1 - step(y, 1.25, 1.65)) * (.4 + mottle(y * 9 + z * 40))
      shade *= 1 - .28 * step(y, 2.55, 3.2)
      const damp = 1 - step(y, .1, .42 + .3 * mottle(column * 1.7))
      const rust = Math.max(below, (1 - step(2.24 - y, .05, .35 + .7 * streak(column * 2.3))) * step(2.24 - y, -.04, 0) * streak(column * 3.1))
      const seep = step(streak(column * .9 + y * .8), .55, .85) * step(y, 1.5, 3) * .35
      return [shade * (1 - .5 * damp - .2 * seep - .08 * rust) * (1 - .4 * hollow),
        shade * (1 - .48 * damp - .14 * seep - .36 * rust) * (1 - .43 * hollow),
        shade * (1 - .56 * damp - .2 * seep - .55 * rust) * (1 - .47 * hollow)]
    }
    const point = (x: number, z: number, skin = 0, hollow = 0, below = 0): Point => ({ x, z, skin, tone: tone(x, z, hollow, below) })
    // A flank from its back arris to its lane arris (flank +1) or the other way (-1): lip, floor, floor, floor, lip.
    const flank = (side: 1 | -1) => {
      const { low, long, mid, wide, deep } = hollows[side > 0 ? 0 : 1]
      const t = (y - low) / long, open = t > 0 && t < 1 ? Math.min(1, Math.sin(Math.PI * t) * 1.9) : 0
      // The two edges break on their own, in bites of two sizes, and the whole hole wanders as it climbs.
      const drift = mid + (edge(y * 8 + side * 11) - .5) * .022 * open
      const reach = (slow: number, fine: number) => wide * open * (.2 + 1.05 * edge(slow) + .4 * edge(fine))
      const left = Math.max(-.054, drift - reach(y * 19 + side * 5, y * 90 + side))
      const right = Math.min(.054, drift + reach(y * 23 + side * 23, y * 79 - side))
      const sink = deep * Math.min(1, open * 1.7), inset = Math.min(.007, (right - left) / 4)
      // Rust washes down the concrete under the hole.
      const wash = y < low + .03 ? (1 - step(low - y, 0, .4)) * (.35 + .65 * streak(y * 7 + side * 3)) : 0
      const at = open ? [left, left + inset, (left + right) / 2, right - inset, right] : [-.04, -.02, mid, .02, .04]
      const skin = open ? [1, 2, 2, 1, 0] : [0, 0, 0, 0, 0]
      const points = at.map((x, i) => {
        const inner = i > 0 && i < 4, depth = inner ? sink * (.82 + .3 * edge(y * 53 + i * 7 + side)) : 0
        return point(x, side * (half - Math.min(depth, deepest)), skin[i], inner ? open : 0, i ? wash : wash * .4)
      })
      // Sound columns either side of the widest break, so that dirt can differ across the face.
      points.unshift(point(-.055, side * half))
      points.push(point(.055, side * half))
      if (side > 0) return points
      // A point names the finish of the face that follows it: going the other way round, that of the next point.
      points.reverse()
      return points.map((p, i) => ({ ...p, skin: points[i + 1]?.skin ?? p.skin }))
    }
    // An arris: the point on the face before it, the broken middle and the point on the face after it.
    const corner = (i: number, x: number, z: number) => {
      const sx = Math.sign(x), sz = Math.sign(z), [before, after] = cut[i], deep = Math.max(before, after)
      const skin = deep > .0085 ? 1 : 0, inwards = (edge(y * 67 + i * 19) - .3) * Math.min(before, after) * .7
      // Faces are met in turn: going round, the first of the two is along x at corners a and c, along z at b and e.
      const alongX = i % 2 === 0
      const first = alongX ? point(x - sx * before, z, skin) : point(x, z - sz * before, skin)
      const last = alongX ? point(x, z - sz * after) : point(x - sx * after, z)
      const [ax, az] = alongX ? [before, after] : [after, before]
      return [first, point(x - sx * (ax / 2 + inwards), z - sz * (az / 2 + inwards), skin), last]
    }
    const near = .08 * d, far = -.08 * d
    // d turns the lane face to +x or -x. The order round stays the same, so the arrises trade their knocks.
    const west = Math.min(near, far), east = Math.max(near, far)
    const a = corner(0, east, half), b = corner(1, east, -half), c = corner(2, west, -half), e = corner(3, west, half)
    // Extra samples at the foot trace the pipe skirt and the two edges of the riser.
    const clip = (x: number) => {
      if (!collar) return [point(x, .01)]
      const strip = x === east ? [.054, .03, .01, -.022, -.054] : [-.054, -.022, .01, .03, .054]
      return strip.map(z => point(x, z))
    }
    return [...flank(1), ...a, ...clip(east), ...b, ...flank(-1), ...c, ...clip(west), ...e]
  }
}

let coat: T.Material | undefined
let cement: T.MeshStandardMaterial | undefined

function collarFinish() {
  if (!cement) {
    cement = mortar('#aaa293').clone()
    const grit = cement.map!.clone()
    grit.repeat.set(4, 4)
    cement.map = cement.bumpMap = grit
    cement.bumpScale = .0016
  }
  return cement
}

// A concrete pier: cast footing and cap block, knocked arrises, and cover blown off the steel where the drain
// beside it leaks, all cut into the casting itself. Damage and dirt are invented.
export function pierWear(g: T.Group, pier: T.Mesh, side: number, z: number) {
  const x = pier.position.x, seed = Math.round(Math.abs(z * 37 + side * 11)), d = -side
  const r = random(seed), concrete = collarFinish(), rust = aged('#73422a')
  const ground = laneHeight(x, z), way = z === -4.38 ? -1 : 1
  // The drain stands before the lane face, so the damage is on the flanks seen walking past.
  const hollows: Hollow[] = [1, -1].map(() => ({
    low: Math.max(.5, ground + .36) + r() * .5, long: .34 + r() * .34, mid: (r() - .5) * .018, wide: .038 + r() * .012,
    deep: .022,
  }))
  const sill = ground + .152, head = 3.14
  const rise = tier === 'low' ? .045 : .016, count = Math.ceil((head - sill) / rise)
  const levels = Array.from({ length: count + 1 }, (_, i) => T.MathUtils.lerp(sill, head, i / count) - pier.position.y)
  // Shallow where the drain clips and the strap sit on the arrises.
  const keep: Parameters<typeof knocks>[2] =
    [[.47, .53, .009], [1.27, 1.33, .009], [2.07, 2.13, .009], [2.87, 2.93, .009], [2.19, 2.31, .0042], [ground + .15, 1.8, .024]]
  const shaft = shaftRing(seed, d, hollows, keep, pier.position.y)
  const [skin, scars, core] = loft(levels, shaft, 3)
  // The same coat as the lane walls, its own copy so that it can take the dirt.
  coat ??= Object.assign(wallFinish('plaster', 45, '#b9b1a1'), { vertexColors: true })
  pier.geometry.dispose()
  pier.geometry = skin
  pier.material = coat
  const piece = (geometry: T.BufferGeometry, finish: T.Material, y = 0) => {
    const mesh = new T.Mesh(geometry, finish)
    mesh.position.set(x, y, z)
    g.add(tag(mesh, 'lane-wall-pier'))
  }
  piece(scars, broken('#aaa293'), pier.position.y)
  piece(core, bare('#a39a8c'), pier.position.y)
  // Rusted bars lie inside the hollows, behind the line of the face, with their links across them.
  const stone = broken('#857b6b'), lay = (geometry: T.BufferGeometry, finish: T.Material) => {
    const mesh = new T.Mesh(geometry, finish)
    mesh.position.set(x, 0, z)
    g.add(tag(mesh, 'lane-wall-pier'))
  }
  hollows.forEach(({ low, long, mid, wide, deep }, i) => {
    const flank = i ? -1 : 1, at = (out: number) => z + flank * (.09 - out)
    const bar = (from: [number, number, number], to: [number, number, number], radius: number) =>
      tag(rod(g, from, to, radius, rust, 8), 'lane-wall-pier')
    for (const s of [-.017, .017])
      bar([x + mid + s, low + .045, at(.0165)], [x + mid + s + (r() - .5) * .006, low + long - .045, at(.0165)], .0052)
    // Links were tied by hand: unevenly spaced and hardly any of them level.
    for (let y = low + .08 + r() * .03; y < low + long - .08; y += .085 + r() * .06)
      bar([x + mid - wide * .72, y, at(.0112)], [x + mid + wide * .72, y + (r() - .5) * .034, at(.0112)], .0028)
    // Scale swelling off the steel, and stones of the mix standing out of the broken floor.
    const scales: T.BufferGeometry[] = [], stones: T.BufferGeometry[] = [], bits = tier === 'low' ? 12 : 26
    for (let n = 0; n < bits; n++) {
      const scale = n < bits * .4, size = scale ? .0028 + r() * .0028 : .003 + r() * .005
      const geometry = new T.DodecahedronGeometry(size).scale(1, scale ? 1.8 : .8, .6)
      const count = geometry.attributes.position.count, shade = .7 + r() * .5
      geometry.setAttribute('color', new T.Float32BufferAttribute(new Array(count * 3).fill(shade), 3))
      geometry.rotateZ(r() * 3)
      geometry.translate(mid + (scale ? (n % 2 ? .017 : -.017) : (r() - .5) * wide * .8),
        low + long * (.2 + r() * .6), flank * (.09 - (scale ? .0165 : deep * .92)))
      ;(scale ? scales : stones).push(geometry)
    }
    lay(mergeGeometries(scales), rust)
    lay(mergeGeometries(stones), stone)
    lay(split(seed + 60 + i, flank, mid + .017, low + long - .012, low + long + .12 + r() * .12), dark())
    lay(split(seed + 62 + i, flank, mid - .017, low + .012, Math.max(ground + .18, low - .08 - r() * .1)), dark())
  })
  // Old paint lifting higher up on the flank without cables, clear of the strap and the hollows.
  for (const flank of [-way]) {
    const spots = [[2.02, .045, .07], [2.55, .05, .12], [2.85, .04, .085]]
    for (const [n, [y, wide, tall]] of spots.entries()) {
      const narrow = wide * (.6 + r() * .4), off = (r() - .5) * 2 * (.053 - narrow)
      const [bared, curl] = peel(seed + 70 + n * 3 + flank, flank, off, y + (r() - .5) * .05, narrow, tall * (.6 + r() * .4))
      lay(bared, coat)
      lay(curl, coat)
    }
  }
  // Grow each collar from the exact rim of the shaft. Only the flanks flare out.
  // The foot follows the paving, including the step across the pier at -7.42 m.
  function collar(join: number, rows: [height: number, flare: number, shade: number][], cap: boolean) {
    const rim = shaft(join - pier.position.y, true), chips = noise(seed + (cap ? 32 : 31))
    const heights = rows.map(([height]) => height)
    const ring = (height: number): Point[] => {
      const i = heights.indexOf(height), [, flare, shade] = rows[i]
      return rim.map(({ x: px, z: pz }, k) => {
        const grain = chips(k * 3.7 + i * .9), worn = chips(k * 1.9 + i * 5.1)
        const chip = chips(px * 38 + Math.sign(pz) * 9 + i * .6)
        const side = pz + Math.sign(pz) * flare * (.68 + .32 * chip) * step(Math.abs(pz), .054, .09)
        const foot = !cap && i < 2
        // Leave a recess behind the drain's mortar skirt.
        const recess = foot && ground === 0 && px * d > .075 ? .037 * (1 - step(Math.abs(pz), .01, .065)) : 0
        const across = px * (1 - flare * .65) - d * recess
        const lift = foot ? laneHeight(x + across, z + side) - ground : flare * (chip - .5) * .38
        const wet = cap ? 0 : (1 - step(height - ground, .01, .12)) * (.55 + .45 * grain)
        const t = shade * (.72 + .52 * worn) * (1 - .48 * wet)
        return { x: across, z: side, lift, skin: 0, tone: [t, t * .99, t * (.94 - .12 * wet)] }
      })
    }
    piece(loft(heights, ring, 1, cap)[0], concrete)
  }
  collar(sill, [[ground + .003, .026, .46], [ground + .048, .024, .76], [ground + .104, .023, .88],
    [ground + .119, .021, 1.1], [ground + .137, .009, 1.22], [sill, 0, .74]], false)
  collar(head, [[head, 0, .53], [3.154, .018, .71], [3.232, .02, .77], [3.26, .009, .64]], true)
  // The cables take the flank away from the meter beside a pier.
  services(g, x, z, d, way, seed)
}

// A bay's return wall: an angle iron guards the arris that carts strike, with damage on the outer flank.
export function returnWear(g: T.Group, piece: T.Mesh, side: number, end: number, depth: number) {
  const { x, z } = piece.position, front = x - side * (depth - .008) / 2, outer = z + end * .031
  const rust = aged('#6b4432'), seed = Math.round(Math.abs(z * 41)) + 570
  const put = (at: [number, number, number], size: [number, number, number]) =>
    tag(box(g, at, size, rust), 'lane-wall-return')
  put([front - side * .004, .83, outer - end * .022], [.008, 1.5, .052])
  put([front + side * .022, .83, outer + end * .004], [.052, 1.496, .008])
  for (const y of [.2, .62, 1.04, 1.5])
    tag(rod(g, [front + side * .03, y, outer + end * .006], [front + side * .03, y, outer + end * .016], .009, rust, 8), 'lane-wall-return')
  const flank = end > 0 ? '+z' : '-z', wide = depth - .09, r = random(seed)
  plinth(piece, flank, -wide / 2, wide / 2, -piece.position.y + .004, .24, seed, '#9a9284')
  spall(piece, flank, { u: (r() - .5) * .08, v: .2 + r() * .4, w: wide * .55, h: .42, seed: seed + 1 }, .012)
  crack(piece, flank, [-wide * .3, 1.4 - r() * .3], [wide * .2, .75], seed + 2, .006)
}
