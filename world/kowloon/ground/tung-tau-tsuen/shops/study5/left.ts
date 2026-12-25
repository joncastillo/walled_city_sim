// The strip of the next tenement at the photo's left edge (study-5.jpg x 0 to .03, "left edge block"): bay 9's east
// end, against the passage divider. Ids in the comments are the list's. The photo shows only a sliver of each thing,
// so widths are inferred from what the thing is.
import * as T from 'three'
import { box, rod, wire } from '../../../../../../engine/objects'
import { corrugatedSheet } from '../../../../../../components/architecture/corrugated-sheet'
import { bars, cloth, panel, runs, sash, type Finishes } from './kit'

// Front faces of bay 9's floors: the third floor and up stand further back (frontage.ts).
const low = .32, high = .56, west = 15.98, east = 17.1

export function leftEdge(o: T.Group, f: Finishes) {
  // tl-wall-top: grimy painted wall with two dark windows.
  panel(o, west, east, 13.42, 14.1, high, .016, f.darkWall)
  for (const x of [16.28, 16.78]) {
    panel(o, x - .2, x + .2, 13.56, 14.0, high - .016, .008, f.black)
    const win = sash(.38, .42, 2, 2, f.dark, f.glass)
    win.position.set(x, 13.78, high - .045)
    o.add(win)
  }
  runs(o, west, east, 13.43, 13.55, high - .018, 901)

  // left-awning: a brown sheet sloping out from the wall on two struts.
  const tin = f.brownTin.clone()
  o.add(corrugatedSheet(16.05, 17.08, 13.36, high - .01, -.02, .46, tin, { pitch: .09, rise: .014, seed: 905 }))
  for (const x of [16.14, 16.98]) bars(o, [[[x, 12.62, high], [x, 12.91, .06]], [[x, 13.32, high], [x, 12.89, .04]]], .012, f.dark)

  // left-pale-rod and left-white-laundry: a pale pole out of the wall with a white cloth over it.
  rod(o, [16.82, 12.72, high], [16.9, 12.66, -.42], .017, f.cream, 8)
  box(o, [16.82, 12.72, high - .01], [.07, .1, .022], f.dark)
  const washing = cloth(o, [16.875, 12.668, -.2], .34, .46, '#e6e2d6', 907)
  washing.rotation.y = Math.PI / 2 + .06

  // left-cage-strip: the white-green barred cage, its floor on the second floor's line.
  const front = .03, back = .31, foot = 10.68, top = 12.4
  for (const x of [16.02, 17.08]) {
    for (const z of [front, back - .012]) box(o, [x, (foot + top) / 2, z], [.026, top - foot, .022], f.greenWhite)
    for (const y of [foot, 11.32, top]) box(o, [x, y, (front + back) / 2 - .006], [.018, .022, back - front - .036], f.greenWhite)
  }
  for (const y of [foot, 10.95, 11.72, top]) box(o, [16.55, y, front], [1.04, .022, .014], f.greenWhite)
  for (let x = 16.1; x < 17.05; x += .095) rod(o, [x, foot, front + .016], [x, top, front + .016], .008, f.greenWhite, 6)
  for (let z = .08; z < back; z += .065) box(o, [16.55, foot - .004, z], [1.06, .012, .03], f.dark)
  // Struts carry its head back to the upper wall.
  for (const x of [16.02, 17.08]) rod(o, [x, top, back - .012], [x, top + .16, high], .01, f.greenWhite, 6)

  // tl-white-grid: a pale lattice screen wired to the cage front.
  const gz = .006
  for (let x = 16.46; x < 17.07; x += .1) rod(o, [x, 11.02, gz], [x, 12.02, gz], .005, f.white, 6)
  for (let y = 11.02; y < 12.03; y += .125) rod(o, [16.45, y, gz - .007], [17.06, y, gz - .007], .005, f.white, 6)

  // ll-wall-left: brown weathered boards, each a little out of true.
  for (let i = 0, x = west; i < 8; i++, x += .14) panel(o, x + .004, x + .14 - .004, 8.86 + (i % 3) * .008, 10.18 - (i % 4) * .012, low, .014 + (i % 3) * .003, f.plank)
  runs(o, west, east, 8.9, 10.1, low - .022, 911, '30,20,12')

  // ll-window-left: the brown-red window of two by two panes, its sill and lintel.
  const wx = 16.56
  panel(o, wx - .48, wx + .48, 9.0, 9.98, low - .02, .012, f.black)
  for (const s of [-1, 1]) {
    const leaf = sash(.44, .9, 1, 2, f.wood, f.glass)
    leaf.position.set(wx + s * .222, 9.49, low - .06)
    o.add(leaf)
  }
  for (const s of [-1, 1]) box(o, [wx + s * .475, 9.49, low - .052], [.055, .99, .064], f.wood)
  box(o, [wx, 9.975, low - .055], [1.04, .06, .07], f.wood)
  box(o, [wx, 9.0, low - .068], [1.08, .045, .1], f.wood)

  // ll-red-frame: the red balcony rail and its posts, floor slats behind.
  const rz = -.06
  for (const x of [16.02, 16.51, 17.0]) box(o, [x, 7.98, rz], [.034, .68, .034], f.red)
  for (const y of [7.66, 8.12, 8.3]) box(o, [16.51, y, rz - .024], [1.02, .032, .014], f.red)
  for (let x = 16.12; x < 16.96; x += .11) rod(o, [x, 7.66, rz - .004], [x, 8.12, rz - .004], .008, f.red, 6)
  for (const x of [16.02, 17.0]) for (const y of [7.66, 8.3]) rod(o, [x, y, rz], [x, y, low], .013, f.red, 6)
  for (let z = .02; z < low - .03; z += .08) box(o, [16.51, 7.645, z], [1.0, .012, .045], f.dark)

  // left-shop-windows: dark windows above the red boards, pale bars over them, on two storeys' lines.
  for (const [y0, y1] of [[5.12, 5.92], [6.18, 6.52]]) {
    panel(o, 16.0, 17.0, y0, y1, low, .012, f.black)
    for (let i = 0; i < 3; i++) {
      const light = sash(.31, y1 - y0 - .04, 2, 2, f.dark, f.glass)
      light.position.set(16.17 + i * .325, (y0 + y1) / 2, low - .032)
      o.add(light)
    }
    for (let x = 16.08; x < 16.98; x += .12) rod(o, [x, y0, .235], [x, y1, .235], .007, f.white, 6)
    for (const y of [y0 + .02, y1 - .02]) rod(o, [16.01, y, .22], [16.99, y, .22], .008, f.white, 6)
    for (const x of [16.03, 16.97]) for (const y of [y0 + .02, y1 - .02]) rod(o, [x, y, .22], [x, y, low], .007, f.white, 6)
  }

  // bl-white-pipes: three cream pipes down the front, strapped, their ends turned into the wall.
  for (const [i, x] of [16.84, 16.92, 17.0].entries()) {
    const z = .12 - i * .006, y0 = 4.42 + i * .07, y1 = 5.95 - i * .05
    rod(o, [x, y0, z], [x, y1, z], .024, f.cream, 10)
    for (const y of [y0, y1]) {
      wire(o, [[x, y - .004 * (y === y0 ? -1 : 1), z], [x, y + .03 * (y === y0 ? -1 : 1), z + .05], [x, y + .04 * (y === y0 ? -1 : 1), low + .02]], .024, f.cream)
      rod(o, [x, y - .02, z], [x, y + .02, z], .03, f.cream, 10)
    }
  }
  for (const y of [4.62, 5.7]) {
    box(o, [16.92, y, .082], [.21, .028, .012], f.dark)
    for (const x of [16.8, 17.04]) rod(o, [x, y, .08], [x, y, low], .006, f.dark, 5)
  }
}
