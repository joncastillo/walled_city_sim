// The foot of the "right edge tower" of study-5.jpg (x .86 to 1): the aerial and dark slope (nr-), the white rail and
// column (nt-) and the dark boarding and tin awning (nv-). Bay 7. The households' cages stand in front of the wall
// here, so things hang from their fronts. From the second floor up study5-front.ts builds these cells.
import * as T from 'three'
import { box, rod, wire } from '../../../../../../../engine/objects'
import { corrugatedSheet } from '../../../../../../components/architecture/corrugated-sheet'
import { bars, type Finishes } from './kit'

const wall = .29
// The fronts of the arched cage (7:1), of its pot shelf and of the cage below it.
const arched = -.28, shelf = -.46, lower = -.272

// nr-aerial: the white fan on a bent pole. Its socket on the column and the joints are inferred.
function aerial(o: T.Group, f: Finishes, columnX: number, top: number, columnZ: number) {
  const x = 9.02, z = -.48, foot = columnX + .015
  box(o, [foot, top + .0045, columnZ], [.078, .008, .049], f.dark)
  for (const side of [-1, 1]) {
    const bolt = foot + side * .029
    rod(o, [bolt, top + .009, columnZ], [bolt, top + .015, columnZ], .005, f.greyTin, 6)
  }
  rod(o, [foot, top + .009, columnZ], [foot, top + .043, columnZ], .016, f.greyTin)
  wire(o, [
    [foot, top + .0435, columnZ], [foot, top + .066, columnZ],
    [x, 7.905, z], [x, 7.9365, z],
  ], .009, f.white)

  // Break the mast at each clamp. Allow for the tilted end faces of the spokes at both joints.
  for (let k = 0; k < 3; k++) {
    const y = 7.95 + k * .06
    box(o, [x, y, z], [.03, .026, .024], f.greyTin)
    rod(o, [x, y + .0135, z], [x, y + (k === 2 ? .07 : .0465), z], .009, f.white)
    rod(o, [x, y, z - .0125], [x, y, z - .017], .005, f.dark, 6)
    for (const side of [-1, 1]) {
      const tip = x + side * (.15 - k * .012), high = 8 + k * .09
      const slope = (high - y) / Math.abs(tip - x)
      const clearance = .0004 + .0045 * slope / Math.hypot(1, slope)
      const start = .015 + clearance, end = .006 + clearance
      rod(o, [x + side * start, y + start * slope, z], [tip - side * end, high - end * slope, z], .0045, f.white)
      rod(o, [tip, high - .035, z], [tip, high + .035, z], .006, f.white)
    }
  }
}

export function rightTower(o: T.Group, f: Finishes) {
  // nr-dark-slope: a black sheet pitched out from under the floor band, over the cage below, stayed to its head.
  o.add(corrugatedSheet(8.55, 9.02, 8.575, wall - .006, -.44, .22, f.blackTin.clone(), { pitch: .11, rise: .012, seed: 961 }))
  for (const x of [8.6, 8.97]) rod(o, [x, 8.362, -.4], [x, 8.334, -.3], .008, f.dark, 6)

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
  const columnX = 8.98, columnY = 7.33, columnZ = z + .062, height = .93
  box(o, [columnX, columnY, columnZ], [.12, height, .06], f.greyTin)
  aerial(o, f, columnX, columnY + height / 2, columnZ)
  for (const y of [6.8, 7.14]) box(o, [columnX, y, z + .012], [.05, .03, .05], f.dark)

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
