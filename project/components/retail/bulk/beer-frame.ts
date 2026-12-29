import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

type Part = (shape: T.BufferGeometry, x: number, y: number, z: number, yaw?: number) => void

// Provisional fit in metres for the shop's 420 x 290 mm case. The posts carry the
// next case above the caps. Leave the corners of the deck clear for their feet.
export function beerFrame(part: Part, long: T.BufferGeometry, short: T.BufferGeometry) {
  const rail = (w: number, h: number, d: number, radius: number, x: number, y: number, z: number) =>
    part(new RoundedBoxGeometry(w, h, d, 1, radius), x, y, z)

  for (const side of [-1, 1]) {
    part(long.clone(), 0, .0203, side * .1405 - .003)
    part(short.clone(), side * .2055 - .003, .0203, 0, Math.PI / 2)
    for (const [y, height, depth] of [[.011, .018, .014], [.208, .014, .016]]) {
      rail(.3816, height, depth, .003, 0, y, side * (.147 - depth / 2))
      rail(depth, height, .2516, .003, side * (.212 - depth / 2), y, 0)
    }
    for (const end of [-1, 1]) {
      // A wider stacking pad above the shoulders, with a step under its lip.
      const x = side * .2005, z = end * .1355
      rail(.019, .234, .019, .003, x, .1174, z)
      rail(.022, .005, .022, .0015, x, .2371, z)
      rail(.026, .0098, .026, .002, x, .2447, z)
      rail(.003, .12, .006, .001, side * .2117, .082, end * .039)
      rail(.005, .176, .003, .001, end * .145, .11, side * .1467)
    }
    // Hand grip and the ledge below the three upper vents.
    rail(.005, .006, .14, .002, side * .2127, .155, 0)
    rail(.005, .005, .14, .002, side * .2127, .1975, 0)
    rail(.196, .005, .003, .001, 0, .103, side * .1467)
    rail(.004, .073, .003, .001, side * .097, .064, .1467)
  }
  rail(.196, .004, .003, .001, 0, .025, .1467)

  const deck = new T.Shape()
  deck.moveTo(-.1835, -.1327)
  deck.lineTo(.1835, -.1327)
  deck.lineTo(.1977, -.1185)
  deck.lineTo(.1977, .1185)
  deck.lineTo(.1835, .1327)
  deck.lineTo(-.1835, .1327)
  deck.lineTo(-.1977, .1185)
  deck.lineTo(-.1977, -.1185)
  deck.closePath()
  const base = new T.ExtrudeGeometry(deck, { depth: .012, bevelEnabled: false })
  part(base.rotateX(-Math.PI / 2), 0, .002, 0)

  // Stop each cross web short of the continuous webs. The dipped edges
  // leave more of the paper visible through the lower slots.
  for (let i = -2; i <= 2; i++) rail(.003, .072, .265, .001, i * .066, .0502, 0)
  const web = new T.Shape()
  web.moveTo(-.0313, 0)
  web.lineTo(.0313, 0)
  web.lineTo(.0313, .072)
  web.bezierCurveTo(.017, .072, .021, .046, 0, .046)
  web.bezierCurveTo(-.021, .046, -.017, .072, -.0313, .072)
  web.closePath()
  const divider = new T.ExtrudeGeometry(web, { depth: .003, bevelEnabled: false, curveSegments: 4 })
  for (let row = -1; row <= 1; row++) {
    for (let col = 0; col < 6; col++) part(divider.clone(), (col - 2.5) * .066, .0142, row * .066 - .0015)
  }
  divider.dispose()
}
