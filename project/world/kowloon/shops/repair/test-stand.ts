import * as T from 'three'
import { contactShadow } from '../../../../components/vehicles/contact-shadow'
import { box, rod, wire } from '../../../../../engine/objects'
import { reclaimed } from '../../../../materials/reclaimed'

// The set on test stands on a low wooden stool of a stand, so its screen is seen over the screwdriver rack, with
// its mains lead plugged into the switch board and the aerial coax run up the wall to the roof. Stall frame; the
// bench top is at y .845 and `set` must already hold its place and yaw.
export function testStand(g: T.Group, set: T.Group) {
  const wood = reclaimed(3), stand = new T.Group()
  stand.position.set(set.position.x, 0, set.position.z)
  stand.rotation.y = set.rotation.y
  g.add(stand)
  // Two cheeks, a back stretcher and the top board, just clear of the bench film.
  const foot = .8462, tall = .1, thick = .018, top = foot + tall + .0002 + thick
  for (const s of [-1, 1]) {
    box(stand, [s * .2, foot + tall / 2, -.005], [.022, tall, .23], wood)
    const shade = contactShadow(.07, .29, foot + .0003)
    shade.position.x = s * .2
    stand.add(shade)
  }
  box(stand, [0, foot + .06, -.09], [.376, .045, .014], wood)
  box(stand, [0, top - thick / 2, -.002], [.46, thick, .25], wood)
  for (const x of [-.2, .2]) rod(stand, [x, top - thick / 2, .123], [x, top - thick / 2, .1245], .0042, '#5a4a38', 10)
  const bearing = contactShadow(.5, .3, top + .0006)
  stand.add(bearing)
  set.position.y = top + .0006

  set.updateMatrix()
  const at = (x: number, y: number, z: number) => new T.Vector3(x, y, z).applyMatrix4(set.matrix).toArray()
  // Mains: out of the grommet, down behind the stand, along the back of the bench and up into the plug.
  wire(g, [at(-.129, .124, -.214), at(-.129, .07, -.235), [4.27, .9, -5.272], [4.36, .852, -5.27], [4.52, .856, -5.272],
    [4.595, .92, -5.29], [4.622, .962, -5.299], [4.622, .979, -5.302]], .004, '#1b1815')
  // Aerial: a plug in the socket, then brown coax clipped up the wall past the clocks.
  rod(g, at(.12, .136, -.214), at(.12, .136, -.234), .0075, '#b9b5a8', 12)
  wire(g, [at(.12, .136, -.234), at(.13, .11, -.26), [4.54, 1.14, -5.27], [4.562, 1.3, -5.312], [4.556, 1.75, -5.313], [4.566, 2.2, -5.312], [4.56, 2.49, -5.314]], .0035, '#3b2a20')
  for (const y of [1.34, 1.82, 2.3]) box(g, [4.56, y, -5.314], [.018, .006, .01], '#8a857a')
}
