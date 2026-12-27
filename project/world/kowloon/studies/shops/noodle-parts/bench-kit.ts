import { T, rod, random, wire } from '../kit'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

// What a wrapping table holds: a fanned stack of cut brown paper under a brass weight, a broad noodle knife,
// a beam balance, and below on the shelf enamel basins and tied bales of paper.
// x, z are the table's middle; top is the height of its working face; shelf that of the lower board.
export function benchKit(g: T.Object3D, x: number, z: number, top: number, shelf: number, paper: T.Material) {
  const r = random(815)
  const brass = new T.MeshStandardMaterial({ color: '#b08a3c', metalness: .65, roughness: .34, emissive: '#1c1506' })
  const steel = new T.MeshStandardMaterial({ color: '#9b9c94', metalness: .55, roughness: .3, emissive: '#141410' })
  const timber = new T.MeshStandardMaterial({ color: '#5a3a20', roughness: .55 })
  const enamel = new T.MeshStandardMaterial({ color: '#e4e0cf', roughness: .22 })
  const rim = new T.MeshStandardMaterial({ color: '#23345c', roughness: .3 })
  const add = (geometry: T.BufferGeometry, material: T.Material, px: number, py: number, pz: number) => {
    const m = new T.Mesh(geometry, material)
    m.position.set(px, py, pz)
    g.add(m)
    return m
  }
  for (let i = 0; i < 16; i++)
    add(new T.BoxGeometry(.3, .0022, .23), paper, x + .34 + (r() - .5) * .012, top + .0012 + i * .0023, z + .06 + (r() - .5) * .012).rotation.y = .18 + (r() - .5) * .07
  add(new T.CylinderGeometry(.028, .033, .04, 18), brass, x + .34, top + .057, z + .06)
  add(new T.SphereGeometry(.012, 12, 8), brass, x + .34, top + .084, z + .06)
  // The knife lies flat: a wide rectangular blade and a round wooden grip.
  add(new T.BoxGeometry(.2, .004, .085), steel, x + .02, top + .004, z + .3).rotation.y = .5
  rod(g, [x + .108, top + .012, z + .252], [x + .21, top + .012, z + .196], .014, timber, 10)
  // Balance: cast foot, post, beam and two hung brass pans.
  const bx = x + .52, bz = z + .24
  add(new RoundedBoxGeometry(.2, .03, .11, 2, .01), timber, bx, top + .015, bz)
  rod(g, [bx, top + .03, bz], [bx, top + .24, bz], .008, brass, 10)
  rod(g, [bx - .15, top + .228, bz], [bx + .15, top + .238, bz], .006, brass, 8)
  add(new T.SphereGeometry(.014, 12, 8), brass, bx, top + .246, bz)
  for (const s of [-1, 1]) {
    const px = bx + s * .145, hang = top + .233 + s * .005, pan = top + .085 + s * .005
    for (const a of [0, 2.1, 4.2]) wire(g, [[px, hang, bz], [px + Math.cos(a) * .058, pan + .012, bz + Math.sin(a) * .058]], .0012, '#8a6c30')
    add(new T.LatheGeometry([[0, 0], [.045, .003], [.063, .016]].map(([u, v]) => new T.Vector2(u, v)), 24), brass, px, pan, bz)
  }
  // Nested white basins with blue rims.
  for (let i = 0; i < 3; i++) {
    const y = shelf + i * .024
    add(new T.LatheGeometry([[0, .004], [.1, .004], [.15, .07], [.162, .074]].map(([u, v]) => new T.Vector2(u, v)), 32), enamel, x - .36, y, z + .1)
    add(new T.TorusGeometry(.162, .0042, 8, 40), rim, x - .36, y + .074, z + .1).rotation.x = Math.PI / 2
  }
  enamel.side = T.DoubleSide
  for (const [dx, dz, tall] of [[.12, .06, .13], [.45, -.05, .09]]) {
    add(new RoundedBoxGeometry(.27, tall, .36, 3, .018), paper, x + dx, shelf + tall / 2, z + dz).rotation.y = (r() - .5) * .2
    for (const s of [-.08, .08]) wire(g, [[x + dx - .14, shelf, z + dz + s], [x + dx - .14, shelf + tall + .004, z + dz + s], [x + dx + .14, shelf + tall + .004, z + dz + s], [x + dx + .14, shelf, z + dz + s]], .003, '#c9ac68')
  }
}
