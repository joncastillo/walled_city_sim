import * as T from 'three'
import { curtainedArches } from '../../../../components/architecture/curtained-arches'
import { raisedLetters } from '../../../../components/signs/raised-letters'
import { wallClock } from '../../../../components/household/wall-clock'
import { lacquer, plain, softBox } from '../../../../components/household/worn-kit'
import { box, wire } from '../../../../../engine/objects'
import { tag } from '../../../../../engine/tag'

// The clinic's upper room and name board (cutout clinic-4, after P17), on the back wall of the double-height shop.
// Street metres. It takes the place of the model's white frames, flat curtains and dial (index.ts).
const wall = .357, middle = 15.15

export function upperRoom() {
  const g = new T.Group()
  const arches = curtainedArches({
    bays: [[-2.585, -.907], [-.833, .833], [.907, 2.585]],
    sill: 3.42, spring: 4.34, crown: 4.72, head: 4.92, ends: [-3.06, 3.06],
  })
  arches.position.set(middle, 0, wall)
  g.add(tag(arches, 'shop-dentist-fittings'))
  // A gilt-rimmed clock hangs over the first post, running a few minutes fast.
  const clock = wallClock('round', '#d8b664', { drift: 4 })
  clock.scale.setScalar(2.1)
  clock.position.set(middle - .87, 4.52, wall + .215)
  clock.userData.live = true
  g.add(tag(clock, 'shop-dentist-dial'))
  g.add(tag(nameBoard(), 'shop-dentist-name-board'))
  return g
}

// Keep the model's painted face. The rail profile and hardware are estimates.
function nameBoard() {
  const trim = new T.Group()
  const left = 13.41, right = 17.79, bottom = 2.55, top = 3.31, face = .685
  const cx = (left + right) / 2, cy = (bottom + top) / 2
  const width = right - left, height = top - bottom, gap = .001
  const back = wall + gap, front = face - .012
  box(trim, [cx, cy, (back + front) / 2], [width, height, front - back], '#8d8878')

  const timber = lacquer('#763f29', .43)
  const bead = lacquer('#925335', .32)
  const rail = .064, depth = .06, lip = face + .018
  const z = lip - depth / 2, beadZ = lip + gap + .006
  const ends = [left - gap - rail / 2, right + gap + rail / 2]
  for (const x of ends) {
    softBox(trim, [x, cy, z], [rail, height, depth], timber, .004)
    const inner = x + Math.sign(cx - x) * .015
    softBox(trim, [inner, cy, beadZ], [.018, height, .012], bead, .005)
  }

  // Shallow brass domes sit on the flat outside the raised moulding.
  const dome = new T.SphereGeometry(.011, 16, 6, 0, Math.PI * 2, 0, Math.PI / 2)
  dome.scale(1, .55, 1)
  dome.rotateX(Math.PI / 2)
  for (const side of [-1, 1]) {
    const y = cy + side * (height / 2 + gap + rail / 2)
    softBox(trim, [cx, y, z], [width + 2 * (rail + gap), rail, depth], timber, .004, 1.2)
    softBox(trim, [cx, y - side * .015, beadZ], [width + .084, .018, .012], bead, .005, 1.2)
    for (const x of [...ends, cx]) {
      const cap = new T.Mesh(dome, plain('#ad9059', .42, .65))
      cap.position.set(x, y + side * .011, lip + gap)
      trim.add(cap)
    }
  }

  // P17 flex. Pass below the sill, then turn up beyond its front edge.
  const over = top + gap + rail + .007
  wire(trim, [
    [right + .28, 3.312, wall + .008], [right + .22, 3.312, .55],
    [right + .16, 3.33, .635], [right + .1, over, .675],
    [right, over + .003, .678], [right - .38, over, .672],
    [right - .46, over + .003, .654], [right - .5, over, .618],
    [right - .5, 3.353, .611], [right - .5, top + .002, .611],
  ], .006, '#b3ab92')
  return trim
}

// Stand the painted characters off the board. Runs once the model is in the scene.
export function liftName(dentist: T.Group) {
  let face: T.Mesh | undefined
  dentist.traverse(o => {
    const m = (o as T.Mesh).material as T.Material | undefined
    if (m?.name.startsWith('tex_clinic_name2')) face = o as T.Mesh
  })
  if (face) face.parent!.add(tag(raisedLetters(face), 'shop-dentist-name-board'))
}
