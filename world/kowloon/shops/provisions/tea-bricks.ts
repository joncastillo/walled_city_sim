import * as T from 'three'
import { box, random, wire } from '../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'
import { tag } from '../../../../engine/tag'

// Pressed tea, each brick in printed paper and tied by fours, stacked on the floor under the lowest shelf edge.
export function teaBricks() {
  const g = new T.Group(), r = random(1221)
  const wrap = new T.MeshLambertMaterial({ map: canvasMap(256, 160, c => {
    c.fillStyle = '#d9c490'; c.fillRect(0, 0, 256, 160)
    for (let i = 0; i < 600; i++) { c.fillStyle = r() < .5 ? '#8a6a3430' : '#f4e6c040'; c.fillRect(r() * 256, r() * 160, 1 + r() * 8, 1) }
    c.strokeStyle = c.fillStyle = '#2c5a36'; c.lineWidth = 7
    c.beginPath(); c.arc(128, 80, 62, 0, 7); c.stroke()
    c.textAlign = 'center'; c.font = 'bold 44px "KaiTi","Noto Serif CJK TC",serif'
    c.fillText('\u666e\u6d31', 128, 72)
    c.fillStyle = '#9c2416'; c.fillText('\u8336\u78da', 128, 118)
  }) })
  for (let stack = 0; stack < 2; stack++) {
    const x = 2.55 + stack * .19
    for (let i = 0; i < 4 - stack; i++) {
      const brick = box(g, [x + (r() - .5) * .012, .022 + i * .043, .5], [.15, .04, .1], wrap)
      brick.rotation.y = (r() - .5) * .16
    }
    const top = (4 - stack) * .043
    wire(g, [[x, .003, .553], [x, top, .553], [x, top + .004, .5], [x, top, .447], [x, .003, .447]], .0025, '#b08a4a')
  }
  return tag(g, 'shop-tea')
}
