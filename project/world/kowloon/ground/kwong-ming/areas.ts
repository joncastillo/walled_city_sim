// The stretches of the lane that have a path traced light map of their own: npm run bake:area -- <name>.
import * as T from 'three'
import type { Area, AreaFiles } from '../../../../../engine/lighting/area-light'

const box = (west: number, east: number, north: number, south: number) =>
  new T.Box3(new T.Vector3(west, -.3, north), new T.Vector3(east, 3.7, south))
const lamp = (x: number, y: number, z: number, colour: string, power: number) => ({ at: new T.Vector3(x, y, z), colour, power })

// The lane is lit by its bulbs and drawn glows alone: no sky and no spill from windows overhead (owner, 2026-12-26).
// A further stretch of the same lane, lit the same way.
// `fixed` are the bulbs and the doorway spill under the rooms built across the lane (tunnels.ts), where no sky reaches.
const stretch = (name: string, north: number, south: number, fixed: ReturnType<typeof lamp>[]): Area => ({
  name, inside: [box(-1.55, 3.1, north, south)], apart: [], lamps: [], cut: true, tiny: .15, strength: Math.PI,
  skip: /litter|grit|drain-cover|wires|lane-rat/,
  open: { glow: 14, sky: [0, 0, 0], more: fixed },
})

export const laneAreas = (): Area[] => [{
  // Past the salon, Mei's door, Uncle Keung's provisions and the noodle shop, with the pipes overhead.
  name: 'alley', inside: [box(-1.55, 3.1, -5.2, 5)], apart: [], lamps: [], cut: true, tiny: .15, strength: Math.PI,
  skip: /litter|grit|drain-cover|wires|lane-rat/,
  open: { glow: 14, sky: [0, 0, 0], more: [lamp(2.2, 2.25, -3, '#ffd9a0', 1.4), lamp(2.3, 2.2, .62, '#ffb868', .7),
    lamp(-.12, 2.42, 5.3, '#ffc98a', .8)] },
}, stretch('alley2', -11, -5.2, [lamp(.22, 2.7, -8.05, '#ffc98a', .8)]),
  stretch('alley3', 5, 9, [lamp(-.12, 2.42, 5.3, '#ffc98a', .8)]),
  stretch('alley4', -16, -11, [lamp(.42, 2.17, -12.15, '#ffc98a', .7), lamp(-.3, 2.22, -13.7, '#dfe8dc', .5),
    lamp(1.25, 1.7, -14.2, '#ffd9a0', .5)])]

export const laneFiles = () => ({
  urls: import.meta.glob<string>('./area-light/*-light*.{webp,bin}', { eager: true, query: '?url', import: 'default' }),
  infos: import.meta.glob('./area-light/*-light.json', { eager: true, import: 'default' }) as AreaFiles['infos'],
})
