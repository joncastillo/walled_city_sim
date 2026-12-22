// Mei's room surfaces and fixed fittings, after public/references/study-6.jpg: worn pink oil paint with the old
// green coat showing through, small mosaic floor tiles, a smoke-stained ceiling, a green steel window and dark
// wooden door frames. Textures are made in code, once, and shared. Positions come from the room's inside corner.
import * as T from 'three'
import { paintedMaps } from '../module'

export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))
export const smooth = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t) }
export const mix = (a: number[], b: number[], t: number) => [0, 1, 2].map(i => a[i] + (b[i] - a[i]) * t)
export const hash = (x: number, y: number, s: number) => {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(s | 0, 1442695041)
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295
}
// Value noise that repeats every 'px' by 'py' cells.
function noise(x: number, y: number, px: number, py: number, seed: number) {
  const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi
  const at = (i: number, j: number) => hash(((i % px) + px) % px, ((j % py) + py) % py, seed)
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy)
  return (at(xi, yi) * (1 - u) + at(xi + 1, yi) * u) * (1 - v) + (at(xi, yi + 1) * (1 - u) + at(xi + 1, yi + 1) * u) * v
}
// Fractal noise over the unit square, 'n' by 'm' cells at the first octave.
export function fbm(u: number, v: number, n: number, m: number, seed: number, octaves = 4) {
  let sum = 0, amp = .5, total = 0
  for (let o = 0; o < octaves; o++) {
    sum += amp * noise(u * n, v * m, n, m, seed + o * 17)
    total += amp; amp *= .55; n *= 2; m *= 2
  }
  return sum / total
}

type Texel = { color: number[], height: number, rough: number }
export function paint(width: number, height: number, texel: (u: number, v: number) => Texel) {
  // The game paints a small copy now and the full picture when the player comes near.
  const [tint, shape] = paintedMaps(2, width, height, ([color, relief], w, h, j) => {
    for (let i = 0; i < w; i++) {
      const t = texel((i + .5) / w, (j + .5) / h), k = (j * w + i) * 4
      for (let c = 0; c < 3; c++) color[k + c] = clamp(t.color[c], 0, 255)
      // Height in red for the bump, roughness in green.
      relief[k] = clamp(t.height) * 255
      relief[k + 1] = clamp(t.rough) * 255
      color[k + 3] = relief[k + 3] = 255
    }
  })
  const texture = (map: T.DataTexture, srgb: boolean) => {
    if (srgb) map.colorSpace = T.SRGBColorSpace
    map.wrapS = map.wrapT = T.RepeatWrapping
    map.magFilter = T.LinearFilter
    map.minFilter = T.LinearMipmapLinearFilter
    map.generateMipmaps = true
    map.anisotropy = 4
    map.needsUpdate = true
    return map
  }
  return { map: texture(tint, true), relief: texture(shape, false) }
}
export function material(maps: ReturnType<typeof paint>, bump: number, roughness = 1) {
  return new T.MeshStandardMaterial({ map: maps.map, bumpMap: maps.relief, roughnessMap: maps.relief, bumpScale: bump, roughness })
}

