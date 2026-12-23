import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { box, rod, wire } from '../../../engine/objects'
import { shopFinish } from '../../../materials/shop-finish'
import { canvasMap } from '../../../materials/canvas-map'

export type RadioStyle = 'portable' | 'cassette' | 'valve'
const sizes = { portable: [.26, .16, .075], cassette: [.4, .21, .1], valve: [.36, .23, .17] } as const

// The printed tuning scale: two bands of figures under a red pointer.
let scale: T.MeshStandardMaterial | undefined
function dial() {
  if (scale) return scale
  const map = canvasMap(512, 160, c => {
    c.fillStyle = '#e4d8ae'
    c.fillRect(0, 0, 512, 160)
    c.fillStyle = c.strokeStyle = '#2b251b'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    for (const [y, name, marks] of [[46, 'FM', ['88', '92', '96', '100', '104', '108']], [112, 'MW', ['540', '600', '700', '900', '1200', '1600']]] as const) {
      c.font = 'bold 22px Arial, sans-serif'
      c.fillText(name, 30, y)
      marks.forEach((mark, i) => c.fillText(mark, 84 + i * 80, y - 12))
      for (let x = 70; x <= 490; x += 10) c.fillRect(x, y + 6, 2, (x - 70) % 50 ? 9 : 17)
      c.fillRect(70, y + 6, 422, 2)
    }
    c.font = 'italic 18px Georgia, serif'
    c.fillText('Silver Wave  9 transistor', 280, 147)
  })
  return scale = new T.MeshStandardMaterial({ map, roughness: .12, metalness: 0 })
}

// Base at the origin, front faces +Z. Safe to batch.
export function radio(style: RadioStyle = 'portable', color = '#2f2f2c') {
  const g = new T.Group(), [w, h, d] = sizes[style]
  const shell = new T.Mesh(new RoundedBoxGeometry(w, h, d, 2, style === 'valve' ? .02 : .01), shopFinish('mouldplastic', .35, 0, color, .2))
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
    box(g, [w * .24, h * .68, front + .0015], [w * .42, h * .26, .004], shopFinish('zinc', .3, .85))
    const face = new T.Mesh(new T.PlaneGeometry(w * .39, h * .23), dial())
    face.position.set(w * .24, h * .68, front + .0037)
    g.add(face)
    box(g, [w * .24, h * .68, front + .0048], [.0018, h * .21, .001], '#b3271e')
  }
  // Knurled knobs, each with a pointer line.
  const knob = shopFinish('zinc', .32, .85, style === 'cassette' ? '#55524a' : '#e4e2da')
  for (let i = 0; i < 2; i++) {
    const x = w * (.16 + i * .17), y = h * .24
    rod(g, [x, y, front], [x, y, front + .004], .0145, dark, 20)
    const cap = new T.Mesh(new T.CylinderGeometry(.012, .013, .012, 22, 1), knob)
    cap.rotation.x = Math.PI / 2
    cap.position.set(x, y, front + .01)
    g.add(cap)
    box(g, [x, y + .006, front + .0164], [.0018, .009, .001], dark)
  }
  if (style !== 'valve') {
    wire(g, [[-w * .4, h - .01, 0], [-w * .38, h + .045, 0], [w * .38, h + .045, 0], [w * .4, h - .01, 0]], .005, silver)
    rod(g, [w * .42, h, -d * .3], [w * .3, h + .23, -d * .3], .002, '#c7c5ba', 5)
  }
  return g
}
