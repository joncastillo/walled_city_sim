import * as T from 'three'
import { curtainedArches } from '../../../../components/architecture/curtained-arches'
import { raisedLetters } from '../../../../components/signs/raised-letters'
import { wallClock } from '../../../../components/household/wall-clock'
import { box, rod, wire } from '../../../../../engine/objects'
import { tag } from '../../../../../engine/tag'

// The clinic's upper room and name board (cutout clinic-4, after P17), on the back wall of the double-height shop.
// Street metres. It takes the place of the model's white frames, flat curtains and dial (index.ts).
const wall = .357, middle = 15.15

export function upperRoom() {
  const g = new T.Group()
  const arches = curtainedArches({ bays: [[-2.585, -.907], [-.833, .833], [.907, 2.585]], sill: 3.42, spring: 4.34, crown: 4.72, head: 4.92, ends: [-3.06, 3.06] })
  arches.position.set(middle, 0, wall)
  g.add(tag(arches, 'shop-dentist-fittings'))
  // A gilt-rimmed clock hangs over the first post, running a few minutes fast.
  const clock = wallClock('round', '#d8b664', { drift: 4 })
  clock.scale.setScalar(2.1)
  clock.position.set(middle - .87, 4.52, wall + .215)
  clock.userData.live = true
  g.add(tag(clock, 'shop-dentist-dial'))
  // The name board's ground and its timber frame, from x 13.41 to 17.79. The painted face is the model's.
  const left = 13.41, right = 17.79, low0 = 2.55, high = 3.31, face = .685
  const timber = new T.MeshStandardMaterial({ color: '#3f1f14', roughness: .28 })
  const trim = new T.Group()
  box(trim, [(left + right) / 2, (low0 + high) / 2, (wall + face) / 2 - .006], [right - left, high - low0, face - wall - .012], '#8d8878')
  for (const y of [low0 - .032, high + .032]) {
    box(trim, [(left + right) / 2, y, face - .012], [right - left + .13, .064, .06], timber)
    rod(trim, [left - .06, y, face + .024], [right + .06, y, face + .024], .012, timber, 10)
  }
  for (const x of [left - .032, right + .032]) box(trim, [x, (low0 + high) / 2, face - .012], [.064, high - low0, .06], timber)
  // Screw caps at the frame's corners and middle.
  for (const x of [left - .032, (left + right) / 2, right + .032]) for (const y of [low0 - .032, high + .032]) rod(trim, [x, y, face + .016], [x, y, face + .04], .011, '#9a8a5a', 10)
  // The flex that P17 shows, run down from the clock's corner along the frame.
  wire(trim, [[right + .28, 3.36, wall + .03], [right + .1, 3.34, face], [right - .05, 3.39, face + .02], [right - .5, 3.36, face + .02]], .006, '#b3ab92')
  g.add(tag(trim, 'shop-dentist-name-board'))
  return g
}

// Stand the painted characters off the board. Runs once the model is in the scene.
export function liftName(dentist: T.Group) {
  let face: T.Mesh | undefined
  dentist.traverse(o => { const m = (o as T.Mesh).material as T.Material | undefined; if (m?.name.startsWith('tex_clinic_name2')) face = o as T.Mesh })
  if (face) face.parent!.add(tag(raisedLetters(face), 'shop-dentist-name-board'))
}