// The wall picture covers this many metres along and this many up from the floor.
const span = 4, tall = 2.56
function wallTexel(u: number, v: number): Texel {
  const x = u * span, y = v * tall
  const grain = fbm(u, v, 160, 104, 3, 3), cloud = fbm(u, v, 6, 4, 7), blot = fbm(u, v, 14, 9, 11, 5)
  const edge = fbm(u, v, 40, 26, 19, 4)
  // Dusty pink oil paint, uneven where it was touched up.
  let color = mix([180, 108, 104], [197, 130, 119], cloud)
  color = mix(color, [156, 94, 90], smooth(.52, .72, fbm(u, v, 9, 6, 23)) * .6)
  let h = .6 + (grain - .5) * .09, rough = .72 + (edge - .5) * .2
  // The old green coat, showing where the pink has flaked, mostly from the knees to the shoulders.
  const reach = 1 - smooth(1.05, 1.5, y + (cloud - .5) * .5)
  const flake = smooth(.615, .655, blot * .72 + edge * .28 + reach * .085 - .035)
  color = mix(color, mix([92, 132, 100], [128, 154, 122], grain), flake * .93)
  h -= flake * .16
  // Under both coats, bare grey render in the worst spots.
  const bare = smooth(.7, .725, blot * .7 + edge * .3 + reach * .06 - .02)
  color = mix(color, mix([128, 120, 108], [160, 152, 136], grain), bare)
  h -= bare * .2; rough = rough + bare * .2
  // The top of the wall was never painted pink: grey-green lime, with a ragged edge.
  const upper = smooth(2.2, 2.225, y + (edge - .5) * .05)
  color = mix(color, mix([132, 138, 122], [158, 160, 143], blot), upper)
  h += upper * .05
  // Soot hangs under the ceiling, damp climbs from the floor, and water has run down here and there.
  color = mix(color, [78, 68, 54], smooth(2.05, 2.55, y + (cloud - .5) * .7) * .42)
  color = mix(color, [86, 66, 55], (1 - smooth(.02, .34, y - (blot - .5) * .45)) * .68)
  const run = smooth(.6, .78, fbm(u, v, 48, 2, 31)) * smooth(.5, .7, fbm(u, v, 5, 3, 37)) * smooth(.4, 1.6, y)
  color = mix(color, [112, 78, 55], run * .5)
  // Shoulders, chair backs and hands leave a greasy band.
  const hands = (1 - smooth(0, .42, Math.abs(y - 1.05))) * smooth(.46, .66, fbm(u, v, 20, 13, 41))
  color = mix(color, [112, 82, 70], hands * .45)
  // Short black scuffs low down, and pale chips with a dark lower lip.
  const scuff = smooth(.69, .78, fbm(u, v, 26, 120, 47, 2)) * (1 - smooth(.55, .95, y))
  color = mix(color, [64, 48, 43], scuff * .6)
  const chip = smooth(.79, .81, fbm(u, v, 72, 46, 53, 3))
  color = mix(color, [203, 190, 170], chip * .8); h -= chip * .12
  // Hairline cracks wander down the plaster.
  const off = Math.abs(fbm(u, v, 7, 3, 59, 5) - .5)
  const crack = (1 - smooth(.0016, .0042, off)) * smooth(.55, .68, fbm(u, v, 4, 3, 61))
  color = mix(color, [74, 52, 46], crack * .75); h -= crack * .28
  // Old nail holes.
  const cx = Math.floor(x * 5), cy = Math.floor(y * 5)
  if (hash(cx, cy, 67) > .93 && y > .9) {
    const d = Math.hypot(x * 5 - cx - .3 - hash(cx, cy, 71) * .4, y * 5 - cy - .3 - hash(cx, cy, 73) * .4) / 5
    color = mix(color, [50, 38, 32], (1 - smooth(.004, .007, d)) * .9)
    color = mix(color, [120, 92, 80], (1 - smooth(.007, .025, d)) * .3)
  }
  return { color: color.map(c => c * (.94 + grain * .12)), height: h, rough }
}

// Small glazed mosaic, 3.3 cm square, mostly off-white with scattered blue-grey pieces, set in dirty grout.
function floorTexel(u: number, v: number): Texel {
  const count = 24, x = u * count, y = v * count, i = Math.floor(x), j = Math.floor(y)
  const seam = Math.min(x - i, i + 1 - x, y - j, j + 1 - y)
  const tile = smooth(.045, .085, seam + (fbm(u, v, 96, 96, 5, 2) - .5) * .05)
  const dot = i % 3 === 0 && j % 3 === 0, pick = hash(i, j, 13)
  let face = dot ? [130, 84, 70] : pick > .95 ? [104, 116, 122] : mix([142, 142, 134], [168, 165, 154], hash(i, j, 17))
  face = face.map(c => c * (.9 + hash(i, j, 19) * .16))
  const grime = fbm(u, v, 5, 5, 29, 5), speck = fbm(u, v, 110, 110, 37, 2)
  let color = mix([83, 74, 62], face, tile)
  color = mix(color, [92, 78, 58], smooth(.44, .72, grime) * .62)
  color = mix(color, [56, 46, 34], smooth(.68, .8, speck) * .5)
  // A few cracked and missing pieces show the screed.
  if (hash(i, j, 43) > .992) color = mix(color, [120, 112, 98], tile)
  const worn = smooth(.4, .7, grime)
  return { color, height: tile * .8 + hash(i, j, 47) * .06, rough: tile ? .3 + worn * .35 + (1 - tile) * .5 : .92 }
}

