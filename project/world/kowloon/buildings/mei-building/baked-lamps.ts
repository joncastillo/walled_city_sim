// The room and washroom lamps from 4/F up that the web game shows only as baked light, for the Unreal export.
// Rooms whose lamps are already live, in Mei's home and on 8/F and 10/F, are left out.
import { eighthLamps } from './eighth-lamps'
import { lamps } from './lamps'
import { floorLamps, type Lamp } from './lights'
import { top } from './plan'
import { landingLamp, tenthLamps } from './tenth-lamps'

const live: readonly (readonly [number, number, number])[] =
  [...eighthLamps.map(l => l.at), ...tenthLamps.map(l => l.at), landingLamp, lamps.room, lamps.attic]
const isLive = ({ at: [x, y, z] }: Lamp) => live.some(l => Math.abs(l[1] - y) < 1 && Math.hypot(l[0] - x, l[2] - z) < 1.3)

export const bakedLamps = () => Array.from({ length: top - 4 }, (_, i) => floorLamps(i + 4)).flat()
  .filter(lamp => (lamp.place === 'room' || lamp.place === 'washroom') && !isLive(lamp))
