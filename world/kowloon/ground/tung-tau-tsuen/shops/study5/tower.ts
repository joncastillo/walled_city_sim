// The "right edge tower" of study-5.jpg (x .86 to 1): the narrow cage, dark recess and pipe, pale strip, blue window,
// grille, poles and aerial (nr-), the white rail and column (nt-) and the dark boarding and tin awning (nv-).
// Bay 7. Below y 8.3 the arched cage stands in front of the wall, so things there hang from its front.
import * as T from 'three'
import { box, rod, wire, type XYZ } from '../../../../../../engine/objects'
import { corrugatedSheet } from '../../../../../../components/architecture/corrugated-sheet'
import { bars, cloth, foliage, panel, runs, sash, shirt, type Finishes } from './kit'

const wall = .29
// The fronts of the arched cage (7:1) and of the fan cage below it.
const arched = -.28, shelf = -.46, fan = -.43

export function rightTower(o: T.Group, f: Finishes) {
  // nr-pale-wall: a narrow strip of flaking grey-pink plaster.
  panel(o, 8.89, 9.04, 8.7, 10.16, wall, .05, f.paleWall)
  runs(o, 8.89, 9.04, 8.72, 10.16, wall - .05, 951)

  // nr-dark-gap and nr-drain-pipe: the black recess and the dark pipe standing in it.
  panel(o, 9.045, 9.36, 8.72, 10.24, wall, .005, f.black)
  rod(o, [9.25, 8.68, wall - .075], [9.25, 10.3, wall - .075], .033, f.blackTin, 12)
  for (const y of [8.9, 9.55, 10.2]) {
    rod(o, [9.25, y, wall - .075], [9.25, y + .07, wall - .075], .043, f.blackTin, 12)
    box(o, [9.25, y - .02, wall - .026], [.11, .022, .046], f.dark)
  }

  // nr-blue-window: blue wooden frame with a white cloth caught in it.
  panel(o, 8.58, 8.86, 8.7, 9.38, wall, .006, f.black)
  const blue = sash(.27, .66, 1, 3, f.blue, f.glass)
  blue.position.set(8.72, 9.04, wall - .032)
  o.add(blue)
  cloth(o, [8.75, 9.14, wall - .075], .13, .3, '#e8e6de', 953)

  // nr-top-grille: pale steel laid crosswise over the head.
  const g = wall - .075
  for (let i = -4; i < 6; i++) for (const s of [-1, 1]) {
    // Each diagonal is cut to the frame, x 8.59..8.86 and y 9.44..10.0.
    const x = (t: number) => s > 0 ? 8.59 + t : 8.86 - t, rise = i * .11
    const from = Math.max(0, -rise), to = Math.min(.27, .56 - rise)
    if (to - from > .03) rod(o, [x(from), 9.44 + rise + from, g - s * .004], [x(to), 9.44 + rise + to, g - s * .004], .005, f.white, 5)
  }
  for (const y of [9.43, 10.01]) box(o, [8.725, y, g], [.3, .018, .016], f.white)
  for (const x of [8.58, 8.87]) {
    box(o, [x, 9.72, g], [.014, .57, .014], f.white)
    for (const y of [9.46, 9.98]) rod(o, [x, y, g], [x, y, wall], .006, f.white, 5)
  }

  // nr-cage-rails: the little cage with short white tubes across it.
  const front = -.02
  for (const x of [9.38, 9.77]) {
    box(o, [x, 9.36, front], [.022, 1.34, .022], f.dark)
    for (const y of [8.7, 10.02]) box(o, [x, y, (front + wall) / 2 + .008], [.016, .018, wall - front - .012], f.dark)
  }
  for (let y = 9.26; y < 10.05; y += .15) rod(o, [9.36, y, front - .02], [9.79 - (y % .3 < .15 ? .06 : 0), y, front - .02], .012, f.white, 8)
  for (let x = 9.43; x < 9.75; x += .08) rod(o, [x, 8.7, front + .003], [x, 10.02, front + .003], .006, f.dark, 6)
  for (let z = .03; z < wall - .02; z += .06) box(o, [9.575, 8.695, z], [.39, .01, .028], f.dark)
  // nr-cloth-inside: pale cloth, a shirt and a bundle behind those bars.
  cloth(o, [9.5, 9.15, .12], .17, .42, '#d9d5c8', 957)
  rod(o, [9.39, 9.155, .12], [9.76, 9.155, .12], .007, f.dark, 6)
  shirt(o, [9.66, 9.15, .17], .2, .34, '#b9b6ae')
  const bundle = new T.Mesh(new T.DodecahedronGeometry(.085, 1), new T.MeshStandardMaterial({ color: '#c8c2b0', roughness: 1 }))
  bundle.position.set(9.66, 8.76, .14)
  bundle.scale.set(1.2, .7, .9)
  o.add(bundle)

  // nx-plant-small: a small green trail growing out below those bars.
  foliage(o, [9.6, 8.66, front - .04], [.11, .3, .045], 7, .06, 959, true)

  // The cage carries on up past the top of the photo: dark iron over the recess and strip, its floor just above them.
  const iron = -.2, foot = 10.4, top = 11.3
  for (const x of [8.58, 9.18, 9.78]) {
    box(o, [x, (foot + top) / 2, iron], [.024, top - foot, .024], f.dark)
    for (const y of [foot, top]) box(o, [x, y, (iron + wall) / 2 + .01], [.018, .022, wall - iron - .016], f.dark)
  }
  for (const y of [foot, 10.82, top]) box(o, [9.18, y, iron - .016], [1.23, .022, .012], f.dark)
  for (let x = 8.66; x < 9.76; x += .09) rod(o, [x, foot, iron - .001], [x, top, iron - .001], .007, f.dark, 6)
  for (let z = -.14; z < wall - .02; z += .07) box(o, [9.18, foot - .004, z], [1.2, .01, .032], f.blackTin)
  foliage(o, [9.6, 10.41, -.06], [.14, .34, .09], 6, .07, 963)
  cloth(o, [8.86, 11.0, -.08], .24, .5, '#7d8290', 965)

  // nr-long-pole: a white tube level across the foot, on two wall pins.
  rod(o, [8.56, 8.84, -.09], [9.34, 8.85, -.09], .017, f.white, 8)
  for (const x of [8.6, 9.12]) rod(o, [x, 8.84, -.072], [x, 8.84, wall - (x > 9 ? .004 : 0)], .007, f.dark, 6)

  // nr-bent-pole: a long pale rod out of the cage, bent and leaning down past the front below.
  const bent: XYZ[] = [[9.45, 9.0, front], [9.4, 8.93, -.3], [9.33, 8.68, -.43], [9.2, 8.3, -.46], [9.1, 7.96, -.48]]
  for (let i = 1; i < bent.length; i++) rod(o, bent[i - 1], bent[i], .013, f.cream, 8)

  // nr-aerial: a white fan of rods on the bent pole's end.
  const root: XYZ = [9.1, 7.96, -.48]
  rod(o, [root[0], 7.86, root[2]], [root[0], 8.14, root[2]], .009, f.white, 6)
  for (const s of [-1, 1]) for (let k = 0; k < 3; k++) {
    const tip: XYZ = [root[0] + s * (.15 - k * .012), 8.0 + k * .09, root[2] - .012]
    rod(o, [root[0], 7.95 + k * .06, root[2] - .006], tip, .006, f.white, 5)
    rod(o, [tip[0], tip[1] - .035, tip[2]], [tip[0], tip[1] + .035, tip[2]], .006, f.white, 5)
  }

  // nr-dark-slope: a black sheet pitched out from the foot of the wall, over the cage below.
  o.add(corrugatedSheet(8.55, 9.02, 8.64, wall - .006, -.44, .26, f.blackTin.clone(), { pitch: .11, rise: .012, seed: 961 }))
  for (const x of [8.6, 8.97]) rod(o, [x, 8.345, -.4], [x, 8.32, arched + .012], .008, f.dark, 6)

  // nt-rail-frame: a white tube frame and rail, stood off the cage clear of its shelf of pots.
  const z = shelf - .1
  for (const x of [8.72, 9.25, 9.76]) {
    rod(o, [x, 6.78, z], [x, 7.45, z], .018, f.white, 10)
    for (const y of [6.82, 6.98]) rod(o, [x, y, z], [x, y, arched + .012], .009, f.white, 6)
  }
  for (const y of [6.8, 7.14, 7.45]) rod(o, [8.7, y, z - .022], [9.78, y, z - .022], .017, f.white, 10)
  rod(o, [9.25, 7.45, z + .022], [9.76, 6.8, z + .022], .012, f.white, 8)

  // nt-pale-column: a grey sheet-metal box column behind that rail, strapped to it.
  box(o, [8.98, 7.33, z + .062], [.12, .93, .06], f.greyTin)
  for (const y of [6.8, 7.14]) box(o, [8.98, y, z + .012], [.05, .03, .05], f.dark)

  // nv-dark-wall: brown-black ribbed boarding wired over the cage.
  box(o, [9.08, 5.03, fan - .03], [.68, .58, .012], f.blackTin)
  for (let x = 8.78; x < 9.4; x += .075) box(o, [x, 5.03 + (Math.round(x * 40) % 3) * .006, fan - .045], [.028, .57, .016], f.dark)
  for (const x of [8.82, 9.34]) for (const y of [4.82, 5.24]) rod(o, [x, y, fan - .026], [x, y, fan + .012], .007, f.dark, 5)

  // nv-awning-right: grey-brown corrugated sheet on two struts.
  o.add(corrugatedSheet(8.68, 9.24, 4.55, fan - .004, -.82, .3, f.brownTin.clone(), { pitch: .1, rise: .014, seed: 967 }))
  for (const x of [8.74, 9.18]) {
    rod(o, [x, 4.0, fan + .012], [x, 4.25, -.74], .012, f.dark, 6)
    rod(o, [x, 4.52, fan + .012], [x, 4.23, -.74], .008, f.dark, 6)
  }
  wire(o, [[8.7, 4.25, -.79], [8.95, 4.22, -.8], [9.22, 4.25, -.79]], .008, f.dark)
  bars(o, [[[8.74, 4.0, fan + .012], [9.18, 4.0, fan + .012]]], .012, f.dark)
}
