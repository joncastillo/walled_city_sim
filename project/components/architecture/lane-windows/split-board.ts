import * as T from 'three'

// P13 alley study. Keep each torn fibre part of the board, even when seen edge-on.
// Dimensions in metres. The short patch needs sound wood between the two breaks.
export function splitBoard(o: T.Object3D, at: [number, number, number], wide: number, long: number,
  thick: number, material: T.MeshStandardMaterial, r: () => number, topSamples = 6) {
  const shape = new T.Shape()
  const foot = Math.min(.05, long * .22), head = Math.min(.09, long * .32)
  function end(sign: number, depth: number, samples: number) {
    const pitch = wide / (samples - 1)
    for (let i = 0; i < samples; i++) {
      const offset = r(), bite = r()
      const drift = i > 0 && i < samples - 1 ? (offset - .5) * .5 : 0
      const x = sign * (wide / 2 - pitch * (i + drift))
      const y = sign * (long / 2 - depth * bite * bite)
      if (!i && sign < 0) shape.moveTo(x, y)
      else shape.lineTo(x, y)
      // A narrow cleft along the grain, with one shoulder torn lower than the other.
      if (i < samples - 1 && offset > .38) {
        const split = depth * (1 - bite * bite)
        shape.lineTo(x - sign * pitch * .12, y - sign * split * offset)
        shape.lineTo(x - sign * pitch * .23, y - sign * split * .17)
      }
    }
  }
  end(-1, foot, 6)
  end(1, head, topSamples)
  const g = new T.ExtrudeGeometry(shape, { depth: thick, bevelEnabled: false })
  g.translate(0, 0, -thick / 2)
  const { position: p, uv, normal } = g.attributes
  const colors = []
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i)
    const tip = Math.max(0, 1 - (long / 2 - Math.abs(y)) / (y > 0 ? head : foot))
    // Thin the snapped tips inside the original envelope. Expose lighter wood along the split.
    p.setZ(i, z * (1 - .68 * tip * tip))
    const side = Math.abs(normal.getZ(i)) < .5
    const fresh = tip * (side ? .95 : .35)
    colors.push(1 + fresh, 1 + fresh * .84, 1 + fresh * .58)
    // The timber map has a dirty foot. Run it once from bottom to top, wrapping only across the grain.
    const u = (x + (side ? z : 0)) / wide + .5
    uv.setXY(i, u, .5 + (y + (side ? z : 0)) / (long + thick))
  }
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  g.computeVertexNormals()
  material.vertexColors = true
  const board = new T.Mesh(g, material)
  board.position.set(...at)
  o.add(board)
  return board
}
