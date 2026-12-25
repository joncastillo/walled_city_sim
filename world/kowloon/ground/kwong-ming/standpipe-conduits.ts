import * as T from 'three'
import { rod, random, type XYZ } from '../../../../engine/objects'
import { tag } from '../../../../engine/tag'
import { aged } from '../../../../materials/oxidation'
import { hose } from '../../../../components/plumbing/rubber-hose'
import { torn } from './standpipe-scraps'

// study-14, upper right: straight conduits climbing from a slung rack to the slab, one stray pipe with a pink
// tie, torn plastic caught on them, a coil of black hose and two dark runs dropping into the hose fall.
export function standpipeConduits(g: T.Group) {
  const galv = aged('#696c66'), iron = aged('#3f342a'), r = random(1401)
  const run = (from: XYZ, to: XYZ, radius: number) => tag(rod(g, from, to, radius, galv, 14), 'pipe')
  // The rack: two irons hung from the slab, under the foot of the conduits.
  for (const z of [-.19, -.01]) rod(g, [.14, 2.07, z], [-.5, 2.07, z], .011, iron, 8)
  for (const x of [.12, -.46]) {
    for (const z of [-.19, -.01]) rod(g, [x, 2.07, z], [x, 3.18, z], .006, iron, 6)
    rod(g, [x, 2.058, -.21], [x, 2.058, .005], .007, iron, 6)
  }
  const elbow = (at: XYZ, radius: number) => {
    const knuckle = new T.Mesh(new T.SphereGeometry(radius * 1.35, 14, 10), galv)
    knuckle.position.set(...at)
    g.add(tag(knuckle, 'pipe'))
  }
  for (let i = 0; i < 7; i++) {
    const x = .08 - i * .066, z = -.17 + (i % 3) * .05, radius = .0175 + (i % 3) * .0015
    const foot: XYZ = [x, 2.099, z], head: XYZ = [x - .62 - (i % 2) * .03, 2.71 + (i % 3) * .025, z]
    run(foot, head, radius)
    run(head, [head[0], 3.18, z], radius)
    elbow(head, radius)
    // A socket where two lengths were joined.
    const at = .34 + (i % 4) * .13
    const along = (t: number) => foot.map((v, k) => v + (head[k] - v) * t) as XYZ
    run(along(at), along(at + .065), .023)
  }
  // The stray pipe lower down, running out to the wall side.
  run([-.14, 1.76, -.14], [-.94, 2.3, -.14], .0175)
  run([-.94, 2.3, -.14], [-.94, 3.18, -.14], .0175)
  elbow([-.94, 2.3, -.14], .0175)
  const pink = new T.MeshStandardMaterial({ color: '#c4687a', roughness: .9, side: T.DoubleSide })
  const tie = new T.Mesh(new T.TorusKnotGeometry(.021, .0065, 40, 6, 2, 3), pink)
  tie.position.set(-.52, 2.016, -.14)
  tie.rotation.set(0, Math.PI / 2, -.95)
  g.add(tie)
  for (const [i, dx] of [-.012, .018].entries()) {
    const tail = torn(.025, .1 - i * .03, 71 + i, pink)
    tail.position.set(-.52 + dx, 1.996, -.165)
    tail.rotation.z = dx * 9
    g.add(tail)
  }

  // Torn white plastic caught over the conduits, hanging in creased flaps.
  const plastic = new T.MeshStandardMaterial({ color: '#b5b1a2', roughness: .55, side: T.DoubleSide })
  for (const [x, y, z, w, h, turn] of [[-.6, 2.69, -.215, .17, .28, .1], [-.66, 2.76, -.24, .13, .34, -.22],
    [-.51, 2.6, -.205, .09, .17, .5], [-.73, 2.83, -.2, .11, .19, -.45]] as const) {
    const sheet = torn(w, h, Math.round(r() * 900), plastic)
    sheet.position.set(x, y, z)
    sheet.rotation.set(0, turn * .5, turn)
    g.add(sheet)
  }

  // A spare length coiled twice and slung over the conduits.
  const coil: XYZ[] = []
  for (let i = 0; i <= 26; i++) {
    const a = Math.PI / 2 + i / 13 * Math.PI * 2, radius = .155 - i * .0012
    coil.push([-.47 + Math.cos(a) * radius * .82, 2.34 + Math.sin(a) * radius, -.235 - i * .0016 + Math.sin(a * 2) * .006])
  }
  for (const part of hose(g, coil, .015, '#1c1b1a')) tag(part, 'lane-hoses')
  rod(g, [-.47, 2.495, -.255], [-.47, 2.51, -.19], .006, iron, 6)

  for (const [points, radius, tone] of [
    [[[.3, 3.17, -.07], [.19, 2.45, -.09], [-.02, 2.06, -.235], [-.27, 1.93, -.15], [-.5, 1.73, -.01], [-.6, 1.3, .1]], .0175, '#1d1c1b'],
    [[[.43, 3.17, -.02], [.33, 2.5, -.05], [.14, 2.05, -.235], [-.1, 1.88, -.22], [-.45, 1.62, -.035], [-.7, 1.1, .08]], .016, '#3b3c3a'],
  ] as [XYZ[], number, string][]) for (const part of hose(g, points, radius, tone)) tag(part, 'lane-hoses')
}
