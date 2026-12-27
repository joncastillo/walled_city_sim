import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { canvasMap } from '../../../materials/canvas-map'
import { aged } from '../../../materials/oxidation'
import { random, rod, wire } from '../../../../engine/objects'

// A cast iron service fuse box of the 1960s to 80s, in metres, centred on the origin and facing +z. The case is
// w by h and .07 deep, its back at z = -.035. An open one shows its porcelain fuse carriers.
export function fuseBox(w: number, h: number, seed: number, open = false) {
  const g = new T.Group(), r = random(seed)
  const iron = aged(['#4b4f49', '#5d5a50', '#3f4447'][seed % 3])
  const porcelain = new T.MeshStandardMaterial({ color: '#d9d4c4', roughness: .22 })
  const bakelite = new T.MeshStandardMaterial({ color: '#1a1512', roughness: .3 })
  const copper = new T.MeshStandardMaterial({ color: '#a5623a', roughness: .4, metalness: .7 })
  const slab = (x: number, y: number, z: number, sx: number, sy: number, sz: number, m: T.Material, p: T.Object3D = g) => {
    const part = new T.Mesh(new RoundedBoxGeometry(sx, sy, sz, 2, Math.min(.006, sx * .3, sy * .3, sz * .3)), m)
    part.position.set(x, y, z)
    p.add(part)
    return part
  }
  const screw = (x: number, y: number, z: number) => rod(g, [x, y, z - .004], [x, y, z + .003], .0045, copper, 8)
  if (open) {
    slab(0, 0, -.029, w, h, .012, iron)
    for (const s of [-1, 1]) {
      slab(s * (w / 2 - .004), 0, 0, .008, h, .07, iron)
      slab(0, s * (h / 2 - .004), 0, w, .008, .07, iron)
    }
    slab(0, 0, -.018, w - .016, h - .016, .01, bakelite)
    for (const x of [-w * .22, w * .22]) {
      slab(x, 0, .001, w * .3, h * .56, .028, porcelain)
      slab(x, 0, .02, w * .18, h * .24, .014, porcelain)
      for (const s of [-1, 1]) { slab(x, s * h * .34, -.004, w * .22, h * .09, .018, copper); screw(x, s * h * .34, .008) }
    }
    // The lid hangs open on its side hinge.
    const lid = new T.Group()
    lid.position.set(-w / 2, 0, .035); lid.rotation.y = -2.1; g.add(lid)
    slab(w / 2, 0, .004, w, h, .01, iron, lid)
  } else {
    slab(0, 0, -.006, w, h, .058, iron)
    slab(0, 0, .027, w * .86, h * .88, .014, iron)
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) screw(sx * w * .34, sy * h * .37, .036)
    // A thumb catch and a paper circuit slip browned in its holder.
    slab(w * .3, -h * .06, .04, w * .12, h * .16, .012, bakelite)
    const label = canvasMap(128, 96, c => {
      c.fillStyle = '#c9bd98'; c.fillRect(0, 0, 128, 96)
      c.fillStyle = '#2f281c'; c.textAlign = 'center'; c.font = 'bold 30px "KaiTi", "Noto Serif CJK TC", serif'
      c.fillText(['\u4e8c\u6a13', '\u4e09\u6a13', '\u5730\u4e0b', '\u56db\u6a13'][seed % 4], 64, 40)
      c.font = '22px Arial'; c.fillText(5 * (1 + seed % 3) + ' AMP', 64, 74)
      for (let i = 0; i < 260; i++) { c.fillStyle = i % 2 ? '#6a4a2040' : '#3a2a1438'; c.fillRect(r() * 128, r() * 96, 1 + r() * 5, 1 + r() * 3) }
    })
    const slip = new T.Mesh(new T.PlaneGeometry(w * .5, h * .26), new T.MeshStandardMaterial({ map: label, roughness: .7 }))
    slip.position.set(-w * .08, h * .12, .0348); slip.rotation.z = (r() - .5) * .08
    g.add(slip)
  }
  for (const s of [-1, 1]) slab(-w / 2 - .002, s * h * .28, .03, .012, h * .14, .012, bakelite)
  // Glands where the conduit leaves the top and the rubber cable drops from the foot.
  rod(g, [0, h / 2, -.008], [0, h / 2 + .024, -.008], .013, iron, 8)
  for (const x of [-w * .2, w * .2]) {
    rod(g, [x, -h / 2 - .014, -.008], [x, -h / 2, -.008], .008, bakelite, 8)
    const fall = .09 + r() * .14, sway = (r() - .5) * .06
    wire(g, [[x, -h / 2 - .012, -.008], [x + sway * .4, -h / 2 - fall * .5, .004], [x + sway, -h / 2 - fall, -.02]], .0045, '#171412')
  }
  return g
}
