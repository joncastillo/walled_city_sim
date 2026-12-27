// What stands proud of a flat's floor: the shade where it meets the walls, grit swept into the angle, the tacked laps
// of the lino with a torn corner, chipped tiles, and the sills in the doorways. Metres in the room's plan.
import * as T from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { random } from '../../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'
import type { Floor } from './flat-floor'
import { still, type Area, type Point } from './flat-shell'

export type Run = [number, number, number, number]

// The edges of the floor that have a wall on them, as [x0, z0, x1, z1]: not where two of its rectangles join.
export function wallsOf({ rects }: Area): Run[] {
  const runs: Run[] = []
  for (const [a, b, c, d] of rects) for (const [along, at, from, to] of [['x', c, a, b], ['x', d, a, b], ['z', a, c, d], ['z', b, c, d]] as const) {
    let parts: Point[] = [[from, to]]
    for (const [e, f, g, h] of rects) {
      const [edge0, edge1, low, high] = along === 'x' ? [g, h, e, f] : [e, f, g, h]
      if (edge0 !== at && edge1 !== at || (e === a && f === b && g === c && h === d)) continue
      parts = parts.flatMap(([p, q]): Point[] => ([[p, Math.min(q, low)], [Math.max(p, high), q]] as Point[]).filter(([m, n]) => n - m > .01))
    }
    for (const [p, q] of parts) runs.push(along === 'x' ? [p, at, q, at] : [at, p, at, q])
  }
  return runs
}

const inside = ({ rects }: Area, x: number, z: number) => rects.some(([a, b, c, d]) => x > a && x < b && z > c && z < d)

let shade: T.Material | undefined, seamTin: T.Material | undefined, nail: T.Material | undefined
const grit = ['#2a2118', '#6e6450', '#a3977a'].map(color => new T.MeshStandardMaterial({ color, roughness: 1 }))

function put(g: T.Object3D, geometry: T.BufferGeometry, finish: T.Material, x: number, y: number, z: number, yaw = 0) {
  const mesh = still(new T.Mesh(geometry, finish))
  mesh.position.set(x, y, z)
  mesh.rotation.y = yaw
  g.add(mesh)
  return mesh
}

// A soft dark band out from the foot of each wall, where little light gets in.
function footShade(g: T.Object3D, area: Area) {
  shade ??= new T.MeshBasicMaterial({ transparent: true, depthWrite: false, map: canvasMap(8, 64, c => {
    const f = c.createLinearGradient(0, 0, 0, 64)
    f.addColorStop(0, '#0a0603cc'); f.addColorStop(.3, '#0a060355'); f.addColorStop(1, '#0a060300')
    c.fillStyle = f
    c.fillRect(0, 0, 8, 64)
  }) })
  const wide = .11
  for (const [x0, z0, x1, z1] of wallsOf(area)) {
    const long = Math.hypot(x1 - x0, z1 - z0), mx = (x0 + x1) / 2, mz = (z0 + z1) / 2
    let nx = -(z1 - z0) / long, nz = (x1 - x0) / long
    if (!inside(area, mx + nx * .02, mz + nz * .02)) { nx = -nx; nz = -nz }
    const shape = new T.PlaneGeometry(long, wide).rotateX(-Math.PI / 2)
    put(g, shape, shade, mx + nx * wide / 2, .0055, mz + nz * wide / 2, Math.atan2(nx, nz))
  }
}

// Crumbs, plaster and rice grains in the angle, one mesh for each shade.
function sweepings(g: T.Object3D, area: Area, seed: number) {
  const r = random(seed), heaps: T.BufferGeometry[][] = grit.map(() => [])
  for (const [x0, z0, x1, z1] of wallsOf(area)) {
    const long = Math.hypot(x1 - x0, z1 - z0)
    for (let i = 0; i < long * 70; i++) {
      const v = r(), off = .006 + r() ** 3 * .06, size = .002 + r() ** 3 * .009
      let x = x0 + (x1 - x0) * v, z = z0 + (z1 - z0) * v
      x += inside(area, x + off, z) && x1 === x0 ? off : x1 === x0 ? -off : 0
      z += inside(area, x, z + off) && z1 === z0 ? off : z1 === z0 ? -off : 0
      const crumb = new T.TetrahedronGeometry(size).scale(1, .45, 1).rotateY(r() * 6)
      heaps[Math.floor(r() * 3)].push(crumb.translate(x, .004 + size * .2, z))
    }
  }
  heaps.forEach((parts, i) => { if (parts.length) put(g, mergeGeometries(parts), grit[i], 0, 0, 0) })
}

