import * as T from 'three'
import { box, glow, light, rod } from '../../../../engine/objects'
import { aged } from '../../../../materials/oxidation'
import { worn } from '../../../../materials/surfaces'
import { upper } from '../upper'
import { center, landing, rise, start, steps, top, tread } from './stair-plan'

export function stair(g: T.Group, scene: T.Scene) {
  const concrete = worn('paving', 73),
    lime = worn('plaster', 16),
    handrail = aged('#803b25')
  const height = steps * rise
  const pavingEdge = 1.5
  const backOfFacade = pavingEdge + 0.2
  box(g, [-(start + pavingEdge) / 2, -0.05, center], [start - pavingEdge, 0.1, 2], concrete)
  for (let i = 0; i < steps; i++) {
    const d = start + tread * i,
      y = (i + 1) * rise
    box(g, [-d - tread / 2, y - 0.145, center], [tread, 0.29, 2], concrete)
    box(g, [-d, y - 0.024, center], [0.022, 0.037, 1.99], '#bcae88')
  }
  for (const s of [-1, 1]) {
    const z = center + s
    // Stop behind the facade so only one surface draws each entrance edge.
    const mid = -(landing + backOfFacade) / 2
    box(g, [mid, 3, z + s * 0.08], [landing - backOfFacade, 6, 0.16], lime)
    for (const d of [0, 1.02, 2.04, 3.06, 4.08]) {
      const y = 0.84 + (d * rise) / tread
      rod(g, [-start - d, y, z], [-start - d, y, z - s * 0.124], 0.019, handrail)
    }
    rod(g, [-start, 0.84, z - s * 0.124], [-top, height + 0.84, z - s * 0.124], 0.038, handrail)
  }
  box(g, [-(landing + top) / 2, height - 0.1, center], [landing - top, 0.2, 2], concrete)
  box(g, [-(landing + backOfFacade) / 2, 6, center], [landing - backOfFacade, 0.2, 2], lime)
  box(g, [-1.6, 4.32, center], [0.2, 3.35, 2], lime)
  const gateZ = center + 0.93
  for (let i = 0; i < 12; i++)
    box(g, [-landing + 0.067 + i * 0.099, height + 1.07, gateZ], [0.025, 2.14, 0.024], handrail)
  for (const y of [0.1, 0.92, 1.05, 1.97])
    box(g, [-landing + 0.6115, height + y, gateZ], [1.13, 0.044, 0.038], handrail)
  for (const y of [0.25, 1.78])
    rod(g, [-landing + 0.061, height + y - 0.051, gateZ], [-landing + 0.061, height + y + 0.051, gateZ],
      0.028, handrail)
  rod(g, [-landing + 1.1, height + 0.99, gateZ - 0.063],
    [-landing + 1.1, height + 0.99, gateZ + 0.009], 0.019, handrail)
  upper(g, scene, -landing, concrete)
  for (const d of [2.7, 5.85]) {
    const y = 2.37 + ((d - start) * rise) / tread
    rod(g, [-d - 0.32, y, center - 0.87], [-d + 0.32, y, center - 0.87], 0.042, glow('#fff1b8', 2))
    light(scene, [-d, y - 0.17, center - 0.56], '#ffcf89', 3.8, 4.2)
  }
}
