// The clinic's surfaces, after the dentist's surgery of photo U10 (small dark floor mosaic with pale dots, a pink
// mosaic dado under painted plaster, a rough white ceiling) and the worn paint of public/references/study-6.jpg.
import * as T from 'three'
import { clamp, fbm, hash, material, mix, paint, sheet, smooth } from './rooms/meis-home/surfaces'
import { joineryBox, joineryFinish, peels, wallFinish } from './clinic-walls'
import { painted } from '../../../../materials/scans'
import wallPaint from '../../../../components/architecture/b1-parts/paint/painted-clinicwall-color.webp'
import ceilingPaint from '../../../../components/architecture/b1-parts/paint/painted-clinicceiling-color.webp'

// The wall picture covers this many metres along and this many up from the floor.
const span = 3.96, tall = 2.56, tile = .033, dado = 1.287

function wallTexel(u: number, v: number) {
  const x = u * span, y = v * tall
  const grain = fbm(u, v, 160, 104, 203, 3), cloud = fbm(u, v, 6, 4, 207), edge = fbm(u, v, 40, 26, 219, 4)
  const fine = fbm(u, v, 72, 46, 221, 4)
  const damp = 1 - smooth(.03, .55, y - (fbm(u, v, 14, 9, 211, 4) - .5) * .9)
  let color: number[], h: number, rough: number
  if (y < dado) {
    const i = Math.floor(x / tile), j = Math.floor(y / tile), fx = x / tile - i, fy = y / tile - j
    const seam = Math.min(fx, 1 - fx, fy, 1 - fy), face = smooth(.05, .11, seam)
    const skirt = y < tile * 3
    const pick = hash(i, j, 223)
    let glaze = skirt ? mix([30, 34, 30], [46, 48, 42], pick) : mix([180, 130, 126], [212, 176, 166], pick)
    // Odd replacement tiles, and the worn capping course along the top.
    if (!skirt && pick > .93) glaze = pick > .965 ? [170, 176, 160] : [208, 198, 182]
    if (y > dado - tile) glaze = mix([152, 148, 126], [184, 178, 152], pick)
    // Speckle fired into the glaze.
    glaze = mix(glaze, [120, 82, 80], smooth(.66, .82, fbm(u, v, 300, 200, 225, 2)) * .55)
    color = mix([96, 82, 66], glaze, face)
    h = .55 + face * .22 + (hash(i, j, 224) - .5) * .06; rough = face > .5 ? .16 + edge * .22 : .85
    // A few pieces have dropped off and were filled with cement.
    if (hash(i, j, 227) > (y < .5 ? .93 : .972)) { color = mix([112, 102, 88], [142, 132, 114], grain); h = .42; rough = .92 }
    // Corners knocked off, splash dirt off the floor, greasy hands and brown water run down over the glaze.
    const chip = smooth(.66, .7, fbm(u, v, 140, 90, 228, 3)) * smooth(.45, .62, fbm(u, v, 12, 8, 230))
    color = mix(color, [116, 100, 82], chip); h -= chip * .25; rough += chip * .5
    const low = 1 - smooth(.08, .7, y + (cloud - .5) * .6)
    const greasy = (1 - smooth(0, .32, Math.abs(y - 1.05))) * smooth(.45, .7, fbm(u, v, 18, 11, 232))
    const drip = smooth(.55, .76, fbm(u, v, 48, 3, 234)) * smooth(.45, .66, fbm(u, v, 6, 2, 236)) * smooth(.3, 1.25, y)
    color = mix(color, [78, 60, 42], clamp(low * .6 + greasy * .45 + drip * .6))
    rough = clamp(rough + low * .35 + drip * .2)
    color = mix(color, [92, 70, 48], smooth(.46, .72, cloud * .6 + fine * .4) * .5 * (1.4 - face))
  } else {
    // Cream oil paint gone yellow and grimy, flaking in ragged patches to the old green coat and the render.
    color = mix([188, 180, 148], [210, 202, 174], cloud)
    color = mix(color, [160, 144, 108], smooth(.46, .72, fbm(u, v, 9, 6, 229)) * .7)
    h = .62 + (grain - .5) * .12; rough = .72
    // Paint fails first under the ceiling, above the dado and at the ends of a run, where damp gets in.
    const bias = .09 * smooth(1.9, 2.5, y) + .07 * (1 - smooth(0, .45, y - dado)) - .045 * (1 - Math.abs(fbm(u, v, 3, 1, 231) - .5) * 4)
    const zone = fbm(u, v, 5, 4, 233, 5) + bias
    const torn = zone * .62 + fbm(u, v, 24, 16, 235, 5) * .26 + fine * .12
    const flake = smooth(.555, .565, torn), lip = smooth(.54, .556, torn) * (1 - flake)
    color = mix(color, [226, 218, 190], lip * .8); h += lip * .12
    color = mix(color, mix([104, 132, 108], [142, 158, 132], grain), flake); h -= flake * .2; rough += flake * .12
    const bare = smooth(.625, .632, torn)
    color = mix(color, mix([112, 102, 90], [150, 138, 118], fine), bare); h -= bare * .18; rough = rough + bare * .15
    // Smoke under the ceiling, brown water running from above, and hands at shoulder height.
    color = mix(color, [106, 84, 52], smooth(1.85, 2.55, y + (cloud - .5) * .9) * .65)
    const run = smooth(.56, .78, fbm(u, v, 56, 2, 239)) * smooth(.45, .68, fbm(u, v, 5, 3, 241))
    color = mix(color, [112, 76, 44], run * .6)
    const hands = (1 - smooth(0, .34, Math.abs(y - 1.45))) * smooth(.46, .68, fbm(u, v, 20, 13, 251))
    color = mix(color, [120, 96, 74], hands * .5)
    const off = Math.abs(fbm(u, v, 7, 3, 257, 5) - .5)
    const crack = (1 - smooth(.0016, .0046, off)) * smooth(.5, .66, fbm(u, v, 4, 3, 263))
    color = mix(color, [92, 78, 58], crack * .5); h -= crack * .2
    // Black mould freckles gather where the paint is damp.
    color = mix(color, [66, 66, 48], smooth(.68, .76, fbm(u, v, 110, 70, 265, 3)) * smooth(.48, .66, zone) * .7)
  }
  color = mix(color, [70, 54, 40], damp * .65)
  return { color: color.map(c => c * (.92 + grain * .16)), height: h, rough }
}

