import * as T from 'three'
import { box, random } from '../../../../../../engine/objects'
import { aged } from '../../../../../materials/oxidation'
import { gateHalfWidth } from '../shops/plan'
import { dampConcrete } from './damp'
import { points } from './plan'

// The dip to a drain in docs/research/map-block.md (study-0, moma96, blue5).
// The route, section and ironwork are estimates. Measure across from the drain
// in both the mesh and its UVs so the damp margins follow every bend.
const drain = .56

function screed() {
  const position: number[] = [], uv: number[] = [], index: number[] = []
  const start = points[0].z, end = points[points.length - 1].z
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1], b = points[i]
    const half = i === 1 || i === points.length - 1 ? gateHalfWidth : 6
    const rows = Math.ceil((a.z - b.z) / .12)
    for (let j = 0; j <= rows; j++) {
      const x = T.MathUtils.lerp(a.x, b.x, j / rows)
      const z = T.MathUtils.lerp(a.z, b.z, j / rows)
      // Run out flush at the junctions. Keep a level bearing for each iron rail.
      const fall = T.MathUtils.smoothstep(Math.min(start - z, z - end), 0, .38)
      const left = .073 + .006 * Math.sin(19 * z) + .004 * Math.sin(7 * z)
      const right = .074 + .005 * Math.cos(15 * z) + .004 * Math.cos(5 * z)
      const bed = -.023 + .002 * Math.sin(8 * z)
      const section = [
        [-half - drain, 0], [-.094, 0], [-left, -.003], [-left + .014, bed + .005],
        [-.034, bed], [.028, bed - .001], [right - .015, bed + .004], [right, -.003],
        [.094, 0], [half - drain, 0],
      ]
      for (const [k, [offset, height]] of section.entries()) {
        const n = position.length / 3
        position.push(x + drain + offset, height * fall, z)
        uv.push(offset / 3, -z / 3)
        if (j && k) {
          const prev = n - section.length
          index.push(prev - 1, prev, n - 1, n - 1, prev, n)
        }
      }
    }
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geometry.setIndex(index)
  geometry.computeVertexNormals()
  return new T.Mesh(geometry, dampConcrete())
}

export function passageFloor() {
  const g = new T.Group(), r = random(1291), iron = aged('#4d463c')
  g.add(screed())
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1], b = points[i], length = a.z - b.z
    // Shear the frame with the paving so the bars span the open trough even on a bend.
    for (let d = 2.2 + r() * 2; d < length - .6; d += 5.5 + r() * 4) {
      const grate = new T.Group()
      grate.matrixAutoUpdate = false
      grate.matrix.makeTranslation(T.MathUtils.lerp(a.x, b.x, d / length) + drain, 0, a.z - d)
      grate.matrix.elements[8] = (a.x - b.x) / length
      for (const x of [-.105, .105]) box(grate, [x, .0045, 0], [.018, .008, .47], iron)
      for (let k = 0; k < 10; k++) box(grate, [0, .005, (k - 4.5) * .045], [.191, .009, .015], iron)
      g.add(grate)
    }
    if (length > 6) {
      const lid = new T.Group(), t = .35 + r() * .3
      lid.position.set(T.MathUtils.lerp(a.x, b.x, t) - .12, 0, a.z - length * t)
      lid.rotation.y = Math.atan2(a.x - b.x, length) + (r() - .5) * .1
      box(lid, [0, .004, 0], [.46, .006, .46], iron)
      for (let k = -4; k <= 4; k++) for (let j = -4; j <= 4; j++) {
        if ((k + j) % 2 === 0) box(lid, [k * .045, .009, j * .045], [.03, .003, .03], iron)
      }
      for (const x of [-.14, .14]) box(lid, [x, .009, 0], [.038, .002, .014], '#0b0c0a')
      g.add(lid)
    }
  }
  return g
}
