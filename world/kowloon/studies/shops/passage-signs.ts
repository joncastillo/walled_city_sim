// What is fixed to the right wall of the alley mouth in city2: the road name brushed in red, the welfare
// association's enamel street plate and a small rusty iron box beside the door.
import { T, box, rod, place } from './kit'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { art, artMaterial } from './art'
import { aged } from '../../../../materials/oxidation'
import { glossy } from '../../../../materials/shop-reflection'

// A flat piece facing into the alley, its picture reading towards the street.
export function facing(g: T.Object3D, w: number, h: number, m: T.Material, x: number, y: number, z: number) {
  return place(g, new T.Mesh(new T.PlaneGeometry(w, h), m), x, y, z, -Math.PI / 2)
}
export const rounded = (g: T.Object3D, w: number, h: number, d: number, m: T.Material, x: number, y: number, z: number, edge = .006) =>
  place(g, new T.Mesh(new RoundedBoxGeometry(w, h, d, 2, Math.min(edge, w / 3, h / 3, d / 3)), m), x, y, z)

// skin: the face of the render, which the wall faces along -x.
export function alleySigns(g: T.Object3D, skin: number) {
  // 西城路 brushed straight onto the render, and a dab of the same red beside the plate.
  const red = artMaterial('xicheng-road').clone()
  red.alphaTest = .35
  red.roughness = .7
  facing(g, .42, .14, red, skin - .003, 1.74, -.3)
  facing(g, .016, .02, new T.MeshStandardMaterial({ color: '#8e1f28', roughness: .7 }), skin - .003, 1.73, -.04)

  // The enamel plate on four screws, standing a few millimetres off the wall.
  rounded(g, .008, .325, .52, glossy({ color: '#b9b5a8' }, .3), skin - .009, 1.72, .26, .003)
  const plate = art('xicheng-plate', .516, .322)
  plate.position.set(skin - .0155, 1.72, .26)
  plate.rotation.y = -Math.PI / 2
  g.add(plate)
  for (const y of [-.135, .135]) for (const z of [-.234, .234]) {
    rod(g, [skin - .0145, 1.72 + y, .26 + z], [skin - .0185, 1.72 + y, .26 + z], .0085, aged('#4a4038'), 12)
    box(g, [skin - .019, 1.72 + y, .26 + z], [.0012, .0026, .012], '#15110e').rotation.x = .5 + z + y
  }

  // A small rusty iron box screwed up beside the door: lid, hasp and two ears.
  const iron = aged('#46301f'), lip = aged('#2e2119'), z = -.585
  rounded(g, .044, .165, .095, iron, skin - .023, 1.55, z, .007)
  rounded(g, .06, .022, .112, lip, skin - .031, 1.646, z, .005)
  box(g, [skin - .048, 1.6, z], [.006, .055, .022], lip)
  place(g, new T.Mesh(new T.TorusGeometry(.008, .0025, 6, 14), aged('#6a5a46')), skin - .054, 1.572, z, Math.PI / 2)
  box(g, [skin - .046, 1.52, z], [.003, .012, .06], '#120c08')
  for (const y of [1.455, 1.675]) {
    box(g, [skin - .004, y, z], [.004, .024, .02], iron)
    rod(g, [skin - .006, y, z], [skin - .01, y, z], .0045, aged('#8a7a62'), 8)
  }
}
