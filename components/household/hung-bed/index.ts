import { asCloth } from '../../../materials/grain'
import * as T from 'three'
import { box, rod, paint, random } from '../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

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
  // A thick mattress under a patterned quilt that hangs a little over the rails.
  box(g, [0, .085, .02], [width - .04, .12, length - .12], '#b9ae8e')
  const quilt = new T.MeshStandardMaterial({ map: canvasMap(128, 256, c => {
    c.fillStyle = '#cfc6a8'
    c.fillRect(0, 0, 128, 256)
    const r = random(77)
    for (let i = 0; i < 260; i++) {
      c.fillStyle = ['#7a5a4a', '#4a6a5a', '#8a7a3a', '#5a5a6a'][i % 4]
      c.beginPath()
      c.arc(r() * 128, r() * 256, 1.5 + r() * 4, 0, Math.PI * 2)
      c.fill()
    }
  }), roughness: .95 })
  asCloth(quilt)
  box(g, [0, .152, -.12], [width - .02, .025, length * .7], quilt)
  for (const s of [-1, 1]) box(g, [s * (width / 2 + .028), .09, -.12], [.008, .14, length * .7], quilt)
  const roll = new T.Mesh(new T.CylinderGeometry(.085, .085, width - .08, 18), paint('#8a4a44'))
  roll.rotation.z = Math.PI / 2
  roll.scale.z = 1.15
  roll.position.set(0, .23, -length / 2 + .2)
  g.add(roll)
  box(g, [0, .18, length / 2 - .2], [width - .2, .08, .26], '#d8cfb6')
  return g
}
