import * as T from 'three'
import { tag } from '../../../../../../engine/tag'
import { box, rod, wire } from '../../../../../../engine/objects'
import { tier } from '../../../../../../engine/quality'
import { aged } from '../../../../../materials/oxidation'
import { windowAircons } from '../../../../../components/household/window-aircon'
import { casement, dryingPole, joistLedge, louvreLeaf, projectingBay, sunEave, rackArm, renderPanel, smallWashing, wallAltar } from '../../../../../components/architecture/enclosed-bay'
import { windowWall } from '../../../../../components/architecture/enclosed-bay/window-wall'
import { bayCenter, bayWidth } from './plan'

// The beige "centre block" of public/references/study-5.jpg: four floors over the eastern bay of the original walk,
// with two bays built out, joist ends, drying racks, windows, a drain pipe and its brackets. Which floors of which
// building these were is not recorded; the photograph's order and shapes are copied, its widths are squeezed to fit
// the bay, and the backs and depths are inferred. Heights are the game's storeys. Everything is above head height.
const bay = 9
export const centreBlockLevels = [4, 5, 6, 7]
export const centreBlockCells = new Set(centreBlockLevels.map(level => bay + ':' + level))

// `wall` is the face of the bay's wall (z), toward the road at smaller z. `floor(level)` is a floor line's height.
export function centreBlock(g: T.Group, wall: number, floor: (level: number) => number) {
  const low = tier === 'low', group = new T.Group(), aircons = windowAircons(low)
  // Turned to face the road, a piece's +x is the photograph's right. u counts that way from the block's left edge.
  group.position.set(bayCenter(bay), 0, wall)
  group.rotation.y = Math.PI
  const left = -bayWidth / 2 + .03
  const at = <O extends T.Object3D>(piece: O, u: number, y: number, z = .026) => {
    piece.position.set(left + u, y, z)
    group.add(piece)
    return piece
  }
  const steel = aged('#5c574c')
  const unit = (u: number, y: number, seed: number, face = 0) => {
    const box3 = aircons(seed, 'dirty')
    box3.scale.set(.74, .74, .62)
    at(box3, u, y, face + .17)
    if (face) {
      // The cooler rests on two angle irons. Keep the feet above the bottom trim.
      const iron = aged('#614737'), foot = y - .185
      for (const x of [left + u - .21, left + u + .21]) {
        box(group, [x, foot - .124, face + .011], [.048, .246, .012], iron)
        box(group, [x, foot - .012, face + .171], [.042, .02, .304], iron)
        rod(group, [x, foot - .22, face + .026], [x, foot - .033, face + .285], .009, iron, 6)
        for (const drop of [.055, .174]) {
          rod(group, [x, foot - drop, face + .018], [x, foot - drop, face + .026], .009, steel, 6)
        }
      }
      return
    }
    for (const s of [-.21, .21]) {
      rod(group, [left + u + s, y - .23, face + .03], [left + u + s, y - .21, face + .34], .012, aged('#4a3426'), 5)
      rod(group, [left + u + s, y - .44, face + .03], [left + u + s, y - .23, face + .3], .01, aged('#4a3426'), 5)
    }
  }
  const [a, b, c, d] = centreBlockLevels.map(floor)
  // Stops short of the floor bands above and below.
  const full = bayWidth - .02
  for (const [i, y] of [b, c, d].entries()) group.add(renderPanel(0, full, y + .106, y + 2.67, 414 + i * 13))

  // Sixth floor: a row of tall windows, an air conditioner, washing on a short rail and cables across the render.
  // Spacing inferred. Leave a strip of render between the last jamb and the cooler.
  const windows = [
    { x: left + .45, width: .42, bars: true },
    { x: left + 1.05, width: .42, bars: true, open: true },
    { x: left + 1.65, width: .5, bars: true },
    { x: left + 2.25, width: .42, bars: false },
  ]
  const wallRow = windowWall(full, .106, 2.67, windows, .86, 1.4, 401)
  wallRow.position.y = a
  group.add(wallRow)
  unit(2.84, a + 1.0, 17)
  at(smallWashing(.55, ['#e8e4da', '#dedbc8', '#e8e4da'], 71), .5, a + .62)
  for (const u of [.34, 1.6, 2.22]) at(rackArm(.5, .34, u !== 1.6), u, a + .72)

  // Keep the pipe chase free at the right edge. Depths are inferred, with the screened
  // enclosure set back from the sunroom. Measure all attachments from the finished faces.
  const back = .026, screenDepth = .64, glassDepth = .72
  const screenFace = back + screenDepth, glassFace = back + glassDepth

  // Lower bay floor: on the left two windows, a tall narrow one, two small red boxes; on the right the screened bay.
  at(casement(.62, .7, 81), .55, b + .98, .026)
  // The white cooler over the left window, between the two red boxes.
  const white = aircons(87, 'clean')
  white.scale.set(.62, .62, .56)
  at(white, .6, b + 2.02, .17)
  for (const s of [-.17, .17]) rod(group, [left + .6 + s, b + 1.74, .03], [left + .6 + s, b + 1.84, .3], .01, aged('#4a3426'), 5)
  at(casement(.17, 1.36, 83, { bars: false }), 1.12, b + .92)
  at(wallAltar(1), .14, b + 1.84)
  at(wallAltar(2), .97, b + 2.02)
  at(projectingBay(1.42, screenDepth, b + .25, b + 2.66, 'screened', 91, true), 2.02, 0, back)
  at(joistLedge(1.22, .34), .67, b + .26, back)
  for (const u of [.25, .72, 1.2]) at(rackArm(.62, .36, u !== .72), u, b + .9)
  at(rackArm(.5, .34), 1.67, b + .98, screenFace + .004)
  at(rackArm(.5, .34), 2.35, b + .98, screenFace + .004)
  at(smallWashing(.42, ['#b8372c', '#6a3a78', '#e8e4da'], 95), .42, b + .72)
  // A wire basket of odds and ends hung on the bay's parapet.
  const basket = new T.Group()
  for (let x = -.24; x <= .241; x += .08) wire(basket, [[x, .14, 0], [x, 0, .02], [x, 0, .17], [x, .14, .19]], .005, steel)
  for (const [y, z] of [[.14, 0], [.14, .19], [.0, .02], [0, .17]]) rod(basket, [-.25, y, z], [.25, y, z], .006, steel, 5)
  for (const [x, w, tone] of [[-.14, .14, '#6a7a5c'], [.02, .12, '#8a5a3a'], [.16, .1, '#9a9484']] as const) box(basket, [x, .075, .095], [w, .12, .12], aged(tone))
  for (const x of [-.2, .2]) {
    box(basket, [x, .173, -.004], [.024, .042, .006], steel)
    box(basket, [x, .149, .004], [.024, .004, .018], steel)
  }
  at(basket, 2.0, b + .78, screenFace + .012)

  // Sunroom floor: shuttered windows and an air conditioner at left, the white glazed bay at right.
  at(casement(.46, 1.28, 101, { open: true }), .34, c + .88)
  at(casement(.34, 1.28, 103), .92, c + .88)
  unit(.34, c + .42, 29)
  at(projectingBay(1.52, glassDepth, c + .25, c + 2.66, 'glazed', 111, true), 1.97, 0, back)
  unit(2.02, c + .75, 41, glassFace)

  // Top floor: the drain pipe with its grey vent hood, a steel bracket arm and the cables that cross the wall.
  at(casement(.56, 1.2, 121), .45, d + .96)
  at(casement(.56, 1.2, 123), 2.25, d + .96)
  const pipe = aged('#8e8a7a'), px = left + 1.3
  rod(group, [px, c + 2.74, .09], [px, d + 2.62, .09], .05, pipe, 12)
  for (const y of [c + 2.85, d + .55, d + 1.6, d + 2.45]) {
    rod(group, [px, y, .09], [px, y + .09, .09], .061, pipe, 12)
    box(group, [px, y + .045, .035], [.17, .035, .02], aged('#3a352e'))
  }
  const hood = new T.Mesh(new T.CylinderGeometry(.09, .15, .17, 14), aged('#77786f'))
  at(hood, 1.3, d + .9, .21)
  rod(group, [px, d + .84, .09], [px, d + .86, .2], .035, pipe, 8)
  // The angled bracket arm: two steel angles meeting out from the wall, on their plates.
  const arm = aged('#35322c'), bx = left + 1.52
  rod(group, [bx, d + 1.55, .03], [bx + .28, d + 1.86, .62], .019, arm, 6)
  rod(group, [bx, d + 2.02, .03], [bx + .28, d + 1.86, .62], .012, arm, 6)
  for (const y of [1.55, 2.02]) box(group, [bx, d + y, .036], [.09, .14, .016], arm)
  for (const [y0, y1, u0, u1] of [
    [d + 2.6, d + 1.3, .25, 1.75], [d + 2.3, d + 1.6, .05, 1.2],
    [a + 2.56, a + 2.42, .1, 1.35], [a + .55, a + .16, .2, 1.5],
  ]) {
    wire(group, [[left + u0, y0, .05], [left + (u0 + u1) / 2, (y0 + y1) / 2 - .09, .19], [left + u1, y1, .06]], .008, '#171613')
    for (const [u, y] of [[u0, y0], [u1, y1]]) rod(group, [left + u, y, .027], [left + u, y, .06], .012, arm, 6)
  }
  // Sun eaves over the upper windows and the shutters folded back from them.
  at(sunEave(.64, .46, 131), .34, c + 2.27, .026)
  at(sunEave(.46, .42, 132), .92, c + 2.25, .026)
  at(sunEave(1.38, .44, 133), .75, a + 2.36, .026)
  at(sunEave(.68, .44, 134), .45, d + 2.3, .026)
  at(louvreLeaf(.15, 1.2, -1), .73, c + .9, .026)
  at(louvreLeaf(.24, 1.2, 1), 2.55, d + .98, .026)
  // Long poles run out from between the windows, a few things still out on them.
  const poles: [number, number, number, number, string[]][] = [
    [.14, a + .52, 1.0, -.08, ['#d9d5c8', '#59636e']], [1.33, a + .46, .9, 0, ['#e4e0d4']],
    [1.97, a + .58, .75, 0, []], [1.16, b + .56, .85, -.16, ['#8d9aa0', '#e1ddd0']],
    [.05, c + .3, .8, -.02, ['#b9aa93']], [.66, c + .44, .95, .14, []], [1.9, d + .62, .8, .18, ['#e4e0d4', '#7a3b34']],
  ]
  poles.forEach(([u, y, reach, lean, cloth], i) => at(dryingPole(reach, lean, cloth, 140 + i), u, y))
  // Thin brackets stepped along the walls, each tied back to the one above.
  for (const [u, y, pale] of [[.74, a + .5, true], [2.529, a + .66, false], [3.16, a + .6, true], [.6, c + .12, false], [1.0, c + .16, true], [.82, d + .56, false], [1.95, d + .66, true]] as const) {
    at(rackArm(.56, .32, pale), u, y)
    // Keep the stays beside the sill noses and clear of the cooler.
    const tie = y < b ? u : u + .14
    rod(group, [left + u, y + .02, .54], [left + tie, y + .42, .032], .004, aged('#4c4a43'), 4)
  }
  // Slack cables and lines from tie to tie, floor after floor.
  for (const [y0, y1, u0, u1, z] of [[a + 2.62, a + 2.39, .06, 3.0, .07], [b + 2.6, b + 2.4, .1, 1.2, .06], [c + .2, c + .04, .08, 1.14, .08], [c + 2.56, c + 2.62, .05, 1.1, .055], [d + .5, d + .34, .1, 3.05, .11]]) {
    wire(group, [[left + u0, y0, z], [left + u0 + (u1 - u0) * .3, (y0 + y1) / 2 - .1, z + .1], [left + u0 + (u1 - u0) * .72, (y0 + y1) / 2 - .07, z + .07], [left + u1, y1, z]], .005, '#1c1b17')
    for (const [u, y] of [[u0, y0], [u1, y1]]) rod(group, [left + u, y, .027], [left + u, y, z], .009, arm, 5)
  }
  // Two struts set back to the wall under the sixth floor ledge.
  for (const u of [.6, 1.5]) rod(group, [left + u, a + .02, .08], [left + u + .5, a + .5, .2], .016, arm, 6)

  g.add(tag(group, 'road-walled-city-block'))
}
