import * as T from 'three'
import { artMap } from '../../../../materials/painted'
import { box, glow } from '../../../../../engine/objects'
import { enamel } from '../../../../components/signs/enamel'
import { boardGrime, goosenecks, ironwork } from './kam-kee-fittings'
import { giltDepth, giltRelief } from './kam-kee-gilt'
import { boardFrame } from './kam-kee-frame'
import { lacquerRelief } from './kam-kee-finish'

// A baked box keeps its patch of the light map unseen while a modelled part stands in its place.
const unseen = new T.MeshStandardMaterial({ visible: false })

// A boxed hanging board: its own lettering on both faces, a moulded timber frame with a gilt bead, a tin rain hood,
// iron straps over the two cantilever bars and two lamps over the street side.
export function kamKeeBoard(g: T.Group, front: T.Mesh, x: number, y: number, z: number) {
  const w = 1.9, h = .46
  const back = enamel('\u{91d1}\u{8a18}\u{71d2}\u{5473}', w, h, '#e8d9b0', '#9c1f17', 0, 'KAM KEE ROAST PORK')
  // One painted face of red lacquer and raised gold, on both sides. The street side also takes the lamps' light.
  const face = artMap('kamkeeboard')
  const lacquer = new T.MeshStandardMaterial({ map: face, roughness: .42, envMapIntensity: .4 })
  lacquer.bumpMap = lacquerRelief()
  lacquer.bumpScale = .7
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
  // The lane's baked light counts these boxes, so they stay, unseen, under the modelled frame.
  for (const s of [-1, 1]) {
    box(g, [x, y + s * (h / 2 + .018), z], [w + .08, .038, .09], unseen)
    box(g, [x + s * (w / 2 + .02), y, z], [.042, h, .09], unseen)
  }
  boardFrame(g, x, y, z, w, h)
  // A domed brass screw at each mitre, on both faces.
  const brass = new T.MeshStandardMaterial({ color: '#9c7c38', roughness: .38, metalness: .75 })
  const head = new T.SphereGeometry(.009, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2)
  for (const s of [-1, 1]) for (const t of [-1, 1]) for (const face of [-1, 1]) {
    const screw = new T.Mesh(head, brass)
    screw.position.set(x + s * (w / 2 + .023), y + t * (h / 2 + .023), z + face * .0485)
    screw.rotation.x = face * Math.PI / 2
    screw.scale.y = .55
    const slot = new T.Mesh(new T.BoxGeometry(.012, .0018, .0016), new T.MeshStandardMaterial({ color: '#2a1d0e', roughness: .7 }))
    slot.position.set(screw.position.x, screw.position.y, z + face * .0535)
    slot.rotation.z = s * .6 + t * .35
    g.add(screw, slot)
  }
  // The dirt lies just over the gilding, so it covers letters and lacquer alike.
  boardGrime(g, x, y, z, .031 + giltDepth + .0008, w, h)
  ironwork(g, x, y, z, w, h, unseen)
  goosenecks(g, x, y + h / 2, z, glow('#ffd9a0', 1.5))
}