// Dark brown-grey mosaic with a staggered lattice of small darker crosses, as in U10. 1.188 m to a picture.
function floorTexel(u: number, v: number) {
  const count = 36, x = u * count, y = v * count, i = Math.floor(x), j = Math.floor(y)
  const seam = Math.min(x - i, i + 1 - x, y - j, j + 1 - y)
  const face = smooth(.05, .1, seam + (fbm(u, v, 96, 96, 271, 2) - .5) * .05)
  const cross = (a: number, b: number) => Math.abs((a % 6) - 1) + Math.abs((b % 6) - 1) <= 1
  const motif = cross(i, j) || cross(i + 3, j + 3)
  let top = motif ? mix([30, 26, 28], [42, 36, 36], hash(i, j, 277)) : mix([86, 78, 72], [108, 98, 88], hash(i, j, 277))
  if (hash(i, j, 281) > .985) top = [132, 120, 102]
  const grime = fbm(u, v, 5, 5, 283, 5)
  let color = mix([72, 62, 50], top, face)
  color = mix(color, [74, 58, 40], smooth(.45, .72, grime) * .55)
  color = mix(color, [34, 28, 22], smooth(.66, .78, fbm(u, v, 110, 110, 293, 2)) * .55)
  // Dull trodden paths, dirt drifted into patches and a few cracked or cemented pieces.
  const path = smooth(.5, .68, fbm(u, v, 3, 3, 285, 4))
  color = mix(color, [128, 116, 98], path * .3)
  color = mix(color, [28, 22, 16], smooth(.56, .74, fbm(u, v, 9, 9, 287, 5)) * .45)
  if (hash(Math.floor(i / 2), Math.floor(j / 2), 289) > .985) color = mix([104, 96, 82], [128, 118, 100], fbm(u, v, 160, 160, 291))
  return { color: color.map(c => c * .84), height: face * .8 + hash(i, j, 307) * .09, rough: face > .5 ? .3 + smooth(.4, .7, grime) * .45 + path * .2 : .9 }
}

const ceilingTorn = (u: number, v: number) => fbm(u, v, 9, 9, 337, 5) * .7 + fbm(u, v, 30, 30, 339, 3) * .3

