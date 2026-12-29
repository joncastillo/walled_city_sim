// The hanging bunch beside the study-1 sachets. The folds and thread arrangement are inferred.
// Profiles run from the bottom seal to the gathered top, in millimetres above the seal.
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { T, crinkled, random, rod } from './kit'

const sleeve = [
  [0, 0], [20, 1], [22, 4], [23, 12], [24, 32], [22, 53], [18, 62],
  [9, 69], [3, 73], [3, 75], [8, 79], [0, 80],
]
const packet = [[0, 5], [16, 6], [20, 12], [21, 32], [19, 52], [14, 60], [0, 63]]

// Both skins follow the same creases. The print stops below the clear, pinched shoulders.
function skin(profile: number[][], phase: number, printed: boolean) {
  const shape = new T.LatheGeometry(profile.map(([radius, y]) => new T.Vector2(radius, y)), 24, Math.PI)
  const { position, uv } = shape.attributes
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i), y = position.getY(i), z = position.getZ(i)
    const a = Math.atan2(x, z)
    const crease = Math.sin(7 * a + phase + y * .048) + .5 * Math.cos(11 * a - phase)
    const fold = 1 + crease * (y > 62 ? .085 : .027)
    const depth = Math.min(.43, .08 + y * .034)
    position.setXYZ(i, x * fold * .001, y * .001, z * depth * fold * .001)
    if (printed) uv.setXY(i, .5 + x / 42, (y - 5) / 58)
  }
  shape.computeVertexNormals()
  return shape
}

// Distances in metres in the shelf frame. Each strand carries two or three packets end to end.
export function hangingPackets(
  g: T.Group, hang: number, parts: T.BufferGeometry[],
  label: (shape: T.BufferGeometry, cell: number) => T.BufferGeometry,
) {
  const films: T.BufferGeometry[] = []
  const r = random(67754730), cells = [12, 29, 27, 26, 19, 12, 36, 27]
  const thread = new T.MeshStandardMaterial({ color: '#776348', roughness: .92 })
  const centre = .625, knot = 1.699
  // The sloping rail passes 1.8656 here. Stop at its underside.
  rod(g, [centre, 1.859, hang], [centre, knot + .0092, hang], .0013, thread, 7)
  rod(g, [centre, knot + .009, hang], [centre, knot, hang], .007, thread, 12)
  for (let row = -1; row <= 1; row++) for (let col = -1; col <= 1; col++) {
    const x = centre + col * .057 + row * .005, z = hang + row * .035 + col * .004
    let top = 1.632 - r() * .028 - (1 - Math.abs(col)) * .028
    const count = row === 1 && col === -1 ? 2 : 3
    rod(g, [centre + col * .0035, knot - .0007, hang + row * .0035], [x, top + .0007, z], .00075, thread, 5)
    for (let i = 0; i < count; i++) {
      const height = .083 + r() * .012, bottom = top - height
      const yaw = (r() - .5) * .42, phase = r() * Math.PI * 2
      const fit = (shape: T.BufferGeometry) => shape.scale(1, height / .08, 1).rotateY(yaw).translate(x, bottom, z)
      parts.push(fit(label(skin(packet, phase, true), cells[Math.floor(r() * cells.length)])))
      films.push(fit(skin(sleeve, phase, false)))
      if (i + 1 < count) {
        top = bottom - .008 - r() * .006
        rod(g, [x, bottom - .0002, z], [x, top + .0002, z], .00075, thread, 5)
      }
    }
  }
  const folds = crinkled()
  const film = new T.MeshStandardMaterial({
    map: folds, bumpMap: folds, bumpScale: .35, roughness: .16,
    transparent: true, opacity: .18, depthWrite: false, side: T.DoubleSide,
  })
  g.add(new T.Mesh(mergeGeometries(films), film))
}
