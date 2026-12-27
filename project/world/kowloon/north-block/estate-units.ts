import type { Unit } from '../../../components/architecture/podium-shops'
import type { Trade } from '../../../components/architecture/podium-shops/trades'
import type { estateShops } from './road-plan'

// What each bay under Mei Tung House is. The five copied boards keep the trade read from them; every other name,
// trade and whether it stands open is invented, as the 1989 tenants are not recorded.
const invented: [string, Trade][] = [
  ['\u{7c73}\u{8216}', 'rice'], ['\u{85e5}\u{884c}', 'medicine'], ['\u{4e94}\u{91d1}', 'hardware'], ['\u{58eb}\u{591a}', 'grocer'], ['\u{7406}\u{9aee}', 'barber'],
  ['\u{6d0b}\u{670d}', 'tailor'], ['\u{6587}\u{5177}', 'stationer'], ['\u{8336}\u{9910}\u{5ef3}', 'cafe'], ['\u{96dc}\u{8ca8}', 'grocer'],
]
const states: Unit['state'][] = ['open', 'half', 'open', 'shut', 'open', 'gate', 'open', 'half', 'open', 'shut']

export function shopUnits(west: number, east: number, bay: number, joints: number[], copied: typeof estateShops): Unit[] {
  const units: Unit[] = []
  for (let k = 0, x = west + bay / 2; x + bay / 2 <= east + .01; x += bay, k++) {
    const board = copied.find(([cx]) => Math.abs(cx - x) < bay / 2)?.[1]
    if (board === 'office') units.push({ x, state: 'office' })
    else if (board === 'striped') units.push({ x, state: 'shut' })
    else if (board) units.push({ x, state: 'open', trade: board })
    else if (joints.some(j => j - x <= bay / 2 && j - x > -bay / 2)) units.push({ x, state: 'stair' })
    else {
      const [name, trade] = invented[(k * 4 + 2) % invented.length]
      units.push({ x, name, trade, state: states[(k * 3 + 1) % states.length] })
    }
  }
  return units
}
