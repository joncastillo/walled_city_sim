import * as T from 'three'
import { box, rod } from '../../../engine/objects'

// A second bed slung above the first: a plank tray on four steel hangers from the ceiling, with a rolled quilt
// and a pillow. Origin under the middle of its boards; rise is the height from there to the ceiling.
export function hungBed(wood: T.Material | string, width = .66, length = 1.7, rise = .65) {
  const g = new T.Group(), steel = '#4f4c44'
  for (let i = 0; i < 5; i++) box(g, [-width / 2 + (i + .5) * width / 5, .012, 0], [width / 5 - .008, .024, length], wood)
  for (const s of [-1, 1]) {
    box(g, [s * (width / 2 + .012), .05, 0], [.024, .1, length + .048], wood)
    box(g, [0, .05, s * (length / 2 + .012)], [width, .1, .024], wood)
    for (const x of [-1, 1]) {
      rod(g, [x * (width / 2 + .012), .08, s * (length / 2 - .1)], [x * (width / 2 + .012), rise, s * (length / 2 - .1)], .009, steel, 6)
      rod(g, [x * (width / 2 + .012), rise - .015, s * (length / 2 - .1)], [x * (width / 2 + .012), rise, s * (length / 2 - .1)], .03, steel, 8)
    }
  }
  box(g, [0, .055, .06], [width - .05, .06, length - .3], '#b9ae8e')
  const roll = new T.Mesh(new T.CylinderGeometry(.085, .085, width - .08, 18), new T.MeshStandardMaterial({ color: '#8a4a44', roughness: .9 }))
  roll.rotation.z = Math.PI / 2
  roll.scale.z = 1.15
  roll.position.set(0, .16, -length / 2 + .42)
  g.add(roll)
  box(g, [0, .115, length / 2 - .2], [width - .2, .06, .24], '#d8cfb6')
  return g
}
