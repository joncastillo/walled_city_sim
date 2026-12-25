import * as T from 'three'
import { random, type XYZ } from '../../../../engine/objects'
import { tag } from '../../../../engine/tag'
import { canvasMap } from '../../../../materials/canvas-map'
import { litterScrap } from './litter-scrap'

// The floor before the west door after moma96: a cracked slab, a wet muddy film and the small pale scraps,
// sticks and dark lumps lying on them. The photo's right side lies east here, since the view looks south.

// The paving falls gently to the east of the lane (read off the built floor).
const floorY = (x: number) => -.006 - Math.max(0, x - .3) * .028

// A patch with a ragged edge, laid on the paving `lift` above it.
function patch(points: [number, number][], lift: number, material: T.Material) {
  const shape = new T.Shape(points.map(([x, z]) => new T.Vector2(x, -z)))
  const geometry = new T.ShapeGeometry(shape).rotateX(-Math.PI / 2)
  const p = geometry.attributes.position, uv = geometry.attributes.uv
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i)
    p.setY(i, floorY(x) + lift)
    uv.setXY(i, x * 1.3, z * 1.3)
  }
  geometry.computeVertexNormals()
  return new T.Mesh(geometry, material)
}

// The broken side of a slab: a wall round the patch from its top down into the paving.
function edge(points: [number, number][], lift: number, material: T.Material) {
  const at: number[] = [], uv: number[] = []
  points.forEach(([ax, az], i) => {
    const [bx, bz] = points[(i + 1) % points.length]
    const a = [ax, floorY(ax) + lift, az], b = [bx, floorY(bx) + lift, bz]
    const c = [bx + (bz - az) * .03, floorY(bx) - .012, bz - (bx - ax) * .03], d = [ax + (bz - az) * .03, floorY(ax) - .012, az - (bx - ax) * .03]
    at.push(...a, ...b, ...c, ...a, ...c, ...d)
    uv.push(0, 0, .5, 0, .5, .1, 0, 0, .5, .1, 0, .1)
  })
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(at, 3))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geometry.computeVertexNormals()
  return new T.Mesh(geometry, material)
}

function concrete(seed: number, base: string) {
  const r = random(seed)
  const map = canvasMap(256, 256, c => {
    c.fillStyle = base; c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 2600; i++) {
      c.fillStyle = ['rgba(20,18,14,.4)', 'rgba(150,140,118,.3)', 'rgba(60,52,38,.35)'][i % 3]
      c.beginPath(); c.arc(r() * 256, r() * 256, .5 + r() * r() * (i % 40 ? 2.6 : 14), 0, 7); c.fill()
    }
  })
  map.wrapS = map.wrapT = T.RepeatWrapping
  return map
}

export function westLitter(g: T.Group) {
  const r = random(965)
  const add = (object: T.Object3D, id = 'lane-rubbish') => { g.add(tag(object, id)); return object }
  const grey = concrete(31, '#454138'), mud = concrete(32, '#2c2a23')
  const slab = new T.MeshStandardMaterial({ map: grey, bumpMap: grey, bumpScale: 1.5, roughness: .34, metalness: .12 })
  const film = new T.MeshStandardMaterial({ map: mud, roughness: .08, metalness: .35, transparent: true, opacity: .72, depthWrite: false })
  const outline: [number, number][] = [[.17, -11.64], [.31, -11.69], [.45, -11.73], [.58, -11.62], [.74, -11.55], [.69, -11.34], [.72, -11.2], [.79, -10.98],
    [.61, -10.96], [.42, -10.89], [.33, -10.98], [.2, -11.04], [.23, -11.18], [.27, -11.33], [.19, -11.47]]
  add(patch(outline, .012, slab), 'lane-steps')
  add(edge(outline, .012, new T.MeshStandardMaterial({ map: mud, roughness: .7, side: T.DoubleSide })), 'lane-steps')
  add(patch([[.14, -12.55], [.5, -12.72], [.86, -12.4], [.8, -12.02], [.9, -11.8], [.52, -11.74], [.3, -11.95], [.06, -12.2]], .005, film), 'lane-steps')

  // The dark jagged crack across the slab, thinning at both ends.
  const black = new T.MeshStandardMaterial({ color: '#0b0a08', roughness: .9 })
  const path = Array.from({ length: 15 }, (_, i) => [.21 + i * .037, -11.08 + (r() - .5) * .05 - i * .002])
  const points: number[] = []
  for (let i = 1; i < path.length; i++) {
    const [ax, az] = path[i - 1], [bx, bz] = path[i]
    const wa = .002 + .006 * Math.sin((i - 1) / 14 * Math.PI), wb = .002 + .006 * Math.sin(i / 14 * Math.PI)
    const q = (x: number, z: number) => [x, floorY(x) + .0145, z]
    points.push(...q(ax, az - wa), ...q(ax, az + wa), ...q(bx, bz + wb), ...q(ax, az - wa), ...q(bx, bz + wb), ...q(bx, bz - wb))
  }
  const crack = new T.BufferGeometry()
  crack.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  crack.setAttribute('uv', new T.Float32BufferAttribute(points.length / 3 * 2, 2))
  crack.computeVertexNormals()
  add(new T.Mesh(crack, black), 'lane-steps')

  const scrap = (index: number, x: number, z: number, size: [number, number], color: string | T.Material, lift = .016) => {
    const from = g.children.length
    litterScrap(g, index, [x, floorY(x) + lift, z] as XYZ, size, color)
    for (const part of g.children.slice(from)) { part.rotation.y = r() * 6; tag(part, 'lane-rubbish') }
  }
  const paper = (color: string) => new T.MeshStandardMaterial({ color, roughness: .6, side: T.DoubleSide, emissive: color, emissiveIntensity: .07 })
  scrap(1, .8, -10.93, [.066, .05], paper('#e2e0d2'))
  scrap(2, .78, -11.82, [.085, .055], paper('#a0855a'), .007)
  scrap(5, -.1, -11.98, [.07, .045], paper('#a89654'), .006)
  // Thin white sticks: cigarette ends and paper straws.
  const stick = paper('#cfcbbd')
  for (const [x, z, long, turn] of [[.5, -11.38, .11, .4], [.56, -11.42, .09, 1.9], [.47, -11.45, .075, 2.7]]) {
    const rod = new T.Mesh(new T.CylinderGeometry(.0042, .0042, long, 8).rotateZ(Math.PI / 2), stick)
    rod.position.set(x, floorY(x) + .017, z)
    rod.rotation.y = turn
    add(rod)
  }
  // A chip of pale stone and a black rag.
  for (const [x, z, radius, flat, color, lift] of [[.46, -11.66, .032, .5, '#aaa38f', .022], [-.14, -11.66, .045, .42, '#100e0c', .014]] as const) {
    const lump = new T.IcosahedronGeometry(radius, 1), p = lump.attributes.position
    for (let i = 0; i < p.count; i++) {
      const v = new T.Vector3().fromBufferAttribute(p, i), k = .78 + Math.abs(Math.sin(v.x * 190 + v.y * 370 + v.z * 530)) * .34
      p.setXYZ(i, v.x * k * 1.2, v.y * k * flat, v.z * k)
    }
    lump.computeVertexNormals()
    const mesh = new T.Mesh(lump, new T.MeshStandardMaterial({ color, roughness: .8, emissive: color, emissiveIntensity: .06 }))
    mesh.position.set(x, floorY(x) + lift, z)
    add(mesh)
  }
}
