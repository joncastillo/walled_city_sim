import * as T from 'three'
import { random, rod, wire } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { contactShadow } from '../../vehicles/contact-shadow'
import { chipped, plain, softBox } from '../worn-kit'
import { tabletop } from './top'
import { supper } from './tableware'

// The bare plywood under a top: long grain, knots, old glue and the ring where a pot was once stood on it.
let under: T.MeshStandardMaterial | undefined
const plywood = () => under ??= new T.MeshStandardMaterial({ roughness: .86, map: canvasMap(512, 512, c => {
  const r = random(419)
  c.fillStyle = '#94714a'; c.fillRect(0, 0, 512, 512)
  for (let i = 0; i < 260; i++) {
    c.fillStyle = i % 3 ? 'rgba(68,42,20,.2)' : 'rgba(208,172,120,.2)'
    c.fillRect(r() * 560 - 48, r() * 512, 40 + r() * 260, .6 + r() * 2.4)
  }
  // Darkest round the rim, where it is carried.
  const rim = c.createRadialGradient(256, 256, 150, 256, 256, 256)
  rim.addColorStop(0, 'rgba(48,30,16,0)'); rim.addColorStop(1, 'rgba(48,30,16,.62)')
  c.fillStyle = rim; c.fillRect(0, 0, 512, 512)
  c.strokeStyle = 'rgba(44,28,14,.3)'; c.lineWidth = 7
  c.beginPath(); c.arc(318, 196, 74, .4, 5.6); c.stroke()
  for (let i = 0; i < 40; i++) {
    c.fillStyle = `rgba(46,28,12,${.15 + r() * .35})`
    c.beginPath(); c.ellipse(r() * 512, r() * 512, 1 + r() * 7, 1 + r() * 3, r() * 3, 0, Math.PI * 2); c.fill()
  }
}) })

// The same table folded and stood on its rim: its underside faces +Z with the legs flat against it, and the rubber
// feet stick up past the top of the rim. The origin is on the floor under the board's middle.
export function foldedTable(color = '#8a3524') {
  const g = new T.Group(), steel = chipped('#989890'), dark = chipped('#5a564c'), rubber = plain('#201f1d', .9), mid = .319
  const board = new T.Mesh(new T.CylinderGeometry(.308, .308, .018, 48).rotateX(Math.PI / 2), tabletop(color))
  const back = new T.Mesh(new T.CircleGeometry(.302, 48), plywood())
  const band = new T.Mesh(new T.TorusGeometry(.31, .0085, 8, 64), steel)
  board.position.y = band.position.y = back.position.y = mid
  back.position.z = .0095
  g.add(board, back, band)
  // The two cross frames lie side by side, one a little over the other, each with its foot rail.
  for (const [x, z, low, high] of [[.165, .022, .09, .73], [.132, .04, .13, .69]]) {
    for (const s of [-1, 1]) {
      wire(g, [[s * x, low, z], [s * x, low + .04, z + .004], [s * x, high - .06, z + .004], [s * x, high, z]], .0105, steel)
      rod(g, [s * x, high - .01, z], [s * x, high + .03, z], .015, rubber, 12)
      softBox(g, [s * x, low, (z + .009) / 2], [.03, .05, z - .005], dark)
    }
    rod(g, [-x, high - .05, z], [x, high - .05, z], .008, steel, 10)
    rod(g, [-x, low + .03, z], [x, low + .03, z], .008, steel, 10)
  }
  // The pins the frames turn on.
  for (const s of [-1, 1]) rod(g, [s * .12, .39, .032], [s * .177, .39, .032], .0065, dark, 8)
  return g
}

// A small round folding table on crossed tube legs, its top at 0.68 m, laid for supper unless told otherwise.
export function foldingTable(color = '#8a3524', laid = true) {
  const g = new T.Group(), steel = chipped('#989890'), rubber = plain('#201f1d', .9), top = .68
  const board = new T.Mesh(new T.CylinderGeometry(.308, .308, .018, 48), tabletop(color))
  board.position.y = top - .009
  g.add(board)
  // The rolled steel band round the board.
  const band = new T.Mesh(new T.TorusGeometry(.31, .0085, 8, 64), steel)
  band.rotation.x = Math.PI / 2
  band.position.y = top - .01
  g.add(band)
  // Two cross frames, one inside the other, pinned through where they cross.
  for (const [i, z] of [-.165, .165].entries()) for (const [j, lean] of [1, -1].entries()) {
    const at = z + (j ? -.026 * Math.sign(z) : 0)
    wire(g, [[-.232 * lean, .016, at], [-.205 * lean, .048, at], [.172 * lean, top - .062, at], [.198 * lean, top - .032, at]], .0105, steel)
    rod(g, [-.232 * lean, 0, at], [-.214 * lean, .034, at], .015, rubber, 12)
    if (!j) rod(g, [0, .327, z + .014 * Math.sign(z)], [0, .327, z - .04 * Math.sign(z)], .0075, chipped('#5a564c'), 10)
    softBox(g, [.19 * lean, top - .027, at], [.05, .018, .032], i ? steel : chipped('#5a564c'))
  }
  for (const [x, y, z] of [[-.214, .034, .165], [.214, .034, .139], [-.194, top - .036, .139], [.194, top - .036, .165]])
    rod(g, [x, y, -z], [x, y, z], .008, steel, 10)
  g.add(contactShadow(.66, .52, .003))
  if (!laid) return g
  const food = supper()
  food.position.y = top
  g.add(food)
  return g
}
