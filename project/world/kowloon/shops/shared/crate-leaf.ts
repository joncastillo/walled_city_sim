import * as T from 'three'
import { fine } from '../../../../materials/fine'

// A torn outer leaf folded over the slat. Each station gives depth, height
// and half width in mm from the top front edge. Positive depth faces the stock.
const fold = [
  [10, 6, 5], [8, 2, 8], [5, .25, 11], [2, .5, 14], [-2, 2, 16],
  [-7, 1, 19], [-11, -3, 21], [-13, -10, 20], [-14, -16, 15],
  [-17, -21, 13], [-21, -24, 8], [-24, -25, 2],
]

export function crateLeaf() {
  const ribs = [-1, -.72, -.34, -.06, 0, .06, .34, .72, 1]
  const shape = new T.PlaneGeometry(1, 1, ribs.length - 1, fold.length - 1)
  const p = shape.attributes.position, colours = new Float32Array(p.count * 3)
  for (const [row, [depth, height, width]] of fold.entries()) {
    const t = row / (fold.length - 1)
    for (const [col, u] of ribs.entries()) {
      const index = row * ribs.length + col
      const edge = Math.abs(u), torn = u === -1 && row === 8
      const curl = edge * edge * (3 + 2 * Math.sin(row * 1.8 + u)) + (u === 0 ? .6 : 0)
      const x = -51 + t * t * 15 + u * width * (torn ? .55 : 1)
      p.setXYZ(index, x * .001, (height + curl * (1 - t)) * .001, (depth - curl * t) * .001)
      const colour = new T.Color(u === 0 ? '#bbc785' : edge < .1 ? '#77904a' : '#527438')
      if (torn || (edge === 1 && row > 7)) colour.set('#967136')
      colour.multiplyScalar(.5 + .55 * Math.min(1, t * 2))
      colour.toArray(colours, index * 3)
    }
  }
  shape.setAttribute('color', new T.BufferAttribute(colours, 3))
  shape.computeVertexNormals()
  return new T.Mesh(shape, new T.MeshStandardMaterial({
    map: fine('leaf'), vertexColors: true, side: T.DoubleSide, roughness: .68,
  }))
}
