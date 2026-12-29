import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { box, rod } from '../../../../engine/objects'

// P06 study, facing +Z. Dimensions in metres are provisional. The wall is 80 mm behind the tray.
export function kentCase(g: T.Group, face: T.Material, enamel: T.Material) {
  const steel = new T.MeshStandardMaterial({ color: '#686056', roughness: .53, metalness: .54 })
  const seal = new T.MeshStandardMaterial({ color: '#38322b', roughness: .87 })
  const width = .93, height = .735, rail = .024
  const opening = height - 2 * rail
  const tray = new T.Mesh(new RoundedBoxGeometry(width, height, .2, 2, .005), steel)
  tray.position.z = .1
  g.add(tray)

  // The dark bed shows through the clearance between the lens and the four folded strips.
  box(g, [0, 0, .2015], [width - .006, height - .006, .002], seal)
  const lens = new T.Mesh(new T.PlaneGeometry(width - 2 * rail - .004, opening - .004), face)
  lens.position.z = .205
  g.add(lens)
  function strip(x: number, y: number, w: number, h: number) {
    const lip = new T.Mesh(new RoundedBoxGeometry(w, h, .012, 2, .002), enamel)
    lip.position.set(x, y, .209)
    g.add(lip)
  }
  for (const side of [-1, 1]) {
    const y = side * (height - rail) / 2
    strip(0, y, width, rail)
    strip(side * (width - rail) / 2, 0, rail, opening - .001)
    for (const x of [-.433, -.15, .15, .433]) {
      rod(g, [x, y, .2152], [x, y, .216], .007, seal, 16)
      rod(g, [x, y, .2162], [x, y, .219], .005, steel, 6)
    }

    // Twin standoffs leave a drainage gap behind the case. The plate bolts flank each arm.
    const x = side * .394
    box(g, [x, 0, -.075], [.092, .65, .008], steel)
    for (const up of [-.27, .27]) {
      box(g, [x, up, -.0355], [.036, .04, .07], steel)
      for (const offset of [-.032, .032]) {
        rod(g, [x + offset, up, -.0705], [x + offset, up, -.065], .008, steel, 6)
      }
    }
  }
}
