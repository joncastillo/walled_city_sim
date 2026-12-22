// Fixed surfaces and fittings of the acupuncturist's home, its corner behind the stair and its washroom. No photo
// shows this home: floor tiles, painted dado, stained ceiling and washroom tiles are analogues of period flats
// (public/references/study-6.jpg, photo U15), and the medicine stock is inferred from the family's trade.
// Every mesh stays out of the floor's light bake, which is matched by mesh count.
import * as T from 'three'
import { b1Part } from '../../../../components/architecture/b1-parts'
import { fbm, hash, material, mix, paint, sheet, smooth } from './rooms/meis-home/surfaces'
import { add, flat, jar, slab, turned } from '../../../../components/household/acupuncture-things'

type Hole = { from: number, to: number, sill: number, head: number }
export type AcupuncturistShell = {
  // Floor and ceiling heights; the home's inside faces; the corner behind the stair; the washroom's inside faces.
  floor: number, ceiling: number,
  home: { west: number, east: number, north: number, south: number },
  corner: { west: number, east: number, north: number, south: number },
  washroom: { west: number, east: number, north: number, south: number },
  // Along x on the north wall and the washroom, along z on the east wall.
  cornerDoor: { from: number, to: number, head: number }, door: { from: number, to: number, head: number },
  window: Hole, cornerWindow: Hole, washroomDoor: { from: number, to: number },
}

