import * as T from 'three'
import { person } from '../../../../../../components/characters/people'
import { palmFan } from '../../../../../../components/characters/people/palm-fan'
import { contactShadow } from '../../../../../../components/vehicles/contact-shadow'
import { collector, gloss, matte, metal, type Parts } from './double-decker-bus-kit'
import { glazing } from './double-decker-bus-paint'
import { FOLD_D, FOLD_W, glassCase, line, pile, single, weight, type Skins } from './news-stand-goods'
import { litter } from './news-stand-litter'
import { cells, covers, printed } from './news-stand-print'
import { rough, sheet, timber, umbrella } from './news-stand-timber'

// A pavement newspaper stand at the kerb, open toward the building line (+z): 1.8 m wide and 0.8 m deep.
// Origin: the middle of the stand on the pavement. From -x to +x: a folding trestle with the day's papers, a glass
// case of cigarettes and sweets on a crate, and the seller on a low stool. A rack of strings stands behind them all
// and a big faded umbrella is lashed to it.
// Sources: the brief in ../plan.ts. No photograph of a stand on this road is to hand, so the arrangement follows the
// general habit of Hong Kong pavement stands of the time and is provisional. Everything printed is invented
// (news-stand-print.ts).
const TOP = .48, BACK = -.37, POLE: [number, number] = [.13, -.25]

// The rack: three posts in old green paint on plank feet, three rails, a brace, and a board behind the table.
function rack(k: Parts, sk: Skins) {
  for (const x of [-.9, -.2, .9]) {
    timber(k, sk.rough, [x, 0, BACK], [x, 1.8, BACK], .045, .03, sheet.green)
    timber(k, sk.rough, [x, .015, BACK - .16], [x, .015, BACK + .2], .07, .03, sheet.deal)
    timber(k, sk.rough, [x, .03, BACK + .16], [x, .42, BACK + .015], .035, .022, sheet.deal)
  }
  for (const y of [1.77, .96, .32]) timber(k, sk.rough, [-.93, y, BACK - .028], [.93, y, BACK - .028], .045, .024, sheet.green)
  timber(k, sk.rough, [-.88, .36, BACK - .03], [-.22, .93, BACK - .03], .04, .02, sheet.deal)
  k.box(sk.rough, .35, .64, BACK - .012, 1.06, .6, .008, { cell: sheet.carton, color: '#b9a888' })
  k.card(sk.print, .3, .145, { at: [.38, .78, BACK - .006], cell: cells.bill, turn: [0, 0, .04] })
  // The board's road side: the same handbill pasted twice, one over the torn corner of the other, and a price card.
  k.card(sk.print, .34, .165, { at: [.14, .74, BACK - .0175], cell: cells.bill, turn: [0, Math.PI, -.05] })
  k.card(sk.print, .34, .165, { at: [.42, .62, BACK - .019], cell: cells.bill, turn: [0, Math.PI, .07] })
  k.card(sk.print, .26, .1, { at: [.62, .84, BACK - .0205], cell: cells.price, turn: [0, Math.PI, -.02] })
  // Three strings: magazines on the upper two, folded newspapers on the lowest.
  line(k, sk, -.87, .87, 1.745, BACK + .03, 0, 1)
  // (Seed 6 carries the second string on from where the first stopped, so no title hangs twice.)
  line(k, sk, -.87, .87, 1.43, BACK + .035, 0, 6)
  line(k, sk, -.87, -.22, 1.1, BACK + .04, 1, 3)
  for (const x of [-.9, -.2, .9]) for (const y of [1.745, 1.43, 1.1]) k.rod(metal(), [x, y, BACK + .014], [x, y + .012, BACK + .045], .003, { color: '#6a5a44', sides: 4 })
  // The racing sheet's card, pegged to the middle rail.
  k.box(sk.print, .47, 1.03, BACK + .01, .3, .117, .004, { cell: cells.racing, turn: [-.05, 0, -.03] })
}

