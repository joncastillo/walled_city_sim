import * as T from 'three'
import type { Area } from '../../../../../../engine/areas'
import { loadClinicCast, loadCrowd } from '../../../../../components/characters/people'
import { gate } from '../approach/plan'
import { equipment } from './front-work'
import { residents as blocks, placePeople, type Resident } from './front-life'
import { absent } from './plan'

export type PhoneCrowdArea = Area & { name: string, residents: Resident[] }

// The phone pack contains the surrounding street. Stream the residents
// and their seats, loads and carts together on top of that scenery.
export function phoneCrowdAreas(): PhoneCrowdArea[] {
  return Array.from(blocks(), ([block, group]) => {
    const residents = group.map(one => ({ ...one, x: one.x + gate.x, z: one.z + gate.z }))
    crowdPresent({ residents }, false)
    const away = (x: number, z: number, y: number) =>
      Math.max(0, Math.min(...residents.map(one => Math.hypot(x - one.x, z - one.z, 3 * y))) - 3)
    return {
      id: 'phone-crowd-' + block, name: 'People on Tung Tau Tsuen Road',
      residents, near: 12, mb: residents.length * 3.5, spare: true, procedural: true,
      away, priority: at => away(at.x, at.z, at.y ?? 0) - 2,
    }
  })
}

export async function buildPhoneCrowd(area: PhoneCrowdArea) {
  await loadCrowd()
  // Both rigs occur in several blocks, which can arrive in any order.
  if (area.residents.some(({ outfit }) => outfit[2] === 'boy' || outfit[2] === 'patient')) await loadClinicCast()
  const root = new T.Group()
  root.name = area.id
  placePeople(root, area.residents)
  return root
}

export function crowdPresent(area: Pick<PhoneCrowdArea, 'residents'>, present: boolean) {
  for (const { outfit: [id] } of area.residents) {
    for (const item of [id, equipment[id]]) {
      if (!item) continue
      if (present) absent.delete(item)
      else absent.add(item)
    }
  }
}