// The home's walls, floor and ceiling, painted by the shared surface module. A P-H3-Image wrap of each scored lower
// in a blind comparison.
function procedural() {
  // 3.84 m along by 2.56 m up: distemper over a faded green oil dado, rubbed at chair height and damp at the foot.
  const wall = paint(1536, 1024, (u, v) => {
    const x = u * 3.84, y = v * 2.56, grain = fbm(u, v, 240, 160, 37, 3), cloud = fbm(u, v, 9, 6, 41, 5), edge = fbm(u, v, 60, 40, 43, 4)
    const top = 1.1 + (fbm(u, v, 70, 5, 65, 3) - .5) * .035, dado = y < top
    let color = dado ? mix([84, 118, 98], [108, 138, 114], cloud) : mix([164, 158, 136], [188, 182, 158], cloud)
    let h = .6 + (grain - .5) * .12 + (fbm(u, v, 30, 20, 45, 4) - .5) * .1, rough = dado ? .48 : .88
    const low = 1 - smooth(.35, .9, y)
    // The paint flakes off where it is damp or knocked: round the foot, under the ceiling and in a few patches.
    const patch = fbm(u, v, 7, 5, 67, 5) * .75 + fbm(u, v, 40, 27, 69, 3) * .25 + (1 - smooth(0, .55, y)) * .09 + smooth(2.2, 2.56, y) * .06
    const under = smooth(.635, .645, patch), bare = smooth(.665, .672, patch), lip = smooth(.622, .636, patch) * (1 - under)
    const chip = smooth(.665, .675, fbm(u, v, 34, 23, 47, 5) * .8 + edge * .2 + low * .05)
    color = mix(color, mix([150, 140, 118], [180, 170, 146], grain), chip); h -= chip * .14; rough += chip * .35
    color = mix(color, dado ? [150, 148, 112] : [176, 156, 116], under); color = mix(color, mix([128, 112, 90], [160, 144, 118], grain), bare)
    h += lip * .25 - under * .14 - bare * .16; rough += bare * .4
    const rub = (1 - smooth(0, .22, Math.abs(y - .72))) * smooth(.45, .7, fbm(u, v, 24, 14, 53, 4))
    color = mix(color, [112, 96, 70], rub * .55)
    const hand = smooth(.56, .72, fbm(u, v, 11, 8, 57, 4)) * (1 - smooth(.3, .6, Math.abs(y - 1.25)))
    color = mix(color, [116, 100, 74], hand * .45)
    color = mix(color, [66, 58, 40], (1 - smooth(.02, .42, y - (cloud - .5) * .35)) * .75)
    color = mix(color, [120, 116, 98], smooth(2.3, 2.56, y + (cloud - .5) * .3) * .6)
    color = mix(color, [58, 60, 42], smooth(.56, .7, fbm(u, v, 80, 54, 115, 4)) * Math.max(smooth(2.25, 2.56, y), 1 - smooth(.05, .5, y)) * .8)
    const streak = smooth(.62, .8, fbm(u, v, 46, 3, 59, 4)) * smooth(1.5, 2.4, y)
    color = mix(color, [126, 106, 72], streak * .45)
    const crack = 1 - smooth(.001, .0035, Math.abs(fbm(u, v, 7, 5, 61, 5) - .5))
    color = mix(color, [78, 68, 50], crack * smooth(.52, .62, fbm(u, v, 5, 4, 63)) * .8); h -= crack * .08
    const line = 1 - smooth(.008, .016, Math.abs(y - 1.1 + (edge - .5) * .006))
    color = mix(color, [106, 66, 50], line * (1 - chip))
    return { color: color.map(c => c * (.94 + grain * .12 + (x % 1.9 < .5 && dado ? .012 : 0))), height: h, rough }
  })
  // 10 cm ceramic tiles, muted buff and grey, sunk grout, chips, and a dull path walked in from the door.
  const floor = paint(1024, 1024, (u, v) => {
    const x = u * 16, y = v * 16, i = Math.floor(x), j = Math.floor(y), grain = fbm(u, v, 180, 180, 71, 3)
    const face = smooth(.03, .08, Math.min(x - i, i + 1 - x, y - j, j + 1 - y) + (fbm(u, v, 90, 90, 73, 2) - .5) * .05)
    let color = (i + j) % 2 ? mix([122, 102, 84], [142, 120, 98], hash(i, j, 79)) : mix([142, 138, 120], [164, 156, 134], hash(i, j, 83))
    if (hash(i, j, 89) > .93) color = mix(color, [104, 90, 66], .6)
    color = mix(color, [96, 84, 62], smooth(.5, .72, fbm(u, v, 5, 5, 97, 5)) * .55)
    color = mix(color, [176, 168, 146], smooth(.66, .7, fbm(u, v, 40, 40, 101, 4)) * .5)
    const crack = hash(i, j, 103) > .9 ? 1 - smooth(.004, .012, Math.abs(fbm(u, v, 14, 14, 107, 5) - .5)) : 0
    color = mix(color, [58, 48, 36], crack)
    if (hash(i, j, 117) > .955) color = hash(i, j, 119) > .5 ? [112, 92, 80] : [118, 128, 112]
    color = color.map(c => c * (.82 + hash(i, j, 123) * .3))
    const cement = smooth(.69, .7, fbm(u, v, 5, 5, 133, 5)), spill = smooth(.62, .72, fbm(u, v, 9, 9, 141, 5))
    color = mix([66, 56, 42], color, face)
    color = mix(color, mix([112, 106, 92], [136, 130, 114], grain), cement)
    color = mix(color, [72, 54, 34], spill * .6)
    return { color: color.map(c => c * (.93 + grain * .14)), height: face * .8 * (1 - cement) - crack * .2 + hash(i, j, 109) * .14, rough: cement > .5 ? .9 : face > .5 ? .18 + smooth(.35, .65, fbm(u, v, 6, 6, 113, 4)) * .55 + hash(i, j, 127) * .15 - spill * .08 : .95 }
  })
  // A painted concrete slab, 2.4 m a picture: board marks, hairline cracks, pale tide marks and thin soot.
  const ceiling = paint(768, 768, (u, v) => {
    const grain = fbm(u, v, 140, 140, 121, 3), cloud = fbm(u, v, 5, 5, 127, 5), board = v * 12, at = Math.floor(board)
    let color = mix([152, 149, 134], [170, 166, 150], cloud)
    const joint = 1 - smooth(.012, .04, Math.min(board - at, at + 1 - board) + (grain - .5) * .03)
    color = mix(color, [122, 118, 104], joint * .5)
    color = color.map(c => c * (.97 + hash(at, 3, 131) * .06))
    const leak = fbm(u, v, 3, 3, 137, 6)
    color = mix(color, [134, 114, 80], smooth(.62, .66, leak) * .35 + smooth(.6, .62, leak) * (1 - smooth(.62, .635, leak)) * .5)
    color = mix(color, [108, 100, 82], smooth(.5, .78, fbm(u, v, 4, 4, 139, 4)) * .45)
    const flake = smooth(.72, .73, fbm(u, v, 22, 22, 149, 5))
    color = mix(color, [126, 122, 110], flake)
    const crack = (1 - smooth(.0008, .003, Math.abs(fbm(u, v, 4, 4, 151, 6) - .5))) * smooth(.5, .62, fbm(u, v, 3, 3, 157))
    color = mix(color, [96, 90, 76], crack * .7)
    const ring = smooth(.585, .6, leak) * (1 - smooth(.6, .606, leak))
    color = mix(color, [112, 90, 58], ring * .6 * (1 - joint))
    return { color: color.map(c => c * (.95 + grain * .1)), height: .6 + (grain - .5) * .2 - flake * .2 - joint * .1 - crack * .1, rough: .94 }
  })
  return { wall: material(wall, .6), floor: material(floor, .5), ceiling: material(ceiling, .5) }
}

