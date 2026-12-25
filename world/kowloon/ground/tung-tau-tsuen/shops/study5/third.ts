// The third floor of the "right tower" of study-5.jpg: the white casements and air conditioner (ct-), the grey pier,
// little tree and shutters (rt-), and the stained wall, doorway and washing below the sign (nx-). Bays 7 and 8.
import * as T from 'three'
import { box, random, rod, wire } from '../../../../../../engine/objects'
import { corrugatedSheet } from '../../../../../../components/architecture/corrugated-sheet'
import { windowAircons } from '../../../../../../components/household/window-aircon'
import { cloth, foliage, panel, runs, sash, shirt, type Finishes } from './kit'

// Front faces of the two bays at this floor (frontage.ts).
const near = .29, far = .18

export function thirdFloor(o: T.Group, f: Finishes) {
  // rt-dark-shutters: near-black wooden shutters, two leaves of slats.
  panel(o, 11.28, 11.58, 9.06, 9.9, far, .008, f.black)
  for (const x of [11.355, 11.505]) {
    for (const s of [-.063, .063]) box(o, [x + s, 9.48, far - .022], [.018, .84, .024], f.blackTin)
    for (let y = 9.11; y < 9.9; y += .058) box(o, [x, y, far - .021], [.108, .04, .01], f.blackTin).rotation.x = .55
  }

  // rt-grey-pier: a stained grey pier standing proud between the shutters and the windows.
  panel(o, 11.63, 11.93, 9.06, 10.3, far, .09, f.pier)
  runs(o, 11.63, 11.93, 9.1, 10.3, far - .09, 931)

  // rt-bush: a small leafy tree rooted in a crack at the ledge.
  panel(o, 11.55, 11.99, 8.8, 8.9, far, .2, f.ledge)
  foliage(o, [11.76, 8.89, far - .15], [.21, .56, .05], 13, .085, 933)

  // ct-casement-a to d: one dark opening with white frames, four leaves swung out at their own angles.
  panel(o, 12.04, 13.24, 9.14, 10.16, far, .008, f.black)
  for (const x of [12.04, 13.24]) box(o, [x, 9.65, far - .025], [.05, 1.08, .058], f.frame)
  box(o, [12.64, 10.185, far - .027], [1.26, .05, .062], f.frame)
  box(o, [12.64, 9.115, far - .05], [1.3, .045, .11], f.frame)
  box(o, [12.64, 9.65, far - .022], [.04, 1.02, .03], f.frame)
  // Hinge x, leaf width, height, how far it stands open (radians) and which way the leaf runs from its hinge.
  const leaves: [number, number, number, number, number][] = [
    [12.085, .5, 1.0, 1.15, 1], [12.6, .42, .98, .85, -1], [12.68, .3, .96, 1.35, 1], [13.2, .24, .5, 1.0, -1]]
  for (const [hx, w, h, open, way] of leaves) {
    const hinge = new T.Group(), leaf = sash(w, h, 2, 3, f.frame, f.glass)
    leaf.position.x = way * w / 2
    hinge.add(leaf)
    hinge.position.set(hx, 9.15 + h / 2, far - .068)
    hinge.rotation.y = way * open
    o.add(hinge)
    for (const y of [-h * .35, h * .35]) rod(o, [hx, 9.15 + h / 2 + y - .03, far - .068], [hx, 9.15 + h / 2 + y + .03, far - .068], .009, f.dark, 6)
  }

  // The tin hood over the casements, on three stays: the lights stand in its shadow.
  o.add(corrugatedSheet(11.98, 13.3, 10.33, far - .006, -.3, .15, f.greyTin.clone(), { pitch: .1, rise: .012, seed: 937 }))
  for (const x of [12.05, 12.64, 13.22]) rod(o, [x, 10.15, far - .004], [x, 10.19, -.26], .008, f.dark, 6)

  overhead(o, f)

  // ct-ac-unit: a white-grey window cooler on two angle brackets.
  const unit = windowAircons(false)(3, 'used')
  unit.scale.set(.78, .78, .7)
  unit.position.set(13.62, 9.46, far - .16)
  unit.rotation.y = Math.PI
  o.add(unit)
  for (const x of [13.42, 13.82]) {
    box(o, [x, 9.25, far - .17], [.028, .025, .33], f.dark)
    rod(o, [x, 9.07, far - .006], [x, 9.24, far - .29], .011, f.dark, 6)
    box(o, [x, 9.13, far - .006], [.036, .2, .014], f.dark)
  }
  runs(o, 13.34, 13.9, 8.98, 9.12, far - .004, 935)

  // nx-grey-shutter: a grey ribbed sheet shut over an opening.
  panel(o, 10.0, 10.22, 8.7, 9.3, near, .014, f.greyTin)
  for (let y = 8.75; y < 9.28; y += .065) rod(o, [10.005, y, near - .016], [10.215, y, near - .016], .011, f.greyTin, 6)

  // nx-dark-doorway: a black opening with a thin frame beside it.
  panel(o, 10.25, 10.41, 8.7, 9.36, near, .006, f.black)
  for (const x of [10.245, 10.42]) box(o, [x, 9.03, near - .018], [.024, .68, .036], f.dark)
  box(o, [10.333, 9.375, near - .02], [.2, .03, .04], f.dark)

  // nx-stained-wall: grey-blue render with old brush marks, mostly washed out.
  panel(o, 10.45, 10.74, 8.7, 9.66, near, .018, f.blueWall)
  const q = random(941)
  for (let i = 0; i < 9; i++) {
    const x = 10.48 + q() * .2, y = 8.74 + q() * .3
    wire(o, [[x, y, near - .019], [x + .02 + q() * .04, y + (q() - .5) * .04, near - .019], [x + .04 + q() * .04, y + (q() - .5) * .07, near - .019]], .0035, q() < .5 ? '#6c3a32' : '#2f3330')
  }
  runs(o, 10.45, 10.74, 8.72, 9.66, near - .02, 943)

  // nx-white-garment: hung on a nail against that wall.
  rod(o, [10.6, 9.4, near - .01], [10.6, 9.4, near - .075], .006, f.dark, 6)
  shirt(o, [10.6, 9.4, near - .07], .24, .42, '#e4e1d8')

  // nx-ledge-low: a pale concrete ledge under the three, a chip out of its lip.
  panel(o, 9.99, 10.47, 8.49, 8.572, near, .22, f.ledge)
  panel(o, 10.5, 10.74, 8.49, 8.564, near, .19, f.ledge)
  runs(o, 9.99, 10.47, 8.5, 8.57, near - .22, 947)
}

