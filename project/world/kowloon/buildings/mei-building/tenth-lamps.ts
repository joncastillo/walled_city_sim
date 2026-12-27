// The tube in each 10/F flat, in building metres: its own list, since the fittings, the flats and the live lights
// read it and no floor bake does. Positions inferred, clear of the ceiling fans.
import type { Lamp } from './lights'
import { floorY } from './plan'

const tube = (x: number, z: number): Lamp => ({ at: [x, floorY(11) - .34, z], ceiling: floorY(11) - .2, length: .62, kind: 'tube', place: 'room' })
// The flat with the bunk, then the flat with the washing machine.
export const tenthLamps = [tube(-6.75, -.33), tube(-3.05, .14)]
// The middle of the bare bulb on the landing between them.
export const landingLamp: [number, number, number] = [-3.28, floorY(10) + 2.1, -1.47]
