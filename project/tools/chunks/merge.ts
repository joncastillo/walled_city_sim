import * as T from 'three'
import type { Subjects } from './subjects.ts'

// Joins many pieces that share a look into one list of points, in world metres. A piece is a mesh, one of the copies
// of a repeated mesh, or the part of a mesh that one of its materials covers.
export type Piece = {
  geometry: T.BufferGeometry, matrix: T.Matrix4, start: number, count: number,
  tint?: T.Color, vertexColors?: boolean, subjects?: Subjects,
}
export type Shape = {
  position: Float32Array, normal: Float32Array, uv?: Float32Array, lightUv?: Float32Array, color?: Float32Array, index: Uint32Array,
  min: number[], max: number[],
}
// 'matrix' is the nine numbers of a Three Matrix3. 'flip' turns the picture the right way up for glTF.
export type Placing = { matrix: number[], flip: boolean }
// Where a light map lies: the name of its own coordinates, and whether they start at the other edge in glTF.
export type LightPlacing = { from: string, flip: boolean }

// The corners a piece draws, in drawing order.
export function cornersOf({ geometry, start, count }: Piece) {
  const index = geometry.index
  return (k: number) => index ? index.getX(start + k) : start + k
}

export function merge(pieces: Piece[], want: { uv?: Placing, color?: boolean, light?: LightPlacing, panel?: { width: number, phase: number } }): Shape {
  let most = 0, corners = 0
  for (const piece of pieces) {
    most += Math.min(piece.geometry.attributes.position.count, piece.count)
    corners += piece.count
  }
  const position = new Float32Array(most * 3), normal = new Float32Array(most * 3), index = new Uint32Array(corners)
  const uv = want.uv && new Float32Array(most * 2), color = want.color ? new Float32Array(most * 4) : undefined
  const lightUv = want.light && new Float32Array(most * 2)
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity]
  const p = new T.Vector3(), direction = new T.Vector3(), turn = new T.Matrix3(), m = want.uv?.matrix
  let points = 0, written = 0
  for (const piece of pieces) {
    const { position: from, normal: fromNormal, uv: fromUv, color: fromColor } = piece.geometry.attributes
    const fromLight = want.light && piece.geometry.attributes[want.light.from]
    const corner = cornersOf(piece), seen = new Int32Array(from.count).fill(-1)
    turn.getNormalMatrix(piece.matrix)
    // A mirrored piece shows its back, so its triangles are listed the other way round.
    const mirrored = piece.matrix.determinant() < 0
    for (let k = 0; k < piece.count; k++) {
      const v = corner(k)
      if (seen[v] < 0) {
        const n = seen[v] = points++
        p.fromBufferAttribute(from, v).applyMatrix4(piece.matrix)
        p.toArray(position, n * 3)
        for (let i = 0; i < 3; i++) {
          min[i] = Math.min(min[i], position[n * 3 + i])
          max[i] = Math.max(max[i], position[n * 3 + i])
        }
        if (fromNormal) p.fromBufferAttribute(fromNormal, v).applyMatrix3(turn).normalize()
        else p.set(0, 1, 0)
        p.toArray(normal, n * 3)
        if (uv && want.panel && fromNormal) {
          direction.fromBufferAttribute(fromNormal, v)
          const { x: nx, y: ny, z: nz } = direction
          p.fromBufferAttribute(from, v)
          const horizontal = Math.abs(ny) > .8, alongX = Math.abs(nx) > Math.abs(nz)
          const across = horizontal ? p.x : alongX ? -p.z * Math.sign(nx) : p.x * Math.sign(nz)
          const up = horizontal ? -p.z * Math.sign(ny) : p.y
          uv[n * 2] = across / want.panel.width + want.panel.phase
          uv[n * 2 + 1] = want.uv!.flip ? 1 - up / want.panel.width : up / want.panel.width
        } else if (uv && m && fromUv) {
          const x = fromUv.getX(v), y = fromUv.getY(v), across = m[0] * x + m[3] * y + m[6], up = m[1] * x + m[4] * y + m[7]
          uv[n * 2] = across
          uv[n * 2 + 1] = want.uv!.flip ? 1 - up : up
        }
        if (lightUv && fromLight) {
          lightUv[n * 2] = fromLight.getX(v)
          lightUv[n * 2 + 1] = want.light!.flip ? 1 - fromLight.getY(v) : fromLight.getY(v)
        }
        if (color) {
          const at = n * 4
          color.fill(1, at, at + 4)
          if (fromColor && piece.vertexColors !== false) {
            for (let i = 0; i < Math.min(4, fromColor.itemSize); i++) color[at + i] = fromColor.getComponent(v, i)
          }
          if (piece.tint) {
            color[at] *= piece.tint.r
            color[at + 1] *= piece.tint.g
            color[at + 2] *= piece.tint.b
          }
        }
      }
      const inTriangle = k % 3
      index[written + (mirrored && inTriangle ? k - inTriangle + 3 - inTriangle : k)] = seen[v]
    }
    written += piece.count
  }
  return { position: position.slice(0, points * 3), normal: normal.slice(0, points * 3), uv: uv?.slice(0, points * 2),
    lightUv: lightUv?.slice(0, points * 2),
    color: color?.slice(0, points * 4), index, min, max }
}
