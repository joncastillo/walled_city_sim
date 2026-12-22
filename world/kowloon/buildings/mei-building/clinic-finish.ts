// The clinic's surfaces, after the dentist's surgery of photo U10 (small dark floor mosaic with pale dots, a pink
// mosaic dado under painted plaster, a rough white ceiling) and the worn paint of public/references/study-6.jpg.
import * as T from 'three'
import { clamp, fbm, hash, material, mix, paint, sheet, smooth } from './rooms/meis-home/surfaces'

// The wall picture covers this many metres along and this many up from the floor.
const span = 3.96, tall = 2.56, tile = .033, dado = 1.287

function wallTexel(u: number, v: number) {
  const x = u * span, y = v * tall
  const grain = fbm(u, v, 160, 104, 203, 3), cloud = fbm(u, v, 6, 4, 207), edge = fbm(u, v, 40, 26, 219, 4)
  const damp = 1 - smooth(.03, .4, y - (fbm(u, v, 14, 9, 211, 4) - .5) * .5)
  let color: number[], h: number, rough: number
  if (y < dado) {
    const i = Math.floor(x / tile), j = Math.floor(y / tile), fx = x / tile - i, fy = y / tile - j
    const seam = Math.min(fx, 1 - fx, fy, 1 - fy), face = smooth(.05, .11, seam)
    const skirt = y < tile * 3, cap = y > dado - tile
    const pick = hash(i, j, 223)
    let glaze = skirt || cap ? mix([52, 66, 58], [70, 86, 74], pick) : mix([188, 140, 132], [210, 172, 160], pick)
    if (!skirt && !cap && pick > .95) glaze = [206, 196, 178]
    color = mix([122, 108, 92], glaze, face)
    h = .55 + face * .22; rough = face > .5 ? .28 + edge * .2 : .85
    // A few pieces have dropped off and were filled with cement.
    if (hash(i, j, 227) > .988 && !cap) { color = mix([128, 118, 102], [150, 140, 122], grain); h = .45; rough = .9 }
    color = mix(color, [104, 84, 62], smooth(.5, .75, cloud) * .35)
  } else {
    // Cream oil paint gone yellow, the older green coat showing where it has flaked.
    color = mix([196, 188, 158], [214, 207, 180], cloud)
    color = mix(color, [172, 160, 126], smooth(.5, .72, fbm(u, v, 9, 6, 229)) * .55)
    h = .6 + (grain - .5) * .1; rough = .75
    const blot = fbm(u, v, 14, 9, 233, 5)
    const flake = smooth(.63, .665, blot * .72 + edge * .28)
    color = mix(color, mix([106, 142, 112], [136, 160, 132], grain), flake * .9); h -= flake * .15
    color = mix(color, [120, 100, 66], smooth(1.95, 2.55, y + (cloud - .5) * .7) * .5)
    const run = smooth(.6, .78, fbm(u, v, 48, 2, 239)) * smooth(.5, .7, fbm(u, v, 5, 3, 241))
    color = mix(color, [138, 104, 66], run * .45)
    const hands = (1 - smooth(0, .3, Math.abs(y - 1.45))) * smooth(.48, .68, fbm(u, v, 20, 13, 251))
    color = mix(color, [138, 112, 86], hands * .35)
    const off = Math.abs(fbm(u, v, 7, 3, 257, 5) - .5)
    const crack = (1 - smooth(.0016, .0042, off)) * smooth(.55, .68, fbm(u, v, 4, 3, 263))
    color = mix(color, [88, 74, 56], crack * .75); h -= crack * .28
  }
  color = mix(color, [82, 66, 50], damp * .55)
  return { color: color.map(c => c * (.94 + grain * .12)), height: h, rough }
}

// Dark green-grey mosaic with a pale dot every fourth piece each way, 1.2 m to a picture.
function floorTexel(u: number, v: number) {
  const count = 36, x = u * count, y = v * count, i = Math.floor(x), j = Math.floor(y)
  const seam = Math.min(x - i, i + 1 - x, y - j, j + 1 - y)
  const face = smooth(.05, .1, seam + (fbm(u, v, 96, 96, 271, 2) - .5) * .05)
  const dot = (i % 4 === 0 && j % 4 === 0) || (i % 4 === 2 && j % 4 === 2)
  let top = dot ? [168, 160, 138] : mix([54, 66, 60], [74, 86, 76], hash(i, j, 277))
  if (hash(i, j, 281) > .99) top = [112, 104, 92]
  const grime = fbm(u, v, 5, 5, 283, 5)
  let color = mix([112, 102, 86], top, face)
  color = mix(color, [96, 82, 62], smooth(.45, .72, grime) * .5)
  color = mix(color, [50, 42, 32], smooth(.68, .8, fbm(u, v, 110, 110, 293, 2)) * .45)
  return { color, height: face * .8 + hash(i, j, 307) * .05, rough: face > .5 ? .32 + smooth(.4, .7, grime) * .35 : .9 }
}

// Stippled white ceiling, smoke-yellowed, with the rimmed stains of leaks from above.
function ceilingTexel(u: number, v: number) {
  const grain = fbm(u, v, 128, 128, 311, 2), cloud = fbm(u, v, 4, 4, 313, 5), leak = fbm(u, v, 3, 3, 317, 6)
  let color = mix([190, 186, 170], [212, 208, 194], grain)
  color = mix(color, [160, 142, 104], smooth(.42, .75, cloud) * .55)
  const inside = smooth(.6, .63, leak), rim = smooth(.585, .6, leak) * (1 - smooth(.608, .63, leak))
  color = mix(color, [156, 128, 80], inside * .45)
  color = mix(color, [108, 82, 50], rim * .6)
  color = mix(color, [70, 66, 50], smooth(.7, .77, fbm(u, v, 40, 40, 331, 3)) * smooth(.45, .65, cloud) * .4)
  const off = smooth(.71, .725, fbm(u, v, 11, 11, 337, 5))
  color = mix(color, [138, 134, 122], off * .55)
  return { color, height: .6 + (grain - .5) * .7 - off * .25, rough: .95 }
}

// Old green gloss on the door and window wood, chipped to the timber.
function trimTexel(u: number, v: number) {
  const cloud = fbm(u, v, 6, 6, 341, 4), chip = smooth(.66, .7, fbm(u, v, 24, 40, 347, 3) * .7 + cloud * .3)
  const color = mix(mix([70, 112, 92], [96, 136, 112], cloud), [106, 76, 48], chip)
  return { color, height: .6 - chip * .3, rough: .4 + chip * .4 }
}

let made: Record<'wall' | 'floor' | 'ceiling' | 'trim', T.Material> | undefined
export function clinicMaterials() {
  return made ??= {
    wall: material(paint(1024, 660, wallTexel), 1.3),
    floor: material(paint(512, 512, floorTexel), 1.1),
    ceiling: material(paint(512, 512, ceilingTexel), 2),
    trim: material(paint(128, 256, trimTexel), .8),
  }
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
  function face(a: [number, number], b: [number, number], start: number, hole?: Opening) {
    const length = Math.hypot(b[0] - a[0], b[1] - a[1]), dx = (b[0] - a[0]) / length, dz = (b[1] - a[1]) / length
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
  parent.add(...meshes)

  const part = (x: number, y: number, z: number, w: number, h: number, d: number) => {
    const mesh = new T.Mesh(new T.BoxGeometry(w, h, d), finish.trim)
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
