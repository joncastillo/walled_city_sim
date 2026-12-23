import * as T from 'three'
import { box, rod, wire, random } from '../../../../../engine/objects'
import { tag } from '../../../../../engine/tag'
import { wallFinish } from '../../../../../materials/wall-finish'
import { pastedPaper } from '../../../../../components/signs/pasted-paper'

// One straight stretch of the turning passage, in the wall's own frame: x along it, the wall face at z = 0
// and the passage toward +z * out. A cement skirting, pipe saddles, a feed box and old bills. Inferred.
export function turnWear(face: T.Group, length: number, out: number, seed: number) {
  const r = random(seed)
  const cement = wallFinish('cement', 95, '#a59e90', 1.35)
  const half = length / 2 - .04
  // The skirting was trowelled on by hand and has broken away along its top.
  const top: T.Vector2[] = []
  for (let x = -half; x < half; x += .045 + r() * .05) top.push(new T.Vector2(x, .28 + .035 * Math.sin(x * 3 + seed) + (r() > .93 ? -.06 : 0) + .014 * r()))
  const shape = new T.Shape([new T.Vector2(-half, 0), ...top, new T.Vector2(half, .3), new T.Vector2(half, 0)])
  const skirting = new T.Mesh(new T.ExtrudeGeometry(shape, { depth: .016, bevelEnabled: true, bevelThickness: .005, bevelSize: .006,
    bevelOffset: -.006, bevelSegments: 2 }), cement)
  skirting.position.z = out > 0 ? 0 : -.016
  face.add(tag(skirting, 'lane-arrival-wall'))
  const iron = new T.MeshStandardMaterial({ color: '#3f2c22', roughness: .6, metalness: .5 })
  for (let x = -half + .25; x < half; x += .72) for (const y of [2.4, 2.52]) {
    tag(box(face, [x, y, out * .048], [.03, .09, .078], iron), 'lane-passage-pipes')
    tag(rod(face, [x, y + .032, out * .08], [x, y + .032, out * .095], .008, iron, 6), 'lane-passage-pipes')
  }
  if (length < 1.6) return
  const shell = new T.MeshStandardMaterial({ color: '#57554b', roughness: .55, metalness: .45 })
  const x = (r() - .5) * length * .4
  tag(box(face, [x, 1.95, out * .035], [.19, .25, .07], shell), 'lane-arrival-wall')
  tag(box(face, [x, 1.95, out * .072], [.15, .2, .006], iron), 'lane-arrival-wall')
  for (const [dx, colour] of [[-.05, '#1d1b18'], [.04, '#5b332a']] as const)
    tag(wire(face, [[x + dx, 2.07, out * .03], [x + dx * 1.4, 2.24, out * .03], [x + dx * 3, 2.38, out * .025], [x + dx * 6, 2.4, out * .02]], .007, colour), 'lane-arrival-wall')
  tag(rod(face, [x, 1.83, out * .02], [x, .3, out * .02], .012, shell, 8), 'lane-arrival-wall')
  for (let y = .55; y < 1.8; y += .5) tag(box(face, [x, y, out * .018], [.055, .018, .036], iron), 'lane-arrival-wall')
  // Small printed bills, pasted over one another.
  const words = [['\u642c\u5c4b', '#d8cba8'], ['\u901a\u6e20', '#c98f6c'], ['\u88c1\u8863', '#d9d2bc']]
  for (let i = 0; i < 3; i++) {
    const [word, paper] = words[(i + seed) % 3]
    const bill = pastedPaper(.19, .28, seed + i, paper, c => {
      c.fillStyle = i % 2 ? '#1f1d1b' : '#8c2418'
      c.font = 'bold 190px KaiTi,serif'
      c.textAlign = 'center'
      ;[...word].forEach((ch, k) => c.fillText(ch, 256, 250 + k * 210))
      c.font = 'bold 74px sans-serif'
      c.fillText('3-82 ' + Math.floor(1000 + r() * 9000), 256, 680)
    })
    bill.position.set(x + .34 + i * .15 + .03 * r(), 1.48 - (i % 2) * .09, out * (.002 + i * .001))
    bill.rotation.set(0, out > 0 ? 0 : Math.PI, (r() - .5) * .25)
    // The paper's relief must stand off the wall, whichever way it faces.
    face.add(tag(bill, 'poster-bill-' + ['movers', 'drains', 'tailor'][(i + seed) % 3]))
  }
}
