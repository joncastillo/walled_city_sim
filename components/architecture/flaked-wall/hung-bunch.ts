import * as T from 'three'
import { canvasMap } from '../../../materials/canvas-map'
import { random, rod, wire } from '../../../engine/objects'

// Things left hanging on one nail: creased cloths, a hank of cord with loose ends and a tin on a string. The nail
// runs from the wall (z = 0) out to (x, y, z); everything hangs from its head, at most 'long' metres down.
export function hungBunch(o: T.Object3D, [x, y, z]: readonly [number, number, number], long: number, seed: number) {
  const r = random(seed)
  const weave = canvasMap(128, 128, c => {
    c.fillStyle = '#b8b4aa'; c.fillRect(0, 0, 128, 128)
    for (let i = 0; i < 128; i += 3) { c.fillStyle = 'rgba(30,26,20,.28)'; c.fillRect(i, 0, 1, 128); c.fillRect(0, i, 128, 1) }
    for (let i = 0; i < 70; i++) { c.fillStyle = 'rgba(40,30,18,' + (.08 + r() * .2) + ')'; c.beginPath(); c.ellipse(r() * 128, r() * 128, 2 + r() * 15, 3 + r() * 22, 0, 0, 7); c.fill() }
  })
  const cloth = (color: string) => new T.MeshStandardMaterial({ map: weave, bumpMap: weave, bumpScale: .8, color, roughness: 1, side: T.DoubleSide })
  const cord = new T.MeshStandardMaterial({ color: '#4c4538', roughness: .95 })
  rod(o, [x, y, 0], [x, y, z + .008], .0035, '#4a3426', 8)
  rod(o, [x, y, z + .008], [x, y, z + .011], .006, '#5a4030', 8)

  // A cloth gathered at the nail and opening into folds, with a frayed, uneven foot.
  const rag = (dx: number, dz: number, wide: number, drop: number, material: T.Material) => {
    const g = new T.PlaneGeometry(1, 1, 16, 18), p = g.attributes.position, phase = r() * 7, folds = 2 + r() * 1.5, lean = (r() - .5) * .035
    const foot = Array.from({ length: 17 }, () => r())
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i), v = .5 - p.getY(i), open = .14 + .86 * T.MathUtils.smoothstep(v, 0, .55)
      const short = v * v * v * (foot[Math.round((u + .5) * 16)] * .2 + u * .12)
      p.setXYZ(i, x + dx * v ** .5 + u * wide * open + lean * v, y - drop * (v - short) - .002,
        z + dz * Math.min(1, v * 4) + Math.sin(u * folds * 6.28 + phase + v * 1.5) * .0075 * open)
    }
    g.computeVertexNormals()
    o.add(new T.Mesh(g, material))
  }
  rag(-.022, -.012, .075, long * .92, cloth('#6d665a'))
  rag(.026, .001, .055, long * .68, cloth('#47505a'))
  rag(-.002, .013, .044, long * .5, cloth('#8a7f68'))

  // The hank: uneven turns of cord bound at the neck.
  const tube = (points: T.Vector3[], radius: number, closed = false) =>
    o.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points, closed), 40, radius, 5, closed), cord))
  for (let k = 0; k < 6; k++) {
    const wide = .012 + r() * .012, drop = long * (.45 + r() * .3), dz = .018 + k * .0017
    tube(Array.from({ length: 9 }, (_, i) => {
      const a = i / 9 * Math.PI * 2, t = (1 - Math.cos(a)) / 2
      return new T.Vector3(x + .02 + Math.sin(a) * wide * (.35 + t) + (r() - .5) * .006, y - .006 - t * drop, z + dz + (r() - .5) * .002)
    }), .0019, true)
  }
  for (let k = 0; k < 3; k++) rod(o, [x + .008, y - .022 - k * .005, z + .031], [x + .034, y - .025 - k * .005, z + .031], .0024, cord, 6)
  for (let k = 0; k < 3; k++) {
    const sway = (r() - .5) * .05, drop = long * (.65 + r() * .35), front = z + .022 + k * .003
    wire(o, [[x, y - .004, front], [x + sway * .3, y - drop * .4, front], [x + sway, y - drop * .7, front], [x + sway * .8, y - drop, front]], .0014, '#3d372c')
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
