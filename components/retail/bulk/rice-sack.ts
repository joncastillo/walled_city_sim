import * as T from 'three'
import { canvasMap } from '../../../materials/canvas-map'
import { bakedMap } from '../../../materials/pbr/maps'
import { random } from '../../../engine/objects'
import { contactShadow } from '../../vehicles/contact-shadow'
import { grainHeap } from './grain-heap'

const maps = import.meta.glob<string>('./textures/rice-sack-*.webp', { eager: true, query: '?url', import: 'default' })

const WIDE = .158, DEEP = .128, MOUTH = .15, AROUND = 64
let hessian: T.MeshStandardMaterial | undefined

// The wrap picture carries the cloth's colour and mill stamp, its seam at the back. The weave stands up from a
// small tiling map of its own, so the crisscross holds close up.
function cloth() {
  if (hessian) return hessian
  const weave = canvasMap(128, 128, c => {
    const r = random(61)
    c.fillStyle = '#202020'
    c.fillRect(0, 0, 128, 128)
    for (let x = 0; x < 128; x += 8) for (let y = 0; y < 128; y += 8) {
      const across = (x + y) / 8 % 2 === 0, level = 130 + Math.floor(r() * 110)
      c.fillStyle = `rgb(${level},${level},${level})`
      if (across) c.fillRect(x, y + 1, 8, 6)
      else c.fillRect(x + 1, y, 6, 8)
    }
  }, false)
  weave.wrapS = weave.wrapT = T.RepeatWrapping
  weave.colorSpace = T.NoColorSpace
  // One tile is sixteen threads, about 5 cm: the cloth is about 1 m round and .45 m high.
  weave.repeat.set(20, 9)
  hessian = new T.MeshStandardMaterial({ map: bakedMap(maps, 'rice-sack-cloth', true), bumpMap: weave, bumpScale: 2.2, roughness: .95, side: T.DoubleSide })
  return hessian
}

// Roughly square with soft corners, creased where the cloth gathers. `loose` is how much it creases at this height.
function outline(a: number, y: number, loose: number, seed: number) {
  const c = Math.cos(a), s = Math.sin(a)
  const square = (Math.abs(c) ** 3 + Math.abs(s) ** 3) ** (-1 / 3)
  const fold = loose * (.04 * Math.sin(7 * a + seed + 14 * y) + .022 * Math.sin(13 * a + 31 * y + seed * 3) + .03 * Math.sin(3 * a + seed))
  return square + fold
}

// An open jute sack of rice with its collar rolled down. Base at the origin, stamp toward +Z.
export function riceSack(height = .4, seed = 1) {
  const g = new T.Group(), H = height
  // Height, spread and creasing, from the settled foot to the lip and back down the roll.
  const profile: [number, number, number][] = [[.001, .7, .2], [.006, .9, .4], [.022, 1.02, .6], [.06, 1.08, .7], [H * .3, 1.08, .6],
    [H * .55, 1.0, .7], [H * .75, .95, 1], [H - .03, .95, .9], [H - .008, .98, .7], [H, 1.04, .7], [H - .006, 1.095, .9],
    [H - .022, 1.11, 1], [H - .042, 1.085, 1], [H - .052, 1.05, .8], [H - .047, .99, .6]]
  const at: number[] = [], uv: number[] = [], index: number[] = []
  profile.forEach(([y, grow, loose], row) => {
    for (let i = 0; i <= AROUND; i++) {
      // Angle runs from the back seam, so the stamp at u = .5 faces +Z and reads the right way.
      const a = Math.PI / 2 + (i % AROUND) / AROUND * Math.PI * 2
      const r = grow * outline(a, y, loose, seed)
      // The lip sags and the roll is never level; the foot stays flat on the floor.
      const sag = y > H * .6 ? .011 * Math.sin(2 * a + seed) + .005 * Math.sin(5 * a + seed * 2) : 0
      at.push(-Math.cos(a) * WIDE * r, y + sag, -Math.sin(a) * DEEP * r)
      // The roll lies over the outside; it takes its cloth from the plain strip at the top of the picture.
      uv.push(1 - i / AROUND, row > 8 ? .99 - (row - 8) * .028 : y / .45)
    }
  })
  for (let row = 0; row < profile.length - 1; row++) for (let i = 0; i < AROUND; i++) {
    const k = row * (AROUND + 1) + i, n = k + AROUND + 1
    index.push(k, n, n + 1, k, n + 1, k + 1)
  }
  const body = new T.BufferGeometry()
  body.setAttribute('position', new T.Float32BufferAttribute(at, 3))
  body.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  body.setIndex(index)
  body.computeVertexNormals()
  g.add(new T.Mesh(body, cloth()))
  // The rice fills the mouth to just inside the cloth, creases and all.
  const rice = grainHeap('long', MOUTH, seed + 3, (x, z) => {
    const d = Math.hypot(x, z) / MOUTH
    if (!d) return [0, 0]
    // The outline's angle runs the other way round from the heap's.
    const a = Math.atan2(-z, -x), r = d * .935 * outline(a, H - .03, .9, seed)
    return [-Math.cos(a) * WIDE * r, -Math.sin(a) * DEEP * r]
  })
  rice.position.y = H - .03
  g.add(rice)
  g.add(contactShadow(WIDE * 2.6, DEEP * 2.7, .002))
  return g
}
