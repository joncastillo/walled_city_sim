import { tag, about } from '../../../../../engine/tag'
import * as T from 'three'
import { angleRail } from '../../../../components/plumbing/canopy'
import { aged } from '../../../../materials/oxidation'
import { box, paint, random, rod, wire } from '../../../../../engine/objects'
import { servicePaint } from '../../../../components/plumbing/pipe-fittings'
import { canopySlab } from '../../../../components/architecture/canopy-slab'
import { couplingAt } from '../../../../components/plumbing/pipe'
import { northEdge, southEdge } from '../../survey/map'
import { skyGaps } from './sky-gaps'


function serviceRack(g: T.Group) {
  // Red lead primer, chipped back to rust.
  const iron = servicePaint('#7e4430', .07)
  const r = random(331)
  // Narrow cross rails carry the existing cable and pipe hangers.
  for (let z = 5.5; z > northEdge; z -= 2.5) {
    angleRail(g, [0, 3.354, z], 3.08, .088, .066, iron)
    railFittings(g, [0, 3.31, z - .012], r)
  }
  for (let i = 0; couplingAt(i) < 20; i += 2) {
    const z = couplingAt(i) - 12
    if (z > northEdge && z < southEdge) {
      angleRail(g, [0, 3.348, z], 3.06, .076, .098, iron)
      railFittings(g, [0, 3.31, z - .02], r)
    }
  }
}

// What hangs under a rail: porcelain reel insulators on iron pins with their runs tied off, a flat number
// painted on a tin plate and, here and there, a coil of spare flex. `y` is the rail's underside.
function railFittings(g: T.Group, [, y, z]: [number, number, number], r: () => number) {
  const china = new T.MeshStandardMaterial({ color: '#d9d6c8', roughness: .16, emissive: '#d9d6c8', emissiveIntensity: .07 })
  const pin = aged('#4a4034')
  for (let x = -1.18 + r() * .12; x < 1.25; x += .24 + r() * .3) {
    rod(g, [x, y, z], [x, y - .035, z], .006, pin, 6)
    for (const [from, to, radius] of [[.022, .034, .024], [.034, .044, .014], [.044, .058, .023]]) rod(g, [x, y - from, z], [x, y - to, z], radius, china, 14)
    rod(g, [x, y - .058, z], [x, y - .068, z], .007, pin, 6)
    // The wire that was run through here, wrapped once round the waist of the reel.
    const turn = new T.Mesh(new T.TorusGeometry(.0165, .0035, 6, 18), pin)
    turn.rotation.x = Math.PI / 2; turn.position.set(x, y - .039, z); g.add(turn)
    wire(g, [[x - .016, y - .039, z], [x - .05, y - .06 - r() * .05, z + (r() - .5) * .3], [x - .02 + (r() - .5) * .1, y - .02, z + (r() < .5 ? -.55 : .55)]], .0045, r() < .5 ? '#1c1b19' : '#6d2c22')
  }
  if (r() < .6) {
    const x = (r() - .5) * 1.7, drop = .09 + r() * .06, tone = ['#1d1c1a', '#2c4560', '#6a2a20'][Math.floor(r() * 3)]
    for (let k = 0; k < 4; k++) {
      const loop = new T.Mesh(new T.TorusGeometry(drop + (r() - .5) * .014, .007, 6, 30), paint(tone))
      loop.position.set(x + (r() - .5) * .025, y - drop + .012, z - .03 - k * .012)
      loop.rotation.set((r() - .5) * .2, (r() - .5) * .3, 0)
      g.add(loop)
    }
    rod(g, [x, y + .02, z - .05], [x, y - .035, z - .05], .011, '#b7ab8c', 8)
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
