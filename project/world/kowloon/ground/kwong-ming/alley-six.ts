import * as T from 'three'
import { box, random, rod, wire } from '../../../../../engine/objects'
import { tag } from '../../../../../engine/tag'
import { redRemains, redSticker, ventedShutter } from '../../../../components/architecture/vented-shutter'
import { boxLantern } from '../../../../components/electrical/box-lantern'
import { hardHat } from '../../../../components/props/hard-hat'
import { oilDrum } from '../../../../components/props/oil-drum'
import { carrierBag } from '../../../../components/props/carrier-bag'
import { clippedPipe } from '../../../../components/plumbing/clipped-pipe'
import { rubbishPile } from '../../../../components/props/rubbish'
import { alleyElbow } from './alley-six-elbow'
import { crumpled } from './alley-six-floor'

// The stretch north of the column that reads "No. 6 Kwong Ming Street", after the reference view moma96, seen
// looking north: two vented steel doors on the east wall, the site helmet, cut drum and rubbish along the west
// wall, and the lamp and pipes further on. Positions along the lane are inferred.
const EAST = 1.5, WEST = -1.5
type Rest = (x: number, z: number) => number

// A thing built facing +z, set against a side wall with its face to the lane.
function onWall<V extends T.Object3D>(g: T.Group, part: V, side: 1 | -1, y: number, z: number, id: string) {
  part.position.set(side * EAST, y, z)
  part.rotation.y = -side * Math.PI / 2
  g.add(tag(part, id))
  return part
}

function eastSide(g: T.Group) {
  // Each door stands off the flaking wall. The near one ends under the meter board, the far one rises to the
  // pipes, as the tall doors of the view do.
  const near = onWall(g, ventedShutter({ width: 1.05, height: 1.77, seed: 5, stand: .03 }), 1, 0, -13.275, 'lane-shutter')
  near.position.x -= .03
  const sticker = redSticker()
  sticker.position.set(.24, 1.36, .0305); sticker.rotation.z = .04
  near.add(sticker)
  // The remains of a pasted paper on the post nearer the walker.
  const marks = redRemains()
  marks.position.set(.494, 1.5, .0525)
  near.add(marks)
  onWall(g, ventedShutter({ width: .86, height: 2.2, seed: 17, stand: .036 }), 1, 0, -15.18, 'lane-shutter').position.x -= .036

  const fittings = new T.Group()
  g.add(tag(fittings, 'pipe'))
  // A dark post between the two doors and the old pipe beside the far one.
  box(fittings, [EAST - .021, .99, -13.87], [.038, 1.98, .07], '#24231f')
  rod(fittings, [EAST - .033, .004, -14.69], [EAST - .033, 2.3, -14.69], .024, '#2b2924', 14)
  for (const y of [.35, 1.2, 2.05]) box(fittings, [EAST - .02, y, -14.69], [.036, .028, .08], '#4c4236')
  // Boxed trunking along the top of the wall: a cream board over a brown one, in two lengths.
  for (const [z, long, lift] of [[-13.3, 1.5, 0], [-14.83, 1.5, .006]] as const) {
    box(fittings, [EAST - .046, 2.295 + lift, z], [.088, .045, long], '#8b7f62')
    box(fittings, [EAST - .036, 2.245 + lift, z], [.068, .05, long - .03], '#4f3d2a')
    for (let k = -1; k <= 1; k++) box(fittings, [EAST - .048, 2.272 + lift, z + k * long * .38], [.096, .104, .022], '#35302a')
  }
}

