import * as T from 'three'
import { batch, random, rod, wire } from '../../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'
import { layout } from './layout'

// Blue and white striped towels drying on wire hangers, as in study-9.
export function stripes(style: 'blue' | 'door' = 'blue') {
  const r = random(612)
  const map = canvasMap(128, 256, c => {
    c.fillStyle = style === 'door' ? '#cfc2a2' : '#d6d0bd'
    c.fillRect(0, 0, 128, 256)
    const bands = style === 'door'
      ? [[5, 18, '#415d71'], [29, 5, '#a0814f'], [38, 23, '#784c43'], [69, 12, '#78816b'],
        [88, 5, '#99764b'], [101, 20, '#3c5569']] as const
      : [[6, 26, '#4a6b9d'], [40, 5, '#7f98ba'], [58, 30, '#56779f'], [98, 5, '#7f98ba'], [110, 14, '#4a6b9d']] as const
    for (const [x, w, tone] of bands) {
      c.fillStyle = tone
      c.fillRect(x, 0, w, 256)
    }
    for (let i = 0; i < 2600; i++) {
      c.fillStyle = i % 2 ? '#f3ecd840' : '#3b2f2226'
      c.fillRect(r() * 128, r() * 256, 1 + r() * 2, 2)
    }
  })
  return new T.MeshStandardMaterial({ map, roughness: 1, side: T.DoubleSide })
}

export function towel(g: T.Object3D, cloth: T.Material, at: [number, number, number], yaw: number, length: number, seed: number) {
  const hung = new T.Group()
  hung.position.set(...at)
  hung.rotation.y = yaw
  g.add(hung)
  wire(hung, [[0, 0, 0], [.014, .016, 0], [0, .032, 0], [-.014, .016, 0]], .003, '#9a9a92')
  wire(hung, [[0, .002, 0], [-.11, -.062, 0], [0, -.064, 0], [.11, -.062, 0], [0, .002, 0]], .003, '#9a9a92')
  // Folded over the hanger bar, the back half a little shorter than the front.
  for (const [side, drop] of [[1, length], [-1, length * .72]] as const) {
    const geo = new T.PlaneGeometry(.23, drop, 8, 10)
    const p = geo.attributes.position
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i), down = .5 - p.getY(i) / drop
      p.setX(i, u * (1 - .1 * Math.sin(down * 2.6 + seed)))
      p.setZ(i, side * (.004 + .016 * Math.min(1, down * 5)) + Math.sin(u * 52 + seed) * .012 * down)
    }
    geo.computeVertexNormals()
    const sheet = new T.Mesh(geo, cloth)
    sheet.position.y = -.062 - drop / 2
    hung.add(sheet)
  }
}

export function hangingTowels(g: T.Group, advance: number, fitted = false) {
  const room = new T.Group()
  room.userData.excludeFromBake = true
  const cloth = stripes(), side = -layout.width / 2 + .075, front = fitted ? .31 : advance - .24
  // Fitted, the doorway is on this side, so only the towels on the wall opposite the mirror stay.
  if (!fitted) rod(room, [-1.95, 1.99, side], [-.3, 1.99, side], .008, '#8d8d85', 8)
  for (const [i, x] of (fitted ? [] : [-1.79, -1.52, -1.27, -.86, -.55]).entries())
    towel(room, cloth, [x, 1.978, side], (i % 3 - 1) * .12, .44 + (i % 2) * .05, i)
  // Over the low front wall, where the mirror catches them.
  // Fitted, the rail is fixed to the wall between the washroom way and the storage door, clear of both.
  rod(room, [front, 2.25, fitted ? -.48 : -1.74], [front, 2.25, fitted ? .4 : .1], .008, '#8d8d85', 8)
  if (fitted) for (const z of [-.46, .38]) rod(room, [front, 2.25, z], [front + .035, 2.25, z], .008, '#8d8d85', 8)
  for (const [i, z] of (fitted ? [-.34, -.1, .1, .27] : [-1.18, -.9, -.66, -.2]).entries())
    towel(room, cloth, [front, 2.238, z], Math.PI / 2 + (i % 3 - 1) * .1, .4 + (i % 2) * .06, i + 7)
  // One on the pier beside the doorway.
  if (!fitted) towel(room, cloth, [advance - .12, 2.1, 1.66], -Math.PI / 2, .46, 3)
  batch(room)
  g.add(room)
}
