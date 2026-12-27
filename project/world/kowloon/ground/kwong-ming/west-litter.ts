import * as T from 'three'
import { random, type XYZ } from '../../../../../engine/objects'
import { tag } from '../../../../../engine/tag'
import { canvasMap } from '../../../../materials/canvas-map'
import { wornConcrete } from '../../../../components/architecture/worn-stone'
import { litterScrap } from './litter-scrap'
import { crumpled } from './alley-six-floor'

// The floor before the west door after moma96: a cracked slab, a wet muddy film and the small pale scraps,
// sticks and dark lumps lying on them. The photo's right side lies east here, since the view looks south.

// The paving falls gently to the east of the lane (read off the built floor).
const floorY = (x: number) => -.006 - Math.max(0, x - .3) * .028

// A patch with a ragged edge, laid on the paving `lift` above it. Its picture is stretched once across it.
function patch(points: [number, number][], lift: number, material: T.Material) {
  const shape = new T.Shape(points.map(([x, z]) => new T.Vector2(x, -z)))
  const geometry = new T.ShapeGeometry(shape).rotateX(-Math.PI / 2)
  const p = geometry.attributes.position, uv = geometry.attributes.uv
  const span = (k: 0 | 1) => [Math.min(...points.map(q => q[k])), Math.max(...points.map(q => q[k]))]
  const [west, east] = span(0), [north, south] = span(1)
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i)
    p.setY(i, floorY(x) + lift)
    uv.setXY(i, (x - west) / (east - west), 1 - (z - north) / (south - north))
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
    const c = [bx + (bz - az) * .06, floorY(bx) - .012, bz - (bx - ax) * .06], d = [ax + (bz - az) * .06, floorY(ax) - .012, az - (bx - ax) * .06]
    at.push(...a, ...b, ...c, ...a, ...c, ...d)
    const long = Math.hypot(bx - ax, bz - az) * 1.6
    uv.push(0, .1, long, .1, long, 0, 0, .1, long, 0, 0, 0)
  })
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(at, 3))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geometry.computeVertexNormals()
  return new T.Mesh(geometry, material)
}

// Breaks each side of an outline into short jagged steps.
function ragged(points: [number, number][], r: () => number, by: number) {
  return points.flatMap(([ax, az], i) => {
    const [bx, bz] = points[(i + 1) % points.length]
    return Array.from({ length: 5 }, (_, k): [number, number] =>
      [ax + (bx - ax) * k / 5 + (k ? (r() - .5) * by : 0), az + (bz - az) * k / 5 + (k ? (r() - .5) * by : 0)])
  })
}

// Muddy water lying thin: dark and glossy, fading out to nothing at its edge.
function mudFilm(seed: number) {
  const r = random(seed)
  const map = canvasMap(256, 256, c => {
    for (let i = 0; i < 260; i++) {
      const a = r() * Math.PI * 2, d = Math.sqrt(r()) * 84, x = 128 + Math.cos(a) * d, y = 128 + Math.sin(a) * d, size = 6 + r() * r() * 36
      const fade = c.createRadialGradient(x, y, 0, x, y, size), tone = ['30,26,18', '18,17,13', '56,46,30'][i % 3]
      fade.addColorStop(0, `rgba(${tone},.6)`); fade.addColorStop(1, `rgba(${tone},0)`)
      c.fillStyle = fade; c.fillRect(x - size, y - size, size * 2, size * 2)
    }
  })
  return new T.MeshStandardMaterial({ map, roughness: .08, metalness: .35, transparent: true, depthWrite: false })
}

export function westLitter(g: T.Group) {
  const r = random(965)
  const add = (object: T.Object3D, id = 'lane-rubbish') => { g.add(tag(object, id)); return object }
  const slab = wornConcrete(31, '#423f37', [[0, .57], [.3, .5], [.62, .58], [1, .47]])
  const broken = wornConcrete(32, '#37342b')
  broken.side = T.DoubleSide
  const outline = ragged([[.17, -11.64], [.45, -11.73], [.74, -11.55], [.69, -11.34], [.79, -10.98],
    [.42, -10.89], [.2, -11.04], [.27, -11.33], [.19, -11.47]], random(966), .03)
  add(patch(outline, .014, slab), 'lane-steps')
  add(edge(outline, .014, broken), 'lane-steps')
  add(patch([[.06, -12.75], [.94, -12.75], [.94, -11.76], [.06, -11.76]], .005, mudFilm(967)), 'lane-steps')
  // Crumbs knocked off the slab's edge.
  const crumb = new T.IcosahedronGeometry(1, 0), stone = new T.MeshStandardMaterial({ color: '#59554a', roughness: .8, flatShading: true })
  for (let i = 0; i < 70; i++) {
    const [x, z] = outline[i % outline.length], size = .004 + r() ** 3 * .014, bit = new T.Mesh(crumb, stone)
    const px = x + (x - .48) * (.08 + r() * .2), pz = z + (z + 11.31) * (.08 + r() * .2)
    bit.position.set(px, floorY(px) + .006 + size * .2, pz)
    bit.scale.set(size * 1.3, size * .6, size); bit.rotation.set(r() * .4, r() * 6, r() * .4)
    add(bit, 'lane-steps')
  }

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
  // A chip of pale stone and a dirty black rag.
  crumpled(add(new T.Group()), [.46, floorY(.46) + .014, -11.66], [.075, .055, .022], '#8d8776', 968)
  crumpled(add(new T.Group()), [-.14, floorY(-.14) + .005, -11.66], [.13, .09, .045], '#1b1712', 969)
}
