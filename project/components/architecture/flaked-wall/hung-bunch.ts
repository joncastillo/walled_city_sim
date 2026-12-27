import * as T from 'three'
import { canvasMap } from '../../../materials/canvas-map'
import { random, rod, wire } from '../../../../engine/objects'

// Things left hanging on one nail: creased cloths, a hank of twine with loose ends and a tin on a string. The nail
// runs from the wall (z = 0) out to (x, y, z); everything hangs from its head, at most 'long' metres down.
export function hungBunch(o: T.Object3D, [x, y, z]: readonly [number, number, number], long: number, seed: number) {
  const r = random(seed)
  const weave = canvasMap(128, 128, c => {
    c.fillStyle = '#b8b4aa'; c.fillRect(0, 0, 128, 128)
    for (let i = 0; i < 128; i += 3) { c.fillStyle = 'rgba(30,26,20,.28)'; c.fillRect(i, 0, 1, 128); c.fillRect(0, i, 128, 1) }
    for (let i = 0; i < 70; i++) { c.fillStyle = 'rgba(40,30,18,' + (.08 + r() * .2) + ')'; c.beginPath(); c.ellipse(r() * 128, r() * 128, 2 + r() * 15, 3 + r() * 22, 0, 0, 7); c.fill() }
  })
  const cloth = (color: string) => new T.MeshStandardMaterial({ map: weave, bumpMap: weave, bumpScale: .8, color, roughness: 1, side: T.DoubleSide })
  rod(o, [x, y, 0], [x, y, z + .008], .0035, '#4a3426', 8)
  rod(o, [x, y, z + .008], [x, y, z + .011], .006, '#5a4030', 8)

  // A cloth gathered at the nail and opening into folds, with a frayed, uneven foot.
  const rag = (dx: number, dz: number, wide: number, drop: number, material: T.Material) => {
    const g = new T.PlaneGeometry(1, 1, 16, 18), p = g.attributes.position, phase = r() * 7, folds = 2 + r() * 1.5, lean = (r() - .5) * .035
    // Smoothed, so the hem hangs in soft points and not in saw teeth.
    const torn = Array.from({ length: 19 }, () => r()), foot = Array.from({ length: 17 }, (_, i) => (torn[i] + torn[i + 1] * 2 + torn[i + 2]) / 4)
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i), v = .5 - p.getY(i), open = .14 + .86 * T.MathUtils.smoothstep(v, 0, .55)
      const short = v * v * v * (foot[Math.round((u + .5) * 16)] * .2 + u * .12)
      p.setXYZ(i, x + dx * v ** .5 + u * wide * open + lean * v, y - drop * (v - short) - .002,
        z + dz * Math.min(1, v * 4) + Math.sin(u * folds * 6.28 + phase + v * 1.5) * .0075 * open)
    }
    g.computeVertexNormals()
    o.add(new T.Mesh(g, material))
  }
  rag(-.022, -.012, .075, long * .92, cloth('#8c8370'))
  rag(.026, .001, .055, long * .68, cloth('#65717c'))
  rag(-.002, .013, .044, long * .5, cloth('#aa9c7e'))

  // The cloths are twisted up into a lumpy knot where they are caught on the nail.
  const lump = new T.SphereGeometry(.015, 20, 14), skin = lump.attributes.position, v = new T.Vector3()
  for (let i = 0; i < skin.count; i++) {
    v.fromBufferAttribute(skin as T.BufferAttribute, i)
    v.multiplyScalar(1 + .2 * Math.sin(v.x * 520 + v.y * 310) + .16 * Math.sin(v.y * 640 - v.z * 450))
    skin.setXYZ(i, v.x, v.y * .72, v.z * .7)
  }
  lump.computeVertexNormals()
  const knotted = new T.Mesh(lump, cloth('#7d7463'))
  knotted.position.set(x - .005, y - .012, z + .002); o.add(knotted)

  // A hank of twine: many turns lying against one another, drawn in at the neck and filling out into a heavy bight,
  // with a few turns strayed from the rest.
  const tube = (points: T.Vector3[], radius: number, material: T.Material, closed = false, steps = 40) =>
    o.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points, closed), steps, radius, 5, closed), material))
  const faded = new T.MeshStandardMaterial({ color: '#a8956c', roughness: 1 }), old = new T.MeshStandardMaterial({ color: '#86734f', roughness: 1 })
  const hx = x + .024, length = long * .66, wide = Math.min(.021, long * .15)
  for (let k = 0; k < 22; k++) {
    const stray = k % 9 === 4 ? 1.35 : 1
    const across = wide * (.3 + r() * .7) * stray, drop = length * (.86 + r() * .14) * (stray > 1 ? 1.08 : 1)
    const dz = .019 + r() * .012, lean = (r() - .5) * .008
    tube(Array.from({ length: 12 }, (_, i) => {
      const a = i / 12 * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), t = (1 - Math.sign(c) * Math.abs(c) ** .75) / 2
      // Narrow under the nail, full two thirds down, round at the foot.
      const full = .12 + T.MathUtils.smoothstep(t, .08, .65)
      return new T.Vector3(hx + Math.sign(s) * Math.abs(s) ** .65 * across * full + lean * t, y - .006 - t * drop, z + dz + Math.cos(a) * .0022)
    }), .0023, k % 3 ? faded : old, true)
  }
  // The neck is served tight with the tail of the twine, and the hank hangs from a short becket on the nail.
  const neck = y - .006 - length * .17
  tube(Array.from({ length: 81 }, (_, i) => {
    const t = i / 80, a = t * Math.PI * 16
    return new T.Vector3(hx + Math.sin(a) * (wide * .34 + .002), neck - t * .013, z + .025 + Math.cos(a) * .0095)
  }), .0018, old, false, 160)
  tube([new T.Vector3(hx - .002, y - .012, z + .024), new T.Vector3(x + .009, y + .007, z + .017), new T.Vector3(x - .002, y + .002, z + .012)], .0019, faded)
  // Loose ends, each with a knot and a frayed tail.
  for (let k = 0; k < 3; k++) {
    const sway = (r() - .5) * .04, drop = long * (.65 + r() * .35), front = z + .035 + k * .0035, from = hx + (k - 1) * .006
    const end = new T.Vector3(from + sway, y - drop, front)
    wire(o, [[from, neck - .012, front - .002], [from + sway * .2, y - drop * .5, front], [from + sway * .9, y - drop * .8, front + .001], [end.x, end.y, end.z]], .0015, old)
    const knot = new T.Mesh(new T.SphereGeometry(.0032, 8, 6), old)
    knot.position.copy(end); o.add(knot)
    for (let f = -1; f <= 1; f++) rod(o, [end.x, end.y - .002, end.z], [end.x + f * .004 + (r() - .5) * .003, end.y - .013 - r() * .006, end.z], .0006, faded, 4)
  }

  // A dented tin slung by its wire handle.
  const tx = x - .032, top = y - long * .45, high = .042, radius = .019, tz = z + .022
  const tin = new T.MeshStandardMaterial({ color: '#77726a', metalness: .7, roughness: .5, side: T.DoubleSide })
  const can = new T.Mesh(new T.CylinderGeometry(radius, radius * .96, high, 20, 1, true), tin)
  can.position.set(tx, top - high / 2, tz); o.add(can)
  const base = new T.Mesh(new T.CircleGeometry(radius * .96, 20), tin)
  base.rotation.x = Math.PI / 2; base.position.set(tx, top - high, tz); o.add(base)
  for (const h of [0, .008, high - .004]) {
    const rib = new T.Mesh(new T.TorusGeometry(radius * .99, .0012, 6, 20), tin)
    rib.rotation.x = Math.PI / 2; rib.position.set(tx, top - h, tz); o.add(rib)
  }
  wire(o, [[tx - radius, top - .004, tz], [tx - radius * .4, top + .025, tz], [x, y - .002, z + .012]], .0009, '#3a3630')
  wire(o, [[tx + radius, top - .004, tz], [tx + radius * .5, top + .022, tz], [x, y - .002, z + .012]], .0009, '#3a3630')
}
