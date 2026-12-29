// Geometry of a rice passage slip, in metres. The wall is at z=0.
import * as T from 'three'
import { wire } from '../../../../engine/objects'

export const width = .125, height = .28, rodZ = .008, nail = height / 2 + .06
export const shaft = .0055
const half = height / 2

// Run the same sheet round both shafts. The first and last rows lie behind the wood.
export function slipPaper(n: 0 | 1 | 2) {
  const rows = 48, turn = 12, columns = 20, radius = shaft + .00025
  const paper = new T.PlaneGeometry(width, height, columns, rows + 2 * turn)
  const { position, uv } = paper.attributes
  const tones = new T.BufferAttribute(new Float32Array(position.count * 3), 3)
  const side = n === 1 ? -1 : 1, tear = [-.052, .031, -.008][n]
  for (let i = 0; i < position.count; i++) {
    const row = Math.floor(i / (columns + 1)) - turn
    const t = T.MathUtils.clamp(row / rows, 0, 1)
    const angle = (t * rows - row) * Math.PI / turn
    const u = uv.getX(i) - .5, edge = (2 * u) ** 8
    const free = Math.sin(Math.PI * t)
    const y = half - height * t + radius * Math.sin(angle)
    // A short nick with one lip lifting. Keep the print in place where stock is missing.
    const cut = side * u > .49 ? Math.max(0, 1 - Math.abs(y - tear) / .009) : 0
    const x = width * u + free * edge * .0007 * Math.sin(row * 2.3 + n + u) - side * .0048 * cut
    const ripple = .00065 * Math.sin(21 * u + 9 * t + n) * Math.sin(17 * t - 5 * u)
    const curl = edge * (.002 + .0014 * Math.sin(14 * t + u * 4 + n))
    const bow = (.004 - n * .001) * free ** 2
    const z = rodZ + radius * Math.cos(angle) - bow + free * (ripple + curl) + .002 * cut
    position.setXYZ(i, x, y, z)
    // Reserve the blank margins of the atlas for the turns and stay inside this slip's panel.
    const v = .965 - .93 * t + .032 * angle / Math.PI
    uv.setXY(i, (n + .5 + .98 * x / width) / 3, v)
    const damp = edge * (.06 + .12 * t) + .19 * t ** 12 * (1 + .35 * Math.sin(24 * u + n))
    tones.setXYZ(i, 1 - damp, 1 - damp * 1.25, 1 - damp * 1.5)
  }
  paper.setAttribute('color', tones)
  paper.computeVertexNormals()
  return paper
}

// A continuous length of twine. Each end winds twice along the bare shaft before the collar.
export function suspension(hung: T.Group, n: number, hemp: T.Material) {
  type Point = [number, number, number]
  const radius = shaft + .001, reach = .064, crown = .0031
  const tangent = Math.atan2(nail - half - radius, reach) + Math.asin(crown / Math.hypot(nail - half - radius, reach))
  function winding(s: number) {
    const points: Point[] = [[s * (reach - .002), half + radius + .0017, rodZ]]
    for (let i = 0; i <= 40; i++) {
      const a = i * Math.PI / 9
      points.push([s * (reach + .00175 * i / 18), half + radius * Math.cos(a), rodZ + radius * Math.sin(a)])
    }
    const length = s === (n === 1 ? -1 : 1) ? .022 + .004 * n : .009
    points.push([s * .068, half - .003, rodZ + .008], [s * .067, half - length, rodZ + .006])
    return points
  }
  const path = winding(-1).reverse()
  for (let i = -4; i <= 4; i++) {
    const a = tangent * i / 4
    path.push([crown * Math.sin(a), nail + crown * Math.cos(a), rodZ])
  }
  wire(hung, path.concat(winding(1)), .00072, hemp)
}

// One turned profile keeps the shank and the bevelled rim of the head on a single surface.
export function slipNail(iron: T.Material) {
  const profile = [[0, .0005], [.0022, .0005], [.0022, .011], [.0041, .0114],
    [.0044, .0125], [.0039, .013], [0, .0133]]
  const shape = new T.LatheGeometry(profile.map(([r, z]) => new T.Vector2(r, z)), 10)
  shape.rotateX(Math.PI / 2)
  const pin = new T.Mesh(shape, iron)
  pin.position.y = nail
  return pin
}
