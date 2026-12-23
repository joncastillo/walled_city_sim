import * as T from 'three'
import type { Person } from '../../../components/characters/people'
import { bananas } from '../../../components/street/market-stall/extras'
import { handBalance, stool } from '../../../components/street/market-stall/fittings'
import { box, random, rod, wire } from '../../../engine/objects'
import { kit, tone } from './road-shops'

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

// Baskets of greens and fruit on the ground, bananas and a balance from the awning frame, bags on a nail.
export function dressStall(g: T.Group, seed: number) {
  const k = kit(g), r = random(seed)
  const cane = tone('#9a7440', 1, 4), rim = tone('#7a5a30', 1, 3)
  const heaps = ['#d07a1f', '#4f7a34', '#a9ab52', '#8d2a22']
  for (const [x, z, n] of [[-.62, .66, 0], [.05, .7, 1], [.7, .62, 2]] as const) {
    k.tube(cane, x, .13, z, .21, .15, .26, true).material.side = T.DoubleSide
    for (const y of [.02, .14, .26]) k.add(new T.TorusGeometry(.15 + y * .23, .012, 6, 24).rotateX(Math.PI / 2), rim, x, y, z)
    k.tube(cane, x, .19, z, .17, .17, .02)
    const colour = heaps[(seed + n) % heaps.length], green = colour === '#4f7a34'
    const at: [number, number, number][] = []
    for (let i = 0; i < 34; i++) { const a = r() * 6.3, d = Math.sqrt(r()) * .15; at.push([x + Math.cos(a) * d, .215 + (1 - d / .16) * .09 * r() + r() * .02, z + Math.sin(a) * d]) }
    k.many(green ? new T.ConeGeometry(.028, .14, 7).rotateZ(1.3) : new T.SphereGeometry(.04, 10, 8), tone(colour, .6, 2), at)
  }
  for (const [x, z] of [[-.78, .42], [.82, .4]] as const) {
    wire(g, [[x, 1.9, .2], [x, 1.66, z]], .004, '#2a241c')
    g.add(bananas(x, 1.66, z, seed + (x > 0 ? 1 : 0)))
  }
  g.add(handBalance(-.3 + r() * .2, 1.88, .28))
  for (let i = 0; i < 4; i++) { const bag = carrier(i % 2 ? '#c22a22' : '#d8d4c4'); bag.scale.setScalar(.75); bag.position.set(.99 + (i % 2) * .03, 1.42 - i * .012, -.38 + i * .035); g.add(bag) }
  // Price cards on wire stems.
  for (let i = 0; i < 3; i++) {
    const x = -.55 + i * .55
    rod(g, [x, .86, .3], [x, 1.08, .3], .004, '#3a3428', 6)
    box(g, [x, 1.11, .3], [.13, .085, .006], '#ddd3b4')
    for (let n = 0; n < 3; n++) box(g, [x - .035 + n * .035, 1.11, .304], [.016, .045, .002], '#8f2219')
  }
}
