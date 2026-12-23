import { tag, about } from '../../../../engine/tag'
import * as T from 'three'
import { angleRail } from '../../../../components/plumbing/canopy'
import { aged } from '../../../../materials/oxidation'
import { box } from '../../../../engine/objects'
import { canopySlab } from '../../../../components/architecture/canopy-slab'
import { couplingAt } from '../../../../components/plumbing/pipe'
import { northEdge, southEdge } from '../../survey/map'
import { skyGaps } from './sky-gaps'

const steel = '#413c35'

function serviceRack(g: T.Group) {
  const iron = aged(steel)
  // Narrow cross rails carry the existing cable and pipe hangers.
  for (let z = 5.5; z > northEdge; z -= 2.5)
    angleRail(g, [0, 3.354, z], 3.08, .088, .066, iron)
  for (let i = 0; couplingAt(i) < 20; i += 2) {
    const z = couplingAt(i) - 12
    if (z > northEdge && z < southEdge)
      angleRail(g, [0, 3.348, z], 3.06, .076, .098, iron)
  }
}

export function overhangs(g: T.Group, concrete: T.Material) {
  about(g, 'lane-service-rack', () => serviceRack(g))
  // Only the low shop canopies project beyond the parcel walls.
  for (const gap of skyGaps) {
    for (const side of [-1, 1]) {
      const x = side < 0 ? gap.west : gap.east
      const slab = canopySlab(1.65 - Math.abs(x), gap.south - gap.north, concrete, Math.round((gap.south + 20) * 3) + side)
      slab.position.set(x, 3.415, (gap.north + gap.south) / 2)
      if (side < 0) slab.rotation.y = Math.PI
      g.add(tag(slab, 'lane-overhang'))
    }
  }
}
