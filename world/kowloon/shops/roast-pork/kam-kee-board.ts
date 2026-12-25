import * as T from 'three'
import { artMap } from '../../../../materials/painted'
import { box, glow, rod } from '../../../../engine/objects'
import { enamel } from '../../../../components/signs/enamel'
import { boardGrime, goosenecks, ironwork } from './kam-kee-fittings'
import { giltDepth, giltRelief } from './kam-kee-gilt'

// A boxed hanging board: its own lettering on both faces, a timber frame with a gilt fillet, a tin rain hood,
// iron straps over the two cantilever bars and two lamps over the street side.
export function kamKeeBoard(g: T.Group, front: T.Mesh, x: number, y: number, z: number) {
  const w = 1.9, h = .46
  const back = enamel('\u{91d1}\u{8a18}\u{71d2}\u{5473}', w, h, '#e8d9b0', '#9c1f17', 0, 'KAM KEE ROAST PORK')
  // One painted face of red lacquer and raised gold, on both sides. The street side also takes the lamps' light.
  const face = artMap('kamkeeboard')
  const lacquer = new T.MeshStandardMaterial({ map: face, roughness: .42, envMapIntensity: .4 })
  const lit = lacquer.clone()
  lit.emissive.set('#1c1409')
  lit.emissiveMap = face
  front.material = lit
  ;(back as T.Mesh).material = lacquer
  front.position.set(x, y, z - .031)
  back.position.set(x, y, z + .031)
  g.add(back)
  // Both faces carry the same relief.
  const gilding = giltRelief(face)
  g.add(gilding(front), gilding(back as T.Mesh))
  box(g, [x, y, z], [w, h, .056], '#5a3a24')
  for (const s of [-1, 1]) {
    box(g, [x, y + s * (h / 2 + .018), z], [w + .08, .038, .09], '#7a1f16')
    box(g, [x + s * (w / 2 + .02), y, z], [.042, h, .09], '#7a1f16')
    // The gilt fillet, on both faces, dulled to brass where the leaf has gone.
    for (const t of [-1, 1]) {
      rod(g, [x - w / 2, y + s * (h / 2 - .004), z + t * .037], [x + w / 2, y + s * (h / 2 - .004), z + t * .037], .006, '#a8863a', 8)
      rod(g, [x + s * (w / 2 - .004), y - h / 2, z + t * .037], [x + s * (w / 2 - .004), y + h / 2, z + t * .037], .006, '#a8863a', 8)
      rod(g, [x + s * (w / 2 + .02), y + t * (h / 2 + .012), z - .046], [x + s * (w / 2 + .02), y + t * (h / 2 + .012), z - .052], .011, '#c9a44a', 10)
    }
  }
  // The dirt lies just over the gilding, so it covers letters and lacquer alike.
  boardGrime(g, x, y, z, .031 + giltDepth + .0008, w, h)
  ironwork(g, x, y, z, w, h)
  goosenecks(g, x, y + h / 2, z, glow('#ffd9a0', 1.5))
}
