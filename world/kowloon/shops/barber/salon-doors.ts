// The doors of the salon in Mei's building (study-9: an open leaf with a small red light beside the doorway and the
// window unit over it; City of Darkness p. 180: white tile beside the door and a tube over it). The leaves are the
// barber's, a little narrower. (x, z) is the shop's north-west inside corner.
import * as T from 'three'
import { box, light, rod } from '../../../../engine/objects'
import { about } from '../../../../engine/tag'
import { painted } from '../../../../materials/painted'
import { hungTube } from '../../../../components/household/hung-tube'
import { tiles } from '../../studies/hairdresser/tiles'
import { nameBoard } from './front'
import { prop } from './props'
import { doorUnit } from '../../../../components/household/window-aircon'
import { galvanised } from '../../../../components/plumbing/wet-kit'

const doorHead = 2.05 // The building's door head (its rooms/module.ts).

function leaf(g: T.Group, name: string, x: number, z: number, yaw: number) {
  const made = prop(g, name, x, .012, z, yaw, 'shop-salon-front')
  made.scale.set(.77 / (name === 'doorleaf' ? .86 : .82), (doorHead - .02) / 2.04, 1)
}

export function salonDoors(g: T.Group, x: number, z: number, width: number) {
  const timber = painted('teal', '#8f9a8a')
  const inside = x + width, face = inside + .15, mid = z + .88
  about(g, 'shop-salon-front', () => {
    // The frame round the street doorway, .8 wide between the walls.
    for (const at of [z + .465, z + 1.295]) box(g, [face - .06, (doorHead + .06) / 2, at], [.15, doorHead + .06, .05], timber)
    box(g, [face - .06, doorHead + .03, mid], [.15, .06, .88], timber)
    // White square tile beside the door, and the salon's name on it.
    box(g, [face + .006, 1.06, z + 1.56], [.012, 2.12, .48], tiles(.48, 2.12))
    const board = nameBoard()
    board.position.set(face + .015, 1.42, z + 1.56)
    board.rotation.y = Math.PI / 2
    g.add(board)
  })
  // The street door stands open, back towards the counter, clear of the way in.
  leaf(g, 'doorleaf', inside - .01, z + .505, Math.PI)
  // The storage door, shut, with its frame.
  about(g, 'shop-salon-front', () => {
    for (const at of [x + 2.385, x + 3.215]) box(g, [at, (doorHead + .06) / 2, z + 2.55], [.05, doorHead + .06, .13], timber)
    box(g, [x + 2.8, doorHead + .03, z + 2.55], [.88, .06, .13], timber)
  })
  leaf(g, 'storedoor', x + 2.415, z + 2.52, 0)
  // The outer case of the window unit over the street door: rusty steel and louvres.
  about(g, 'shop-aircon', () => {
    const unit = doorUnit(9)
    unit.position.set(face, 2.47, mid)
    unit.rotation.y = Math.PI / 2
    g.add(unit)
    const pipe = galvanised()
    rod(g, [face + .08, 2.26, z + .58], [face + .02, 2.22, z + .42], .011, pipe)
    rod(g, [face + .02, 2.22, z + .42], [face + .02, .05, z + .42], .011, pipe)
  })
  // The tube over the street door, on the head of the frame, and its light on the step.
  about(g, 'shop-tube-light', () => {
    const tube = hungTube(.9, 1.1, .07)
    tube.position.set(face + .07, doorHead + .12, mid)
    g.add(tube)
  })
  light(g, [face + .32, doorHead, mid], '#e9f1ff', 1.5, 3.5)
}
