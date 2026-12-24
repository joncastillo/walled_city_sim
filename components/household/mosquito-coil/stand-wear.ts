import * as T from 'three'
import { box, random, rod } from '../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

// The stand is an old tin lid: enamel burnt brown where coils have lain, a heap of ash and the matches beside it.
export function coilStandWear(g: T.Group) {
  const r = random(4471)
  const map = canvasMap(256, 256, c => {
    c.fillStyle = '#a7a294'; c.fillRect(0, 0, 256, 256)
    c.strokeStyle = '#8a3426'; c.lineWidth = 12; c.beginPath(); c.arc(128, 128, 112, 0, 7); c.stroke()
    for (let i = 0; i < 90; i++) {
      c.fillStyle = r() < .6 ? '#3a241060' : '#d8d4c850'
      c.beginPath(); c.arc(r() * 256, r() * 256, 2 + r() ** 2 * 18, 0, 7); c.fill()
    }
    // Scorch rings left by earlier coils.
    c.strokeStyle = '#4a2c1466'; c.lineWidth = 5
    c.beginPath()
    for (let i = 0; i < 180; i++) c.lineTo(128 + Math.cos(i * .11) * (8 + i * .46), 128 + Math.sin(i * .11) * (8 + i * .46))
    c.stroke()
  })
  const lid = new T.Mesh(new T.CircleGeometry(.0695, 40), new T.MeshStandardMaterial({ map, roughness: .4, metalness: .4 }))
  lid.rotation.x = -Math.PI / 2
  lid.position.y = .0043
  g.add(lid)
  for (let i = 0; i < 70; i++) {
    const a = r() * 6.3, d = .018 + r() * .045
    box(g, [Math.cos(a) * d, .0052, Math.sin(a) * d], [.004 + r() * .006, .0016, .0026], i % 4 ? '#b9b4a8' : '#6a655c').rotation.y = r() * 3
  }
  box(g, [-.098, .009, .028], [.052, .018, .034], '#b8952e').rotation.y = .5
  box(g, [-.098, .0185, .028], [.044, .001, .027], '#a5352a').rotation.y = .5
  for (const [x, z, turn] of [[-.085, -.045, .3], [-.06, -.085, 1.9]]) {
    const tip = [x + Math.cos(turn) * .042, .002, z + Math.sin(turn) * .042] as const
    rod(g, [x, .002, z], [...tip], .0015, '#c9a86a', 5)
    rod(g, [...tip], [tip[0] + Math.cos(turn) * .005, .002, tip[2] + Math.sin(turn) * .005], .0024, '#1d1612', 5)
  }
}
