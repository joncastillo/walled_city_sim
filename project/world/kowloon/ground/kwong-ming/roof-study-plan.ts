import { gate } from '../tung-tau-tsuen/approach/plan'
import { bayWidth, gateHalfWidth, roofTop } from '../tung-tau-tsuen/shops/plan'

// Where the loose things of the two rooftop photographs stand, on the eastern front's second bay (bay 6).
// The roof line reads this too, so that it stands nothing of its own where they are.
export const studyRoof = { x: gate.x + gateHalfWidth + 1.5 * bayWidth, y: roofTop(6) - .008, z: gate.z, front: .5, back: 5.3 }

// Each thing's place from the middle of the bay (x) and the shop front (z), and the ground it covers, as
// [x0, x1, z0, z1] in the same frame. The tank's pipes stop just inside the roof's east edge.
export const studyTank = { x: .075, z: 4.35, yaw: Math.PI - .08 }
export const studyKept: [number, number, number, number][] = [
  [-1.23, 1.28, 3.4, 5.18], // the tank and its pipes
  [-.96, 1.16, 1.9, 3.42], // the lounger and slippers
]
