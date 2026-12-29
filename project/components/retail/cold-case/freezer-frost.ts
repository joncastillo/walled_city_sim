import * as T from 'three'
import { box, random, rod } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

// Chalk price board on a thin timber backing.
// In the freezer's own frame, front toward +Z.
export function freezerFrost(g: T.Group) {
  const r = random(8812)
  const board = new T.Mesh(new T.PlaneGeometry(.2, .24), new T.MeshLambertMaterial({ map: canvasMap(256, 307, c => {
    c.fillStyle = '#242a26'
    c.fillRect(0, 0, 256, 307)
    c.strokeStyle = '#8a6a3a'; c.lineWidth = 18; c.strokeRect(0, 0, 256, 307)
    c.textAlign = 'center'
    c.fillStyle = '#e8e6da'
    c.font = 'bold 50px "KaiTi","Noto Serif CJK TC",serif'
    c.fillText('\u4eca\u65e5\u50f9', 128, 68)
    c.font = '40px "KaiTi","Noto Serif CJK TC",serif'
    for (const [i, line] of ['\u6392\u9aa8 $12', '\u96de\u7ffc $9', '\u725b\u8169 $14'].entries()) c.fillText(line, 128, 140 + i * 62)
    for (let i = 0; i < 500; i++) { c.fillStyle = '#d8d6ca18'; c.fillRect(20 + r() * 216, 20 + r() * 267, 1 + r() * 9, 1) }
  }) }))
  const backing = box(g, [-.24, .4, .297], [.2, .24, .007], '#795433')
  board.position.set(-.24, .4, .301)
  backing.rotation.z = board.rotation.z = -.03
  g.add(board)
  rod(g, [-.237, .507, .3014], [-.237, .507, .305], .005, '#8d8a80', 8)
}