let made: Record<'floor' | 'dado' | 'ceiling' | 'tile' | 'mosaic', T.MeshStandardMaterial> | undefined
function finishes() {
  if (made) return made
  // White glazed wall tiles, 15 cm, yellowed, with black grout. 1.2 m a picture.
  const tile = paint(512, 512, (u, v) => {
    const x = u * 8, y = v * 8, i = Math.floor(x), j = Math.floor(y)
    const face = smooth(.015, .035, Math.min(x - i, i + 1 - x, y - j, j + 1 - y))
    const dirt = fbm(u, v, 6, 6, 79, 5), run = smooth(.6, .8, fbm(u, v, 40, 3, 83)), grain = fbm(u, v, 96, 96, 89, 2)
    let color = mix([190, 186, 166], [214, 211, 194], hash(i, j, 97))
    if (hash(i, j, 101) > .96) color = [128, 118, 98]
    color = mix(color, [134, 108, 62], smooth(.45, .75, dirt) * .55 + run * .25)
    color = mix([54, 46, 34], color, face)
    return { color: color.map(c => c * (.95 + grain * .1)), height: face, rough: face > .5 ? .18 + dirt * .3 : .9 }
  })
  // Small grey and white floor mosaic, wet and dirty. .8 m a picture.
  const mosaic = paint(256, 256, (u, v) => {
    const x = u * 32, y = v * 32, i = Math.floor(x), j = Math.floor(y)
    const face = smooth(.05, .12, Math.min(x - i, i + 1 - x, y - j, j + 1 - y))
    const dirt = fbm(u, v, 5, 5, 103, 5)
    let color = hash(i, j, 107) > .7 ? [70, 76, 72] : mix([138, 136, 122], [170, 168, 152], hash(i, j, 109))
    color = mix([52, 46, 36], color, face)
    color = mix(color, [54, 50, 30], smooth(.45, .7, dirt) * .7)
    return { color, height: face, rough: .2 + smooth(.4, .7, dirt) * .4 }
  })
  const own = procedural()
  made = { floor: own.floor, dado: own.wall, ceiling: own.ceiling, tile: material(tile, .6), mosaic: material(mosaic, .5) }
  return made
}

