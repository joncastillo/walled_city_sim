import * as T from 'three'
import { canvasMap } from '../../../../materials/canvas-map'

let lace: T.Material | undefined, slip: T.Material | undefined

// A crocheted mat keeps each telephone off the books under it, and a card of numbers hangs from the front.
// The desk faces -X: `x` is the middle of the telephone, `y` the top of its books.
export function phoneMat(parent: T.Object3D, x: number, y: number, z: number) {
  lace ??= new T.MeshLambertMaterial({ alphaTest: .4, side: T.DoubleSide, emissive: '#3a362a', map: canvasMap(256, 208, c => {
    c.strokeStyle = c.fillStyle = '#e6dfc8'
    c.lineWidth = 5
    for (let px = 20; px < 250; px += 24) for (let py = 18; py < 200; py += 23) {
      c.beginPath(); c.arc(px, py, 10, 0, 7); c.stroke()
      c.fillRect(px + 8, py - 2, 9, 4); c.fillRect(px - 2, py + 8, 4, 9)
    }
    for (let px = 14; px < 256; px += 19) for (const py of [8, 200]) { c.beginPath(); c.arc(px, py, 7, 0, 7); c.stroke() }
    for (let py = 14; py < 208; py += 19) for (const px of [8, 248]) { c.beginPath(); c.arc(px, py, 7, 0, 7); c.stroke() }
  }) })
  slip ??= new T.MeshLambertMaterial({ emissive: '#2a261c', side: T.DoubleSide, map: canvasMap(256, 128, c => {
    c.fillStyle = '#e4d8b4'
    c.fillRect(0, 0, 256, 128)
    c.fillStyle = '#9c2416'
    c.font = 'bold 32px "KaiTi","Noto Serif CJK TC",serif'
    c.fillText('\u96fb\u8a71 \u4e00\u6b21\u4e94\u6beb', 18, 40)
    c.fillStyle = '#2a2420'
    c.font = '26px "Comic Sans MS",cursive'
    c.fillText('3-825 174', 24, 82)
    c.fillText('K-27 4906', 50, 114)
  }) })
  const cloth = new T.PlaneGeometry(.34, .29, 12, 10).rotateX(-Math.PI / 2).rotateY(Math.PI / 2), p = cloth.attributes.position
  // The front hangs over the edge of the pile.
  for (let i = 0; i < p.count; i++) if (p.getX(i) < -.11) p.setXYZ(i, -.11 - (-.11 - p.getX(i)) * .3, -(-.11 - p.getX(i)) * 1.5, p.getZ(i))
  cloth.computeVertexNormals()
  const mat = new T.Mesh(cloth, lace)
  mat.position.set(x, y, z)
  mat.userData.doc = 'shop-black-telephones'
  parent.add(mat)
  const card = new T.Mesh(new T.PlaneGeometry(.13, .065), slip)
  card.position.set(x - .15, y - .105, z + .03)
  card.rotation.set(0, -Math.PI / 2, .06)
  card.userData.doc = 'shop-black-telephones'
  parent.add(card)
}
