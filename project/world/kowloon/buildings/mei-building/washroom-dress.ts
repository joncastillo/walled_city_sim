import * as T from 'three'
import { box, glow, rod, wire } from '../../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'
import { soapBar } from '../../../../components/household/soap-bar'
import { washFinishes } from './washroom-finish'
import { floorY } from './plan'
import { washroomFittings } from './washroom-fittings'
import { doorIron } from './washroom-ironmongery'
import { tileDamage } from './washroom-walls'

// What a tiled wash room upstairs is lined with: a glazed dado against the splash, flaking distemper above it, a
// raised wet floor falling to a brass trap, a bare bulb, and the few things left on a shelf and rail. The pan,
// basin, shower, pail, door, vent and ceiling are the modelled parts. All invented, after the period.
let pool: T.Material | undefined
const brass = new T.MeshStandardMaterial({ color: '#8a6c3c', roughness: .42, metalness: .75 })
const dark = new T.MeshStandardMaterial({ color: '#14110c', roughness: .3 })
const wood = new T.MeshStandardMaterial({ color: '#5e4329', roughness: .7 })
const cement = new T.MeshStandardMaterial({ color: '#4b463a', roughness: .72 })
const enamel = new T.MeshStandardMaterial({ color: '#cfcab8', roughness: .22 })
const blue = new T.MeshStandardMaterial({ color: '#27395c', roughness: .3 })
const china = new T.MeshStandardMaterial({ color: '#c9c1ab', roughness: .4 })
const cloths = ['#8d7f6c', '#5f7472', '#8e655a'].map(color => new T.MeshStandardMaterial({ color, roughness: .97, side: T.DoubleSide }))

// The floor stands this far above the slab, as the modelled parts do, and the tiles run to 'tall'.
const step = .05, tall = 1.4, high = 2.52, doorWide = .72, doorHigh = 2.05