// Flakes of distemper still hanging by one edge over the bare patches, sagging toward the floor.
function ceilingFlakes(flakes: ReturnType<typeof sheet>, spans: number[][], y: number) {
  const step = .045, wrap = (a: number) => (a / 2.4 % 1 + 1) % 1
  const torn = (x: number, z: number) => ceilingTorn(wrap(x), wrap(z))
  const found: [number, number, number, number][] = []
  for (const [x0, x1, z0, z1] of spans) for (let z = z0 + .1; z < z1 - .1; z += step) for (let x = x0 + .1; x < x1 - .1; x += step) {
    // Standing just on sound paint, with a bare patch close by.
    if (torn(x, z) > .615) continue
    const dx = torn(x + .03, z) - torn(x - .03, z), dz = torn(x, z + .03) - torn(x, z - .03), steep = Math.hypot(dx, dz) || 1
    if (torn(x + dx / steep * step, z + dz / steep * step) < .628 || found.some(([a, b]) => Math.hypot(a - x, b - z) < .42)) continue
    found.push([x, z, dx / steep, dz / steep])
  }
  for (const [n, [x, z, dx, dz]] of found.entries()) {
    const long = .022 + hash(n, 1, 441) * .04, wide = .05 + hash(n, 2, 443) * .08, sag = .006 + hash(n, 3, 445) * .016
    const point = (i: number, j: number) => {
      const t = i / 4, r = (j / 6 - .5) * wide * (1 - .45 * t * t)
      const reach = long * t * (.7 + hash(n, j, 447) * .5) * (1 - .6 * (j / 3 - 1) ** 4)
      const at: [number, number, number] = [x + dx * reach - dz * r, y - .001 - sag * t * t - hash(n, i * 9 + j, 449) * .003 * t, z + dz * reach + dx * r]
      // It wears the paint it broke from.
      return { at, uv: [(x - dx * reach - dz * r) / 2.4, (z - dz * reach + dx * r) / 2.4] as [number, number] }
    }
    for (let i = 0; i < 4; i++) for (let j = 0; j < 6; j++) {
      const ring = [point(i, j), point(i + 1, j), point(i + 1, j + 1), point(i, j + 1)]
      for (const order of [[0, 1, 2, 3], [3, 2, 1, 0]]) flakes.quad(order.map(k => ring[k].at), order.map(k => ring[k].uv))
    }
  }
}

// Rough whitewashed concrete, smoke-browned, with soft water stains from above and a few lifting flakes.
function ceilingTexel(u: number, v: number) {
  const grain = fbm(u, v, 220, 220, 311, 2), lump = fbm(u, v, 48, 48, 312, 4), cloud = fbm(u, v, 4, 4, 313, 5)
  const leak = fbm(u, v, 4, 4, 317, 6)
  let color = mix([196, 192, 180], [216, 212, 200], lump)
  color = mix(color, [142, 120, 82], smooth(.36, .8, cloud) * .68)
  const inside = smooth(.56, .68, leak), rim = smooth(.6, .635, leak) * (1 - smooth(.64, .675, leak))
  color = mix(color, [150, 116, 70], inside * .5)
  color = mix(color, [112, 82, 50], rim * .5)
  color = mix(color, [80, 76, 58], smooth(.6, .8, fbm(u, v, 26, 26, 331, 4)) * smooth(.48, .68, cloud) * .5)
  const torn = ceilingTorn(u, v)
  const off = smooth(.622, .628, torn), edge = smooth(.605, .622, torn) * (1 - off)
  color = mix(color, [228, 222, 204], edge * .7)
  color = mix(color, mix([132, 122, 104], [160, 150, 130], grain), off)
  return { color, height: .55 + (lump - .5) * .5 + (grain - .5) * .35 + edge * .25 - off * .2, rough: .95 }
}

