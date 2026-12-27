import * as T from 'three'
import { box, rod, wire, random } from '../../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'

// What makes a barred leaf a front door: a curtain behind the bars, rivets on the rails, a pull, and a hasp
// with its padlock. The leaf faces the lane at x = side * 1.34; `lock` is the lock stile along z.
export function doorFurniture(g: T.Group, side: number, z: number, width: number, lock: number, seed: number) {
  const r = random(seed + 411)
  const tones = [['#7d4a3c', '#c9ae80'], ['#41566b', '#aab4ae'], ['#6a6a4a', '#c2bc9a']][seed % 3]
  const map = canvasMap(512, 768, c => {
    c.scale(2, 2)
    c.fillStyle = tones[0]; c.fillRect(0, 0, 256, 384)
    c.fillStyle = tones[1]
    for (let y = 18; y < 384; y += 46) for (let x = (y / 46 % 2) * 23; x < 270; x += 46) {
      for (let k = 0; k < 5; k++) { c.beginPath(); c.arc(x + 5 * Math.cos(k * 1.26), y + 5 * Math.sin(k * 1.26), 3.2, 0, 7); c.fill() }
    }
    for (let i = 0; i < 2200; i++) { c.fillStyle = i % 2 ? 'rgba(0,0,0,.14)' : 'rgba(255,240,210,.09)'; c.fillRect(r() * 256, r() * 384, 1 + r() * 3, 1 + r() * 9) }
  })
  const span = width - .14
  const curtain = new T.PlaneGeometry(span, 1.07, 60, 12)
  const p = curtain.attributes.position
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i)
    p.setZ(i, .013 * Math.sin(x * 46 + Math.sin(x * 13) * 2) * (.5 + .5 * (.53 - y)))
    if (y < -.5) p.setY(i, y + .02 * Math.sin(x * 31))
  }
  curtain.computeVertexNormals()
  const cloth = new T.Mesh(curtain, new T.MeshStandardMaterial({ map, roughness: .95, side: T.DoubleSide }))
  cloth.position.set(side * 1.41, 1.58, z)
  cloth.rotation.y = -side * Math.PI / 2
  g.add(cloth)
  const iron = new T.MeshStandardMaterial({ color: '#4c473e', roughness: .5, metalness: .7 })
  const brass = new T.MeshStandardMaterial({ color: '#9a7b3c', roughness: .35, metalness: .85 })
  rod(g, [side * 1.392, 2.1, z - span / 2], [side * 1.392, 2.1, z + span / 2], .008, iron)
  for (const y of [.063, 1.06, 2.122]) for (let dz = -width / 2 + .09; dz < width / 2 - .06; dz += .11) {
    const head = new T.Mesh(new T.SphereGeometry(.009, 8, 6), iron)
    head.position.set(side * 1.337, y, z + dz)
    g.add(head)
  }
  // Hasp and padlock over the lock plate, and a bent bar for a pull below.
  const toward = Math.sign(z - lock) || 1
  box(g, [side * 1.314, 1.17, lock + toward * .03], [.008, .032, .13], iron)
  for (const dz of [-.02, .08]) rod(g, [side * 1.31, 1.17, lock + toward * dz], [side * 1.303, 1.17, lock + toward * dz], .007, iron, 8)
  const shackle = new T.Mesh(new T.TorusGeometry(.022, .0055, 8, 16, Math.PI), iron)
  shackle.position.set(side * 1.3, 1.15, lock)
  shackle.rotation.y = Math.PI / 2
  g.add(shackle)
  box(g, [side * 1.298, 1.122, lock], [.03, .056, .062], brass)
  const pull = lock + toward * .1
  wire(g, [[side * 1.34, .99, pull], [side * 1.296, .975, pull], [side * 1.29, .9, pull], [side * 1.296, .825, pull], [side * 1.34, .81, pull]], .01, iron)
}
