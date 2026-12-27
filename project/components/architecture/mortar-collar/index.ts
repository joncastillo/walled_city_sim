import * as T from 'three'
import { random } from '../../../../engine/objects'
import { painted } from '../../../materials/painted'

// Mortar trowelled round a pipe where it enters a wall or floor: a ragged pad, thickest against the pipe and
// feathered out at its edge, with a true hole so the pipe does not pass through it.
// It lies in the XY plane at z = 0, facing +Z, with the hole at the origin.
export function mortarCollar(hole: number, wide: number, high: number, thick: number, seed: number, tint = '#8c8474') {
  const r = random(seed), around = 22
  // Rings as [share of the way out to the edge, share of the thickness].
  const rings: [number, number][] = [[0, .75], [.18, 1], [.65, .7], [1, .04]]
  const reach = Array.from({ length: around }, () => .72 + r() * .46)
  const position: number[] = [], uv: number[] = [], index: number[] = []
  for (const [k, [share, proud]] of rings.entries()) for (let i = 0; i < around; i++) {
    const a = i / around * Math.PI * 2, c = Math.cos(a), s = Math.sin(a)
    const edge = reach[i] * share
    const x = c * (hole + (wide - hole) * edge), y = s * (hole + (high - hole) * edge)
    position.push(x, y, thick * proud * (k && k < 3 ? .75 + r() * .45 : 1))
    uv.push(x / .4, y / .4)
    if (k) {
      const at = (k - 1) * around + i, next = (k - 1) * around + (i + 1) % around
      index.push(at, at + around, next + around, at, next + around, next)
    }
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geometry.setIndex(index)
  geometry.computeVertexNormals()
  return new T.Mesh(geometry, painted('barecement', tint, .4))
}
