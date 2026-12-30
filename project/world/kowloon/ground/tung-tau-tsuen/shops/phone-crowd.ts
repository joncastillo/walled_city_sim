import * as T from 'three'
import type { Area } from '../../../../../../engine/areas'
import { loadClinicCast, loadCrowd } from '../../../../../components/characters/people'
import { gate } from '../approach/plan'
import { figure, type Figure } from './front-figure'
import { figures } from './front-life'
import { absent, road, standing } from './plan'
import { companionGlance } from './companion-glance'

type Resident = { outfit: Figure, seed: number, x: number, z: number }
export type PhoneCrowdArea = Area & { name: string, residents: Resident[] }

// Use the existing pavement placements. Jobs that need a cart, stall or
// seat wait for their prop, and the walkers stop here while they are idle.
export function phoneCrowdAreas(): PhoneCrowdArea[] {
  const blocks = new Map<number, Resident[]>()
  figures.forEach((outfit, seed) => {
    const [id, yaw, who, clothes, pose, extra] = outfit
    const at = standing.find(one => one.id === id)
    if (!at || at.z < road.curb + .18 || at.x >= road.frontEast ||
        pose === 'sit' || pose === 'serve' || pose === 'push' || extra?.hands) return
    absent.add(id)
    const block = Math.floor(at.x / 4)
    if (!blocks.has(block)) blocks.set(block, [])
    blocks.get(block)!.push({ outfit: [id, yaw, who, clothes, 'stand', extra], seed, x: at.x + gate.x, z: at.z + gate.z })
  })
  return Array.from(blocks, ([block, residents]) => {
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
  const companions = companionGlance()
  for (const one of area.residents) {
    const [id] = one.outfit
    const person = figure(one.outfit, (model, id, yaw = 0) => {
      model.name = 'road-' + id
      model.userData.drawTogether = true
      model.position.set(one.x, 0, one.z)
      model.rotation.y = yaw
      root.add(model)
      return model
    }, one.seed, companions.cue(id))
    companions.add(id, person)
  }
  return root
}

export function crowdPresent(area: PhoneCrowdArea, present: boolean) {
  for (const { outfit: [id] } of area.residents) {
    if (present) absent.delete(id)
    else absent.add(id)
  }
}
