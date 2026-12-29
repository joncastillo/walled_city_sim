import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { box, rod } from '../../../../engine/objects'
import { aged } from '../../../materials/oxidation'

// The front skin ends at z = .293. Leave the dark screen visible between folded louvres.
export function motorCover(g: T.Group, shell: T.Material) {
  const plate = new T.Mesh(new RoundedBoxGeometry(.184, .181, .006, 1, .003), shell)
  plate.position.set(.244, .19, .2965)
  g.add(plate)
  box(g, [.244, .19, .3005], [.145, .155, .001], '#252621')
  const blade = new RoundedBoxGeometry(.143, .003, .014, 1, .0014)
  for (let i = 0; i < 8; i++) {
    const lip = new T.Mesh(blade, shell)
    lip.rotation.x = .61
    lip.position.set(.244, .1235 + i * .019, .308)
    g.add(lip)
  }
  for (const x of [.162, .326]) for (const y of [.112, .268])
    rod(g, [x, y, .3], [x, y, .3025], .004, '#656055', 8)
}

export function freezerLid(g: T.Group) {
  const paint = aged('#557877')
  const seal = new T.MeshStandardMaterial({ color: '#373932', roughness: .76 })
  const metal = new T.MeshStandardMaterial({ color: '#aaa99b', metalness: .55, roughness: .39 })
  const glass = new T.MeshStandardMaterial({
    color: '#b6d7d4', roughness: .13, transparent: true, opacity: .2, depthWrite: false,
  })
  const end = new RoundedBoxGeometry(.04, .189, .588, 2, .007)
  const rail = new RoundedBoxGeometry(.683, .189, .044, 2, .005)
  const pane = new RoundedBoxGeometry(.344, .008, .488, 1, .002)
  const pull = new RoundedBoxGeometry(.023, .014, .177, 2, .006)
  for (const side of [-1, 1]) {
    const cap = new T.Mesh(end, paint)
    cap.position.set(side * .362, .805, 0)
    const rim = new T.Mesh(rail, paint)
    rim.position.set(0, .805, side * .272)
    g.add(cap, rim)

    // Two bypass panes overlap at the centre with 4 mm between them.
    const x = side * .164
    const y = .89 + side * .006
    const slide = new T.Mesh(pane, glass)
    slide.position.set(x, y, 0)
    g.add(slide)
    for (const edge of [-1, 1]) {
      box(g, [x, y, edge * .247], [.344, .009, .005], seal)
      box(g, [x + edge * .1745, y, 0], [.004, .009, .488], metal)
    }
    const handle = new T.Mesh(pull, seal)
    handle.position.set(side * .29, y + .031, 0)
    g.add(handle)
    for (const z of [-.071, .071])
      rod(g, [side * .29, y + .0044, z], [side * .29, y + .0236, z], .009, metal, 12)
  }
}