export function washDress(parent: T.Object3D, t: { west: number, east: number, north: number, south: number }, floor: number, seed: number, squat: boolean) {
  const g = new T.Group()
  const west = t.west + .05, east = t.east - .05, north = t.north + .05, south = t.south
  const wide = east - west, deep = south - north, mid = (west + east) / 2, wet = floor + step
  const finish = washFinishes({ west, east, north, south }, floor, seed)
  const add = (geo: T.BufferGeometry, material: T.Material, x: number, y: number, z: number) => {
    const m = new T.Mesh(geo, material)
    m.position.set(x, y, z)
    m.receiveShadow = true
    g.add(m)
    return m
  }
  // A panel from u0 to u1 along a wall of length 'long', taking its part of the whole wall's tiles.
  const panel = (long: number, u0: number, u1: number, y0: number, y1: number, material: T.Material, turn: number, at: (u: number) => [number, number], whole?: [number, number]) => {
    const geo = new T.PlaneGeometry(u1 - u0, y1 - y0), uv = geo.attributes.uv
    if (whole) for (let i = 0; i < uv.count; i++) uv.setXY(i, (u0 + uv.getX(i) * (u1 - u0)) / long, (y0 - whole[0] + uv.getY(i) * (y1 - y0)) / whole[1])
    const [x, z] = at((u0 + u1) / 2)
    add(geo, material, x, (y0 + y1) / 2, z).rotation.y = turn
  }
  const e = .004
  const walls: [number, number, (u: number) => [number, number]][] = [
    [wide, Math.PI, u => [east - u, south - e]],
    [deep, Math.PI / 2, u => [west + e, south - u]],
    [deep, -Math.PI / 2, u => [east - e, north + u]],
  ]
  const dado = floor + tall, top = floor + high, band: [number, number] = [wet, dado - wet]
  for (const [long, turn, at] of walls) {
    panel(long, 0, long, wet, dado, finish.tile(long, dado - wet), turn, at, band)
    panel(long, 0, long, dado, top, finish.paint, turn, at)
  }
  // The door wall: tiled either side of the frame and painted over its head.
  const front = (u: number): [number, number] => [west + u, north + e], jamb = (wide - doorWide) / 2
  for (const [u0, u1] of [[0, jamb], [wide - jamb, wide]]) {
    panel(wide, u0, u1, wet, dado, finish.tile(wide, dado - wet), 0, front, band)
    panel(wide, u0, u1, dado, floor + doorHigh, finish.paint, 0, front)
  }
  panel(wide, 0, wide, floor + doorHigh, top, finish.paint, 0, front)
  // A rounded capping course finishes the tiles, chipped away at a few joints.
  const cap = (a: [number, number], b: [number, number]) => rod(g, [a[0], dado, a[1]], [b[0], dado, b[1]], .012, blue, 8)
  cap([west, south - .01], [east, south - .01])
  cap([west + .01, north], [west + .01, south])
  cap([east - .01, north], [east - .01, south])
  // The door wall's two short returns take the same capping and floor fillet, up to the frame.
  const returns = [[west, mid - doorWide / 2 - .065], [mid + doorWide / 2 + .065, east]]
  for (const [a, b] of returns) cap([a, north + .01], [b, north + .01])
  // The floor, left open under a squat pan so the tiles do not roof its bowl.
  const tiles = finish.floor(wide, deep)
  const slab = (x0: number, x1: number, z0: number, z1: number) => {
    const geo = new T.PlaneGeometry(x1 - x0, z1 - z0).rotateX(-Math.PI / 2), at = geo.attributes.position, uv = geo.attributes.uv
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (at.getX(i) + (x0 + x1) / 2 - west) / wide, (south - at.getZ(i) - (z0 + z1) / 2) / deep)
    add(geo, tiles, (x0 + x1) / 2, wet, (z0 + z1) / 2)
  }
  if (squat) {
    const near = south - .71, far = south - .14
    slab(west, east, north, near)
    slab(west, east, far, south)
    slab(west, mid - .14, near, far)
    slab(mid + .14, east, near, far)
  } else slab(west, east, north, south)
  // The step up through the doorway and its worn cement nosing.
  box(g, [mid, floor + step / 2 - .001, t.north + .025], [doorWide - .04, step, .05], cement)
  rod(g, [mid - doorWide / 2 + .02, wet - .006, t.north], [mid + doorWide / 2 - .02, wet - .006, t.north], .008, cement, 8)
  // A cement fillet, black with what the mop leaves, where the floor meets each wall.
  for (const [a, b] of [[[west, south], [east, south]], [[west, north], [west, south]], [[east, north], [east, south]], ...returns.map(([a, b]) => [[a, north], [b, north]])])
    rod(g, [a[0], wet - .004, a[1]], [b[0], wet - .004, b[1]], .016, cement, 8)
  tileDamage(g, t, floor, seed)
  // The brush workshop's doors are the ones finished with their ironwork so far.
  if (floor === floorY(9)) doorIron(g, mid, t.north, floor)
  // The trap.
  const tx = mid + .2, tz = north + .3
  rod(g, [tx, wet, tz], [tx, wet + .006, tz], .056, brass, 20)
  for (let k = -2; k <= 2; k++) box(g, [tx + k * .016, wet + .007, tz], [.007, .002, .08 - Math.abs(k) * .014], dark)
  // Shelf on two brackets in the back corner of the west wall, clear of the cistern: soap, an enamel mug and brush.
  const sy = floor + tall + .14, sz = south - .22
  box(g, [west + .062, sy, sz], [.12, .02, .32], wood)
  for (const s of [-1, 1]) {
    box(g, [west + .012, sy - .06, sz + s * .12], [.016, .1, .022], wood)
    rod(g, [west + .016, sy - .095, sz + s * .12], [west + .09, sy - .012, sz + s * .12], .007, wood, 6)
  }
  const bar = soapBar(.055, .03, .085)
  bar.position.set(west + .065, sy + .0245, sz - .08)
  bar.rotation.y = seed % 5 * .12 - .24
  g.add(bar)
  rod(g, [west + .068, sy + .01, sz + .07], [west + .068, sy + .108, sz + .07], .036, enamel, 16)
  rod(g, [west + .068, sy + .104, sz + .07], [west + .068, sy + .112, sz + .07], .038, blue, 16)
  rod(g, [west + .06, sy + .03, sz + .07], [west + .03, sy + .2, sz + .1], .006, seed % 2 ? '#9c3a30' : '#3f6a52', 6)
  // A thin towel folded over a rail on the west wall: a long fall in front, a short one behind.
  const rz = north + deep * .5, ry = floor + 1.66, rx = west + .06
  rod(g, [rx, ry, rz - .2], [rx, ry, rz + .2], .008, brass, 8)
  for (const s of [-1, 1]) {
    rod(g, [west, ry, rz + s * .2], [rx, ry, rz + s * .2], .007, brass, 6)
    rod(g, [west + e, ry, rz + s * .2], [west + .012, ry, rz + s * .2], .018, brass, 10)
  }
  for (const [off, long] of [[.013, .5], [-.013, .34]]) {
    const towel = new T.PlaneGeometry(.27, long, 14, 12), p = towel.attributes.position
    for (let i = 0; i < p.count; i++) {
      const down = .5 - p.getY(i) / long, u = p.getX(i)
      p.setXYZ(i, u * (1 - .16 * down), p.getY(i) - Math.sin(u * 17 + seed) * .012 * down, Math.sin(u * 42 + seed) * .011 * down)
    }
    towel.computeVertexNormals()
    add(towel, cloths[seed % cloths.length], rx + off, ry - long / 2, rz).rotation.y = Math.PI / 2
  }
  const fold = new T.CylinderGeometry(.014, .014, .27, 10, 1, true, 0, Math.PI)
  add(fold.rotateZ(Math.PI / 2).rotateY(Math.PI / 2), cloths[seed % cloths.length], rx, ry, rz)
  // A bare bulb on its flex from a china rose, and the warm patch it throws down the back wall.
  const bz = (north + south) / 2, by = floor + 2.2
  rod(g, [mid, top - .022, bz], [mid, top - .006, bz], .036, china, 16)
  wire(g, [[mid, top - .02, bz], [mid + .01, by + .18, bz], [mid, by + .07, bz]], .004, '#22180f')
  rod(g, [mid, by + .032, bz], [mid, by + .08, bz], .021, '#2c2118', 12)
  add(new T.SphereGeometry(.033, 14, 12), glow('#ffdc9a', 1.6), mid, by, bz)
  pool ??= new T.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, map: canvasMap(128, 128, c => {
    const f = c.createRadialGradient(64, 64, 3, 64, 64, 63)
    f.addColorStop(0, 'rgba(120,88,46,.45)'); f.addColorStop(.4, 'rgba(72,52,28,.2)'); f.addColorStop(1, 'rgba(0,0,0,0)')
    c.fillStyle = f; c.fillRect(0, 0, 128, 128)
  }) })
  add(new T.PlaneGeometry(wide, 1.3), pool, mid, by - .35, south - .008).rotation.y = Math.PI
  washroomFittings(g, { west: west + e, east: east - e, north: north + e, south: south - e }, floor, seed, squat)
  // Lit live: these stand outside the baked floors.
  g.traverse(o => { o.userData.excludeFromBake = true })
  parent.add(g)
}