// The pale painted door of the photograph: grey-white gloss, browned by hands and feet and chipped at the edges.
function leafTexel(u: number, v: number) {
  const cloud = fbm(u, v, 5, 9, 353, 5), fine = fbm(u, v, 40, 80, 359, 3)
  const rim = Math.min(u, 1 - u, v * 2.6, (1 - v) * 2.6), foot = 1 - smooth(.04, .24, v + (cloud - .5) * .2)
  let color = mix([176, 178, 168], [204, 204, 192], cloud)
  color = mix(color, [132, 124, 104], smooth(.48, .72, fbm(u, v, 9, 14, 367, 4)) * .55)
  const handle = (1 - smooth(0, .22, Math.hypot(u - .86, (v - .47) * 2.4))) * smooth(.3, .6, fine)
  color = mix(color, [104, 82, 60], clamp(handle * .8 + foot * .7))
  const chip = smooth(.6, .63, fine * .55 + cloud * .25 + .3 * (1 - smooth(0, .09, rim)))
  color = mix(color, mix([98, 72, 48], [126, 96, 64], fine), chip)
  return { color, height: .6 - chip * .35 + (fine - .5) * .06, rough: .38 + chip * .45 + foot * .3 }
}

let made: Record<'wall' | 'floor' | 'ceiling' | 'trim' | 'leaf', T.Material> | undefined
export function clinicMaterials() {
  if (made) return made
  made = {
    // Shallow lips and no pockmarks: deep ones read as craters and printed outlines.
    wall: wallFinish(wallTexel, span, tall, dado, 1536, 1, .55),
    floor: material(paint(512, 512, floorTexel), 1.1),
    ceiling: material(paint(1024, 1024, ceilingTexel), 3),
    trim: joineryFinish('#465c50'),
    leaf: material(paint(256, 640, leafTexel), .9),
  }
  // The wall and ceiling colour was repainted with P-H3-Image over the code's own pictures, so that their relief,
  // tile grid and flakes still line up (the tiles below the dado are the code's).
  ;(made.wall as T.MeshStandardMaterial).map = painted(wallPaint)
  ;(made.ceiling as T.MeshStandardMaterial).map = painted(ceilingPaint)
  return made
}

type Span = { from: number, to: number }
type Opening = Span & { sill: number, head: number }
export type ClinicShell = {
  // The room's inside faces and the floor and ceiling heights. The toilet stands in the south-west corner.
  west: number, east: number, north: number, south: number, floor: number, ceiling: number,
  washroom: { east: number, north: number, doorFrom: number, doorTo: number, head: number },
  door: Span & { head: number }, eastWindow: Opening, southWindow: Opening,
}