// Grey-green distemper gone brown with years of cooking smoke and leaks from the floor above.
function ceilingTexel(u: number, v: number): Texel {
  const grain = fbm(u, v, 96, 96, 71, 3), cloud = fbm(u, v, 4, 4, 73, 5), leak = fbm(u, v, 3, 3, 79, 6)
  let color = mix([92, 102, 88], [112, 120, 103], grain)
  color = mix(color, [66, 62, 46], smooth(.4, .75, cloud) * .6)
  // Each leak dries with a darker rim.
  const inside = smooth(.6, .63, leak), rim = smooth(.585, .6, leak) * (1 - smooth(.608, .63, leak))
  color = mix(color, [100, 88, 58], inside * .4)
  color = mix(color, [56, 44, 30], rim * .55)
  color = mix(color, [34, 32, 26], smooth(.69, .76, fbm(u, v, 40, 40, 83, 3)) * smooth(.45, .65, cloud) * .45)
  const off = smooth(.7, .715, fbm(u, v, 11, 11, 89, 5))
  color = mix(color, [134, 134, 118], off * .35)
  return { color, height: .6 + (grain - .5) * .2 - off * .25, rough: .95 }
}

// Brown varnished boards, the grain running up.
function woodTexel(u: number, v: number): Texel {
  const warp = fbm(u, v, 2, 2, 97, 3) * .45
  const ring = Math.abs(((u * 9 + warp * 3.2) % 1) - .5) * 2, fine = fbm(u, v, 96, 6, 101, 3)
  let color = mix([56, 36, 26], [76, 50, 34], ring * .55 + fine * .45)
  color = mix(color, [38, 25, 18], smooth(.55, .75, fbm(u, v, 6, 9, 103, 4)) * .7)
  const scratch = smooth(.75, .82, fbm(u, v, 70, 12, 107, 2))
  color = mix(color, [118, 92, 70], scratch * .35)
  return { color, height: .5 + (fine - .5) * .5, rough: .42 + fbm(u, v, 8, 8, 109) * .35 }
}

// Green gloss paint on steel, rusting through at chips.
function ironTexel(u: number, v: number): Texel {
  const cloud = fbm(u, v, 6, 6, 113, 4), fleck = fbm(u, v, 28, 28, 127, 3)
  let color = mix([44, 92, 70], [66, 116, 88], cloud)
  const rust = smooth(.63, .68, fleck * .7 + cloud * .3)
  color = mix(color, mix([112, 58, 32], [64, 36, 24], fleck), rust)
  return { color, height: .6 - rust * .3, rough: .4 + rust * .5 }
}

let made: Record<'wall' | 'floor' | 'ceiling' | 'wood' | 'iron' | 'glass' | 'black' | 'ivory', T.Material> | undefined
export function meisMaterials() {
  return made ??= {
    wall: material(paint(1024, 640, wallTexel), 1.4),
    floor: material(paint(512, 512, floorTexel), 1.2),
    ceiling: material(paint(512, 512, ceilingTexel), 1),
    wood: material(paint(256, 512, woodTexel), .8),
    iron: material(paint(256, 256, ironTexel), .8),
    glass: new T.MeshStandardMaterial({ color: '#8b9a8c', roughness: .18, transparent: true, opacity: .28, depthWrite: false }),
    black: new T.MeshStandardMaterial({ color: '#171513', roughness: .55 }),
    ivory: new T.MeshStandardMaterial({ color: '#b3a88a', roughness: .5 }),
  }
}

type V3 = [number, number, number]
// Flat quads gathered into one mesh per material.
export function sheet() {
  const position: number[] = [], uv: number[] = [], index: number[] = []
  return {
    quad(corners: V3[], uvs: [number, number][]) {
      const n = position.length / 3
      corners.forEach(c => position.push(...c))
      uvs.forEach(c => uv.push(...c))
      index.push(n, n + 1, n + 2, n, n + 2, n + 3)
    },
    mesh(finish: T.Material) {
      const shape = new T.BufferGeometry()
      shape.setAttribute('position', new T.Float32BufferAttribute(position, 3))
      shape.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
      shape.setIndex(index)
      shape.computeVertexNormals()
      const mesh = new T.Mesh(shape, finish)
      mesh.receiveShadow = true
      return mesh
    },
  }
}

