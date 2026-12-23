// The stretches of the lane that have a path traced light map of their own: npm run bake:area -- <name>.
import * as T from 'three'
import type { Area, AreaFiles } from '../../../../engine/lighting/area-light'

const box = (west: number, east: number, north: number, south: number) =>
  new T.Box3(new T.Vector3(west, -.3, north), new T.Vector3(east, 3.7, south))
const lamp = (x: number, y: number, z: number, colour: string, power: number) => ({ at: new T.Vector3(x, y, z), colour, power })

// A further stretch of the same lane, lit the same way: cool light down the gap overhead.
// `fixed` are the bulbs and the doorway spill under the rooms built across the lane (tunnels.ts), where no sky reaches.
const stretch = (name: string, north: number, south: number, lamps: number[], fixed: ReturnType<typeof lamp>[]): Area => ({
  name, inside: [box(-1.55, 3.1, north, south)], apart: [], lamps: [], cut: true, tiny: .15, strength: Math.PI,
  skip: /litter|grit|drain-cover|wires|lane-rat/,
  open: { glow: 14, sky: [.05, .07, .11], more: [...fixed, ...lamps.map(z => lamp(-.15, 2.36, z, '#b9cfdf', .8))] },
})

export const laneAreas = (): Area[] => [{
  // Past the salon, Mei's door, Uncle Keung's provisions and the noodle shop, with the pipes overhead.
  name: 'alley', inside: [box(-1.55, 3.1, -5.2, 5)], apart: [], lamps: [], cut: true, tiny: .15, strength: Math.PI,
  skip: /litter|grit|drain-cover|wires|lane-rat/,
  open: { glow: 14, sky: [.05, .07, .11], more: [lamp(2.2, 2.25, -3, '#ffd9a0', 1.4), lamp(2.3, 2.2, .62, '#ffb868', .7),
    lamp(-.12, 2.42, 5.3, '#ffc98a', .8),
    // What comes down the gap overhead from the windows above: cool and weak, hung under the wires.
    ...[-4.1, -1.5, 1.1, 3.6].map(z => lamp(-.15, 2.36, z, '#b9cfdf', .8))] },
}, stretch('alley2', -11, -5.2, [-9.3, -6.7], [lamp(.22, 2.7, -8.05, '#ffc98a', .8)]),
  stretch('alley3', 5, 9, [6.3, 8], [lamp(-.12, 2.42, 5.3, '#ffc98a', .8)]),
  stretch('alley4', -16, -11, [], [lamp(.42, 2.17, -12.15, '#ffc98a', .7), lamp(-.3, 2.22, -13.7, '#dfe8dc', .5),
    lamp(1.25, 1.7, -14.2, '#ffd9a0', .5)])]

export const laneFiles = () => ({
  urls: import.meta.glob<string>('./area-light/*-light*.{webp,bin}', { eager: true, query: '?url', import: 'default' }),
  infos: import.meta.glob('./area-light/*-light.json', { eager: true, import: 'default' }) as AreaFiles['infos'],
})
