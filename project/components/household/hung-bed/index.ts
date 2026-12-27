import * as T from 'three'
import { box, rod } from '../../../../engine/objects'
import { plain } from '../worn-kit'
import { pad } from './pad'
import { print } from './cloth'
import { hanger } from './hangers'

// A second bed slung above the first: a plank tray on four steel hangers from the ceiling, with a mattress, a
// quilt, a rolled blanket and a pillow. Origin under the middle of its boards; rise is the height from there to
// the ceiling. quilted false leaves the mattress bare, for a bed that lays its own cover.
export function hungBed(wood: T.Material | string, width = .66, length = 1.7, rise = .65, quilted = true) {
  const g = new T.Group(), nail = plain('#2e2a24', .5, .7)
  for (let i = 0; i < 5; i++) box(g, [-width / 2 + (i + .5) * width / 5, .012, 0], [width / 5 - .008, .024, length], wood)
  for (const s of [-1, 1]) {
    box(g, [s * (width / 2 + .012), .05, 0], [.024, .1, length + .048], wood)
    box(g, [0, .05, s * (length / 2 + .012)], [width, .1, .024], wood)
    // Nails through the end boards into the side rails.
    for (const x of [-1, 1]) for (const y of [.026, .076])
      rod(g, [x * (width / 2 - .014), y, s * (length / 2 + .023)], [x * (width / 2 - .014), y, s * (length / 2 + .027)], .006, nail, 8)
    for (const x of [-1, 1]) hanger(g, x * (width / 2 + .012), s * (length / 2 - .1), rise)
  }
  // A thick mattress under the quilt, which hangs a little over the rails in folds.
  pad(g, [0, .085, .02], [width - .04, .12, length - .12], print('ticking'), .035, .004, 1)
  if (quilted) pad(g, [0, .152, -.12], [width - .02, .025, length * .7], print('peony'), .012, .0075, 4)
  for (const s of quilted ? [-1, 1] : []) {
    const flap = pad(g, [s * (width / 2 + .028), .09, -.12], [.008, .14, length * .7], print('peony'), .003, 0, 2)
    const at = flap.geometry.attributes.position
    for (let i = 0; i < at.count; i++) {
      const y = at.getY(i), z = at.getZ(i), loose = .5 - y / .14
      // Folds stand out from the rail, never into it.
      at.setX(i, at.getX(i) + s * loose * (.011 + .008 * Math.sin(z * 27 + s) + .003 * Math.sin(z * 61)))
      at.setY(i, y + loose * .016 * Math.sin(z * 17 + s * 2))
    }
    flap.geometry.computeVertexNormals()
  }
  // A blanket rolled tight at the foot and tied with tape, its spiral showing at the ends.
  const roll = new T.Group()
  const body = new T.Mesh(new T.CylinderGeometry(.078, .078, width - .1, 28, 1, true), print('roll'))
  body.rotation.z = Math.PI / 2
  roll.add(body)
  for (const s of [-1, 1]) {
    const points = Array.from({ length: 60 }, (_, i) => {
      const t = i / 59, a = t * Math.PI * 6
      return new T.Vector3(s * (width / 2 - .056), Math.sin(a) * .07 * t, Math.cos(a) * .07 * t)
    })
    roll.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points), 80, .008, 5), print('roll')))
    const end = new T.Mesh(new T.CircleGeometry(.078, 28), plain('#2c3b30', .95))
    end.rotation.y = s * Math.PI / 2
    end.position.x = s * (width / 2 - .058)
    roll.add(end)
    const tape = new T.Mesh(new T.TorusGeometry(.08, .006, 6, 32), plain('#c9bd9c', .9))
    tape.rotation.y = Math.PI / 2
    tape.position.x = s * width * .2
    roll.add(tape)
  }
  roll.position.set(0, .236, -length / 2 + .2)
  g.add(roll)
  pad(g, [0, .18, length / 2 - .2], [width - .2, .08, .26], print('pillow'), .04, .004, 7)
  return g
}
