import * as T from 'three'
import { box, random, rod } from '../../../../../engine/objects'
import { repaint } from '../../../../materials/painted'

// Cigarettes are also sold one at a time: a glass of loose sticks on the case, matches beside it.
// 'top' is the height of the case's top rail, in its own frame.
export function looseSmokes(cigarettes: T.Group, top = .9214) {
  sticks(cigarettes, [-.19, top, .11])
  for (const [x, y, turn] of [[-.07, .0108, .2], [-.072, .0324, -.15], [-.005, .0108, -.5]]) {
    const matches = matchbox()
    matches.position.set(x, top + y, .12)
    matches.rotation.y = turn
    cigarettes.add(matches)
  }
  priceCard(cigarettes, .14, top, .13)
}

function sticks(parent: T.Group, [x, y, z]: [number, number, number]) {
  const r = random(1907)
  const tobacco = new T.MeshStandardMaterial({ color: '#76532c', roughness: 1 })
  const tip = new T.CircleGeometry(.0033, 10), forward = new T.Vector3(0, 0, 1)
  for (let i = 0; i < 24; i++) {
    // They lean on the inside of the glass, none through it.
    const a = r() * 6.28, d = Math.sqrt(r()) * .022, lean = d * .42
    const foot = new T.Vector3(x + Math.cos(a) * d, y + .0065, z + Math.sin(a) * d)
    const along = new T.Vector3(Math.cos(a) * lean, .082, Math.sin(a) * lean).setLength(.084)
    const join = foot.clone().addScaledVector(along, .3), end = foot.clone().add(along)
    rod(parent, foot.toArray(), join.toArray(), .004, '#c08a4a', 8)
    rod(parent, join.toArray(), end.toArray(), .0039, '#ece7da', 8)
    const cut = new T.Mesh(tip, tobacco)
    cut.position.copy(end).addScaledVector(along, .004)
    cut.quaternion.setFromUnitVectors(forward, along.normalize())
    parent.add(cut)
  }
  // An open tumbler with a thick foot and a rounded lip.
  const profile = [[0, 0], [.034, 0], [.036, .004], [.0375, .054], [.0372, .056], [.036, .0562], [.0352, .055],
    [.0338, .008], [.03, .0062], [0, .0062]]
  const glass = new T.Mesh(new T.LatheGeometry(profile.map(([px, py]) => new T.Vector2(px, py)), 28),
    new T.MeshPhongMaterial({ color: '#d4e2da', transparent: true, opacity: .3, depthWrite: false, shininess: 100 }))
  glass.position.set(x, y, z)
  parent.add(glass)
}

// A wooden-match box, 58 x 21 x 38 mm: a printed sleeve, the tray showing at its ends, a striker down each side.
function matchbox() {
  const g = new T.Group()
  box(g, [0, 0, 0], [.058, .021, .038], '#b8952e')
  box(g, [0, .0108, 0], [.048, .0008, .03], '#a5352a')
  box(g, [0, .0113, 0], [.028, .0004, .014], '#ddd2ae')
  for (const s of [-1, 1]) {
    box(g, [0, 0, s * .0193], [.052, .015, .0006], '#6b4430')
    box(g, [s * .0293, 0, 0], [.0006, .017, .034], '#cbbd98')
    box(g, [s * .0298, .001, 0], [.0004, .011, .03], '#8d7c59')
  }
  return g
}

// Brushed on carton: a painted picture, on board with a strut folded out behind.
function priceCard(parent: T.Group, x: number, top: number, z: number) {
  const card = new T.Group()
  card.position.set(x, top + .0425, z)
  card.rotation.set(-.18, 0, -.03)
  const face = new T.Mesh(new T.PlaneGeometry(.17, .085), new T.MeshLambertMaterial({ emissive: '#1c1a12' }))
  repaint(face, 'cardsmokes')
  face.position.z = .0012
  card.add(face)
  box(card, [0, 0, 0], [.17, .085, .0018], '#9a875f')
  parent.add(card)
  rod(parent, [x, top + .05, z - .0035], [x, top + .002, z - .034], .0016, '#9a875f', 8)
}
