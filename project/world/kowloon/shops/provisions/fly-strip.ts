import * as T from 'three'
import { random, rod, wire } from '../../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'
import { fine } from '../../../../materials/fine'

// A sticky paper ribbon pulled from its card tube, twisting as it hangs, with the day's catch on it.
export function flyStrip(x: number, ceiling: number, z: number) {
  const g = new T.Group()
  g.position.set(x, ceiling, z)
  const r = random(97), length = .36, turns = 2.6
  const map = canvasMap(64, 512, c => {
    c.fillStyle = '#b9862f'
    c.fillRect(0, 0, 64, 512)
    for (let i = 0; i < 260; i++) {
      c.fillStyle = r() < .5 ? 'rgba(238,190,90,.35)' : 'rgba(92,55,14,.3)'
      c.beginPath()
      c.ellipse(r() * 64, r() * 512, 1 + r() * 7, 2 + r() * 16, 0, 0, 7)
      c.fill()
    }
    for (let i = 0; i < 46; i++) {
      const fx = 6 + r() * 52, fy = 20 + r() * r() * 470, a = r() * 6.3, s = 2.4 + r() * 2.2
      c.save()
      c.translate(fx, fy)
      c.rotate(a)
      c.fillStyle = 'rgba(190,190,178,.65)'
      for (const side of [-1, 1]) { c.beginPath(); c.ellipse(side * s, s * .5, s * .5, s * 1.3, side * -.6, 0, 7); c.fill() }
      c.fillStyle = '#181410'
      c.beginPath(); c.ellipse(0, 0, s * .6, s, 0, 0, 7); c.fill()
      c.beginPath(); c.arc(0, -s * 1.1, s * .42, 0, 7); c.fill()
      c.strokeStyle = '#181410'
      c.lineWidth = .7
      for (let k = -1; k < 2; k++) { c.beginPath(); c.moveTo(-s * 1.4, k * s * .8 + 1); c.lineTo(s * 1.4, k * s * .5 - 1); c.stroke() }
      c.restore()
    }
  })
  const ribbon = new T.PlaneGeometry(.034, length, 3, 72), at = ribbon.attributes.position
  for (let i = 0; i < at.count; i++) {
    const px = at.getX(i), y = at.getY(i), t = .5 - y / length, a = t * turns * Math.PI + Math.sin(t * 9) * .2
    at.setXYZ(i, px * Math.cos(a) + Math.sin(t * 5) * .004, y, px * Math.sin(a))
  }
  ribbon.computeVertexNormals()
  const sticky = new T.Mesh(ribbon, new T.MeshStandardMaterial({ map, side: T.DoubleSide, roughness: .18, metalness: .05, emissive: '#2a1a04' }))
  sticky.position.y = -.08 - length / 2
  g.add(sticky)
  const card = new T.MeshStandardMaterial({ map: fine('paper'), color: '#9c3b2c', roughness: .8, metalness: 0 })
  const rim = new T.MeshStandardMaterial({ map: fine('paper'), color: '#c8ad78', roughness: .85, metalness: 0 })
  const base = -.08 - length
  rod(g, [0, base - .048, 0], [0, base, 0], .017, card, 20)
  for (const y of [base - .048, base]) rod(g, [0, y - .004, 0], [0, y + .004, 0], .0185, rim, 20)
  wire(g, [[0, 0, 0], [.002, -.045, 0], [0, -.08, 0]], .0012, '#5a5040')
  rod(g, [0, -.004, 0], [0, 0, 0], .009, rim, 12)
  return g
}
