import * as T from 'three'
import { box, random, rod, wire } from '../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

// Frost furred round the rim, strings round the meat parcels, a chalk price board and the tide of rust at the foot.
// In the freezer's own frame, front toward +Z.
export function freezerFrost(g: T.Group) {
  const r = random(8812)
  const frost = new T.MeshLambertMaterial({ color: '#e6eef0', emissive: '#27343a', flatShading: true })
  const tuft = new T.IcosahedronGeometry(1, 0)
  for (let i = 0; i < 230; i++) {
    const along = r() * 2 - 1, side = r() < .5 ? -1 : 1, long = i % 2
    const crumb = new T.Mesh(tuft, frost)
    crumb.position.set(long ? along * .33 : side * .336, .805 + r() * .075, long ? side * .244 : along * .235)
    crumb.scale.set(.004 + r() ** 2 * .014, .004 + r() * .009, .004 + r() ** 2 * .012)
    crumb.rotation.set(r() * 3, r() * 3, r() * 3)
    g.add(crumb)
  }
  for (let i = 0; i < 9; i++) {
    const x = -.207 + i % 3 * .209, z = -.154 + Math.floor(i / 3) * .154, turn = .073 * Math.sin(i)
    wire(g, [[x - .03, .77, z + .067], [x - .025, .832, z + .05], [x - .025, .832, z - .05], [x - .03, .77, z - .067]], .0022, '#c9ab72')
    box(g, [x - .025, .834, z], [.012, .006, .012], '#c9ab72').rotation.y = turn
  }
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
  board.position.set(-.24, .4, .301)
  board.rotation.z = -.03
  g.add(board)
  rod(g, [-.24, .522, .297], [-.24, .522, .306], .007, '#8d8a80', 8)
  for (let i = 0; i < 40; i++) {
    const spot = new T.Mesh(new T.CircleGeometry(.005 + r() ** 3 * .02, 7), new T.MeshLambertMaterial({ color: i % 3 ? '#6e4426' : '#8c5c30' }))
    spot.position.set((r() - .5) * .68, .06 + r() ** 2 * .1, .2935 + i * .00001)
    g.add(spot)
  }
}
