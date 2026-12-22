import { about } from '../../../../../engine/tag'
import { type Kind } from '../plan'
import type { WingKit } from '../kit'
import { toilet } from './rooms/toilet/index'
import { cooking } from './rooms/kitchen/index'
import { furnish } from './rooms/living/index'

// Emit in bake order. A flat owns the fittings and solids on its side of the door.
export function apartment(kit: WingKit, n: number, bay: number, kind: Kind, y: number, ceiling: number) {
  const first = kit.g.children.length
  toilet(kit, n, bay, y, ceiling)
  about(kit.g, 'wing-flat-' + kind, () => {
    cooking(kit, n, bay, y, n * 13 + bay * 7)
    furnish(kit, n, kind, bay, y, ceiling)
  })
  const address = 'kwong-wing/' + n + '/' + (bay + 1)
  for (let i = first; i < kit.g.children.length; i++) kit.g.children[i].userData.apartment = address
}
