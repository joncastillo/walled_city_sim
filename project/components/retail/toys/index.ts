import * as T from 'three'
import { box, random, rod, wire } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

export { pinwheels } from './pinwheels'
export { moneyTin } from './money-tin'

const plastic = (color: string) => new T.MeshPhongMaterial({ color, shininess: 60, specular: '#555555' })

export { netBalls, netBag } from './net-balls'

export function lollipops(seed = 1) {
  const g = new T.Group(), r = random(seed * 91 + 1), tones = ['#c92c2c', '#e58a2b', '#d9c23c', '#b84a86', '#6f3a1e'].map(plastic)
  rod(g, [0, 0, 0], [0, .11, 0], .05, '#b3271e', 20)
  for (let i = 0; i < 34; i++) {
    const a = i * 2.4, lean = .2 + (i / 34) * .95, length = .1 + r() * .03
    const tip = new T.Vector3(Math.cos(a) * Math.sin(lean) * length, .11 + Math.cos(lean) * length, Math.sin(a) * Math.sin(lean) * length)
    rod(g, [tip.x * .2, .1, tip.z * .2], [tip.x, tip.y, tip.z], .0015, '#ece5d4', 4)
    const pop = new T.Mesh(new T.SphereGeometry(.0135, 10, 8), tones[Math.floor(r() * 5)])
    pop.position.copy(tip)
    g.add(pop)
  }
  const badge = new T.Mesh(new T.CircleGeometry(.05, 24), new T.MeshLambertMaterial({ map: canvasMap(128, 128, c => {
    c.fillStyle = '#f0b92c'
    c.fillRect(0, 0, 128, 128)
    c.fillStyle = '#c2261c'
    c.textAlign = 'center'
    c.font = 'italic bold 40px Georgia,serif'
    c.fillText('Pop', 64, 56)
    c.font = 'bold 36px "KaiTi",serif'
    c.fillText('\u{68d2}\u{68d2}\u{7cd6}', 64, 98, 112)
  }) }))
  // Printed on both faces of the card, the stick between them, so neither side reads in mirror writing.
  badge.position.set(0, .31, .004)
  const back = badge.clone()
  back.position.z = -.004
  back.rotation.y = Math.PI
  rod(g, [0, .1, 0], [0, .27, 0], .003, '#d9d0b8', 6)
  g.add(badge, back)
  return g
}

export { comicLine } from './comics'
