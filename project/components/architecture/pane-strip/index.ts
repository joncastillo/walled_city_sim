import * as T from 'three'
import { box, random, rod } from '../../../../engine/objects'
import { aged } from '../../../materials/oxidation'
import { pebbled } from '../../../materials/pebbled-glass'

// A tall narrow steel window of stacked panes of patterned glass, lit from behind (study-14). It faces +z,
// is centred on x = 0, its foot is at y = 0 and its back is at z = 0; it stands .032 proud.
export function paneStrip(o: T.Object3D, { width = .46, height = 1.5, panes = 3, seed = 41 } = {}) {
  const r = random(seed), steel = aged('#2c2219'), rust = aged('#5a3218'), bar = .042, step = (height - bar) / panes
  const putty = new T.MeshStandardMaterial({ color: '#6d685a', roughness: .92 })
  for (const s of [-1, 1]) box(o, [s * (width - bar) / 2, height / 2, .016], [bar, height, .032], steel)
  for (let i = 0; i <= panes; i++) box(o, [0, bar / 2 + i * step, .015], [width - 2 * bar, bar, .03], steel)
  for (let i = 0; i < panes; i++) {
    const y = bar / 2 + (i + .5) * step, wide = width - 2 * bar, high = step - bar
    const glass = pebbled(r, i ? .28 : .1, i ? .24 : .13, wide, high)
    const pane = new T.Mesh(new T.PlaneGeometry(wide, high), glass)
    pane.position.set(0, y, .008)
    o.add(pane)
    for (const s of [-1, 1]) {
      rod(o, [s * (wide / 2 - .005), y - high / 2 + .008, .014], [s * (wide / 2 - .005), y + high / 2 - .008, .014], .005, putty, 6)
      rod(o, [-wide / 2 + .012, y + s * (high / 2 - .005), .014], [wide / 2 - .012, y + s * (high / 2 - .005), .014], .005, putty, 6)
    }
  }
  for (const s of [-1, 1]) for (let i = 0; i <= panes; i++) rod(o, [s * (width - bar) / 2, bar / 2 + i * step, .032], [s * (width - bar) / 2, bar / 2 + i * step, .037], .007, rust, 8)
}
