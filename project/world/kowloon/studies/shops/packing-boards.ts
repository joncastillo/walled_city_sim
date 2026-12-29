// The inferred timber lining on the left of the P36 bay. Local x measures out from the plaster in metres.
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { T, box, place, random, rod } from './kit'
import { reclaimed } from '../../../../materials/reclaimed'
import { aged } from '../../../../materials/oxidation'

const rails = [.42, 1.36]
const repairs = [
  { z: -1.15, y: .34, waves: 13, height: .5, lean: .03, rail: rails[0] },
  { z: -3.45, y: 1.15, waves: 11, height: .62, lean: -.04, rail: rails[1] },
]
const pitch = .04

// A continuous sheet with a bent cut edge. The troughs sit just proud of the batten at x = .044.
function patch(g: T.Group, repair: typeof repairs[number], tin: T.Material) {
  const { z, y, waves, height, lean, rail } = repair
  const width = waves * pitch
  const shape = new T.PlaneGeometry(width, height, waves * 10, 8)
  const { position, uv } = shape.attributes
  for (let i = 0; i < position.count; i++) {
    const across = position.getX(i), up = position.getY(i)
    const phase = (across + width / 2) * Math.PI * 2 / pitch
    const edge = (2 * up / height) ** 8
    const curl = edge * (.003 + .003 * Math.sin(across * 43 + z))
    const depth = .045 + .0055 * (1 - Math.cos(phase)) + curl
    position.setXYZ(i, across, up + edge * .002 * Math.sin(phase * .7), depth)
    uv.setXY(i, (across - z) / .9, (up + y) / .9)
  }
  shape.computeVertexNormals()
  const sheet = place(g, new T.Mesh(shape, tin), 0, y, z, Math.PI / 2)
  sheet.rotateZ(lean)
  // Broad heads on the crowns, clear of the folds and in line with the timber behind.
  for (const end of [-1, 1]) {
    const across = end * (width / 2 - 1.5 * pitch)
    const up = (rail - y - across * Math.sin(lean)) / Math.cos(lean)
    rod(sheet, [across, up, .0572], [across, up, .059], .007, aged('#50321e'), 10)
  }
}

// Round the worn edges, with a shallow uneven cut across the top. Leave the feet level.
function board(g: T.Group, z: number, width: number, height: number, skew: number, wood: T.MeshStandardMaterial) {
  const shape = new RoundedBoxGeometry(.022, height, width, 1, .0025)
  const { position, normal, uv } = shape.attributes
  const tile = wood.userData.grain
  // Keep the rounded box's smooth normals and UVs across each bevel.
  for (const face of shape.groups) {
    const end = face.materialIndex === 2 || face.materialIndex === 3
    const breadth = face.materialIndex! < 2 ? width : .022
    for (let i = face.start; i < face.start + face.count; i++) {
      if (position.getY(i) > 0) {
        position.setY(i, position.getY(i) + skew * position.getZ(i) / width)
        const n = new T.Vector3().fromBufferAttribute(normal, i)
        n.z -= n.y * skew / width
        n.normalize()
        normal.setXYZ(i, n.x, n.y, n.z)
      }
      const along = uv.getY(i) * (end ? width : height)
      uv.setXY(i, (along + z) / tile, (uv.getX(i) * breadth + z) / tile)
    }
  }
  place(g, new T.Mesh(shape, wood), .0185, .001 + height / 2, z)
}

export function packingBoards(parent: T.Object3D, left: number) {
  const g = place(parent, new T.Group(), left, 0, 0)
  const r = random(91), woods = [reclaimed(1), reclaimed(5), reclaimed(3)]
  const nail = aged('#5a3a22')
  for (let start = -.2; start > -3.899;) {
    const span = .13 + r() * .11
    const width = start - span < -3.82 ? start + 3.9 : span
    const z = start - width / 2
    // Leave the cable drop and the end of the drying rack clear.
    const limit = Math.abs(z + 2.4) < width / 2 + .06 ? 1.84 : Math.abs(z + 2.1) < width / 2 + .02 ? 1.95 : 2.08
    const height = Math.min(limit, 1.55 + r() * .55)
    board(g, z, width - .005, height, (r() - .5) * .018, woods[Math.floor(r() * woods.length)])
    for (const rail of rails) {
      if (repairs.some(p => p.rail === rail && Math.abs(p.z - z) < p.waves * pitch / 2 + .02)) continue
      const y = rail + (r() - .5) * .02
      rod(g, [.0445, y, z], [.048, y, z], .005, nail, 9)
    }
    start -= width
  }
  for (const y of rails) box(g, [.037, y, -2.05], [.014, .065, 3.7], woods[1])
  const tin = aged('#6a5440').clone()
  tin.side = T.DoubleSide
  for (const repair of repairs) patch(g, repair, tin)
}