export function acupuncturistSurfaces(parent: T.Object3D, room: AcupuncturistShell) {
  const { floor, ceiling, home, corner, washroom: wc, door, cornerDoor, window: win } = room
  const finish = finishes(), lift = .004, g = new T.Group()
  const ground = sheet(), top = sheet(), dado = sheet(), tiles = sheet(), wet = sheet()
  // One wall face from a to b, seen from inside the room, with its openings cut out.
  function face(on: ReturnType<typeof sheet>, a: [number, number], b: [number, number], high: number, wide: number, tall: number, holes: Hole[] = []) {
    const length = Math.hypot(b[0] - a[0], b[1] - a[1]), dx = (b[0] - a[0]) / length, dz = (b[1] - a[1]) / length
    const piece = (from: number, to: number, low: number, up: number) => {
      if (to - from < .001 || up - low < .001) return
      const at = (s: number, y: number): [number, number, number] => [a[0] + dx * s + dz * lift, floor + y, a[1] + dz * s - dx * lift]
      const map = (s: number, y: number): [number, number] => [s / wide, y / tall]
      on.quad([at(to, low), at(from, low), at(from, up), at(to, up)], [map(to, low), map(from, low), map(from, up), map(to, up)])
    }
    let at = 0
    for (const hole of [...holes].sort((p, q) => p.from - q.from)) {
      piece(at, hole.from, 0, high)
      piece(hole.from, hole.to, 0, Math.min(high, hole.sill))
      piece(hole.from, hole.to, hole.head, high)
      at = hole.to
    }
    piece(at, length, 0, high)
  }
  const flatOn = (on: ReturnType<typeof sheet>, [a, b, c, d]: number[], y: number, up: boolean, size: number) => {
    const uv = (x: number, z: number): [number, number] => [x / size, z / size]
    const points: [number, number][] = up ? [[a, d], [b, d], [b, c], [a, c]] : [[a, c], [b, c], [b, d], [a, d]]
    on.quad(points.map(([x, z]): [number, number, number] => [x, y, z]), points.map(([x, z]) => uv(x, z)))
  }
  const wallT = .05, outer = { west: wc.west - wallT, north: wc.north - wallT }
  // The home's floor and ceiling go round the washroom in its south-east corner.
  for (const rect of [[home.west, outer.west, home.north, home.south], [outer.west, home.east, home.north, outer.north],
    [corner.west, corner.east, corner.north, corner.south]]) {
    flatOn(ground, rect, floor + lift, true, 1.6)
    flatOn(top, rect, ceiling - lift, false, 2.4)
  }
  flatOn(wet, [wc.west, wc.east, wc.north, wc.south], floor + lift, true, .8)
  flatOn(top, [wc.west, wc.east, wc.north, wc.south], ceiling - lift, false, 2.4)

  // Walls run clockwise seen from above, so each face looks into the room; holes are measured from its start.
  // The painted picture covers 3.84 m along and 2.56 m up.
  const h = ceiling - floor, hole = (from: number, to: number, head = 2.05): Hole => ({ from, to, sill: 0, head })
  face(dado, [home.west, home.north], [home.west, home.south], h, 3.84, 2.56)
  face(dado, [home.west, home.south], [outer.west, home.south], h, 3.84, 2.56,
    [{ from: win.from - home.west, to: win.to - home.west, sill: win.sill, head: win.head }])
  face(dado, [outer.west, home.south], [outer.west, outer.north], h, 3.84, 2.56)
  face(dado, [outer.west, outer.north], [home.east, outer.north], h, 3.84, 2.56, [hole(room.washroomDoor.from - outer.west, room.washroomDoor.to - outer.west)])
  face(dado, [home.east, outer.north], [home.east, home.north], h, 3.84, 2.56, [hole(outer.north - door.to, outer.north - door.from)])
  face(dado, [home.east, home.north], [home.west, home.north], h, 3.84, 2.56, [hole(home.east - cornerDoor.to, home.east - cornerDoor.from)])
  // The corner behind the stair, with its window in the north wall and its door in the south.
  const cw0 = room.cornerWindow
  face(dado, [corner.west, corner.north], [corner.west, corner.south], h, 3.84, 2.56)
  face(dado, [corner.west, corner.south], [corner.east, corner.south], h, 3.84, 2.56, [hole(cornerDoor.from - corner.west, cornerDoor.to - corner.west)])
  face(dado, [corner.east, corner.south], [corner.east, corner.north], h, 3.84, 2.56)
  face(dado, [corner.east, corner.north], [corner.west, corner.north], h, 3.84, 2.56,
    [{ from: corner.east - cw0.to, to: corner.east - cw0.from, sill: cw0.sill, head: cw0.head }])
  const t = 1.5
  face(tiles, [wc.west, wc.north], [wc.west, wc.south], t, 1.2, 1.2)
  face(tiles, [wc.west, wc.south], [wc.east, wc.south], t, 1.2, 1.2)
  face(tiles, [wc.east, wc.south], [wc.east, wc.north], t, 1.2, 1.2)
  face(tiles, [wc.east, wc.north], [wc.west, wc.north], t, 1.2, 1.2, [hole(wc.east - room.washroomDoor.to, wc.east - room.washroomDoor.from)])
  wornPath(g, floor, ceiling)
  g.add(ground.mesh(finish.floor), top.mesh(finish.ceiling), dado.mesh(finish.dado), tiles.mesh(finish.tile), wet.mesh(finish.mosaic))

  // Concrete beams under the slab and grey conduit with its boxes.
  const beam = finish.ceiling, pipe = flat('acu-conduit', '#6f7068', .5, .5)
  for (const z of [home.north + 1.55, home.north + 3.3]) slab(g, [outer.west - home.west, .11, .16], [(home.west + outer.west) / 2, ceiling - .055, z], beam)
  const run = (a: [number, number, number], b: [number, number, number]) => {
    const from = new T.Vector3(...a), to = new T.Vector3(...b), along = to.clone().sub(from)
    const mesh = add(g, new T.CylinderGeometry(.011, .011, along.length(), 8), pipe, from.add(to).multiplyScalar(.5).toArray())
    mesh.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), along.normalize())
  }
  const wire = home.west + .024, high = ceiling - .16
  run([wire, high, home.north + .1], [wire, high, home.south - .1])
  run([wire, high, home.north + 1.2], [wire, floor + 1.35, home.north + 1.2])
  run([home.west + .1, high, home.south - .024], [outer.west - .1, high, home.south - .024])
  for (const [y, z] of [[high, home.north + 1.2], [floor + 1.3, home.north + 1.2], [high, home.north + 3.6]])
    slab(g, [.035, .09, .09], [wire, y, z], flat('acu-switch', '#c2b99c', .5), .008)
  // The doors and casement windows, modelled by tools-project/blender/b1/acu-openings.py.
  b1Part(g, 'acu-doors')
  b1Part(g, 'acu-windows')
  washFittings(g, floor, wc)
  kitchenWall(g, floor, home)
  medicineStock(g, floor, corner)
  g.traverse(o => { o.userData.excludeFromBake = true })
  parent.add(g)
}

