import * as T from 'three'
import { box, random } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

// A pair of louvred timber shutters folded back on either side of a dark window, in old dark green paint, as above
// the shop fronts in public/references/study-5.jpg. Faces +z; origin at the middle of the window, flat on the wall.
function paint(seed: number) {
  const map = canvasMap(128, 256, c => {
    const r = random(seed)
    c.fillStyle = '#2f4a3a'; c.fillRect(0, 0, 128, 256)
    for (let i = 0; i < 420; i++) {
      c.fillStyle = ['rgba(12,18,14,.35)', 'rgba(150,160,130,.2)', 'rgba(110,70,40,.3)'][i % 3]
      c.fillRect(r() * 128, r() * 256, 1 + r() * 3, 2 + r() * r() * 24)
    }
  })
  return new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: .5, roughness: .8 })
}

export function louvreShutters(width = .5, high = .42, seed = 3) {
  const g = new T.Group(), r = random(seed), green = paint(seed), leaf = width / 2
  box(g, [0, 0, .004], [width, high, .006], '#0d0e0c')
  for (const s of [-1, 1]) {
    const door = new T.Group()
    door.position.set(s * width / 2, 0, .012)
    // Each leaf swings on its outer jamb and has settled at its own angle, its free edge standing off the wall.
    door.rotation.y = -s * (.12 + r() * .25)
    const at = s * leaf / 2
    for (const side of [-1, 1]) box(door, [at + side * (leaf / 2 - .014), 0, .012], [.028, high, .024], green)
    for (const y of [-1, 1]) box(door, [at, y * (high / 2 - .018), .012], [leaf - .056, .036, .022], green)
    for (let y = -high / 2 + .06; y < high / 2 - .04; y += .034) {
      const slat = box(door, [at, y, .012], [leaf - .056, .03, .006], green)
      slat.rotation.x = -.6
    }
    for (const y of [-.3, .3]) box(door, [s * .006, y * high, .026], [.03, .012, .006], '#4a3426')
    g.add(door)
  }
  box(g, [0, -high / 2 - .016, .03], [width + .06, .026, .06], '#6d685c')
  return g
}
