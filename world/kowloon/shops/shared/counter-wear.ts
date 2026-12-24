import * as T from 'three'
import { box, random, rod, wire } from '../../../../engine/objects'

// The fittings that show the counter was a drinks freezer: lid seam and pulls, lock, motor grille, feet and rust.
export function freezerFittings(g: T.Group) {
  const chrome = new T.MeshStandardMaterial({ color: '#b9bcb4', roughness: .3, metalness: .85, envMapIntensity: .8 })
  const front = 1.29, west = 2.735, r = random(5512)
  // Rubber seal under the top and bright corner trims.
  box(g, [3.29, .775, front - .0036], [1.1, .014, .006], '#2a2a26')
  for (const x of [west - .002, 3.847]) for (const z of [front - .002, 1.652]) box(g, [x, .45, z], [.016, .775, .016], chrome)
  wire(g, [[3.66, .735, front], [3.66, .735, front - .032], [3.78, .735, front - .032], [3.78, .735, front]], .008, chrome)
  rod(g, [3.56, .72, front], [3.56, .72, front - .016], .018, chrome, 16)
  box(g, [3.56, .72, front - .017], [.004, .018, .002], '#1c1a16')
  // Motor compartment grille on the end toward the window.
  box(g, [west - .004, .2, 1.47], [.006, .25, .28], '#3a3c36')
  for (let i = 0; i < 9; i++) box(g, [west - .01, .09 + i * .027, 1.47], [.008, .009, .262], '#9aa09a')
  for (const x of [2.8, 3.78]) for (const z of [1.33, 1.61]) {
    rod(g, [x, 0, z], [x, .05, z], .024, '#1c1b18', 12)
    rod(g, [x, .044, z], [x, .066, z], .033, chrome, 12)
  }
  // Rust blisters along the bottom edge, where mop water reaches.
  for (let i = 0; i < 44; i++) {
    const spot = new T.Mesh(new T.CircleGeometry(.006 + r() ** 3 * .022, 7), new T.MeshLambertMaterial({ color: i % 3 ? '#6e3d1e' : '#8c5526' }))
    spot.position.set(2.76 + r() * 1.06, .066 + r() ** 2 * .1, front - .0012 - i * .00001)
    spot.rotation.set(0, Math.PI, r() * 3)
    spot.scale.y = .6 + r() * .9
    g.add(spot)
  }
}
