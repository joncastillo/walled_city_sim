import * as T from 'three'
import { canvasMap } from '../../../materials/canvas-map'
import { random, rod, wire } from '../../../../engine/objects'

// Things left hanging on one nail: creased cloths, a hank of twine with loose ends and a tin on a string. The nail
// runs from the wall (z = 0) out to (x, y, z); everything hangs from its head, at most 'long' metres down.
export function hungBunch(o: T.Object3D, [x, y, z]: readonly [number, number, number], long: number, seed: number) {
  const r = random(seed)
  const weave = canvasMap(128, 128, c => {
    c.fillStyle = '#b8b4aa'; c.fillRect(0, 0, 128, 128)
    // A coarse, worn weave: faint threads, then greasy patches where hands have dried on it.
    for (let i = 0; i < 128; i += 2) { c.fillStyle = 'rgba(30,26,20,' + (.04 + r() * .12) + ')'; c.fillRect(i, 0, 1, 128); c.fillStyle = 'rgba(30,26,20,' + (.04 + r() * .12) + ')'; c.fillRect(0, i, 128, 1) }
    for (let i = 0; i < 70; i++) { c.fillStyle = 'rgba(40,30,18,' + (.08 + r() * .2) + ')'; c.beginPath(); c.ellipse(r() * 128, r() * 128, 2 + r() * 15, 3 + r() * 22, 0, 0, 7); c.fill() }
  })
  const cloth = (color: string) => new T.MeshStandardMaterial({ map: weave, bumpMap: weave, bumpScale: 1.2, color, roughness: 1, side: T.DoubleSide })
  rod(o, [x, y, 0], [x, y, z + .008], .0035, '#4a3426', 8)
  rod(o, [x, y, z + .008], [x, y, z + .011], .006, '#5a4030', 8)

  // A rag doubled over on itself: gathered tight at the nail, falling in deep flutes to an uneven, open hem. It is
  // flattened front to back, with its seam against the wall.
  const rag = (dx: number, dz: number, wide: number, drop: number, material: T.Material) => {
    const around = 48, down = 22, g = new T.CylinderGeometry(1, 1, 1, around, down, true, Math.PI), p = g.attributes.position
    const phase = r() * 7, flutes = 4 + Math.floor(r() * 2), lean = (r() - .5) * .02
    for (let i = 0; i < p.count; i++) {
      const col = i % (around + 1), v = Math.floor(i / (around + 1)) / down, a = Math.PI + col / around * Math.PI * 2
      const open = .16 + .84 * T.MathUtils.smoothstep(v, 0, .6)
      const flute = Math.sin(a * flutes + phase + v * 1.8), crease = Math.sin(a * 11 + v * 23 + phase)
      const half = wide / 2 * open * (1 + .2 * flute + .07 * crease)
      // One side hangs lower than the other, and the hem dips between the folds.
      const short = v * v * v * (.1 + .09 * Math.sin(a + phase) + .05 * Math.sin(a * 3 + phase * 2) + .025 * Math.sin(a * 7))
      p.setXYZ(i, x + dx * v ** .5 + lean * v + Math.sin(a) * half, y - .004 - drop * (v - short),
        z + dz * Math.min(1, v * 3) + Math.cos(a) * .0046 * open * (1 + .3 * flute) + .0012 * crease * open)
    }
    g.computeVertexNormals()
    o.add(new T.Mesh(g, material))
  }
  rag(-.022, -.004, .062, long * .94, cloth('#8c8370'))
  rag(.012, .012, .042, long * .6, cloth('#65717c'))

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

  // A hank of twine: a thick skein, its strands packed together and twisting round one another, served tight at the
  // neck and opening into a heavy bight.
  const tube = (points: T.Vector3[], radius: number, material: T.Material, closed = false, steps = 40) =>
    o.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points, closed), steps, radius, 6, closed), material))
  const faded = new T.MeshStandardMaterial({ color: '#9c8a64', roughness: 1 }), old = new T.MeshStandardMaterial({ color: '#75633f', roughness: 1 })
  const hx = x + .022, length = long * .68, wide = Math.min(.016, long * .12), front = z + .031
  const STRANDS = 26
  for (let k = 0; k < STRANDS; k++) {
    // Where this strand lies in the thickness of the skein.
    const turn = k * 2.4, far = Math.sqrt((k + .5) / STRANDS) * .0068, slack = .94 + r() * .06
    tube(Array.from({ length: 24 }, (_, i) => {
      const a = i / 24 * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), t = (1 - Math.sign(c) * Math.abs(c) ** .75) / 2
      const full = .1 + T.MathUtils.smoothstep(t, .08, .65)
      // The bundle is squeezed at the neck and swells below it; its lay winds as it goes.
      const thick = .5 + .5 * T.MathUtils.smoothstep(t, .1, .4), lay = turn + a * 3
      const side = Math.sign(s) * Math.abs(s) ** .65
      return new T.Vector3(hx + side * wide * full + Math.cos(lay) * far * thick, y - .006 - t * length * slack + Math.sin(lay) * far * .5 * thick, front + Math.sin(lay) * far * thick)
    }), .00155, k % 3 ? faded : old, true, 72)
  }
  // The neck is served tight with the tail of the twine, and the hank hangs from a short becket on the nail.
  const neck = y - .006 - length * .17
  tube(Array.from({ length: 101 }, (_, i) => {
    const t = i / 100, a = t * Math.PI * 16
    return new T.Vector3(hx + Math.sin(a) * (wide * .3 + .0055), neck - t * .016, front + Math.cos(a) * .0075)
  }), .0016, old, false, 200)
  tube([new T.Vector3(hx - .002, y - .012, front), new T.Vector3(x + .009, y + .007, z + .02), new T.Vector3(x - .002, y + .002, z + .012)], .0022, faded)
  // Loose ends, unlaid into a few fibres at the tips.
  for (let k = 0; k < 2; k++) {
    const sway = (r() - .5) * .03, drop = long * (.78 + r() * .22), face = front + .01 + k * .004, from = hx + (k - .5) * .008
    const end = new T.Vector3(from + sway, y - drop, face)
    wire(o, [[from, neck - .012, face - .002], [from + sway * .2, y - drop * .5, face], [from + sway * .9, y - drop * .8, face + .001], [end.x, end.y, end.z]], .0014, old)
    for (let f = 0; f < 7; f++) rod(o, [end.x, end.y + .001, end.z], [end.x + (r() - .5) * .008, end.y - .006 - r() * .012, end.z + (r() - .5) * .004], .0004, faded, 4)
  }

  // A dented tin slung by its wire handle.
  const tx = x - .032, top = y - long * .45, high = .042, radius = .019, tz = z + .038
  const rusted = canvasMap(128, 64, c => {
    c.fillStyle = '#7b776d'; c.fillRect(0, 0, 128, 64)
    for (let i = 0; i < 90; i++) { c.fillStyle = 'rgba(104,58,28,' + (.15 + r() * .45) + ')'; c.beginPath(); c.ellipse(r() * 128, i % 2 ? 64 - r() * r() * 30 : r() * 64, 1 + r() * r() * 9, 1 + r() * r() * 12, 0, 0, 7); c.fill() }
    for (let i = 0; i < 40; i++) { c.fillStyle = 'rgba(30,24,18,.25)'; c.fillRect(r() * 128, r() * 64, 1, 3 + r() * 20) }
  })
  const tin = new T.MeshStandardMaterial({ map: rusted, bumpMap: rusted, bumpScale: .6, metalness: .55, roughness: .55, side: T.DoubleSide })
  const can = new T.Mesh(new T.CylinderGeometry(radius, radius * .96, high, 28, 10, true), tin)
  // Knocked about: one deep dent in the side that faces out.
  const wall = can.geometry.attributes.position
  for (let i = 0; i < wall.count; i++) {
    const px = wall.getX(i), py = wall.getY(i), pz = wall.getZ(i), dent = 1 - .2 * Math.exp(-(((px - radius * .5) / .008) ** 2 + ((py + .004) / .01) ** 2)) * (pz > 0 ? 1 : 0)
    wall.setXYZ(i, px * dent, py, pz * dent)
  }
  can.geometry.computeVertexNormals()
  can.position.set(tx, top - high / 2, tz); o.add(can)
  const base = new T.Mesh(new T.CircleGeometry(radius * .96, 20), tin)
  base.rotation.x = Math.PI / 2; base.position.set(tx, top - high, tz); o.add(base)
  for (const h of [0, high - .002]) {
    const rib = new T.Mesh(new T.TorusGeometry(radius * .99, .0012, 6, 20), tin)
    rib.rotation.x = Math.PI / 2; rib.position.set(tx, top - h, tz); o.add(rib)
  }
  wire(o, [[tx - radius, top - .004, tz], [tx - radius * .4, top + .025, tz], [x, y - .002, z + .012]], .0011, '#3a3630')
  wire(o, [[tx + radius, top - .004, tz], [tx + radius * .5, top + .022, tz], [x, y - .002, z + .012]], .0011, '#3a3630')
}