export function clinicRoomSurfaces(parent: T.Object3D, room: ClinicShell) {
  const { west, east, north, south, floor, ceiling, washroom: wc, door, eastWindow, southWindow } = room
  const finish = clinicMaterials(), lift = .003
  const walls = sheet(), ground = sheet(), top = sheet()
  const runs: { a: [number, number], dx: number, dz: number, start: number, length: number, hole?: Opening }[] = []
  function face(a: [number, number], b: [number, number], start: number, hole?: Opening) {
    const length = Math.hypot(b[0] - a[0], b[1] - a[1]), dx = (b[0] - a[0]) / length, dz = (b[1] - a[1]) / length
    runs.push({ a, dx, dz, start, length, hole })
    const piece = (from: number, to: number, low: number, high: number) => {
      if (to - from < .001 || high - low < .001) return
      const at = (s: number, y: number): [number, number, number] => [a[0] + dx * s + dz * lift, floor + y, a[1] + dz * s - dx * lift]
      const map = (s: number, y: number): [number, number] => [(start + s) / span, y / tall]
      walls.quad([at(to, low), at(from, low), at(from, high), at(to, high)], [map(to, low), map(from, low), map(from, high), map(to, high)])
    }
    const h = ceiling - floor
    if (!hole) return piece(0, length, 0, h)
    piece(0, hole.from, 0, h)
    piece(hole.to, length, 0, h)
    piece(hole.from, hole.to, 0, hole.sill)
    piece(hole.from, hole.to, hole.head, h)
  }
  // Each run goes so that the face looks into the room: west, the toilet's two walls, south, east, north.
  face([west, north], [west, wc.north], 0)
  face([west, wc.north], [wc.east, wc.north], 1.7, { from: wc.doorFrom - west, to: wc.doorTo - west, sill: 0, head: wc.head })
  face([wc.east, wc.north], [wc.east, south], 2.9)
  face([wc.east, south], [east, south], .5, { from: southWindow.from - wc.east, to: southWindow.to - wc.east, sill: southWindow.sill, head: southWindow.head })
  face([east, south], [east, north], 1.3, { from: south - eastWindow.to, to: south - eastWindow.from, sill: eastWindow.sill, head: eastWindow.head })
  face([east, north], [west, north], 2.2, { from: east - door.to, to: east - door.from, sill: 0, head: door.head })

  for (const [a, b, c, d] of [[west, east, north, wc.north], [wc.east, east, wc.north, south]]) {
    const y = floor + lift, z = ceiling - lift
    ground.quad([[a, y, d], [b, y, d], [b, y, c], [a, y, c]], [[a / 1.188, -d / 1.188], [b / 1.188, -d / 1.188], [b / 1.188, -c / 1.188], [a / 1.188, -c / 1.188]])
    top.quad([[a, z, c], [b, z, c], [b, z, d], [a, z, d]], [[a / 2.4, c / 2.4], [b / 2.4, c / 2.4], [b / 2.4, d / 2.4], [a / 2.4, d / 2.4]])
  }
  const meshes = [walls.mesh(finish.wall), ground.mesh(finish.floor), top.mesh(finish.ceiling)]
  const flakes = sheet()
  ceilingFlakes(flakes, [[west, east, north, wc.north], [wc.east, east, wc.north, south]], ceiling - lift)
  // Their undersides are dingier than the flat of the ceiling: dust lodges on a lifting edge.
  const dingy = (finish.ceiling as T.MeshStandardMaterial).clone()
  dingy.color.set('#b4aa95')
  meshes.push(flakes.mesh(dingy))
  const curls = sheet()
  peels(curls, wallTexel, span, tall, (s, y, out) => {
    const run = runs.find(r => s >= r.start && s <= r.start + r.length)
    if (!run || y > ceiling - floor) return
    const { a, dx, dz, start, hole } = run, along = s - start
    if (hole && along > hole.from - .08 && along < hole.to + .08 && y < hole.head + .1) return
    return [a[0] + dx * along + dz * (lift + out), floor + y, a[1] + dz * along - dx * (lift + out)]
  })
  meshes.push(curls.mesh(finish.wall))
  parent.add(...meshes)

  const part = (x: number, y: number, z: number, w: number, h: number, d: number) => {
    const box = new T.BoxGeometry(w, h, d)
    const mesh = new T.Mesh(joineryBox(box), finish.trim)
    mesh.position.set(x, y, z)
    mesh.castShadow = mesh.receiveShadow = true
    parent.add(mesh)
  }
  // Painted casings round the door and both windows, proud of the plaster, with sills.
  const jamb = .065, proud = .026, mid = (door.from + door.to) / 2
  // The toilet doorway is cased the same way, on the clinic side.
  const wcMid = (wc.doorFrom + wc.doorTo) / 2
  for (const x of [wc.doorFrom - jamb / 2 + .008, wc.doorTo + jamb / 2 - .008]) part(x, floor + wc.head / 2, wc.north - proud / 2 + .003, jamb, wc.head, proud + .006)
  part(wcMid, floor + wc.head + jamb / 2 - .008, wc.north - proud / 2 - .0025, wc.doorTo - wc.doorFrom + jamb * 2, jamb, proud + .011)
  for (const x of [door.from - jamb / 2 + .008, door.to + jamb / 2 - .008]) part(x, floor + door.head / 2, north + proud / 2 - .003, jamb, door.head, proud + .006)
  part(mid, floor + door.head + jamb / 2 - .008, north + proud / 2 + .0025, door.to - door.from + jamb * 2, jamb, proud + .011)
  for (const [along, w] of [['z', eastWindow], ['x', southWindow]] as const) {
    const wide = w.to - w.from, high = w.head - w.sill, c = (w.from + w.to) / 2
    const put = (s: number, y: number, across: number, tallness: number, deep: number, back = .004) => along === 'x'
      ? part(s, floor + y, south - deep / 2 + back, across, tallness, deep)
      : part(east - deep / 2 + back, floor + y, s, deep, tallness, across)
    for (const s of [w.from, c, w.to]) put(s, w.sill + high / 2, s === c ? .04 : .058, high, s === c ? .02 : .03, s === c ? .002 : .004)
    put(c, w.head + .022, wide + .12, .06, .034, .007)
    put(c, w.sill + high * .72, wide, .03, .016, .001)
    put(c, w.sill - .02, wide + .16, .045, .1, .01)
  }
}