// The folding trestle and its plank top, with a sloping board at the front for single copies.
function table(k: Parts, sk: Skins) {
  for (const tx of [-.78, -.14]) {
    for (const dx of [-.13, .13]) {
      timber(k, sk.rough, [tx + dx, 0, -.25], [tx + dx, TOP - .024, .02], .04, .022)
      timber(k, sk.rough, [tx + dx, 0, .35], [tx + dx, TOP - .024, .08], .04, .022)
    }
    for (const [y, z] of [[TOP - .035, .02], [TOP - .035, .08], [.2, -.136], [.2, .236]]) timber(k, sk.rough, [tx - .16, y, z], [tx + .16, y, z], .035, .02)
    k.rod(metal(), [tx - .14, TOP - .03, .05], [tx + .14, TOP - .03, .05], .006, { color: '#5a4a3a', sides: 6 })
  }
  for (const z of [-.165, .05, .265]) timber(k, sk.rough, [-.93, TOP - .011, z + (z > .2 ? .004 : 0)], [.0, TOP - .011, z], .205, .022)
  // The sloping board, propped on a batten at the back and stopped by a lip at the front.
  k.box(sk.rough, -.465, .553, .19, .9, .012, .4, { cell: sheet.deal, turn: [.306, 0, 0], color: '#cfc4aa' })
  timber(k, sk.rough, [-.9, TOP + .055, .01], [-.03, TOP + .055, .01], .03, .11)
  timber(k, sk.rough, [-.92, TOP + .016, .384], [-.01, TOP + .016, .384], .02, .03)
  k.box(sk.print, -.46, .41, .392, .26, .1, .004, { cell: cells.price, turn: [0, 0, .03] })
}

// The papers: two columns, each a pile at the back and two single copies overlapping on the slope.
function papers(k: Parts, sk: Skins) {
  const slope = (z: number) => .5 + (.38 - z) * .316
  ;[-.71, -.3].forEach((x, col) => {
    const top = pile(k, sk, x, TOP, -.135, col ? .13 : .21, col * 3, col + 1)
    weight(k, sk, x + .04, top, -.13, col)
    single(k, sk, x, slope(.125) + .01, .125, .306, col * 3 + 1, .02)
    single(k, sk, x + .01, slope(.25) + .017, .25, .306, col * 3 + 2, -.03)
    weight(k, sk, x - .05, slope(.25) + .02, .27, 2)
  })
  // Yesterday's returns tied in a bundle under the table.
  const low = pile(k, sk, -.46, 0, .06, .17, 5, 9)
  k.rod(matte(), [-.46, low - .008, -.09], [-.46, low - .008, .21], .004, { color: '#b9a888', sides: 4 })
  k.rod(matte(), [-.66, low - .008, .06], [-.26, low - .008, .06], .004, { color: '#b9a888', sides: 4 })
  for (const s of [-1, 1]) { k.rod(matte(), [-.46, 0, .06 + s * (FOLD_D / 2 + .004)], [-.46, low, .06 + s * (FOLD_D / 2 + .004)], .004, { color: '#b9a888', sides: 4 }); k.rod(matte(), [-.46 + s * (FOLD_W / 2 + .004), 0, .06], [-.46 + s * (FOLD_W / 2 + .004), low, .06], .004, { color: '#b9a888', sides: 4 }) }
}

// The crate the glass case stands on: corner posts and nailed slats, open at the front.
function crate(k: Parts, sk: Skins, x: number, z: number, w: number, d: number, h: number) {
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) timber(k, sk.rough, [x + sx * (w / 2 - .015), 0, z + sz * (d / 2 - .015)], [x + sx * (w / 2 - .015), h, z + sz * (d / 2 - .015)], .03, .03)
  for (const y of [.08, .23, .38]) {
    for (const sx of [-1, 1]) timber(k, sk.rough, [x + sx * (w / 2 + .006), y, z - d / 2], [x + sx * (w / 2 + .006), y, z + d / 2], .012, .08)
    timber(k, sk.rough, [x - w / 2, y, z - d / 2 - .006], [x + w / 2, y, z - d / 2 - .006], .08, .012)
  }
  for (const dz of [-.1, 0, .1]) timber(k, sk.rough, [x - w / 2 - .01, h + .008, z + dz], [x + w / 2 + .01, h + .008, z + dz], .095, .016)
}

