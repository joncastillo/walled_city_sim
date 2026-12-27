import * as T from 'three'
import { tag } from '../../../../../../engine/tag'
import { rod } from '../../../../../../engine/objects'
import { aged } from '../../../../../materials/oxidation'
import { carryingRails, lampHood, rolledAwning, slackWire } from '../../../../../components/signs/board-fittings'
import { trailingPlant } from '../../../../../components/household/trailing-plant'
import { city4Place, type city4Boards } from './city4-boards'

// What hangs among the city4 boards besides the boards, at the places public/references/study-5.jpg shows it: the
// carrying rails, the hood over the Coca-Cola board, the rolled awnings and wires under the boards and a plant behind
// them. All of it is above head height and behind the faces of the boards. Depths and fixings are inferred.
export function signBand(g: T.Group, wallAt: (x: number) => number | null, hung: ReturnType<typeof city4Boards>) {
  const { arms, boards } = hung
  // The nearest height to y at which something of half height `half` misses every board's iron between west and east.
  const clearOfIrons = (west: number, east: number, y: number, half: number) => {
    for (let k = 0; k < 60; k++) {
      const at = y + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * .012
      if (!arms.some(([px, py]) => px > west - .045 && px < east + .045 && Math.abs(py - at) < half + .016)) return at
    }
    return y
  }
  // The wall furthest out under a run, so nothing sinks into a bay that stands proud of its neighbour.
  // Above the shop beams the storey walls stand .06 behind the shop fronts that wallAt gives.
  const upper = .06
  const wall = (west: number, east: number) => Math.min(...[west, (west + east) / 2, east].map(x => wallAt(x) ?? .3)) + upper
  // Balcony cages keep out from in front of whatever is marked as hung here.
  const hang = (thing: T.Object3D, id: string) => { thing.userData.hung = true; g.add(tag(thing, id)) }

  const rails = city4Place([500, 310, 740, 325]), railZ = -1.625
  const lines = [rails.low, rails.high + .02].map(y => clearOfIrons(rails.west, rails.east, y, .03))
  const frame = new T.Group()
  carryingRails(frame, rails.west, rails.east, lines, railZ, wall(rails.west, rails.east), 61)
  // Each board in front of a rail is clipped to it, by the one hanging furthest back there.
  const clip = aged('#4a4038')
  for (const y of lines) for (let x = rails.west + .16; x < rails.east; x += .31) {
    const over = boards.filter(b => Math.abs(x - b.x) < b.w / 2 - .03 && Math.abs(y - b.y) < b.h / 2 - .03)
    if (!over.length) continue
    const back = Math.max(...over.map(b => b.z)) + .022
    rod(frame, [x, y, back], [x, y, railZ - .002], .009, clip, 6)
  }
  hang(frame, 'road-sign-city4')

  // The hood over the drinks sign, reaching past it on the photo's left (east), on two arms from the wall.
  const cola = boards[hung.cola], hoodEast = Math.min(cola.x + cola.w / 2 + .12, 17.12), hoodWest = cola.x - cola.w / 2 + .1
  const hoodY = cola.y + cola.h / 2 + .09, hoodBack = cola.z - .115
  const hood = lampHood(hoodEast - hoodWest)
  hood.position.set((hoodWest + hoodEast) / 2, hoodY, hoodBack)
  const lamp = new T.Group(), iron = aged('#565349')
  lamp.add(hood)
  for (const x of [hoodWest + .07, hoodWest + .42]) {
    const face = (wallAt(x) ?? .09) + upper
    rod(lamp, [x, hoodY, hoodBack - .012], [x, hoodY, face - .006], .011, iron, 6)
    rod(lamp, [x, hoodY - .012, hoodBack + .02], [x, hoodY - .3, face - .006], .006, iron, 6)
  }
  slackWire(lamp, [[hoodWest + .07, hoodY + .012, hoodBack], [hoodWest - .05, hoodY + .1, -1.2], [hoodWest + .03, hoodY + .03, -.6], [hoodWest + .1, hoodY + .22, wall(hoodWest, hoodEast)]])
  hang(lamp, 'road-sign-city4')

  // Rolled awnings in the shade under the boards, and the one under the red eating-house board.
  const clutter = city4Place([493, 445, 693, 480]), under = city4Place([693, 418, 762, 443])
  for (const [west, east, y, z, color, seed] of [
    [clutter.west + .03, clutter.west + .86, clutter.high - .08, -1.33, '#2b3330', 3],
    [clutter.west + .93, clutter.east, clutter.low + .24, -1.12, '#4a3128', 8],
    [under.west - .04, under.east - .04, under.low + .06, -1.47, '#24262a', 12],
  ] as const) {
    // The roll and its skirt hang from y + .07 to y - .23.
    const at = clearOfIrons(west - .03, east + .03, y - .08, .15) + .08
    hang(rolledAwning(west, east, at, z, wall(west, east), color, seed), 'road-awning')
  }
  // Wires slung bay to bay behind the faces, sagging between their ties.
  const wires = new T.Group()
  for (const [n, [y, z, sag]] of ([[clutter.low + .08, -.98, .14], [clutter.high - .02, -1.2, .22], [under.high, -1.05, .3], [clutter.low + .3, -1.56, .17]] as const).entries()) {
    const west = under.west - .2 + n * .11, east = clutter.east + .25 - n * .07, span = east - west
    const points = [0, .22, .45, .7, 1].map((t, i): [number, number, number] =>
      [west + span * t, clearOfIrons(west + span * t - .12, west + span * t + .12, y - sag * [0, .7, 1, .6, -.3][i], .004), z - (i % 2) * .05])
    slackWire(wires, points, n % 2 ? .005 : .009)
    // Each end runs back to a staple on the wall.
    for (const end of [points[0], points[points.length - 1]]) slackWire(wires, [end, [end[0], end[1] + .03, (wallAt(end[0]) ?? .1) + upper]], .004)
  }
  hang(wires, 'road-front-wires')

  const green = city4Place([497, 353, 521, 400]), x = (green.west + green.east) / 2 + .04, z = -1.3
  const plant = trailingPlant((wallAt(x) ?? .2) + upper - z - .004, 21)
  // Its runners hang .4 below the foot of the pot and its crown stands .42 above.
  plant.position.set(x, clearOfIrons(x - .16, x + .16, green.low + .42, .32) - .06, z)
  hang(plant, 'road-balcony-plants')
}
