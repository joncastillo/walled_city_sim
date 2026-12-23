import * as T from 'three'
import type { Person } from '../../../components/characters/people'
import { stool } from '../../../components/street/market-stall/fittings'
import { random, wire } from '../../../engine/objects'
import { tone } from './road-shops'

// What the market people are doing, and the goods hung and stood about their stalls. All invented.
export type Pose = 'sit' | 'bag' | 'carry' | 'reach' | 'hips' | 'back'

// A thin carrier bag hanging from the fingers, its handles gathered at y 0.
function carrier(color: string) {
  const g = new T.Group(), skin = tone(color, .35)
  const belly = new T.Mesh(new T.LatheGeometry([[0, -.36], [.09, -.345], [.125, -.28], [.105, -.2], [.035, -.13], [.012, -.1]].map(([r, y]) => new T.Vector2(r, y)), 14), skin)
  belly.scale.z = .6
  g.add(belly)
  for (const s of [-1, 1]) wire(g, [[s * .02, -.12, 0], [s * .025, -.05, 0], [0, 0, 0]], .006, skin)
  return g
}

export function pose(man: Person, doing: Pose, seed: number) {
  const { bones, model } = man, r = random(seed * 61 + 5)
  const spot = (x: number, y: number, z: number) => model.localToWorld(new T.Vector3(x, y, z))
  model.updateMatrixWorld(true)
  // Hang something from a hand, upright whatever the wrist is doing.
  const hold = (side: 'L' | 'R', thing: T.Object3D) => {
    const hand = bones[`hand${side}`]
    hand.updateWorldMatrix(true, false)
    thing.quaternion.copy(hand.getWorldQuaternion(new T.Quaternion()).invert())
    thing.position.set(0, -.075, 0)
    hand.add(thing)
  }
  bones.head.rotation.set((r() - .5) * .15, (r() - .5) * .5, 0)
  if (doing === 'sit') {
    bones.hips.position.y -= .42
    for (const side of ['L', 'R'] as const) { bones[`hip${side}`].rotation.x = 1.48; bones[`knee${side}`].rotation.x = -1.42 }
    bones.torso.rotation.x = -.14
    model.updateMatrixWorld(true)
    man.reach('L', spot(-.13, .62, -.3)); man.reach('R', spot(.13, .62, -.3))
    const seat = stool(seed)
    seat.position.copy(model.position)
    seat.scale.y = 1.12
    model.parent!.add(seat)
  } else if (doing === 'bag') {
    man.reach('R', spot(.27, .84, -.06))
    man.reach('L', spot(-.24, .86, .02))
    model.updateMatrixWorld(true)
    hold('R', carrier(['#c22a22', '#d8d4c4', '#3b6f9a'][seed % 3]))
    man.close('R', .8)
  } else if (doing === 'carry') {
    // A sack on the right shoulder, held up by that hand.
    man.reach('R', spot(.3, 1.52, -.12), spot(.7, 1.0, -.2).sub(spot(0, 1.4, 0)))
    man.reach('L', spot(-.26, .9, -.05))
    bones.torso.rotation.z = .09
    const sack = new T.Mesh(new T.SphereGeometry(.2, 16, 12), tone('#a48a5e', 1, 3))
    sack.scale.set(.8, .78, 1.35)
    sack.position.set(.2, 1.6, .02)
    model.add(sack)
  } else if (doing === 'reach') {
    bones.torso.rotation.x = -.12
    model.updateMatrixWorld(true)
    man.reach('R', spot(.14, 1.02, -.5))
    man.reach('L', spot(-.22, .95, -.2))
    bones.head.rotation.x = -.3
  } else if (doing === 'hips') {
    man.reach('R', spot(.17, 1.0, .02), new T.Vector3(1, -.2, .2).applyQuaternion(model.quaternion))
    man.reach('L', spot(-.17, 1.0, .02), new T.Vector3(-1, -.2, .2).applyQuaternion(model.quaternion))
  } else {
    man.reach('R', spot(.03, .9, .2)); man.reach('L', spot(-.03, .9, .2))
  }
}