// Grime walked in from the landing door to the table and on to the bunks, and soot on the slab over the lamp.
// Clear sheets laid just off the floor and the ceiling; the tiles and concrete repeat, these do not.
function wornPath(g: T.Group, floor: number, ceiling: number) {
  if (typeof document === 'undefined') return
  const stain = (width: number, depth: number, marks: [number, number, number, number][], tone: string, seed: number) => {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 256
    const c = canvas.getContext('2d')!
    for (const [x, y, radius, strength] of marks) for (let i = 0; i < 46; i++) {
      const at = [x + (hash(i, seed, x) - .5) * radius * 1.4, y + (hash(i, seed + 1, y) - .5) * radius * 1.4]
      const r = radius * (.2 + hash(i, seed + 2, radius) * .4), g2 = c.createRadialGradient(at[0], at[1], 0, at[0], at[1], r)
      g2.addColorStop(0, `rgba(${tone},${strength * .16})`); g2.addColorStop(1, `rgba(${tone},0)`)
      c.fillStyle = g2; c.fillRect(at[0] - r, at[1] - r, r * 2, r * 2)
    }
    const map = new T.CanvasTexture(canvas)
    map.colorSpace = T.SRGBColorSpace
    return new T.Mesh(new T.PlaneGeometry(width, depth), new T.MeshStandardMaterial({ map, transparent: true, depthWrite: false, roughness: .9 }))
  }
  // 3.3 by 5 m of floor, drawn with the door at the top right.
  const path = stain(3.3, 5, [[236, 40, 30, 1], [196, 52, 34, 1], [160, 70, 36, 1], [132, 100, 34, .9], [116, 132, 30, .8], [92, 160, 30, .8], [88, 196, 34, .7],
    [190, 190, 30, 1], [20, 30, 30, 1], [14, 120, 26, 1], [30, 236, 40, 1], [236, 130, 34, .9]], '42,30,18', 7)
  path.rotation.x = -Math.PI / 2
  path.position.set(-6.7, floor + .0065, .51)
  const soot = stain(1.8, 1.8, [[128, 128, 100, 1], [128, 128, 60, 1], [150, 110, 50, .8]], '30,22,14', 19)
  soot.rotation.x = Math.PI / 2
  soot.position.set(-7.05, ceiling - .0065, .32)
  g.add(path, soot)
}

