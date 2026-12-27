import * as T from 'three'
import { canvasMap } from '../../../../materials/canvas-map'
import { box, random, rod, wire } from '../../../../../engine/objects'

// What the family puts out on the lane: a gooseneck lamp over the signboard, a red couplet on each door post
// and a painted price board screwed to the tiles under the counter window. The shop faces -X.
export function frontDressing(g: T.Group) {
  lamp(g)
  couplet(g, '\u751f\u610f\u8208\u9686', -3.1, 3)
  couplet(g, '\u8ca8\u771f\u50f9\u5be6', -2.06, 4)
  priceBoard(g)
}

function lamp(g: T.Group) {
  const iron = '#2b2a27'
  wire(g, [[.96, 2.62, -2.47], [.86, 2.72, -2.47], [.76, 2.72, -2.47], [.72, 2.65, -2.47]], .011, iron)
  rod(g, [.955, 2.62, -2.47], [.975, 2.62, -2.47], .035, iron, 16)
  const enamel = new T.MeshStandardMaterial({ color: '#23402f', roughness: .3, metalness: .2, side: T.DoubleSide })
  const shade = new T.Mesh(new T.LatheGeometry([[.022, .07], [.035, .05], [.075, .02], [.115, 0]].map(([x, y]) => new T.Vector2(x, y)), 28), enamel)
  shade.position.set(.72, 2.578, -2.47)
  g.add(shade)
  const bulb = new T.Mesh(new T.SphereGeometry(.03, 16, 12), new T.MeshBasicMaterial({ color: '#ffd9a0' }))
  bulb.position.set(.72, 2.585, -2.47)
  g.add(bulb)
}

// A strip of red paper brushed with four characters, faded by a year's weather and torn at the foot.
function couplet(g: T.Group, words: string, z: number, seed: number) {
  const r = random(seed * 53)
  const map = canvasMap(96, 640, c => {
    c.fillStyle = '#9e2a1c'
    c.fillRect(0, 0, 96, 640)
    for (let i = 0; i < 1400; i++) {
      c.fillStyle = r() < .6 ? 'rgba(232,170,130,.13)' : 'rgba(40,10,5,.18)'
      c.fillRect(r() * 96, r() * 640, 1 + r() * 4, 2 + r() * 9)
    }
    c.fillStyle = '#17100a'
    c.font = 'bold 82px "KaiTi","DFKai-SB",serif'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    ;[...words].forEach((ch, i) => c.fillText(ch, 48, 90 + i * 150))
  })
  const shape = new T.PlaneGeometry(.082, .62, 3, 16), at = shape.attributes.position
  for (let i = 0; i < at.count; i++) {
    const y = at.getY(i)
    at.setZ(i, (r() - .5) * .003)
    if (y < -.3) at.setY(i, y + r() * .035)
  }
  shape.computeVertexNormals()
  const paper = new T.Mesh(shape, new T.MeshStandardMaterial({ map, roughness: .9, side: T.DoubleSide }))
  paper.position.set(.903, 1.4, z)
  paper.rotation.set(0, -Math.PI / 2, (r() - .5) * .025, 'YXZ')
  g.add(paper)
}

function priceBoard(g: T.Group) {
  const map = canvasMap(512, 320, c => {
    c.fillStyle = '#23352b'
    c.fillRect(0, 0, 512, 320)
    c.fillStyle = '#e6dfc8'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.font = 'bold 60px "KaiTi","DFKai-SB",serif'
    c.fillText('\u65b0\u9bae\u9eb5\u98df', 256, 54)
    c.fillRect(70, 96, 372, 4)
    c.font = 'bold 46px "KaiTi","DFKai-SB",serif'
    ;['\u86cb\u9eb5  \u6bcf\u65a4\u516b\u6beb', '\u6c34\u9eb5  \u6bcf\u65a4\u4e94\u6beb', '\u96f2\u541e\u76ae  \u6bcf\u65a4\u4e00\u5143']
      .forEach((line, i) => c.fillText(line, 256, 146 + i * 64))
  })
  const face = new T.Mesh(new T.PlaneGeometry(.52, .325), new T.MeshStandardMaterial({ map, roughness: .55 }))
  face.position.set(.944, .56, -1.45)
  face.rotation.y = -Math.PI / 2
  g.add(face)
  box(g, [.958, .56, -1.45], [.022, .365, .56], '#4a2c18')
  for (const dy of [-.17, .17]) for (const dz of [-.265, .265]) rod(g, [.94, .56 + dy, -1.45 + dz], [.95, .56 + dy, -1.45 + dz], .009, '#8b8272', 8)
}
