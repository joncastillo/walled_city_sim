import * as T from 'three'
import { box, random, rod } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

// A narrow pipe post painted in bands, its paint chipped and its foot rusted, strapped to the wall behind it (+z).
// Origin on the floor under the middle of the post.
export function bandedPost({ high = 2.2, radius = .028, ground = '#d6d2c4', band = '#2a2824', seed = 4 } = {}) {
  const g = new T.Group()
  const map = canvasMap(64, 512, c => {
    const r = random(seed)
    c.fillStyle = ground; c.fillRect(0, 0, 64, 512)
    c.fillStyle = band
    for (let y = 40; y < 512; y += 104) c.fillRect(0, y + r() * 6, 64, 42)
    for (let i = 0; i < 160; i++) {
      c.fillStyle = i % 3 ? 'rgba(84,52,30,.5)' : 'rgba(40,32,24,.35)'
      const y = 512 * (i % 4 ? r() : 1 - r() * r() * .2)
      c.fillRect(r() * 64, y, 1 + r() * 6, 1 + r() * 7)
    }
    const foot = c.createLinearGradient(0, 420, 0, 512)
    foot.addColorStop(0, 'rgba(70,40,20,0)'); foot.addColorStop(1, 'rgba(60,34,18,.85)')
    c.fillStyle = foot; c.fillRect(0, 420, 64, 92)
  })
  const post = new T.Mesh(new T.CylinderGeometry(radius, radius, high, 14), new T.MeshStandardMaterial({ map, roughness: .6, metalness: .2 }))
  post.position.y = high / 2
  g.add(post)
  rod(g, [0, high, 0], [0, high + .02, 0], radius * 1.25, '#5a5347', 14)
  rod(g, [0, 0, 0], [0, .025, 0], radius * 1.6, '#4c4236', 14)
  for (const y of [.42, high - .3]) {
    rod(g, [0, y, 0], [0, y + .03, 0], radius * 1.14, '#5a5347', 14)
    box(g, [0, y + .015, radius + .012], [.02, .022, .024], '#4c453a')
  }
  return g
}