// Lino comes off a roll 1.8 m wide: each lap is held by a tin strip with tacks, and one corner has torn and curled.
function laps(g: T.Object3D, area: Area, seed: number) {
  const [wide, deep] = area.size, r = random(seed)
  seamTin ??= new T.MeshStandardMaterial({ color: '#8b8268', roughness: .45, metalness: .7 })
  nail ??= new T.MeshStandardMaterial({ color: '#2c2419', roughness: .5, metalness: .6 })
  for (let z = 1.8; z < deep - .2; z += 1.8) for (const [a, b, c, d] of area.rects) {
    if (z <= c || z >= d) continue
    put(g, new T.BoxGeometry(b - a - .008, .003, .022), seamTin, (a + b) / 2, .0045, z)
    for (let x = a + .06; x < b - .03; x += .11 + r() * .03) put(g, new T.CylinderGeometry(.0042, .0048, .0024, 7), nail, x, .0068, z)
  }
  // The torn corner by the far wall: black backing under it, the flap lifted.
  const x = wide * .42, z = 1.8 - .014
  const hole = new T.BufferGeometry().setFromPoints([new T.Vector3(0, 0, 0), new T.Vector3(.13, 0, 0), new T.Vector3(.01, 0, -.1)])
  hole.computeVertexNormals()
  put(g, hole, new T.MeshStandardMaterial({ color: '#1b150f', roughness: 1, side: T.DoubleSide }), x, .0042, z)
  const flap = new T.PlaneGeometry(.12, .075, 6, 6).rotateX(-Math.PI / 2), at = flap.attributes.position
  for (let i = 0; i < at.count; i++) {
    const t = .5 - at.getZ(i) / .075, narrow = 1 - t * .8
    at.setXYZ(i, at.getX(i) * narrow, t * t * .026, at.getZ(i))
  }
  flap.computeVertexNormals()
  put(g, flap, new T.MeshStandardMaterial({ color: '#8d6a4a', roughness: .7, side: T.DoubleSide }), x + .055, .005, z - .062, .65)
}

// Corners knocked off a few tiles, showing the grey bed.
function chips(g: T.Object3D, area: Area, seed: number) {
  const r = random(seed), size = .229, bed = new T.MeshStandardMaterial({ color: '#777064', roughness: 1, side: T.DoubleSide })
  for (let n = 0; n < 16; n++) {
    const x = Math.floor(r() * area.size[0] / size) * size, z = Math.floor(r() * area.size[1] / size) * size
    if (!inside(area, x + .05, z + .05)) continue
    const a = .015 + r() * .04, b = .012 + r() * .03
    const points = [[0, 0], [a, 0], [a * .5, b * .45], [0, b]].map(([px, pz]) => new T.Vector2(px, -pz))
    put(g, new T.ShapeGeometry(new T.Shape(points)).rotateX(-Math.PI / 2), bed, x + .002, .0044, z + .002)
  }
}

export function floorDetail(g: T.Object3D, area: Area, floor: Floor) {
  footShade(g, area)
  sweepings(g, area, floor.seed + 31)
  if (floor.kind === 'lino') laps(g, area, floor.seed + 41)
  else chips(g, area, floor.seed + 51)
}

// A worn hardwood sill across a doorway, bevelled, with the pale line feet leave down its middle. 'from' and 'to'
// are the two jambs in the room's plan.
export function doorSill(g: T.Object3D, from: Point, to: Point) {
  const long = Math.hypot(to[0] - from[0], to[1] - from[1]), deep = .09, high = .016
  const wood = new T.MeshStandardMaterial({ roughness: .55, map: canvasMap(256, 64, c => {
    const r = random(Math.round(long * 977))
    c.fillStyle = '#4b3320'
    c.fillRect(0, 0, 256, 64)
    for (let i = 0; i < 90; i++) {
      c.strokeStyle = r() < .5 ? '#1f130a66' : '#86603c55'
      c.lineWidth = .6 + r() * 1.6
      const y = r() * 64
      c.beginPath(); c.moveTo(r() * 80 - 40, y); c.bezierCurveTo(80, y + r() * 5 - 2, 170, y + r() * 5 - 2, 256, y + r() * 6 - 3); c.stroke()
    }
    const worn = c.createLinearGradient(0, 14, 0, 50)
    worn.addColorStop(0, '#b4946a00'); worn.addColorStop(.5, '#b4946a88'); worn.addColorStop(1, '#b4946a00')
    c.fillStyle = worn
    c.fillRect(50, 14, 156, 36)
  }) })
  const profile = new T.Shape([[-deep / 2, 0], [deep / 2, 0], [deep / 2 - .014, high], [-deep / 2 + .014, high]].map(p => new T.Vector2(...p)))
  const shape = new T.ExtrudeGeometry(profile, { depth: long - .012, bevelEnabled: false }).translate(0, 0, -(long - .012) / 2).rotateY(Math.PI / 2)
  const uv = shape.attributes.uv, at = shape.attributes.position
  for (let i = 0; i < uv.count; i++) uv.setXY(i, at.getX(i) / long + .5, at.getZ(i) / deep + .5)
  put(g, shape, wood, (from[0] + to[0]) / 2, .002, (from[1] + to[1]) / 2, Math.atan2(-(to[1] - from[1]), to[0] - from[0]))
}