// Inferred, to close the floor above the listed things: the photo shows this tower crowded with lights and roofs up to
// the next storey, too small to copy one by one. A row of barred casements, a long tin eave and washing under it.
function overhead(o: T.Group, f: Finishes) {
  const r = random(971)
  for (const [x0, x1, wall, sill] of [[10.02, 10.72, near, 9.98], [11.34, 13.86, far, 10.45]]) {
    const top = sill + .64, count = Math.round((x1 - x0) / .42), w = (x1 - x0) / count
    panel(o, x0, x1, sill, top, wall, .008, f.black)
    for (let i = 0; i < count; i++) {
      const light = sash(w - .006, .62, 2, 3, i % 3 ? f.frame : f.wood, f.glass)
      light.position.set(x0 + (i + .5) * w, sill + .32, wall - .032 - (i % 2) * .006)
      o.add(light)
    }
    panel(o, x0 - .04, x1 + .04, sill - .06, sill - .006, wall, .11, f.ledge)
    for (let x = x0 + .05; x < x1; x += .11) rod(o, [x, sill - .006, wall - .09], [x, top - .06, wall - .09], .0065, f.dark, 6)
    for (const y of [sill + .2, top - .06]) rod(o, [x0 - .01, y, wall - .1], [x1 + .01, y, wall - .1], .008, f.dark, 6)
    for (const x of [x0, x1]) rod(o, [x, top - .06, wall - .1], [x, top - .06, wall], .007, f.dark, 6)
    o.add(corrugatedSheet(x0 - .06, x1 + .05, top + .11, wall - .006, wall - .44, .13, f.brownTin.clone(), { pitch: .1, rise: .012, seed: 973 }))
    for (let x = x0 + .1; x < x1; x += .9) rod(o, [x, top + .03, wall - .004], [x, top + .06, wall - .3], .008, f.dark, 6)
    // A pole under the sill line with a few things out to dry.
    const z = wall - .17
    rod(o, [x0, sill + .21, z], [x1, sill + .22, z], .012, f.cream, 8)
    for (const x of [x0 + .02, x1 - .02]) rod(o, [x, sill + .21, z], [x, sill + .2, wall - .1], .007, f.dark, 6)
    for (let x = x0 + .2; x < x1 - .15; x += .34 + r() * .3) {
      const colour = ['#d9d5c8', '#8a3a34', '#3c4c6a', '#b7a77c', '#e6e3da'][Math.floor(r() * 5)]
      cloth(o, [x, sill + .225, z - .022], .17 + r() * .1, .24 + r() * .2, colour, 975 + Math.floor(x * 10))
    }
  }
}