// The umbrella's foot: a paint tin filled with concrete, the lower pole, and the cord that ties it to the rack.
function mast(k: Parts, sk: Skins) {
  const [x, z] = POLE
  k.add(new T.CylinderGeometry(.115, .105, .22, 18, 1, true), sk.rough, { at: [x, .11, z], cell: sheet.tin })
  k.add(new T.CylinderGeometry(.112, .112, .01, 18), sk.rough, { at: [x, .2, z], cell: sheet.concrete })
  k.rod(metal(), [x, .1, z], [x, 1.97, z], .019, { color: '#8b8d88', sides: 8 })
  k.add(new T.TorusGeometry(.03, .009, 5, 12), metal(), { at: [x, 1.94, z], turn: [Math.PI / 2, 0, 0], color: '#5f615c' })
  k.pipe(matte(), [[x, 1.72, z], [x - .1, 1.75, z - .08], [-.2, 1.78, BACK], [x - .06, 1.7, z - .05], [x, 1.68, z]], .004, { color: '#b9a888', sides: 4 })
}

// A low deal stool, and by it the seller's vacuum flask.
function stool(k: Parts, sk: Skins, x: number, z: number) {
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) timber(k, sk.rough, [x + sx * .13, 0, z + sz * .09], [x + sx * .11, .335, z + sz * .075], .03, .03)
  timber(k, sk.rough, [x - .16, .347, z], [x + .16, .347, z], .22, .024)
  for (const sz of [-1, 1]) timber(k, sk.rough, [x - .12, .14, z + sz * .082], [x + .12, .14, z + sz * .082], .025, .018)
  k.add(new T.CylinderGeometry(.045, .05, .26, 14), gloss(), { at: [x + .3, .13, z - .2], color: '#2f6a8a' })
  k.add(new T.CylinderGeometry(.036, .042, .06, 14), metal(), { at: [x + .3, .29, z - .2], color: '#c9c9c2' })
}

// The seller: an old man in a singlet and shorts on the stool, elbows on his knees, a palm fan in his right hand.
// Left out if the cast has not been loaded.
function seller(stand: T.Group, x: number, z: number) {
  try {
    const man = person('elder', { top: '#e4e1d6', bottom: '#4b5058', vest: 'shorts' }), holder = new T.Group(), { bones } = man
    holder.position.set(x, 0, z)
    holder.rotation.y = Math.PI - .3
    holder.add(man.model)
    bones.hips.position.y -= .5
    for (const side of ['L', 'R'] as const) { bones[`hip${side}`].rotation.x = 1.85; bones[`knee${side}`].rotation.x = -1.85; bones[`hip${side}`].rotation.z = side === 'L' ? -.14 : .14 }
    bones.torso.rotation.x = -.26
    bones.head.rotation.set(.12, .3, 0)
    stand.add(holder)
    stand.userData.settle = () => {
      holder.updateMatrixWorld(true)
      const spot = (px: number, py: number, pz: number) => holder.localToWorld(new T.Vector3(px, py, pz))
      man.reach('R', spot(.2, .7, -.4))
      // His left hand lies over his knee, the fingers wrapped across it.
      man.reach('L', spot(-.14, .545, -.4))
      holder.updateMatrixWorld(true)
      man.grip('L', new T.Vector3(1, 0, 0).applyQuaternion(holder.getWorldQuaternion(new T.Quaternion())), new T.Vector3())
      man.close('L', .4)
      man.close('R', .8)
      holder.updateMatrixWorld(true)
      const fan = palmFan(), hand = bones.handR
      hand.updateWorldMatrix(true, false)
      fan.quaternion.copy(hand.getWorldQuaternion(new T.Quaternion()).invert()).multiply(holder.getWorldQuaternion(new T.Quaternion())).multiply(new T.Quaternion().setFromEuler(new T.Euler(-.5, 0, -.3)))
      fan.position.set(0, -.085, 0)
      hand.add(fan)
      man.update(0, .5)
    }
  } catch { /* no cast, no seller */ }
}

export function build(): T.Object3D {
  const k = collector(), skins: Skins = { print: printed(), covers: covers(), rough: rough(), glass: glazing() }
  rack(k, skins)
  table(k, skins)
  papers(k, skins)
  crate(k, skins, .25, .14, .44, .32, .45)
  glassCase(k, skins, .25, .466, .14)
  mast(k, skins)
  stool(k, skins, .72, -.02)
  litter(k, skins)
  const stand = k.done('news-stand')
  const shade = umbrella(skins.rough)
  shade.position.set(POLE[0], 1.95, POLE[1])
  shade.rotation.set(.18, .2, .04)
  stand.add(shade, contactShadow(2.3, 1.3))
  seller(stand, .72, -.02)
  return stand
}
