import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { vesselFinish } from '../wash-fittings'

const rx = .2, rz = .115, top = .062

/**
 * A raised glazed squat pan, .56 by .55, with a sunken bowl and two ridged foot pads.
 * It stands on y = 0, is centred on the origin and the bowl runs along x.
 */
export function squatPanFitting() {
  const g = new T.Group()
  const glaze = vesselFinish(false).clone()
  glaze.side = T.DoubleSide
  // The flat parts use the plain upper glaze, clear of the dark rings meant for a bowl.
  const flat = (shape: T.BufferGeometry, sx: number, sy: number) => {
    const uv = shape.attributes.uv
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * sx + .1, .56 + uv.getY(i) * sy)
    return shape
  }
  const shape = new T.Shape([[-.28, -.275], [.28, -.275], [.28, .275], [-.28, .275]].map(([x, y]) => new T.Vector2(x, y)))
  const hole = new T.Path()
  hole.absellipse(0, 0, rx * 1.1, rz * 1.1, 0, Math.PI * 2, true, 0)
  shape.holes.push(hole)
  const slab = new T.ExtrudeGeometry(shape, { depth: top - .006, bevelEnabled: true, bevelSize: .006, bevelThickness: .006, bevelSegments: 2, curveSegments: 24 })
  slab.rotateX(-Math.PI / 2)
  g.add(new T.Mesh(flat(slab, .9, .2), glaze))
  // Drain to rolled lip, so the stains of the finish sit at the bottom.
  const bowl = new T.Mesh(new T.LatheGeometry([[.2, .006], [.5, .01], [.74, .022], [.9, .042], [.98, top - .004], [1.04, top + .006], [1.11, top + .006], [1.14, top]]
    .map(([r, y]) => new T.Vector2(r, y)), 40), glaze)
  bowl.scale.set(rx, 1, rz)
  g.add(bowl)
  const water = new T.Mesh(new T.CircleGeometry(1, 24), new T.MeshStandardMaterial({ color: '#6d6a52', roughness: .05, metalness: .3 }))
  water.rotation.x = -Math.PI / 2
  water.scale.set(rx * .26, rz * .3, 1)
  water.position.set(0, .007, 0)
  g.add(water)
  for (const z of [-.19, .19]) {
    const pad = new T.Mesh(flat(new RoundedBoxGeometry(.34, .014, .1, 2, .006), .4, .08), glaze)
    pad.position.set(0, top + .006, z)
    g.add(pad)
    for (let i = -5; i <= 5; i++) {
      const ridge = new T.Mesh(flat(new RoundedBoxGeometry(.014, .008, .078, 1, .003), .05, .08), glaze)
      ridge.position.set(i * .029, top + .015, z)
      g.add(ridge)
    }
  }
  return g
}
