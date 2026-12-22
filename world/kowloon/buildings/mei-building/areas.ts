// The rooms of this building that have a path traced light map of their own: npm run bake:area -- <name>.
import * as T from 'three'
import { floorPlan, rect } from './layout'
import { floorY, toilets } from './plan'
import { fittedLamps } from './lights'

import type { Area, AreaFiles } from '../../../../engine/lighting/area-light'

const storey = (west: number, east: number, north: number, south: number, level: number) =>
  new T.Box3(new T.Vector3(west, floorY(level), north), new T.Vector3(east, floorY(level + 1) - .2, south))

// A 1 / F home or business, with the washroom in it left to its own bulb.
function firstFloor(name: string, room: string): Area {
  const inside = floorPlan(1).filter(p => p.name === room).map(p => {
    const a = rect(p)
    return storey(a.west, a.east, a.north, a.south, 1)
  })
  const apart = toilets.map(wc => new T.Box3(new T.Vector3(wc.west - .08, floorY(1) - .2, wc.north + .02), new T.Vector3(wc.east - .02, floorY(2), wc.south + .2)))
  const lamps = fittedLamps().filter(one => one.place === 'room').map(one => new T.Vector3(...one.at))
    .filter(at => inside.some(box => box.containsPoint(at)))
  return { name, inside, apart, lamps }
}

export const litRooms = () => [firstFloor('clinic', 'Acupuncture clinic'), firstFloor('home', 'Acupuncturist\'s home')]

export const litFiles = () => ({
  urls: import.meta.glob<string>('./area-light/*-light*.{webp,bin}', { eager: true, query: '?url', import: 'default' }),
  infos: import.meta.glob('./area-light/*-light.json', { eager: true, import: 'default' }) as AreaFiles['infos'],
})
