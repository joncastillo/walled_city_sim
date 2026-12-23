import * as T from 'three'
import { box, random, rod } from '../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'

// Cigarettes are also sold one at a time: a glass of loose sticks on the case, matches beside it.
export function looseSmokes(cigarettes: T.Group, top = .92) {
  const r = random(1907)
  const glass = new T.MeshPhongMaterial({ color: '#d4e2da', transparent: true, opacity: .28, depthWrite: false, shininess: 100 })
  for (let i = 0; i < 26; i++) {
    const a = r() * 6.28, d = Math.sqrt(r()) * .026, lean = d * 1.1
    const foot: [number, number, number] = [-.19 + Math.cos(a) * d, top + .006, .11 + Math.sin(a) * d]
    const head: [number, number, number] = [foot[0] + Math.cos(a) * lean, top + .095 + r() * .02, foot[2] + Math.sin(a) * lean]
    const join = foot.map((v, k) => v + (head[k] - v) * .28) as [number, number, number]
    rod(cigarettes, foot, join, .0042, '#c08a4a', 7)
    rod(cigarettes, join, head, .0042, '#ece7da', 7)
  }
  rod(cigarettes, [-.19, top, .11], [-.19, top + .075, .11], .037, glass, 20)
  for (const [x, y, turn] of [[-.07, .011, .2], [-.072, .033, -.15], [-.005, .011, -.5]]) {
    box(cigarettes, [x, top + y, .12], [.058, .021, .038], '#b8952e').rotation.y = turn
    box(cigarettes, [x, top + y + .0112, .12], [.05, .002, .03], '#a5352a').rotation.y = turn
  }
  const card = new T.Mesh(new T.PlaneGeometry(.17, .085), new T.MeshLambertMaterial({ side: T.DoubleSide, emissive: '#2a261c', map: canvasMap(256, 128, c => {
    c.fillStyle = '#e2d3a8'
    c.fillRect(0, 0, 256, 128)
    c.textAlign = 'center'
    c.fillStyle = '#1d140c'
    c.font = 'bold 56px "KaiTi","Noto Serif CJK TC",serif'
    c.fillText('\u6563\u652f\u9999\u7159', 128, 58)
    c.fillStyle = '#9c2416'
    c.fillText('\u5169\u652f\u4e00\u6beb', 128, 116)
  }) }))
  card.position.set(.14, top + .045, .13)
  card.rotation.set(-.18, 0, -.03)
  cigarettes.add(card)
}
