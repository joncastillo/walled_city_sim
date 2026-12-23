import * as T from 'three'
import { artMap } from '../../../../materials/painted'
import { box, rod, wire } from '../../../../engine/objects'
import { enamel } from '../../../../components/signs/enamel'

// A boxed hanging board: its own lettering on both faces, a timber frame, rain cap, hangers and a lamp over the street side.
export function kamKeeBoard(g: T.Group, front: T.Mesh, x: number, y: number, z: number) {
  const w = 1.9, h = .46
  const back = enamel('\u{91d1}\u{8a18}\u{71d2}\u{5473}', w, h, '#e8d9b0', '#9c1f17', 0, 'KAM KEE ROAST PORK')
  // One painted face of red lacquer and raised gold, on both sides.
  const lacquer = new T.MeshStandardMaterial({ map: artMap('kamkeeboard'), roughness: .42, envMapIntensity: .4 })
  ;(front as T.Mesh).material = (back as T.Mesh).material = lacquer
  front.position.set(x, y, z - .031)
  back.position.set(x, y, z + .031)
  g.add(back)
  box(g, [x, y, z], [w, h, .056], '#5a3a24')
  for (const s of [-1, 1]) {
    box(g, [x, y + s * (h / 2 + .018), z], [w + .08, .038, .09], '#7a1f16')
    box(g, [x + s * (w / 2 + .02), y, z], [.042, h, .09], '#7a1f16')
    for (const t of [-1, 1]) rod(g, [x + s * (w / 2 + .02), y + t * (h / 2 + .012), z - .046], [x + s * (w / 2 + .02), y + t * (h / 2 + .012), z - .052], .011, '#c9a44a', 10)
  }
  box(g, [x, y + h / 2 + .052, z], [w + .16, .018, .15], '#565c58')
  for (const s of [-1, 1]) {
    wire(g, [[x + s * .8, y + h / 2 + .055, z], [x + s * .8, y + h / 2 + .24, z]], .008, '#3f3b36')
    wire(g, [[x + s * .8, y + h / 2 + .22, z], [x + s * .62, y + h / 2 + .06, z]], .006, '#3f3b36')
  }
}
