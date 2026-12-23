import { T, random } from '../kit'
import { canvasMap } from '../../../../../materials/canvas-map'

// A thin red-printed paper slip with the maker's name: "Sang Kee egg noodles". Lies flat, reading along +Z.
let material: T.Material | undefined
export function label(w: number, d: number, seed: number) {
  material ??= new T.MeshStandardMaterial({ roughness: .8, map: canvasMap(192, 288, c => {
    const r = random(523)
    c.fillStyle = '#e6d5ae'
    c.fillRect(0, 0, 192, 288)
    c.strokeStyle = c.fillStyle = '#a3271a'
    c.lineWidth = 7
    c.strokeRect(10, 10, 172, 268)
    c.lineWidth = 2
    c.strokeRect(20, 20, 152, 248)
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.font = 'bold 56px "KaiTi",serif'
    for (const [i, ch] of [...'\u751f\u8a18'].entries()) c.fillText(ch, 66 + i * 60, 62)
    c.fillRect(32, 100, 128, 3)
    c.font = 'bold 70px "KaiTi",serif'
    for (const [i, ch] of [...'\u86cb\u9eb5'].entries()) c.fillText(ch, 96, 148 + i * 78)
    for (let i = 0; i < 900; i++) {
      c.fillStyle = r() < .7 ? 'rgba(120,85,40,.18)' : 'rgba(245,238,215,.5)'
      c.fillRect(r() * 192, r() * 288, 2, 2)
    }
  }) })
  const shape = new T.PlaneGeometry(w, d, 6, 8).rotateX(-Math.PI / 2), at = shape.attributes.position, r = random(seed + 31)
  for (let i = 0; i < at.count; i++) at.setY(i, (r() - .5) * .0012)
  shape.computeVertexNormals()
  return new T.Mesh(shape, material)
}
