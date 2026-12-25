import * as T from 'three'
import { rod, wire, random, type XYZ } from '../../../../engine/objects'
import { tag } from '../../../../engine/tag'
import { aged } from '../../../../materials/oxidation'
import { hose } from '../../../../components/plumbing/rubber-hose'
import { ironPump } from '../../../../components/plumbing/iron-pump'
import { latticeCrate } from '../../../../components/props/lattice-crate'
import { waterDrum } from '../../../../components/props/drum'
import { clothRag } from '../../../../components/props/rubbish/scraps'

// study-14, the left side: the drum, stacked crates, old pump and hanging hoses beside the taps. Positions are
// in the standpipe's frame: +x is on the left of someone facing it. Everything stays behind local z = -0.1,
// out of Mei's reach, and clear of the well-water warning's lettering.
export function standpipeDoorway(g: T.Group) {
  const standing = g.children.length
  // Two blue crates stacked against the back wall with a red basket on top.
  for (const [y, yaw, tone] of [[0, .02, '#27577f'], [.3, -.03, '#2b628c']] as const) {
    const crate = latticeCrate(.46, .3, .29, tone)
    crate.position.set(1.65, y, .72)
    crate.rotation.y = yaw
    g.add(crate)
  }
  const basket = latticeCrate(.51, .22, .3, '#a92f24')
  basket.position.set(1.645, .6, .71)
  g.add(basket)
  // An orange-red scoop left in the basket, its handle up over the rim.
  const orange = new T.MeshStandardMaterial({ color: '#c2482a', roughness: .42, side: T.DoubleSide })
  const scoop = new T.Mesh(new T.SphereGeometry(.075, 24, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), orange)
  scoop.position.set(1.77, .822, .69)
  scoop.rotation.set(-.35, 0, .25)
  g.add(scoop)
  rod(g, [1.715, .828, .675], [1.6, .9, .65], .012, orange, 8)

  // The blue drum, painted marks on its side and pale sticks standing in the water.
  const drum = waterDrum(.185, .53)
  drum.position.set(1.52, 0, .35)
  g.add(drum)
  const mark = new T.MeshStandardMaterial({ color: '#c9cdc4', roughness: .8 })
  for (const [turn, y, long] of [[-.25, .31, .09], [.02, .29, .055], [.2, .32, .07]] as const) {
    const stroke = new T.Mesh(new T.CylinderGeometry(.1865, .1865, .012, 8, 1, true, Math.PI + turn, long / .186), mark)
    stroke.position.set(1.52, y, .35)
    g.add(stroke)
  }
  const stick = new T.MeshStandardMaterial({ color: '#c6b58c', roughness: .85 })
  rod(g, [1.49, .03, .33], [1.41, .76, .28], .0055, stick, 7)
  rod(g, [1.52, .03, .36], [1.5, .79, .33], .0045, stick, 7)
  rod(g, [1.55, .03, .34], [1.6, .72, .25], .005, stick, 7)

  // The pump, its flange towards the lane, and the black hose that curls round it.
  const pump = ironPump()
  pump.position.set(1.79, 0, .09)
  pump.rotation.y = -.12
  g.add(pump)
  for (const part of hose(g, [[1.82, .24, .09], [1.9, .25, .06], [1.935, .13, -.02], [1.9, .02, -.085], [1.76, .02, -.1],
    [1.6, .02, -.06], [1.42, .02, -.09], [1.27, .02, .02]], .018, '#1e1c1a')) tag(part, 'lane-hoses')

  // A black tube frame off a barrow, leaning from the floor over the drum, with its bent grip at the top.
  const black = aged('#1b1a18')
  const rail = (points: XYZ[], radius: number) => wire(g, points, radius, black)
  for (const dz of [-.045, 0]) rail([[1.925, .016, .215 + dz], [1.69, .49, .165 + dz], [1.45, .9, .455 + dz]], .014)
  rail([[1.45, .9, .475], [1.43, .955, .49], [1.385, .975, .505], [1.375, .93, .52], [1.45, .9, .502]], .012)
  rod(g, [1.69, .49, .165], [1.69, .49, .21], .01, black, 8)

  // Dark rags and odds kicked under the drum.
  const r = random(1409)
  for (const [x, z, tone] of [[1.36, .16, '#24211d'], [1.66, .27, '#332b22'], [1.34, .5, '#1e2224']] as const) {
    const rag = new T.Group()
    rag.position.set(x, .002, z)
    rag.scale.setScalar(.55)
    clothRag(rag, tone, r)
    g.add(rag)
  }

  // All of that stands on the raised floor at this end (standpipe-yard.ts).
  for (const part of g.children.slice(standing)) part.position.y += .14

  // Their upper lengths hang in front of the overhead rack (standpipe-overhead.ts).
  // Pale hoses hanging past the warning's edges, and the long olive one running down behind the drum.
  const hang = (points: XYZ[], radius: number, tone: string, joint = 0) => {
    for (const part of hose(g, points, radius, tone, { joint })) tag(part, 'lane-hoses')
  }
  hang([[1.34, 2.99, .078], [1.345, 2.35, .078], [1.355, 2.05, .12], [1.355, 1.7, .5], [1.39, 1.18, .48], [1.375, .96, .5]], .0125, '#bdb8a2')
  hang([[1.45, 2.99, .078], [1.43, 2.4, .078], [1.435, 2.05, .09], [1.415, 1.72, .45], [1.35, 1.25, .43], [1.34, .82, .47], [1.36, .62, .5]], .012, '#8c8a66', .55)
  hang([[1.9, 2.99, .078], [1.915, 2.2, .078], [1.928, 2.05, .1], [1.935, 1.75, .34], [1.875, 1.5, .44], [1.915, 1.02, .42], [1.9, .86, .5]], .0125, '#c4c0ae')
  hang([[1.86, 2.99, .078], [1.868, 2.45, .078], [1.855, 2.08, .09], [1.855, 1.75, .26], [1.89, 1.9, .24], [1.925, 1.3, .3], [1.91, .95, .28]], .0115, '#9a9684')
  hang([[1.28, 2.99, .078], [1.29, 2.5, .078], [1.27, 2.05, .09], [1.31, 1.78, .56], [1.385, 1.6, .56], [1.365, 1.0, .6], [1.33, .55, .57], [1.37, .2, .54]], .0155, '#6e5f36', .3)
  // A black hose looping across above the warning, with a brass joint by its left end.
  hang([[1.935, 2.62, .03], [1.82, 2.34, .03], [1.55, 2.27, .03], [1.3, 2.39, .03], [1.12, 2.68, .03], [1.02, 2.99, .03]], .0175, '#1b1a19', .28)
}
