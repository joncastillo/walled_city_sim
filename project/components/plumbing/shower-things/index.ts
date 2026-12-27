// What is left at a wash-room shower: a mesh net of soap ends tied to the riser, a flannel on a nail, and the marks
// soap and water leave under them. All inferred. Metres. Both cloth pieces are built facing +Z, out of the wall.
import * as T from 'three'
import { canvasMap } from '../../../materials/canvas-map'
import { asCloth } from '../../../materials/grain'
import { paint, random, rod, wire, type XYZ } from '../../../../engine/objects'

const made = new Map<string, T.Material>()
const once = <M extends T.Material>(key: string, make: () => M) => {
  if (!made.has(key)) made.set(key, make())
  return made.get(key) as M
}

const nylon = () => once('nylon', () => new T.MeshStandardMaterial({ color: '#7f927c', roughness: .45 }))
// Yellow laundry soap, gone pale and cracked where it dries between washes.
const soap = () => once('soap', () => new T.MeshStandardMaterial({ roughness: .38, map: canvasMap(64, 64, c => {
  const r = random(61)
  c.fillStyle = '#c29b48'
  c.fillRect(0, 0, 64, 64)
  for (let i = 0; i < 120; i++) {
    c.fillStyle = r() < .5 ? `rgba(232,214,160,${.15 + r() * .35})` : `rgba(112,82,34,${.1 + r() * .3})`
    c.fillRect(r() * 64, r() * 64, 1 + r() * 7, 1 + r() * 2)
  }
}) }))

// A cake worn to a soft-cornered sliver.
function soapEnd(g: T.Object3D, at: XYZ, size: XYZ, turn: number) {
  const geo = new T.SphereGeometry(.5, 16, 12), p = geo.attributes.position
  const square = (v: number) => Math.sign(v) * Math.abs(v * 2) ** .55 / 2
  for (let i = 0; i < p.count; i++) p.setXYZ(i, square(p.getX(i)) * size[0], square(p.getY(i)) * size[1], square(p.getZ(i)) * size[2])
  geo.computeVertexNormals()
  const cake = new T.Mesh(geo, soap())
  cake.position.set(...at)
  cake.rotation.set(.2, .35, turn)
  g.add(cake)
}

/**
 * Origin on the centre line of an upright pipe of radius `pipe`, at the height the string is tied round it.
 * The net hangs on the +Z side, its foot about .17 below.
 */
export function soapNet(pipe: number, seed: number) {
  const g = new T.Group(), r = random(seed * 29 + 3)
  const z = pipe + .036, neck = -.048, long = .112, wide = .031
  // The loop round the pipe and the doubled string down to the neck.
  const loop = new T.Mesh(new T.TorusGeometry(pipe + .0016, .0016, 6, 20), nylon())
  loop.rotation.x = Math.PI / 2
  g.add(loop)
  for (const s of [-1, 1]) wire(g, [[s * .004, 0, pipe + .002], [s * .003, -.004, pipe + .019], [s * .0015, neck + .006, z]], .0011, nylon())
  // Two sets of threads wound opposite ways make the diamonds, drawn in at the neck and the foot.
  const threads = 9, at = (a: number, v: number): XYZ => {
    const radius = .004 + wide * Math.sin(Math.PI * Math.min(1, v ** .8 * .97)) * (1 + .06 * Math.sin(a * 3 + seed))
    return [Math.cos(a) * radius, neck - v * long, z + Math.sin(a) * radius * .82]
  }
  for (const way of [-1, 1]) for (let i = 0; i < threads; i++) {
    const start = i / threads * Math.PI * 2
    wire(g, Array.from({ length: 9 }, (_, k) => at(start + way * k / 8 * 2.1, k / 8)), .0008, nylon())
  }
  // The knot at the neck, and the tied tail under the foot.
  const knot = new T.Mesh(new T.SphereGeometry(.0058, 10, 8), nylon())
  knot.position.set(0, neck, z)
  g.add(knot)
  const foot = neck - long
  for (const s of [-1, 1]) wire(g, [[0, foot, z], [s * .004, foot - .012, z + .002], [s * (.006 + r() * .004), foot - .024, z + .001]], .0009, nylon())
  soapEnd(g, [-.006, neck - long * .7, z], [.042, .026, .03], .3 + r() * .4)
  soapEnd(g, [.009, neck - long * .5, z + .004], [.032, .02, .026], -.7 - r() * .3)
  return g
}

// Cheap white cotton gone grey, two faded red stripes near each end, darker where it stays wet at the foot.
const cotton = () => once('cotton', () => asCloth(new T.MeshStandardMaterial({ roughness: .96, side: T.DoubleSide, map: canvasMap(128, 256, c => {
  const r = random(83)
  c.fillStyle = '#b4ae9c'
  c.fillRect(0, 0, 128, 256)
  for (const y of [34, 48, 200, 214]) { c.fillStyle = 'rgba(139,56,46,.72)'; c.fillRect(0, y, 128, y % 2 ? 4 : 7) }
  // Loops of the towelling.
  for (let i = 0; i < 5200; i++) {
    c.fillStyle = r() < .5 ? 'rgba(236,232,214,.3)' : 'rgba(70,62,48,.22)'
    c.fillRect(r() * 128, r() * 256, 1.6, 1.6)
  }
  const damp = c.createLinearGradient(0, 150, 0, 256)
  damp.addColorStop(0, 'rgba(72,60,40,0)'); damp.addColorStop(1, 'rgba(72,60,40,.42)')
  c.fillStyle = damp
  c.fillRect(0, 150, 128, 106)
  for (let i = 0; i < 34; i++) {
    c.fillStyle = `rgba(104,80,44,${.04 + r() * .09})`
    c.beginPath(); c.ellipse(r() * 128, 90 + r() * 166, 3 + r() * 14, 2 + r() * 9, r() * 3, 0, 7); c.fill()
  }
}) })))

