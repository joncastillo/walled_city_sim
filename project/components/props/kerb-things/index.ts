import * as T from 'three'
import { random, rod } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { contactShadow } from '../../vehicles/contact-shadow'
import { bag } from '../rubbish'

// Small things that stand about a 1980s Hong Kong pavement, in metres, origin on the ground under the middle.
// The shapes are read from public/references/study-5.jpg, where each is only a few pixels: details are inferred.
// The bag heap needs loadRubbish first.

// Paint with chips down to the metal or wood, and road dirt rising from the foot of the picture.
function worn(base: string, seed: number, paint?: (c: CanvasRenderingContext2D) => void) {
  return canvasMap(256, 512, c => {
    const r = random(seed)
    c.fillStyle = base; c.fillRect(0, 0, 256, 512)
    paint?.(c)
    for (let i = 0; i < 420; i++) {
      c.fillStyle = r() < .4 ? '#5a3a2070' : r() < .6 ? '#00000024' : '#f4efdc30'
      c.fillRect(r() * 256, r() * 512, 1 + r() * 5, 1 + r() * 8)
    }
    const foot = c.createLinearGradient(0, 360, 0, 512)
    foot.addColorStop(0, '#2b221600'); foot.addColorStop(1, '#2b2216b0')
    c.fillStyle = foot; c.fillRect(0, 360, 256, 152)
  })
}

function turned(points: [number, number][], material: T.Material, around = 24) {
  return new T.Mesh(new T.LatheGeometry(points.map(([x, y]) => new T.Vector2(x, y)), around), material)
}

// A yellow painted steel upright with a flange and a domed cap.
export function yellowPost(height = 1.55) {
  const g = new T.Group()
  const paint = new T.MeshStandardMaterial({ map: worn('#b8902e', 211), roughness: .5, metalness: .35 })
  g.add(turned([[0, 0], [.065, 0], [.065, .012], [.034, .02], [.03, .06], [.026, .065], [.026, height], [.033, height + .004],
    [.031, height + .02], [.018, height + .034], [0, height + .038]], paint, 16))
  for (let i = 0; i < 3; i++) {
    const a = i * Math.PI * 2 / 3 + .4
    rod(g, [Math.cos(a) * .05, .01, Math.sin(a) * .05], [Math.cos(a) * .05, .024, Math.sin(a) * .05], .007, '#4c4234', 8)
  }
  g.add(contactShadow(.24, .24))
  return g
}

// A square red tin with a rolled rim, a round stoppered mouth and a wire carrying loop.
export function redTin() {
  const g = new T.Group(), wide = .22, high = .26, deep = .16
  const paint = new T.MeshStandardMaterial({ map: worn('#9c2a1e', 307, c => {
    c.fillStyle = '#d8c79a'; c.fillRect(40, 190, 176, 120)
    c.strokeStyle = '#9c2a1e'; c.lineWidth = 8; c.strokeRect(52, 202, 152, 96)
  }), roughness: .45, metalness: .4 })
  const steel = new T.MeshStandardMaterial({ color: '#8a857a', roughness: .5, metalness: .7 })
  const body = new T.Mesh(new T.BoxGeometry(wide, high, deep), paint)
  body.position.y = high / 2 + .004
  g.add(body)
  for (const y of [.006, high + .004]) {
    for (const z of [-deep / 2, deep / 2]) rod(g, [-wide / 2, y, z], [wide / 2, y, z], .006, steel, 8)
    for (const x of [-wide / 2, wide / 2]) rod(g, [x, y, -deep / 2], [x, y, deep / 2], .006, steel, 8)
  }
  const mouth = turned([[0, 0], [.028, 0], [.028, .016], [.022, .018], [.022, .026], [0, .027]], steel, 16)
  mouth.position.set(.055, high + .002, .02)
  const loop = new T.Mesh(new T.TorusGeometry(.045, .0045, 6, 20, Math.PI), steel)
  loop.position.set(-.035, high + .006, 0)
  g.add(mouth, loop, contactShadow(wide * 1.5, deep * 1.7))
  return g
}

// Canvas furled round its pole and tied, white with green bands, standing on a concrete foot.
export function furledCanvas(height = 1.5) {
  const g = new T.Group()
  const cloth = new T.MeshStandardMaterial({ roughness: .92, side: T.DoubleSide, map: worn('#d6d2c2', 419, c => {
    c.fillStyle = '#3f6b4c'
    for (let x = 8; x < 256; x += 64) c.fillRect(x, 0, 22, 512)
  }) })
  const wrap = turned([[.028, .34], [.075, .42], [.095, .62], [.088, .86], [.07, .93], [.098, 1.04],
    [.076, 1.25], [.044, 1.4], [.014, height - .02]], cloth, 48)
  const at = wrap.geometry.attributes.position
  for (let i = 0; i < at.count; i++) {
    const x = at.getX(i), y = at.getY(i), z = at.getZ(i), a = Math.atan2(z, x)
    // Folds that wind a little as they climb.
    const fold = 1 + .2 * Math.sin(a * 8 + y * 5) + .07 * Math.sin(a * 3 - y * 11)
    at.setXYZ(i, x * fold, y, z * fold)
  }
  wrap.geometry.computeVertexNormals()
  const hemp = new T.MeshStandardMaterial({ color: '#5a4a32', roughness: 1 })
  const cord = new T.Mesh(new T.TorusGeometry(.079, .006, 6, 28).rotateX(Math.PI / 2), hemp)
  cord.position.y = .925
  const stone = new T.MeshStandardMaterial({ color: '#77736a', roughness: 1 })
  g.add(wrap, cord, turned([[0, 0], [.14, 0], [.14, .045], [.115, .07], [0, .072]], stone, 20))
  rod(g, [0, .07, 0], [0, height + .06, 0], .016, '#6b665c', 10)
  g.add(contactShadow(.42, .42))
  return g
}

// Red and black film bags of shopping and refuse heaped against a green bin.
export function bagHeap(seed = 3) {
  const g = new T.Group(), r = random(seed)
  const paint = new T.MeshStandardMaterial({ map: worn('#3d6248', 523), roughness: .55, side: T.DoubleSide })
  const bin = turned([[0, .006], [.14, .006], [.175, .4], [.19, .41], [.19, .425], [.168, .424], [.135, .03], [0, .03]], paint)
  bin.position.set(-.22, 0, .02)
  g.add(bin)
  const tints = ['#a32b22', '#b43a2a', '#2e2c30', '#8c2420', '#3a383c', '#c04a34']
  const spots = [[.04, 0, .06], [.24, 0, -.08], [.3, 0, .13], [.08, 0, -.13], [.19, .14, .02], [-.22, .33, .02]]
  for (const [i, [x, y, z]] of spots.entries()) {
    const made = bag(g, (['bag-0', 'bag-1', 'bag-2'] as const)[i % 3], tints[i])
    const s = .8 + r() * .25
    made.scale.set(s, s * (.75 + r() * .3), s)
    made.position.set(x, y - .004, z)
    made.rotation.set((r() - .5) * .3, r() * 6, (r() - .5) * .3)
  }
  g.add(contactShadow(.95, .6))
  return g
}
