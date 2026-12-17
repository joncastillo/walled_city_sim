import * as T from 'three'
import { box, rod } from '../../../engine/objects'
import { aged } from '../../../materials/oxidation'
import { painted } from '../../../materials/painted'

// Origin at the foot of the door, front faces +Z. Sizes in metres.
export function steelDoor(width = .9, height = 2.1, finish: 'teal' | 'gate' = 'teal', tint = '#ffffff') {
  const g = new T.Group()
  const skin = painted(finish, tint, 1.25), edge = painted(finish, '#b5b5ae', .7)
  const iron = painted('iron', '#ffffff', .4), brass = aged('#9a8148')
  box(g, [0, height / 2, 0], [width, height, .034], skin)
  // Angle iron welded round the sheet, with two cross rails.
  for (const s of [-1, 1]) box(g, [s * (width / 2 - .021), height / 2, .025], [.042, height, .018], edge)
  for (const y of [.026, height * .36, height * .7, height - .026]) box(g, [0, y, .024], [width - .084, .046, .016], edge)
  for (const y of [.24, height / 2, height - .24]) {
    rod(g, [-width / 2 + .006, y - .058, .042], [-width / 2 + .006, y + .058, .042], .0135, iron, 10)
    box(g, [-width / 2 + .05, y, .0365], [.085, .07, .006], iron)
  }
  // Hasp, staple and padlock.
  const lock = height * .49, side = width / 2 - .1
  box(g, [side - .03, lock, .037], [.2, .048, .007], iron)
  for (const x of [-.11, -.06]) rod(g, [side + x, lock, .04], [side + x, lock, .046], .008, iron, 8)
  const shackle = new T.Mesh(new T.TorusGeometry(.02, .0045, 6, 16, Math.PI), iron)
  shackle.position.set(side + .035, lock - .012, .054)
  g.add(shackle)
  box(g, [side + .035, lock - .039, .054], [.056, .05, .021], brass)
  rod(g, [side + .035, lock - .046, .063], [side + .035, lock - .046, .0655], .005, '#1c1712', 8)
  const grip = height * .58
  for (const y of [-.07, .07]) rod(g, [side, grip + y, .03], [side, grip + y, .075], .007, iron, 8)
  rod(g, [side, grip - .078, .075], [side, grip + .078, .075], .008, iron, 8)
  // Letter box and peephole.
  box(g, [-.07, height * .61, .058], [.25, .17, .062], aged('#a9aaa0'))
  box(g, [-.07, height * .61 + .052, .0905], [.17, .014, .004], '#15120f')
  rod(g, [0, height * .755, .016], [0, height * .755, .026], .012, brass, 12)
  return g
}