/**
 * Origin on the wall at the nail. The cloth is gathered there and falls .27 in folds, standing far enough off the
 * wall to pass over a tile capping .12 below the nail.
 */
export function hungFlannel(seed: number) {
  const g = new T.Group(), r = random(seed * 41 + 7), phase = r() * 6
  const across = 20, down = 24
  // u from -.5 to .5 across the cloth, v from 0 at the nail to 1 at the hem.
  const at = (u: number, v: number): XYZ => {
    const open = .14 + .86 * T.MathUtils.smoothstep(v, 0, .5)
    const off = .012 + .019 * Math.sin(Math.PI * Math.min(1, v * 1.14))
    const fold = Math.sin(u * 17 + phase) * .0065 * Math.min(1, v * 4)
    // The corners hang lower than the middle, one more than the other.
    const sag = u * u * .12 + u * .024
    return [u * .15 * open + Math.sin(v * 5 + phase) * .004 * v, -v * (.25 + sag * v), off + fold]
  }
  const geo = new T.PlaneGeometry(1, 1, across, down), p = geo.attributes.position, uv = geo.attributes.uv
  for (let i = 0; i < p.count; i++) p.setXYZ(i, ...at(uv.getX(i) - .5, 1 - uv.getY(i)))
  geo.computeVertexNormals()
  const sheet = new T.Mesh(geo, cotton())
  sheet.castShadow = sheet.receiveShadow = true
  g.add(sheet)
  // Rolled hems give the edge its thickness.
  const hem = paint('#918b7a')
  for (const u of [-.5, .5]) wire(g, Array.from({ length: 9 }, (_, k) => at(u, k / 8)), .0022, hem)
  wire(g, Array.from({ length: 11 }, (_, k) => at(k / 10 - .5, 1)), .0026, hem)
  // The hanging tape and the nail through it.
  wire(g, [[-.008, -.006, .012], [0, .009, .011], [.008, -.006, .012]], .0016, hem)
  rod(g, [0, .004, 0], [0, .007, .017], .0026, '#4a3a2a', 6)
  rod(g, [0, .007, .016], [0, .0072, .019], .006, '#4a3a2a', 8)
  return g
}

// A soft-edged mark, drawn once for each kind and laid just off its surface.
function mark(key: string, wide: number, high: number, draw: (c: CanvasRenderingContext2D, r: () => number) => void, roughness: number) {
  const material = once(key, () => new T.MeshStandardMaterial({ transparent: true, depthWrite: false, roughness,
    polygonOffset: true, polygonOffsetFactor: -3, map: canvasMap(128, 256, c => draw(c, random(key.length * 37))) }))
  const m = new T.Mesh(new T.PlaneGeometry(wide, high), material)
  m.receiveShadow = true
  return m
}

/** Pale soap scum run down a wall. Origin at the top of the run, facing +Z. */
export function soapRun() {
  const run = mark('soap-run', .13, .46, (c, r) => {
    for (let i = 0; i < 22; i++) {
      let x = 64 + (r() - .5) * 92
      const long = 40 + r() * r() * 210, wide = 2 + r() * 6
      for (let y = 0; y < long; y += 4) {
        x += (r() - .5) * 2
        c.fillStyle = `rgba(214,204,166,${.3 * (1 - y / long)})`
        c.fillRect(x, y, wide * (1 - .5 * y / long), 4.5)
      }
    }
  }, .5)
  run.geometry.translate(0, -.23, 0)
  return run
}

/** The wet ring under a shower head, lying flat with a crust of scum round its edge. Origin at its centre. */
export function splashRing(radius: number) {
  const ring = mark('splash', radius * 2, radius * 2, (c, r) => {
    c.scale(1, 2)
    const pool = c.createRadialGradient(64, 64, 4, 64, 64, 62)
    pool.addColorStop(0, 'rgba(20,18,12,.46)'); pool.addColorStop(.68, 'rgba(20,18,12,.26)'); pool.addColorStop(1, 'rgba(20,18,12,0)')
    c.fillStyle = pool
    c.fillRect(0, 0, 128, 128)
    for (let i = 0; i < 420; i++) {
      const a = r() * Math.PI * 2, far = 40 + r() * 15 + Math.sin(a * 5) * 4
      c.fillStyle = `rgba(196,186,150,${.08 + r() * .26})`
      c.beginPath(); c.arc(64 + Math.cos(a) * far, 64 + Math.sin(a) * far, .5 + r() * 1.8, 0, 7); c.fill()
    }
  }, .1)
  ring.geometry.rotateX(-Math.PI / 2)
  return ring
}
