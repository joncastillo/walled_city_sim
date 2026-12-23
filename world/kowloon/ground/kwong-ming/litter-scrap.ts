import * as T from 'three'
import { paint, random, rod, type XYZ } from '../../../../engine/objects'

// One scrap on the paving: a creased wrapper, a torn printed slip or a cigarette end. Picked by its index.
const sheets = new Map<string, T.Material>()
export function litterScrap(g: T.Object3D, index: number, at: XYZ, [w, d]: [number, number], color: string | T.Material) {
  const r = random(index * 131 + 5), made = new T.Group()
  made.position.set(...at)
  g.add(made)
  if (index % 5 === 3) {
    // Filter and paper, one end burnt.
    rod(made, [-.03, .002, 0], [-.008, .002, 0], .0045, '#a5783e', 8)
    rod(made, [-.008, .002, 0], [.028, .002, 0], .0043, '#cfc9b8', 8)
    rod(made, [.028, .002, 0], [.033, .002, 0], .004, '#3c362e', 8)
    return made
  }
  const shape = new T.PlaneGeometry(w, d, 6, 5).rotateX(-Math.PI / 2), p = shape.attributes.position
  const crush = index % 3 ? .006 : .016, ph = r() * 9
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), edge = Math.abs(x) > w * .49 || Math.abs(z) > d * .49
    p.setXYZ(i, x * (edge ? .76 + r() * .3 : 1), Math.abs(Math.sin(x * 90 + z * 60 + ph)) * crush + (r() - .3) * .004,
      z * (edge ? .76 + r() * .3 : 1))
  }
  shape.computeVertexNormals()
  const tone = typeof color === 'string' ? color : ['#b9ad8d', '#9b3b2a', '#c9c3b0', '#46624e'][index % 4]
  let material = sheets.get(tone)
  if (!material) {
    const sheet = (paint(tone) as T.MeshLambertMaterial).clone()
    sheet.side = T.DoubleSide
    sheets.set(tone, material = sheet)
  }
  made.add(new T.Mesh(shape, material))
  return made
}
