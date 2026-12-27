// The hand instruments and dressings laid out for an operation. Each lies flat along z from its handle end.
import * as T from 'three'
import { flat, type Parts, type XYZ } from '../../props/parts'
import { glass, label, porcelain, steel } from './finishes'

// Scissor-handled forceps: finger rings, crossed shanks, a pinned joint and jaws. `cup` gives the ovum forceps
// their open spoon ends.
export function forceps(p: Parts, [x, y, z]: XYZ, long: number, turn: number, cup = false) {
  const at = (u: number, v: number, lift = 0): XYZ => [x + u * Math.cos(turn) + v * Math.sin(turn), y + .004 + lift, z + v * Math.cos(turn) - u * Math.sin(turn)]
  for (const s of [-1, 1]) {
    p.add(steel(), new T.TorusGeometry(.012, .0028, 8, 18).rotateX(Math.PI / 2), at(s * .019, -long * .5))
    p.cord(steel(), [at(s * .014, -long * .44), at(s * .009, -long * .2), at(0, long * .12, s * .002), at(-s * .007, long * .27), at(-s * (cup ? .013 : .002), long * .4)], .0028)
    if (cup) p.add(steel(), new T.TorusGeometry(.009, .0022, 6, 16).rotateX(Math.PI / 2).rotateY(turn), at(-s * .013, long * .46))
    else p.bar(steel(), at(-s * .002, long * .4), at(-s * .001, long * .5), .0026, .001, 6)
  }
  p.ball(steel(), [.009, .007, .009], at(0, long * .12, .002), 8)
}
export function scalpel(p: Parts, [x, y, z]: XYZ) {
  p.box(steel(), [.009, .0035, .12], [x, y + .002, z], .001)
  const blade = new T.Shape([[-.004, 0], [.005, .004], [.006, .03], [.001, .042], [-.004, .028]].map(([a, b]) => new T.Vector2(a, b)))
  p.add(steel(), new T.ExtrudeGeometry(blade, { depth: .0008, bevelEnabled: false }).rotateX(Math.PI / 2), [x, y + .003, z + .056])
}
// A duckbill speculum: two curved blades, hinge and thumb screw.
export function speculum(p: Parts, [x, y, z]: XYZ) {
  for (const s of [-1, 1]) {
    p.add(steel(), new T.CylinderGeometry(.009, .015, .1, 16, 1, true, s > 0 ? 0 : Math.PI, Math.PI).rotateX(Math.PI / 2), [x + s * .004, y + .016, z + .035])
    p.bar(steel(), [x + s * .012, y + .014, z - .018], [x + s * .03, y + .006, z - .075], .004)
  }
  p.add(steel(), new T.TorusGeometry(.015, .003, 8, 24), [x, y + .016, z - .015])
  p.bar(steel(), [x + .016, y + .016, z - .015], [x + .04, y + .016, z - .015], .0025)
  p.ball(steel(), [.006, .012, .012], [x + .042, y + .016, z - .015], 8)
}
// A kidney dish with a rolled rim.
export function kidneyDish(p: Parts, [x, y, z]: XYZ, wide = .09) {
  const outline = (r: number, h: number) => Array.from({ length: 40 }, (_, i): XYZ => {
    const a = i / 40 * Math.PI * 2, c = Math.cos(a), s = Math.sin(a)
    // The hollow side of the kidney.
    const pinch = s < 0 ? 1 - .34 * Math.exp(-c * c * 9) : 1
    return [x + c * wide * r, y + h, z + s * wide * .5 * r * pinch]
  })
  const rings = [outline(.02, .004), outline(.78, .004), outline(1, .03)]
  const points: number[] = [], uv: number[] = []
  for (let k = 0; k < rings.length - 1; k++) for (let i = 0; i < 40; i++) {
    const a = rings[k][i], b = rings[k][(i + 1) % 40], c = rings[k + 1][(i + 1) % 40], d = rings[k + 1][i]
    for (const v of [a, c, b, a, d, c]) { points.push(...v); uv.push(v[0] * 4, v[2] * 4) }
  }
  const shape = new T.BufferGeometry()
  shape.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  shape.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  shape.computeVertexNormals()
  p.add(porcelain(), shape)
  const rim = rings[2]
  p.add(flat('#2b4670', .2), new T.TubeGeometry(new T.CatmullRomCurve3(rim.map(v => new T.Vector3(...v)), true), 80, .0028, 6, true))
}
// A lidded glass dressing jar with cotton swabs standing in it.
export function swabJar(p: Parts, [x, y, z]: XYZ) {
  for (let i = 0; i < 14; i++) {
    const a = i * 2.4, r = .004 + (i % 5) * .005, dx = Math.cos(a) * r, dz = Math.sin(a) * r
    p.bar(flat('#b9935a'), [x + dx * .6, y + .008, z + dz * .6], [x + dx * 1.3, y + .09, z + dz * 1.3], .0012, .0012, 5)
    p.ball(flat('#eceade', 1), [.009, .013, .009], [x + dx * 1.3, y + .095, z + dz * 1.3], 8)
  }
  p.turned(glass('#cfe4dc', .3), [[0, 0], [.038, 0], [.04, .006], [.04, .11], [.034, .118], [.036, .124]], [x, y, z])
  p.turned(steel(), [[0, .016], [.012, .012], [.038, .004], [.039, 0]], [x, y + .124, z])
  p.ball(steel(), [.014, .014, .014], [x, y + .145, z], 10)
}
export function bottle(p: Parts, [x, y, z]: XYZ, words: string, r = .032, high = .15, colour = '#5a2e0c') {
  p.turned(glass(colour, .85), [[0, .002], [r * .9, 0], [r, .008], [r, high * .68], [r * .42, high * .82], [r * .4, high * .94], [r * .5, high * .96]], [x, y, z])
  p.turned(flat('#1a1612', .4), [[r * .46, 0], [r * .46, high * .09], [0, high * .09]], [x, y + high * .95, z], 16)
  p.add(label(words, '#7a1f16'), new T.CylinderGeometry(r * 1.02, r * 1.02, high * .34, 24, 1, true, -1.2, 2.4), [x, y + high * .36, z])
}
// Folded squares of gauze, each a little out of true.
export function gauze(p: Parts, [x, y, z]: XYZ, layers: number, size = .08) {
  for (let i = 0; i < layers; i++) p.box(flat(i % 3 ? '#e6e3d5' : '#d8d3c0', 1), [size - (i % 2) * .006, .006, size * .85], [x + Math.sin(i * 7) * .004, y + .003 + i * .006, z + Math.cos(i * 5) * .004], .002)
}