// Real joints for the washroom's shared basin and shower, and footrests and a bowl for its squat pan.
function washFittings(g: T.Group, floor: number, { west, east, north, south }: AcupuncturistShell['washroom']) {
  const iron = flat('acu-pipe', '#5d625c', .5, .6, 2), china = flat('acu-china2', '#dcd9c8', .14, 0, .6)
  const dark = flat('acu-drain', '#241e14', .35), basin = north + .31, head = south - .42
  const join = (a: [number, number, number], b: [number, number, number], r: number) => {
    const from = new T.Vector3(...a), to = new T.Vector3(...b), along = to.clone().sub(from)
    add(g, new T.CylinderGeometry(r, r, along.length(), 8), iron, from.add(to).multiplyScalar(.5).toArray())
      .quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), along.normalize())
  }
  // Brackets under the basin, and every pipe end taken into the wall.
  for (const s of [-.09, .09]) {
    join([east, floor + .705, basin + s], [east - .2, floor + .715, basin + s], .009)
    join([east, floor + .52, basin + s], [east - .17, floor + .71, basin + s], .008)
  }
  for (const [y, z, r] of [[1.5, basin, .016], [.4, basin, .02], [.95, head, .016], [1.94, head, .02]]) {
    join([east, floor + y, z], [east - .025, floor + y, z], r)
    add(g, new T.CylinderGeometry(r * 2.2, r * 2.2, .006, 14).rotateZ(Math.PI / 2), iron, [east - .004, floor + y, z])
  }
  // A deep white enamel basin in place of the plain disc, chipped dark at its blue rim.
  const white = flat('acu-enamel', '#d5d2c2', .16, 0, .8)
  white.side = T.DoubleSide
  const at: [number, number, number] = [east - .13, floor, basin]
  turned(g, [[0, .7], [.08, .704], [.146, .728], [.158, .79], [.166, .856], [.152, .86], [.14, .845], [.118, .815], [0, .81]], at, white, 28)
  add(g, new T.TorusGeometry(.161, .006, 8, 32).rotateX(Math.PI / 2), flat('acu-basin-rim', '#27344d', .25), [at[0], floor + .859, at[2]])
  const cx = (west + east) / 2, cz = south - .36
  for (const s of [-1, 1]) {
    slab(g, [.11, .035, .27], [cx + s * .14, floor + .078, cz - .01], china, .012)
    for (let i = 0; i < 6; i++) slab(g, [.085, .006, .012], [cx + s * .14, floor + .098, cz - .11 + i * .042], china, .002)
  }
  const rim = add(g, new T.TorusGeometry(.085, .018, 8, 28), china, [cx, floor + .07, cz])
  rim.rotation.x = Math.PI / 2
  rim.scale.y = 1.9
  add(g, new T.CircleGeometry(.08, 28).rotateX(-Math.PI / 2), dark, [cx, floor + .068, cz]).scale.z = 1.9
}

