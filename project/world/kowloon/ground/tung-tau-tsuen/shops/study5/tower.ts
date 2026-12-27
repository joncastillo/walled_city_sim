// The foot of the "right edge tower" of study-5.jpg (x .86 to 1): the aerial and dark slope (nr-), the white rail and
// column (nt-) and the dark boarding and tin awning (nv-). Bay 7. The households' cages stand in front of the wall
// here, so things hang from their fronts. From the second floor up study5-front.ts builds these cells.
import * as T from 'three'
import { box, rod, wire, type XYZ } from '../../../../../../../engine/objects'
import { corrugatedSheet } from '../../../../../../components/architecture/corrugated-sheet'
import { bars, type Finishes } from './kit'

const wall = .29
// The fronts of the arched cage (7:1), of its pot shelf and of the cage below it.
const arched = -.28, shelf = -.46, lower = -.272

export function rightTower(o: T.Group, f: Finishes) {
  // nr-aerial: a white fan of rods on the bent pole's end.
  const root: XYZ = [9.02, 7.96, -.48]
  rod(o, [root[0], 7.86, root[2]], [root[0], 8.14, root[2]], .009, f.white, 6)
  for (const s of [-1, 1]) for (let k = 0; k < 3; k++) {
    const tip: XYZ = [root[0] + s * (.15 - k * .012), 8.0 + k * .09, root[2] - .012]
    rod(o, [root[0], 7.95 + k * .06, root[2] - .006], tip, .006, f.white, 5)
    rod(o, [tip[0], tip[1] - .035, tip[2]], [tip[0], tip[1] + .035, tip[2]], .006, f.white, 5)
  }

  // nr-dark-slope: a black sheet pitched out from under the floor band, over the cage below, stayed to its head.
  o.add(corrugatedSheet(8.55, 9.02, 8.575, wall - .006, -.44, .22, f.blackTin.clone(), { pitch: .11, rise: .012, seed: 961 }))
  for (const x of [8.6, 8.97]) rod(o, [x, 8.362, -.4], [x, 8.334, -.3], .008, f.dark, 6)

  // Its stay back to the cage.
  rod(o, [root[0], 7.87, root[2]], [9, 7.878, arched + .006], .007, f.dark, 6)

  // nt-rail-frame: a white tube frame and rail, stood off the cage clear of its shelf of pots.
  const z = shelf - .1
  for (const x of [8.72, 9.25, 9.76]) {
    rod(o, [x, 6.78, z], [x, 7.45, z], .018, f.white, 10)
    // Each stay is bent over to the nearest upright of the cage.
    const bar = x === 8.72 ? 8.705 : x === 9.25 ? 9.275 : x
    for (const y of [6.82, 6.98]) rod(o, [x, y, z], [bar, y, arched + .012], .009, f.white, 6)
  }
  for (const y of [6.8, 7.14, 7.45]) rod(o, [8.7, y, z - .022], [9.78, y, z - .022], .017, f.white, 10)
  rod(o, [9.25, 7.45, z + .022], [9.76, 6.8, z + .022], .012, f.white, 8)

  // nt-pale-column: a grey sheet-metal box column behind that rail, strapped to it.
  box(o, [8.98, 7.33, z + .062], [.12, .93, .06], f.greyTin)
  for (const y of [6.8, 7.14]) box(o, [8.98, y, z + .012], [.05, .03, .05], f.dark)

  // nv-dark-wall: brown-black ribbed boarding wired flat on the lower cage, narrow enough to pass between the name
  // boards' irons.
  box(o, [9.17, 5.03, lower - .006], [.42, .58, .012], f.blackTin)
  for (let x = 8.99; x < 9.37; x += .072) box(o, [x, 5.03 + (Math.round(x * 40) % 3) * .006, lower - .021], [.028, .57, .016], f.dark)

  // nv-awning-right: grey-brown corrugated sheet on two struts, lying just over the irons below it.
  o.add(corrugatedSheet(8.96, 9.38, 4.75, lower - .008, -.82, .28, f.brownTin.clone(), { pitch: .1, rise: .014, seed: 967 }))
  // Struts and foot bar rest against the front of the cage.
  const foot = lower - .012
  for (const x of [9, 9.34]) {
    rod(o, [x, 4.2, foot], [x, 4.45, -.74], .012, f.dark, 6)
    rod(o, [x, 4.72, foot], [x, 4.43, -.74], .008, f.dark, 6)
  }
  wire(o, [[8.98, 4.45, -.79], [9.17, 4.42, -.8], [9.36, 4.45, -.79]], .008, f.dark)
  bars(o, [[[9, 4.2, foot], [9.34, 4.2, foot]]], .012, f.dark)
}
