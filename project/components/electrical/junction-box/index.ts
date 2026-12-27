import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { aged } from '../../../materials/oxidation'
import { canvasMap } from '../../../materials/canvas-map'
import { random, rod, wire } from '../../../../engine/objects'

// A painted iron junction box in metres, centred on the origin. The screwed cover faces +z; the back is at -d/2.
// Cable glands leave the two short ends; `tails` adds loose flex drooping from the lower edge.
// `label: false` leaves the cover plain, where nothing records what was written on it.
export function junctionBox(w: number, h: number, d: number, { tone = '#5d6254', seed = 4, tails = 0, label: marked = true } = {}) {
  const g = new T.Group(), r = random(seed)
  const body = aged(tone), rim = aged('#77715f'), rust = aged('#73482c')
  const slab = (x: number, y: number, z: number, sx: number, sy: number, sz: number, material: T.Material) => {
    const m = new T.Mesh(new RoundedBoxGeometry(sx, sy, sz, 2, Math.min(sx, sy, sz) * .3), material)
    m.position.set(x, y, z)
    g.add(m)
    return m
  }
  slab(0, 0, -d * .06, w, h, d * .88, body)
  // Gasket lip and a cover plate standing on it.
  slab(0, 0, d * .39, w * .96, h * .94, d * .06, new T.MeshStandardMaterial({ color: '#1e1b17', roughness: .8 }))
  slab(0, 0, d * .45, w * .93, h * .9, d * .1, rim)
  const screw = Math.min(w, h) * .05
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
    const x = sx * w * .4, y = sy * h * .36
    rod(g, [x, y, d * .5], [x, y, d * .5 + screw * .6], screw, rust, 10)
    slab(x, y, d * .5 + screw * .65, screw * 1.5, screw * .26, screw * .2, body).rotation.z = r() * 3
  }
  const map = canvasMap(256, 128, c => {
    c.fillStyle = '#b9ad86'; c.fillRect(0, 0, 256, 128)
    c.fillStyle = '#3a2d1c'; c.textAlign = 'center'
    c.font = 'bold 46px "KaiTi", "Noto Serif CJK TC", serif'; c.fillText('\u96fb\u7dda\u7bb1', 128, 56)
    c.font = '30px Arial'; c.fillText('No. ' + (100 + seed * 37 % 800), 128, 104)
    for (let i = 0; i < 400; i++) { c.fillStyle = i % 3 ? '#5a3c1c44' : '#e8dfc055'; c.fillRect(r() * 256, r() * 128, 1 + r() * 7, 1 + r() * 4) }
  })
  const long = Math.min(w, h * 1.6)
  const label = new T.Mesh(new T.PlaneGeometry(long * .42, long * .21), new T.MeshStandardMaterial({ map, roughness: .6 }))
  label.position.set(0, 0, d * .5 + .001); label.rotation.z = (r() - .5) * .07
  if (marked) g.add(label)
  // Glands with their locknuts on both ends.
  const gland = Math.min(h, d) * .14
  for (const side of [-1, 1]) for (const k of [-.22, .22]) {
    const y = k * h
    rod(g, [side * w / 2, y, 0], [side * (w / 2 + gland * .5), y, 0], gland * 1.3, rust, 6)
    rod(g, [side * (w / 2 + gland * .5), y, 0], [side * (w / 2 + gland * 1.5), y, 0], gland, rim, 14)
  }
  // Two lugs hold it to whatever it hangs from.
  for (const side of [-1, 1]) slab(side * w * .3, h / 2 + h * .06, -d * .4, w * .12, h * .18, d * .12, rim)
  for (let i = 0; i < tails; i++) {
    const x = (r() - .5) * w * .7, fall = .1 + r() * .22, sway = (r() - .5) * .14
    wire(g, [[x, -h / 2, d * .1], [x + sway * .3, -h / 2 - fall, d * .2], [x + sway, -h / 2 - fall * .55, 0], [x + sway * 1.4, -h / 2 - fall * .9, -d * .3]], .004 + r() * .003, ['#242320', '#5a2a1e', '#77705c'][i % 3])
  }
  return g
}
