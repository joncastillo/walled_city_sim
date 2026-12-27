// Glazed tiles as real shapes: each has a rounded-off edge, sits a hair out of true and stands proud of the grout,
// so joints hold shadow and each tile catches the lamp on its own. Metres; a face lies in XY looking +Z.
import * as T from 'three'
import { random } from '../../../../engine/objects'

const PITCH = .15, JOINT = .0032, BEVEL = .0035
export const TILE_DEPTH = .005

/**
 * Tiles covering `width` by `height`, centred, their backs at z = 0. Whole tiles start at the top left and the last
 * row and column are cut. UVs pick one of the four glazes of a two by two tile picture. `lost` names tiles that
 * have come off, as 'column,row'.
 */
export function tileFace(width: number, height: number, seed: number, lost: string[] = []) {
  const r = random(seed), position: number[] = [], uv: number[] = []
  for (let col = 0; col * PITCH < width - .012; col++) for (let row = 0; row * PITCH < height - .012; row++) {
    if (lost.includes(col + ',' + row)) continue
    const x0 = -width / 2 + col * PITCH, y1 = height / 2 - row * PITCH
    const x1 = Math.min(x0 + PITCH, width / 2), y0 = Math.max(y1 - PITCH, -height / 2)
    const left = x0 + JOINT / 2, right = x1 - JOINT / 2, low = y0 + JOINT / 2, high = y1 - JOINT / 2
    const tiltX = (r() - .5) * .0012, tiltY = (r() - .5) * .0012, glaze = [Math.floor(r() * 2), Math.floor(r() * 2)]
    // Corners anticlockwise: the outer edge on the bed, then the glazed face inset from it.
    const ring = (inset: number, z: (sx: number, sy: number) => number) =>
      [[left, low, -1, -1], [right, low, 1, -1], [right, high, 1, 1], [left, high, -1, 1]]
        .map(([x, y, sx, sy]) => [x - sx * inset, y - sy * inset, z(sx, sy)])
    const edge = ring(0, () => .0012), face = ring(BEVEL, (sx, sy) => TILE_DEPTH + sx * tiltX + sy * tiltY), bed = ring(0, () => 0)
    const quad = (a: number[], b: number[], c: number[], d: number[]) => {
      for (const p of [a, b, c, a, c, d]) {
        position.push(...p)
        uv.push((glaze[0] * 256 + 6 + (p[0] - x0) / PITCH * 244) / 512, (glaze[1] * 256 + 6 + (p[1] - y1 + PITCH) / PITCH * 244) / 512)
      }
    }
    quad(face[0], face[1], face[2], face[3])
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4
      quad(edge[i], edge[j], face[j], face[i])
      quad(bed[i], bed[j], edge[j], edge[i])
    }
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geometry.computeVertexNormals()
  return geometry
}