function westSide(g: T.Group, rest: Rest) {
  onWall(g, hardHat(), -1, 1.72, -12.76, 'lane-hard-hat')
  // A yellowed length of pipe stood behind the drum.
  const z = -12.98
  let foot = rest(WEST + .08, z)
  for (const dx of [-.014, .014]) for (const dz of [-.014, .014]) {
    foot = Math.max(foot, rest(WEST + .08 + dx, z + dz))
  }
  const hose = clippedPipe(1.38 - foot, '#a08a3c')
  hose.position.set(WEST, foot, z)
  g.add(tag(hose, 'lane-yellow-pipe'))

  const drum = oilDrum({ radius: .2, height: .36, paint: '#5a3320', seed: 23 })
  drum.position.set(-1.29, rest(-1.29, -13.27) + .001, -13.27)
  drum.rotation.y = 2.1
  g.add(tag(drum, 'lane-junk-drums'))

  const heap = new T.Group()
  g.add(tag(heap, 'lane-rubbish'))
  carrierBag(heap, [-1.3, rest(-1.3, -13.62) + .004, -13.62], { turn: 1.2, seed: 41 })
  const bags: [number, number, number, number, number, string][] = [
    [-1.37, -13.66, .2, .25, .17, '#b9b6ab'], [-1.25, -13.83, .2, .19, .09, '#a97f7e'],
    [-1.39, -13.9, .16, .2, .13, '#c4c0b2'],
  ]
  bags.forEach(([x, z, w, d, h, color], i) => crumpled(heap, [x, rest(x, z), z], [w, d, h], color, 61 + i))
  // Two yellow cartons, one stove in.
  for (const [x, z, turn, lift] of [[-1.23, -13.48, .5, 0], [-1.3, -13.73, -.7, .002]] as const) {
    const carton = new T.Group()
    carton.position.set(x, rest(x, z) + .003 + lift, z); carton.rotation.y = turn
    box(carton, [0, .045, 0], [.15, .086, .11], '#a9861f')
    box(carton, [0, .092, 0], [.158, .006, .118], '#bf9d2c')
    box(carton, [0, .045, .0565], [.09, .04, .001], '#7c2a1c')
    heap.add(carton)
  }
  // The flattened grey wrapping beside the pile.
  crumpled(heap, [-1.12, rest(-1.12, -14.03), -14.03], [.3, .34, .035], '#77797a', 71)

  const posts = new T.Group()
  g.add(tag(posts, 'pipe'))
  // Further on: a short white standpipe with its elbow, and white uprights clipped to the wall.
  const x = -1.41, pipeZ = -15.35
  const elbow = alleyElbow(rest(x, pipeZ) + .002, x - WEST)
  elbow.position.set(x, 0, pipeZ)
  posts.add(elbow)
  for (const [z, top, r] of [[-17.34, 2.2, .022], [-17.45, 2.45, .016], [-17.58, 1.85, .019]] as const) {
    rod(posts, [-1.47, rest(-1.47, z) + .002, z], [-1.47, top, z], r, '#aaa99f', 12)
    for (const y of [.5, top - .2]) box(posts, [WEST + .016, y, z], [.028, .02, r * 2 + .03], '#57544c')
  }
  // A white-painted rail frame leant on the wall.
  const frame = new T.Group()
  g.add(tag(frame, 'lane-white-frame'))
  for (const z of [-16.12, -16.52]) rod(frame, [-1.31, rest(-1.31, z) + .012, z], [-1.485, .94, z], .014, '#b4b2a6', 10)
  for (const t of [.3, .62, .94]) rod(frame, [-1.31 - .175 * t, .94 * t, -16.12], [-1.31 - .175 * t, .94 * t, -16.52], .009, '#9c9a8e', 8)

  const scrap = rubbishPile(.7, .24, random(88))
  scrap.position.set(-1.48, 0, -17.0)
  g.add(tag(scrap, 'lane-rubbish'))
  crumpled(scrap, [.14, .03, .1], [.1, .12, .07], '#8c2b22', 93)
}

function overhead(g: T.Group) {
  const lamp = boxLantern({ size: .2, drop: .2 })
  lamp.position.set(.24, 2.155, -15.12)
  g.add(tag(lamp, 'lane-bulb'))
  // Two pipes crossing from wall to wall just under the ceiling, the thinner one behind.
  const pipes = new T.Group()
  g.add(tag(pipes, 'pipe'))
  for (const [z, y, r, color] of [[-12.72, 2.2, .027, '#34332e'], [-13.02, 2.27, .016, '#23221f']] as const) {
    rod(pipes, [WEST, y, z], [EAST, y + .012, z], r, color, 14)
    for (const x of [-.85, .35, 1.05]) rod(pipes, [x, y, z], [x + .055, y, z], r * 1.3, '#4a4238', 14)
  }
}

export function alleySix(g: T.Group, rest: Rest) {
  eastSide(g)
  westSide(g, rest)
  overhead(g)
  // A pale woven sack slumped against the east wall further on.
  const pale = new T.Group()
  crumpled(pale, [1.37, rest(1.37, -16.15), -16.15], [.24, .4, .34], '#9d9d94', 57)
  wire(pale, [[1.36, rest(1.37, -16.15) + .33, -16.2], [1.33, rest(1.37, -16.15) + .37, -16.13], [1.37, rest(1.37, -16.15) + .32, -16.08]], .006, '#5d503a')
  g.add(tag(pale, 'lane-sacks'))
}
