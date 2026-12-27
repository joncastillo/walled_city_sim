import * as T from 'three'
import { sheer } from '../cloth/sheer'

// A white crochet cloth dropped over a seat, hanging in folds. Origin at the middle of the seat top.
export function laceCover(radius = .2, drop = .24, seed = 3) {
  const around = 56, rings = 10, position: number[] = [], uv: number[] = [], index: number[] = []
  for (let j = 0; j <= rings; j++) {
    const t = j / rings, flat = Math.min(1, t / .45), fall = Math.max(0, (t - .45) / .55)
    for (let i = 0; i <= around; i++) {
      const a = i / around * Math.PI * 2, fold = 1 + fall * (.13 * Math.sin(a * 6 + seed) + .05 * Math.sin(a * 11))
      const far = radius * (flat * 1.04 + fall * .05) * fold
      const hang = fall * drop * (.82 + .24 * Math.max(0, Math.sin(a * 4 + .6)))
      position.push(Math.cos(a) * far, .024 * (1 - flat ** 6) - hang, Math.sin(a) * far)
      // Metres of cloth laid flat: out from the middle by how far the thread has travelled.
      const flatOut = flat * radius * 1.04 + fall * drop
      uv.push(Math.cos(a) * flatOut, Math.sin(a) * flatOut)
      if (i && j) { const q = j * (around + 1) + i; index.push(q - around - 2, q - 1, q - around - 1, q - around - 1, q - 1, q) }
    }
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geometry.setIndex(index)
  geometry.computeVertexNormals()
  const mesh = new T.Mesh(geometry, sheer('crochet', '#dbd6c6'))
  mesh.castShadow = false
  return mesh
}
