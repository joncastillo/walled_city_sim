import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { box, random, rod, wire } from '../../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'
import { shopFinish } from '../../../../materials/shop-finish'

// The soldering iron on its coiled spring stand, the damp sponge in its tray and the reel of cored solder with
// a length drawn off. Stall frame; the bench is at y .8458.
export function solderingKit(g: T.Group) {
  const chrome = new T.MeshStandardMaterial({ color: '#a9aca4', roughness: .3, metalness: .85 })
  const solder = new T.MeshStandardMaterial({ color: '#b4b6ae', roughness: .34, metalness: .85 })
  // Steel browned and blued by years of heat.
  const heated = new T.MeshStandardMaterial({ color: '#6c5c50', roughness: .42, metalness: .8 })
  const scale = new T.MeshStandardMaterial({ color: '#2e2621', roughness: .7, metalness: .45 })
  const handle = shopFinish('mouldplastic', .38, 0, '#8a3220', .2), collar = shopFinish('mouldplastic', .4, 0, '#24211c', .2)
  const add = (geometry: T.BufferGeometry, finish: T.Material) => {
    const mesh = new T.Mesh(geometry, finish)
    g.add(mesh)
    return mesh
  }
  const z = -4.73
  // A turned part lying along x: pairs of station and radius.
  const turned = (profile: [number, number][], y: number, finish: T.Material) =>
    add(new T.LatheGeometry(profile.map(([at, rad]) => new T.Vector2(rad, at)), 20).rotateZ(-Math.PI / 2).translate(0, y, z), finish)

  // Cast base with soft corners, two ears and one continuous spring, widest at the mouth.
  add(new RoundedBoxGeometry(.14, .009, .062, 3, .004).translate(3.068, .8505, z), shopFinish('tinplate', .6, .5, '#46423a', .4))
  for (const x of [3.04, 3.11]) box(g, [x, .8605, z], [.006, .012, .026], '#55524a')
  const coil = Array.from({ length: 12 * 12 + 1 }, (_, i) => {
    const t = i / (12 * 12), a = t * 12 * Math.PI * 2, rad = .0145 + .0045 * t
    return new T.Vector3(3.028 + t * .1, .878 + Math.sin(a) * rad, z + Math.cos(a) * rad)
  })
  add(new T.TubeGeometry(new T.CatmullRomCurve3(coil), 12 * 20, .0017, 6), heated)

  // Chisel bit, tinned at the very end and black behind it; the element's barrel with its vent slots.
  turned([[2.981, 0], [2.983, .0012], [2.989, .0024]], .876, solder)
  turned([[2.989, .0024], [3.022, .0025], [3.022, 0]], .8763, scale)
  turned([[3.018, 0], [3.019, .0042], [3.026, .0046], [3.027, .0056], [3.126, .0056]], .878, heated)
  for (const x of [3.052, 3.061]) for (const s of [-1, 1]) box(g, [x, .878, z + s * .0055], [.006, .0022, .0006], '#14100d')
  // Guard flange, waisted grip with its ribs and the tapering sleeve over the lead.
  turned([[3.126, 0], [3.126, .016], [3.129, .0175], [3.134, .016], [3.136, .0115], [3.15, .0108]], .879, collar)
  turned([[3.15, .0108], [3.158, .0132], [3.175, .0122], [3.195, .0136], [3.222, .0138], [3.232, .0115], [3.234, 0]], .88, handle)
  for (let i = 0; i < 4; i++) add(new T.TorusGeometry(.0121, .0008, 5, 20).rotateY(Math.PI / 2).translate(3.168 + i * .006, .88, z), handle)
  turned([[3.232, .0072], [3.246, .0056], [3.258, .0042], [3.26, 0]], .8803, collar)
  wire(g, [[3.256, .8805, z], [3.3, .856, -4.7], [3.26, .8494, -4.66], [3.4, .8494, -4.65], [3.52, .8495, -4.68]], .0034, '#181614')

  // Sponge in a pressed tray, pitted and scorched brown where the bit is wiped on it.
  const tin = shopFinish('tinplate', .44, .6, '#6c6e66', .3)
  box(g, [2.93, .8478, -4.72], [.072, .003, .054], tin)
  for (const s of [-1, 1]) {
    box(g, [2.93, .8515, -4.72 + s * .027], [.075, .009, .0015], tin)
    box(g, [2.93 + s * .0368, .8515, -4.72], [.0015, .009, .054], tin)
  }
  const r = random(617)
  const pores = canvasMap(256, 192, c => {
    c.fillStyle = '#b8993c'
    c.fillRect(0, 0, 256, 192)
    for (let i = 0; i < 620; i++) {
      c.fillStyle = i % 4 ? `rgba(84,62,20,${.3 + r() * .5})` : 'rgba(226,204,120,.55)'
      c.beginPath(); c.ellipse(r() * 256, r() * 192, 1 + r() * r() * 6, 1 + r() * r() * 5, r() * 3, 0, 7); c.fill()
    }
    for (let i = 0; i < 16; i++) {
      c.strokeStyle = `rgba(38,22,8,${.35 + r() * .45})`
      c.lineWidth = 3 + r() * 9
      const x = 70 + r() * 90, y = 60 + r() * 60
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + 20 + r() * 50, y + (r() - .5) * 26); c.stroke()
    }
  })
  add(new RoundedBoxGeometry(.062, .013, .044, 2, .003).translate(2.93, .8558, -4.72),
    new T.MeshStandardMaterial({ map: pores, bumpMap: pores, bumpScale: 1.5, roughness: .7 }))

  // The reel: two card cheeks on a tube, the winding between them and a plain paper label.
  const card = shopFinish('greyboard', .82, 0, '#3c6478', .3)
  for (const y of [.846, .8754]) {
    add(new T.CylinderGeometry(.026, .026, .003, 28).translate(2.99, y + .0015, -4.67), card)
  }
  add(new T.CylinderGeometry(.016, .016, .027, 24).translate(2.99, .862, -4.67), solder)
  for (let i = 0; i < 12; i++)
    add(new T.TorusGeometry(.0192 - (i % 3) * .0004, .00115, 5, 32).rotateX(Math.PI / 2).translate(2.99, .8501 + i * .0022, -4.67), solder)
  add(new T.RingGeometry(.0075, .019, 28).rotateX(-Math.PI / 2).translate(2.99, .8786, -4.67), shopFinish('greyboard', .9, 0, '#d8cca6', .2))
  rod(g, [2.99, .8782, -4.67], [2.99, .8787, -4.67], .007, '#17140f', 20)
  wire(g, [[3.009, .866, -4.67], [3.045, .851, -4.655], [3.09, .8484, -4.668], [3.122, .8486, -4.692]], .0011, solder)
}
