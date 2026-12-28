import * as T from 'three'
import { rod } from '../../../../../../../../engine/objects'
import { bend, metal } from '../../../../../../../components/household/fittings'
import { plumGlaze } from './plum-glaze'

// Inferred 1C tableware. The two surfaces meet at the widest part of the
// rolled lip. Separate UVs keep the transfer off the underside and foot.
type Profile = [number, number][]
const bowlBack: Profile = [
  [0, .006], [.021, .006], [.024, .005], [.025, .001], [.026, 0], [.029, 0], [.03, .001],
  [.031, .005], [.033, .007], [.04, .010], [.047, .015], [.053, .021], [.058, .028],
  [.0612, .036], [.0646, .045], [.066, .049], [.066, .050],
]
const bowlFace: Profile = [
  [.066, .050], [.0655, .0514], [.0643, .052], [.063, .0516], [.0624, .0505],
  [.061, .045], [.058, .037], [.054, .029], [.049, .0225], [.043, .0175],
  [.037, .014], [.032, .0125], [.029, .012], [0, .012],
]
const plateBack: Profile = [
  [0, .0035], [.042, .0035], [.045, .003], [.046, .0006], [.047, 0], [.05, 0], [.051, .0006],
  [.052, .003], [.054, .004], [.061, .005], [.068, .007], [.079, .012], [.086, .014],
  [.0915, .015], [.0926, .0156], [.093, .0168],
]
const plateFace: Profile = [
  [.093, .0168], [.0926, .018], [.0915, .0186], [.089, .0185], [.084, .0177],
  [.078, .016], [.067, .011], [.06, .009], [.052, .008], [.044, .0075], [0, .0075],
]

function porcelain(bowl: boolean, style: number) {
  const dish = new T.Group()
  dish.name = bowl ? 'Glazed rice bowl' : 'Plum blossom plate'
  for (const inside of [false, true]) {
    const profile = bowl ? (inside ? bowlFace : bowlBack) : (inside ? plateFace : plateBack)
    const points = profile.map(([r, h]) => new T.Vector2(r, h))
    const sides = bowl ? 40 : 48
    const geo = new T.LatheGeometry(points, sides)
    const { normal, uv } = geo.attributes
    const lip = inside ? 0 : points.length - 1
    const distance = [0]
    for (let i = 1; i < points.length; i++)
      distance.push(distance[i - 1] + points[i].distanceTo(points[i - 1]))
    const length = distance[distance.length - 1]
    for (let i = 0; i <= sides; i++) {
      const angle = 2 * Math.PI * i / sides
      const start = i * points.length
      normal.setXYZ(start + lip, Math.sin(angle), 0, Math.cos(angle))
      for (let j = 0; j < points.length; j++) {
        const t = distance[j] / length
        if (inside) {
          const r = .49 * (1 - t)
          uv.setXY(start + j, .5 + r * Math.sin(angle), .5 - r * Math.cos(angle))
        } else uv.setXY(start + j, i / sides, .01 + .98 * t)
      }
    }
    dish.add(new T.Mesh(geo, plumGlaze(style, bowl, inside)))
  }
  return dish
}

export function plumBowls(g: T.Group, x: number, y: number, z: number, count: number, style: number) {
  const bowl = porcelain(true, style)
  for (let i = 0; i < count; i++) {
    const piece = bowl.clone()
    piece.position.set(x, y + .0002 + i * .0122, z)
    piece.rotation.y = i * 11 * Math.PI / 20
    g.add(piece)
  }
}

export function plumRack(g: T.Group, x: number, y: number, z: number) {
  const chrome = metal('#797668'), rail = y + .0201
  // Align both contacts with vertices on the 48-sided lip.
  const angle = Math.PI / 8
  const half = .099 * Math.sin(angle), centre = rail + .099 * Math.cos(angle)
  for (const dx of [-half, half])
    rod(g, [x + dx, rail, z - .13], [x + dx, rail, z + .13], .006, chrome, 16)
  const plate = porcelain(false, 2)
  for (let i = 0; i <= 8; i++) {
    const at = z - .111 + i * .027
    const top = rail + (i < 7 ? .111 : .047)
    const left = x - half, right = x + half, base = rail + .0061
    bend(g, 'Drying rack wire', [
      [left, base, at], [left, top - .012, at], [left + .004, top - .004, at], [left + .012, top, at],
      [right - .012, top, at], [right - .004, top - .004, at], [right, top - .012, at], [right, base, at],
    ], .003, chrome)
    if (i >= 7 || i === 3) continue
    const dish = plate.clone()
    dish.position.set(x, centre, at + .0034)
    dish.rotation.set(Math.PI / 2, [0, 2, -1, 0, -2, 1, 0][i] * Math.PI / 24, 0)
    g.add(dish)
  }
}