// Above the set: a plank of flasks and tins, a calendar and a round basket on a nail.
function kitchenWall(g: T.Group, floor: number, { east, north }: AcupuncturistShell['home']) {
  const wood = flat('stock-wood', '#5a3c22', .75, 0, 2), z = north + 2.55
  slab(g, [.16, .025, .72], [east - .08, floor + 1.55, z], wood)
  for (const s of [-.3, .3]) slab(g, [.13, .02, .02], [east - .07, floor + 1.525, z + s], flat('acu-steel', '#77786f', .35, .8))
  for (const [i, color] of ['#7d2a20', '#3f6c68', '#b0a47c'].entries()) {
    turned(g, [[0, 0], [.05, 0], [.05, .2], [.028, .235], [.028, .27], [0, .27]], [east - .09, floor + 1.563, z - .27 + i * .125], flat('acu-flask-' + i, color, .3, .35, 1.5))
  }
  jar(g, [east - .09, floor + 1.563, z + .14], .13, 4)
  slab(g, [.11, .09, .14], [east - .09, floor + 1.61, z + .28], flat('biscuit-tin', '#7d2a20', .4, .4), .01)
  slab(g, [.006, .4, .27], [east - .012, floor + 1.99, z - .2], flat('acu-calendar', '#cfc7aa', .9))
  slab(g, [.008, .12, .27], [east - .0135, floor + 2.13, z - .2], flat('stock-red', '#8c2c20', .8, 0, 2))
  for (let i = 0; i < 30; i++) slab(g, [.003, .016, .018], [east - .017, floor + 1.99 - Math.floor(i / 6) * .037, z - .3 + (i % 6) * .038], flat('acu-flex', '#2b251d', .7))
  const basket = flat('stock-rattan', '#9a7b45', .9, 0, 2), at: [number, number, number] = [east - .05, floor + 1.94, z + .24]
  add(g, new T.CylinderGeometry(.14, .11, .07, 24, 1).rotateZ(Math.PI / 2), basket, at)
  for (const r of [.14, .1, .06]) add(g, new T.TorusGeometry(r, .008, 5, 28).rotateY(Math.PI / 2), basket, [at[0] - .036, at[1], at[2]])
}

