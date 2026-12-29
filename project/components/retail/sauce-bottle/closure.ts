import * as T from 'three'
import { tier } from '../../../../engine/quality'

// Dimensions in metres. Keep the rolled edge and the scored band on one continuous shell.
// Even the chords between vertices must clear the glass lip on low detail.
export function screwCap(crown: number, lip: number, top: number) {
  const segments = tier === 'low' ? 24 : 64
  const groove = lip + .0005
  const profile = [
    [groove, .0244], [crown * .99, .0238], [crown * .99, .0212],
    [groove, .0206], [groove, .0196], [crown, .019], [crown, .0175],
    [crown, .005], [crown, .0035], [crown * .985, .0012], [crown * .92, 0],
    [crown * .8, 0], [crown * .74, .0007], [0, .0005],
  ]
  const points = profile.map(([r, depth]) => new T.Vector2(r, top - depth))
  const geometry = new T.LatheGeometry(points, segments)
  const at = geometry.attributes.position
  // Press vertical flutes into the skirt, fading out at both rolled edges.
  for (let column = 1; column < segments; column += 2) {
    for (const row of [6, 7]) {
      const i = column * points.length + row
      const inset = 1 - .00045 / crown
      at.setXYZ(i, at.getX(i) * inset, at.getY(i), at.getZ(i) * inset)
    }
  }
  geometry.computeVertexNormals()
  return geometry
}

// One strip of paper of constant width. It bridges the recessed centre of the lid
// and folds over both shoulders before sticking to the glass below the band.
export function paperSeal(crown: number, lip: number, neck: number, top: number) {
  const side = [
    [neck + .00035, .038], [neck + .00035, .030], [lip + .00035, .027],
    [crown + .00035, .024], [crown + .00035, .0035], [crown * .985 + .00035, .0012],
    [crown * .92 + .00035, -.0003], [crown * .8, -.0003],
  ]
  const positions: number[] = [], indices: number[] = [], uv: number[] = []
  const across = 6
  for (let row = 0; row < side.length * 2; row++) {
    const front = row < side.length
    const [radius, depth] = side[front ? row : side.length * 2 - 1 - row]
    for (let col = 0; col <= across; col++) {
      const u = col / across, x = (u - .5) * .009
      const z = Math.sqrt(radius * radius - x * x)
      const i = positions.length / 3
      positions.push(x, top - depth, front ? z : -z)
      uv.push(u, row / (side.length * 2 - 1))
      if (row && col) {
        const prev = i - across - 1
        indices.push(prev - 1, prev, i, prev - 1, i, i - 1)
      }
    }
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  return geometry
}
