import { T, rod, random } from '../kit'
import { canvasMap } from '../../../../../materials/canvas-map'

// What shows a drying rack in use: flour shaken on the slats, a paper batch tag on each tray front,
// a damp muslin thrown half over one tray and a round bamboo sieve resting on top.
// Same frame as the rack: the trays' open front faces +X.
export function trayDressing(g: T.Object3D, levels: number[], top: number) {
  const r = random(652)
  const flour = new T.InstancedMesh(new T.IcosahedronGeometry(1, 0), new T.MeshStandardMaterial({ color: '#cfc6aa', roughness: 1 }), levels.length * 220)
  const at = new T.Object3D()
  let n = 0
  for (const y of levels) for (let i = 0; i < 220; i++) {
    at.position.set((r() - .5) * .38, y + .0008, (r() - .5) * .66)
    at.scale.set(.0012 + r() * r() * .005, .0007, .0012 + r() * r() * .005)
    at.updateMatrix()
    flour.setMatrixAt(n++, at.matrix)
  }
  flour.userData.live = true
  g.add(flour)
  const slips = ['\u521d\u4e00', '\u5341\u4e8c', '\u5eff\u4e09', '\u86cb\u9eb5', '\u7c97\u9eb5', '\u5e7c\u9eb5'].map(text => new T.MeshStandardMaterial({
    roughness: .85, map: canvasMap(128, 80, c => {
      c.fillStyle = '#d9cca6'
      c.fillRect(0, 0, 128, 80)
      c.fillStyle = '#2a2620'
      c.font = 'bold 44px "KaiTi",serif'
      c.textAlign = 'center'
      c.textBaseline = 'middle'
      c.fillText(text, 64, 44)
      c.fillStyle = '#8c2a1c'
      c.fillRect(0, 0, 128, 8)
    }) }))
  levels.forEach((y, i) => {
    const tag = new T.Mesh(new T.PlaneGeometry(.075, .046), slips[i % slips.length])
    tag.position.set(.21, y + .002, (r() - .5) * .4)
    tag.rotation.set((r() - .5) * .14, Math.PI / 2, (r() - .5) * .18, 'YXZ')
    g.add(tag)
  })
  // The muslin lies over the back of the third tray and hangs down its front.
  const cloth = new T.PlaneGeometry(.52, .27, 30, 18).rotateX(-Math.PI / 2), p = cloth.attributes.position
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), over = Math.max(0, x - .2)
    const fold = .006 * Math.sin(z * 55 + x * 14) + .004 * Math.sin(x * 70 - z * 23)
    p.setXYZ(i, Math.min(x, .2) + Math.min(over, .012) + fold * (over ? .7 : 0), .062 - over * 1.6 + fold, z + Math.sin(x * 19) * .006)
  }
  cloth.computeVertexNormals()
  const muslin = new T.Mesh(cloth, new T.MeshStandardMaterial({ color: '#cbc4ae', roughness: .95, side: T.DoubleSide }))
  muslin.position.set(.02, levels[2], -.2)
  g.add(muslin)
  const bamboo = new T.MeshStandardMaterial({ color: '#a8854c', roughness: .6 })
  // Two laths across the head of the rack carry the sieve.
  for (const x of [-.11, .11]) rod(g, [x, top - .006, -.37], [x, top - .006, .37], .009, bamboo, 8)
  const hoop = new T.Mesh(new T.TorusGeometry(.17, .012, 8, 40).rotateX(Math.PI / 2), bamboo)
  hoop.position.set(0, top + .015, .1)
  g.add(hoop)
  for (let i = -7; i <= 7; i++) {
    const u = i * .021, half = Math.sqrt(.165 ** 2 - u ** 2)
    rod(g, [u, top + .006, .1 - half], [u, top + .006, .1 + half], .003, bamboo, 5)
    rod(g, [-half, top + .011, .1 + u], [half, top + .011, .1 + u], .003, bamboo, 5)
  }
}
