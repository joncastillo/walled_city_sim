import { about } from '../../../../../../engine/tag'
import { top, type Kind } from '../plan'
import type { WingKit } from '../kit'
import type { FitOut, Room } from './module'
import { toilet } from './rooms/toilet'
import { kitchen } from './rooms/kitchen'
import { living } from './rooms/living'
import { annex } from './rooms/living/annex'

const standard: FitOut = { toilet, kitchen, living }
const extension: FitOut = { ...standard, living: annex }

// The light baker reads the direct children in order. Keep that flat mesh
// list while retaining the apartment and room ownership on each part.
export function apartment(kit: WingKit, n: number, bay: number, kind: Kind, y: number, ceiling: number,
  slots: FitOut = n === top - 1 ? extension : standard) {
  const room: Room = { kit, n, bay, kind, y, ceiling, seed: n * 13 + bay * 7 }
  const address = 'kwong-wing/' + n + '/' + (bay + 1)
  function fit(slot: keyof FitOut) {
    const first = kit.g.children.length
    slots[slot](room)
    for (let i = first; i < kit.g.children.length; i++) {
      const data = kit.g.children[i].userData
      data.apartment = address
      data.room = slot
    }
  }
  fit('toilet')
  about(kit.g, 'wing-flat-' + kind, () => {
    fit('kitchen')
    fit('living')
  })
}
