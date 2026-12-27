import { T, box, rod, random } from '../kit'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { trayDressing } from './tray-dressing'

// A drying rack: rounded posts on blocks, runners, and slide-out bamboo trays of coiled noodle nests.
// Origin on the floor under the middle; 0.5 m wide on X and 0.74 m deep on Z. nest() lays one coil.
export function trayRack(wood: T.Material, nest: (g: T.Object3D, x: number, y: number, z: number, radius: number, seed: number, strands: number) => T.Object3D) {
  const g = new T.Group(), r = random(641)
  const bamboo = new T.MeshStandardMaterial({ color: '#a8854c', roughness: .55 })
  const darker = new T.MeshStandardMaterial({ color: '#7d5f34', roughness: .6 })
  const piece = (w: number, h: number, d: number, x: number, y: number, z: number, material = wood) => {
    const m = new T.Mesh(new RoundedBoxGeometry(w, h, d, 2, Math.min(w, h, d) * .28), material)
    m.position.set(x, y, z)
    g.add(m)
    return m
  }
  for (const x of [-.225, .225]) for (const z of [-.36, .36]) {
    piece(.038, 1.84, .038, x, .92, z)
    piece(.058, .045, .058, x, .022, z)
  }
  for (const z of [-.36, .36]) for (const y of [.1, 1.82]) piece(.45, .035, .025, 0, y, z)
  // A diagonal brace across the back stops the rack from racking.
  rod(g, [-.235, .16, -.34], [-.235, 1.74, .34], .008, darker, 8)
  for (let level = 0; level < 6; level++) {
    const y = .22 + level * .3, slide = level === 2 ? .045 : (r() - .5) * .012
    for (const x of [-.225, .225]) piece(.028, .026, .72, x, y - .022, 0)
    for (const s of [-1, 1]) {
      piece(.016, .045, .69, slide + s * .2, y + .008, 0)
      piece(.4, .045, .016, slide, y + .008, s * .345)
    }
    for (let i = 0; i < 17; i++) rod(g, [slide - .19 + i * .0238, y - .006, -.34], [slide - .19 + i * .0238, y - .006, .34], .006, i % 5 ? bamboo : darker, 6)
    for (const z of [-.22, 0, .22]) rod(g, [slide - .2, y - .015, z], [slide + .2, y - .015, z], .006, darker, 6)
    if (level === 0) continue
    for (let i = 0; i < 6; i++) {
      // Rack coils are seen at arm's length, so they take fewer, flatter loops than the table's.
      const coil = nest(g, slide + (i % 2 ? .085 : -.085) + (r() - .5) * .016, y, -.23 + Math.floor(i / 2) * .23 + (r() - .5) * .016, .074, 40 + level * 7 + i, 190)
      coil.scale.set(.88 + r() * .24, .6 + r() * .3, .88 + r() * .24)
    }
  }
  trayDressing(g, [1, 2, 3, 4, 5].map(level => .214 + level * .3), 1.84)
  return g
}
