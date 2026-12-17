import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { box, rod, wire } from '../../../engine/objects'
import { glossy } from '../../../materials/shop-reflection'

export type RadioStyle = 'portable' | 'cassette' | 'valve'
const sizes = { portable: [.26, .16, .075], cassette: [.4, .21, .1], valve: [.36, .23, .17] } as const

// Base at the origin, front faces +Z. Safe to batch.
export function radio(style: RadioStyle = 'portable', color = '#2f2f2c') {
  const g = new T.Group(), [w, h, d] = sizes[style]
  const shell = new T.Mesh(new RoundedBoxGeometry(w, h, d, 2, style === 'valve' ? .02 : .01), glossy({ color, shininess: 40 }, .05))
  shell.position.y = h / 2
  g.add(shell)
  const front = d / 2, silver = '#a9a79b', dark = '#1b1a17'
  function speaker(x: number, y: number, radius: number) {
    rod(g, [x, y, front - .002], [x, y, front + .003], radius, dark, 24)
    for (let i = 1; i < 5; i++) {
      const ring = new T.Mesh(new T.TorusGeometry(radius * i / 4.2, .0013, 4, 26), new T.MeshLambertMaterial({ color: silver }))
      ring.position.set(x, y, front + .004)
      g.add(ring)
    }
  }
  if (style === 'cassette') {
    for (const s of [-1, 1]) speaker(s * w * .33, h * .38, .058)
    box(g, [0, h * .36, front + .002], [.1, .075, .006], dark)
    box(g, [0, h * .36, front + .006], [.07, .035, .002], '#57544b')
    box(g, [0, h * .84, front + .002], [w * .9, .026, .005], silver)
  } else {
    speaker(-w * .22, h * .46, h * .3)
    box(g, [w * .24, h * .68, front + .002], [w * .4, h * .24, .005], '#d9cfa9')
    box(g, [w * .24, h * .68, front + .0055], [.0025, h * .22, .002], '#b3271e')
  }
  for (let i = 0; i < 2; i++) rod(g, [w * (.16 + i * .17), h * .24, front], [w * (.16 + i * .17), h * .24, front + .014], .013, style === 'cassette' ? dark : silver, 14)
  if (style !== 'valve') {
    wire(g, [[-w * .4, h - .01, 0], [-w * .38, h + .045, 0], [w * .38, h + .045, 0], [w * .4, h - .01, 0]], .005, silver)
    rod(g, [w * .42, h, -d * .3], [w * .3, h + .23, -d * .3], .002, '#c7c5ba', 5)
  }
  return g
}