// The corner behind the stair holds the practice's stock: plank shelves of jars and cartons, sacks of dried herbs,
// a mortar and drying trays. Inferred; kept against the west and north walls.
function medicineStock(g: T.Group, floor: number, { west, east, north, south }: AcupuncturistShell['corner']) {
  const wood = flat('stock-wood', '#5a3c22', .75, 0, 2), card = flat('stock-card', '#8d6f47', .95, 0, 2)
  const red = flat('stock-red', '#8c2c20', .8, 0, 2), sack = flat('stock-sack', '#9b8a66', 1, 0, 3), tie = flat('stock-tie', '#4a3a24', 1)
  const depth = south - north - .5, z0 = north + .25
  for (const y of [.5, .98, 1.46, 1.94]) slab(g, [.3, .03, depth], [west + .15, floor + y, z0 + depth / 2], wood)
  for (const z of [z0 + .033, z0 + depth - .033]) slab(g, [.04, 2, .04], [west + .29, floor + 1, z], wood)
  // Jars turn to face into the room.
  const facing = new T.Group()
  let n = 0
  for (const y of [.515, .995, 1.475]) for (let s = .1; s < depth - .07; s += .142, n++) {
    if (n % 5 === 3) {
      slab(g, [.24, .13, .12], [west + .14, floor + y + .065, z0 + s], n % 2 ? card : red, .006)
      slab(g, [.245, .025, .122], [west + .141, floor + y + .09, z0 + s], sack)
    } else {
      const pot = new T.Group()
      jar(pot, [0, 0, 0], .15 + (n % 3) * .02, n)
      pot.position.set(west + .16, floor + y, z0 + s)
      pot.rotation.y = Math.PI / 2
      facing.add(pot)
    }
  }
  g.add(facing)
  for (let s = .2, i = 0; s < depth - .15; s += .42, i++) slab(g, [.26, .22 - (i % 2) * .05, .34], [west + .14, floor + 1.955 + .11 - (i % 2) * .025, z0 + s], card, .01)
  // Sacks along the north wall, one open with dried roots.
  for (const [i, x] of [.55, .95, 1.33].entries()) {
    const size = 1 - i * .09, at: [number, number, number] = [west + x, floor, north + .26]
    const bag = turned(g, [[0, 0], [.17, .01], [.2, .15], [.18, .34], [.1, .45], [.07, .47], [.11, .52], [0, .5]].map(([a, b]) => [a * size, b * size]), at, sack, 11)
    bag.rotation.y = i
    add(g, new T.TorusGeometry(.078 * size, .01, 5, 14).rotateX(Math.PI / 2), tie, [at[0], floor + .46 * size, at[2]])
  }
  for (let i = 0; i < 22; i++) {
    const root = add(g, new T.CylinderGeometry(.008, .013, .11, 6), tie,
      [west + 1.33 + (hash(i, 1, 3) - .5) * .13, floor + .43 + hash(i, 2, 3) * .05, north + .26 + (hash(i, 3, 3) - .5) * .13])
    root.rotation.set(hash(i, 4, 3) * 3, 0, 1.2 + hash(i, 5, 3))
  }
  // Cartons of supplies stacked against the east side, some taped and labelled.
  const tape = flat('stock-tape', '#c4b48a', .6)
  for (const [i, [w, h, d, z, y]] of [[.42, .34, .46, .3, 0], [.38, .3, .4, .29, .34], [.3, .2, .34, .31, .64], [.44, .4, .4, .76, 0], [.34, .24, .36, .75, .4], [.36, .3, .38, 1.19, 0], [.28, .18, .28, 1.2, .3]].entries()) {
    // Each sits a little askew, in its own brown, with its flaps taped.
    const box = new T.Group()
    box.position.set(east - w / 2 - .06 - (i % 3) * .012, floor + y, north + z)
    box.rotation.y = (hash(i, 3, 11) - .5) * .24
    g.add(box)
    slab(box, [w, h, d], [0, h / 2, 0], flat('stock-card-' + i % 3, ['#8d6f47', '#a58a5e', '#6f5434'][i % 3], .95, 0, 2.5), .016)
    slab(box, [w + .004, .035, .07], [0, h - .017, (hash(i, 4, 11) - .5) * .1], tape)
    slab(box, [.006, .08, .12], [-w / 2 - .002, h * .55, (hash(i, 5, 11) - .5) * .08], i % 2 ? red : tape)
  }
  // Bunches of herbs tied by the stalks and hung to dry from a rail.
  const stalk = flat('stock-stalk', '#6d6a3a', 1, 0, 3), dry = flat('stock-dry', '#7c5f34', 1, 0, 3)
  add(g, new T.CylinderGeometry(.012, .012, 1.5, 8).rotateZ(Math.PI / 2), wood, [west + 1.2, floor + 2.3, north + .5])
  for (let b = 0; b < 8; b++) for (let i = 0; i < 9; i++) {
    const x = west + .55 + b * .18, long = .2 + hash(b, i, 5) * .14
    const piece = add(g, new T.CylinderGeometry(.004, .014 + hash(b, i, 7) * .008, long, 5), b % 2 ? stalk : dry,
      [x + (hash(b, i, 9) - .5) * .05, floor + 2.28 - long / 2, north + .5 + (hash(b, i, 11) - .5) * .05])
    piece.rotation.set((hash(b, i, 13) - .5) * .3, 0, (hash(b, i, 15) - .5) * .3)
  }
  // Round drying trays leaning together, and a brass mortar on a crate.
  const rattan = flat('stock-rattan', '#9a7b45', .9, 0, 2)
  for (let i = 0; i < 3; i++) {
    const tray = add(g, new T.CylinderGeometry(.27, .27, .025, 28), rattan, [west + 1.78 + i * .02, floor + .27, north + .08 + i * .04])
    tray.rotation.x = Math.PI / 2 - .12
    add(g, new T.TorusGeometry(.27, .016, 6, 28), wood, [tray.position.x, tray.position.y, tray.position.z + .014]).rotation.x = -.12
  }
  slab(g, [.34, .26, .28], [west + .55, floor + .13, north + .72], wood, .008)
  const brass = flat('brass', '#9c7a35', .35, .8)
  turned(g, [[0, 0], [.07, 0], [.05, .03], [.085, .14], [.095, .15], [.075, .15], [.06, .05], [0, .045]], [west + .55, floor + .26, north + .72], brass)
  add(g, new T.CylinderGeometry(.012, .02, .2, 8), brass, [west + .58, floor + .43, north + .72]).rotation.z = -.35
}
