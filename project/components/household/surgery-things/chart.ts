// The body chart: a printed anatomy sheet between two turned battens, hung by a cord from a nail. The paper stands a
// little off the wall, ripples from years of damp and lifts at one lower corner. Back to the wall at z 0, floor at y 0.
// A chart of this kind is inferred: the drawing shows only a figure on the wall.
import * as T from 'three'
import { flat, material, Parts } from '../../props/parts'
import { picture, shade } from './kit'
import sheetPicture from './pictures/body-chart.webp'

const wide = .48, tall = .768, top = 1.875

const paper = () => material('surg-chart', () => {
  const map = picture('body-chart.webp', sheetPicture)
  return new T.MeshStandardMaterial({ map, roughness: .62, side: T.DoubleSide })
})

function sheet() {
  const shape = new T.PlaneGeometry(wide, tall, 30, 48), at = shape.getAttribute('position')
  for (let i = 0; i < at.count; i++) {
    const u = at.getX(i) / wide + .5, v = .5 - at.getY(i) / tall
    // Held flat at the battens; cockled between them, most towards the damp foot and the free edges.
    const free = Math.sin(Math.PI * v), ripple = Math.sin(u * 19 + v * 5) * .0016 + Math.sin(u * 7 - v * 23) * .0012
    const curl = Math.max(0, u - .74) * Math.max(0, v - .76) * .55
    const edge = (Math.abs(u - .5) * 2) ** 6 * .004
    at.setZ(i, .011 + free * (ripple * (.4 + v) + edge) + curl)
  }
  shape.computeVertexNormals()
  const mesh = new T.Mesh(shape, paper())
  mesh.position.y = top - tall / 2
  mesh.castShadow = mesh.receiveShadow = true
  return mesh
}

export function chart() {
  const p = new Parts(), wood = flat('#4a2e1a', .42), nail = flat('#4c4a44', .4, .7), cord = flat('#7a2a20', .9)
  for (const y of [top + .004, top - tall - .004]) {
    p.bar(wood, [-wide / 2 - .014, y, .013], [wide / 2 + .014, y, .013], .0095, .0095, 14)
    for (const s of [-1, 1]) p.ball(wood, [.014, .026, .026], [s * (wide / 2 + .018), y, .014], 12)
  }
  p.cord(cord, [[-.19, top + .012, .015], [-.08, top + .05, .013], [0, top + .082, .012], [.08, top + .05, .013], [.19, top + .012, .015]], .0021)
  p.bar(nail, [0, top + .082, .002], [0, top + .084, .017], .0028)
  p.ball(nail, [.011, .011, .006], [0, top + .084, .019], 10)
  const g = p.group()
  g.add(sheet())
  // The shadow of the sheet and a paler browned edge where an earlier, larger chart hung.
  const old = shade('#4a3418', .5, wide * 1.22, tall * 1.14, true, 13)
  old.position.set(.015, top - tall / 2 - .012, .0012)
  const behind = shade('#0e0a06', .75, wide * 1.08, tall * 1.04, true, 14)
  behind.position.set(.012, top - tall / 2 - .02, .0018)
  g.add(old, behind)
  return g
}