export type RoomShell = {
  // The room's inside faces, and the floor and ceiling heights.
  west: number, east: number, north: number, south: number, floor: number, ceiling: number,
  // Where the north side is wall and not open to the corner, the washroom standing in the south-east corner.
  northFrom: number, washroom: { west: number, north: number, doorFrom: number, doorTo: number },
  door: { from: number, to: number, head: number },
  window: { from: number, to: number, sill: number, head: number },
}

export function meisRoomSurfaces(parent: T.Object3D, room: RoomShell) {
  const { west, east, north, south, floor, ceiling, washroom: wc, door, window: win } = room
  const finish = meisMaterials(), lift = .003
  const walls = sheet(), ground = sheet(), top = sheet()

  // One wall face from a to b along the floor, seen from its left-to-right side, with an opening cut out.
  // 'start' slides the picture so that no two walls repeat each other.
  function face(a: [number, number], b: [number, number], start: number, hole?: { from: number, to: number, sill: number, head: number }) {
    const length = Math.hypot(b[0] - a[0], b[1] - a[1]), dx = (b[0] - a[0]) / length, dz = (b[1] - a[1]) / length
    const piece = (from: number, to: number, low: number, high: number) => {
      if (to - from < .001 || high - low < .001) return
      const at = (s: number, y: number): V3 => [a[0] + dx * s + dz * lift, floor + y, a[1] + dz * s - dx * lift]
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
  // West, south, the two faces of the washroom, east and north, each facing into the room.
  face([west, north], [west, south], 0)
  face([west, south], [wc.west, south], 1.3, { from: win.from - west, to: win.to - west, sill: win.sill, head: win.head })
  face([wc.west, south], [wc.west, wc.north], 3.1)
  face([wc.west, wc.north], [east, wc.north], 2.4, { from: wc.doorFrom - wc.west, to: wc.doorTo - wc.west, sill: 0, head: door.head })
  face([east, wc.north], [east, north], .6, { from: wc.north - door.to, to: wc.north - door.from, sill: 0, head: door.head })
  face([east, north], [room.northFrom, north], 1.9)

  // Floor and ceiling leave the washroom out.
  for (const [a, b, c, d] of [[west, east, north, wc.north], [west, wc.west, wc.north, south]]) {
    const y = floor + lift, z = ceiling - lift
    ground.quad([[a, y, d], [b, y, d], [b, y, c], [a, y, c]], [[a, -d], [b, -d], [b, -c], [a, -c]])
    top.quad([[a, z, c], [b, z, c], [b, z, d], [a, z, d]], [[a / 2.4, c / 2.4], [b / 2.4, c / 2.4], [b / 2.4, d / 2.4], [a / 2.4, d / 2.4]])
  }
  const baked = [walls.mesh(finish.wall), ground.mesh(finish.floor), top.mesh(finish.ceiling)]
  for (const mesh of baked) mesh.userData.bakeQuads = 'loop'
  parent.add(...baked)

  const part = (x: number, y: number, z: number, w: number, h: number, d: number, skin: T.Material, cast = true) => {
    const mesh = new T.Mesh(new T.BoxGeometry(w, h, d), skin)
    mesh.position.set(x, y, z)
    mesh.castShadow = cast
    mesh.receiveShadow = true
    parent.add(mesh)
    return mesh
  }
  const rod = (from: V3, to: V3, radius: number, skin: T.Material, sides = 6) => {
    const a = new T.Vector3(...from), b = new T.Vector3(...to), along = b.clone().sub(a)
    const mesh = new T.Mesh(new T.CylinderGeometry(radius, radius, along.length(), sides), skin)
    mesh.position.copy(a).addScaledVector(along, .5)
    mesh.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), along.normalize())
    parent.add(mesh)
  }

  // The window: a green steel frame in the reveal, two casements, one standing a little open, and flat bars.
  const w = win.to - win.from, h = win.head - win.sill, cx = (win.from + win.to) / 2, cy = floor + (win.sill + win.head) / 2
  for (const y of [win.sill + .02, win.head - .02]) part(cx, floor + y, south - .004, w + .02, .055, .062, finish.iron)
  for (const x of [win.from - .004, cx, win.to + .004]) part(x, cy, south - .004, .048, h, .046, finish.iron)
  for (const [i, from, to, swing] of [[0, win.from + .025, cx - .025, 0], [1, win.to - .025, cx + .025, .38]] as const) {
    const sash = new T.Group(), wide = Math.abs(to - from), turn = i ? -1 : 1
    sash.position.set(from, cy, south - .008)
    sash.rotation.y = swing
    const bar = (x: number, y: number, bw: number, bh: number, skin: T.Material, deep = .022) => {
      const mesh = new T.Mesh(new T.BoxGeometry(bw, bh, deep), skin)
      mesh.position.set(x * turn, y, 0)
      sash.add(mesh)
    }
    for (const x of [.014, wide - .014]) bar(x, 0, .028, h - .07, finish.iron)
    for (const y of [-h / 2 + .05, h * .13, h / 2 - .05]) bar(wide / 2, y, wide - .006, .026, finish.iron, .018)
    bar(wide / 2, 0, wide - .03, h - .11, finish.glass, .003)
    bar(wide - .045, -.08, .012, .09, finish.black, .045)
    parent.add(sash)
  }
  for (let y = win.sill + .14; y < win.head - .08; y += .17) rod([win.from, floor + y, south + .035], [win.to, floor + y, south + .035], .008, finish.iron)
  // A cement ledge under it, chipped wood on top.
  part(cx, floor + win.sill - .022, south - .055, w + .12, .035, .115, finish.wood)

  // Door casings: two jambs and a head, proud of the plaster, and a worn threshold.
  const jamb = .065, proud = .026
  for (const z of [door.from - jamb / 2 + .008, door.to + jamb / 2 - .008]) part(east - proud / 2 + .003, floor + door.head / 2, z, proud + .006, door.head, jamb, finish.wood)
  // The heads stand a little proud of their jambs, so no two faces lie in one plane.
  part(east - proud / 2 - .0025, floor + door.head + jamb / 2 - .008, (door.from + door.to) / 2, proud + .011, jamb, door.to - door.from + jamb * 2, finish.wood)
  part(east + .045, floor + .009, (door.from + door.to) / 2, .12, .014, door.to - door.from, finish.wood, false)
  for (const x of [wc.doorFrom - .025, wc.doorTo + .025]) part(x, floor + door.head / 2, wc.north - proud / 2, jamb, door.head, proud, finish.wood)
  part((wc.doorFrom + wc.doorTo) / 2, floor + door.head + .026, wc.north - proud / 2 - .002, wc.doorTo - wc.doorFrom + jamb * 2, jamb, proud + .012, finish.wood)

  // Surface wiring: a round-pin socket and a switch by the door, and their black flex sagging up to the ceiling.
  const sz = door.to + .2
  part(east - .02, floor + 1.34, sz, .032, .17, .11, finish.black)
  part(east - .043, floor + 1.37, sz, .016, .045, .03, finish.ivory)
  part(east - .016, floor + 1.02, sz + .05, .024, .08, .08, finish.ivory)
  for (const [off, bow] of [[0, .03], [.025, .065]]) {
    const run = new T.CatmullRomCurve3([[1.42, sz + off], [1.85, sz + off + bow], [2.3, sz + off + .01], [ceiling - floor - .005, sz + off + bow * .6]]
      .map(([y, z]) => new T.Vector3(east - .012, floor + y, z)))
    parent.add(new T.Mesh(new T.TubeGeometry(run, 24, .0045, 5), finish.black))
  }
  rod([east - .012, ceiling - .012, sz], [west + 1.4, ceiling - .012, sz + .5], .005, finish.black, 5)
  // The concrete beam that crosses under the ceiling.
  const beam = new T.Mesh(new T.BoxGeometry(east - west, .16, .2), finish.ceiling)
  beam.position.set((west + east) / 2, ceiling - .08, wc.north - .11)
  beam.receiveShadow = true
  parent.add(beam)
}
