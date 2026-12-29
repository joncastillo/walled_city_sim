import * as T from 'three'
import type { Person } from '../../../components/characters/people'
import { bananas } from '../../../components/street/market-stall/extras'
import { handBalance, stool } from '../../../components/street/market-stall/fittings'
import { random, wire } from '../../../../engine/objects'
import { basket, hangingRail, stallLitter } from '../../../components/street/market-stall/stock'
import { kit, tone } from './road-kit'
import { gunnySack } from '../../../components/characters/people/market-wear'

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

// Keep both soles at their standing height. The shin angle sets how far a foot
// tucks back under the stool. The thigh takes up the rest of the pelvis drop.
function sit(man: Person, seed: number, tuck: number) {
  const { bones, model } = man
  const drop = .42
  bones.hips.position.y -= drop
  for (const side of ['L', 'R'] as const) {
    const knee = bones[`knee${side}`], ankle = bones[`ankle${side}`]
    const shin = side === 'L' ? -.06 - tuck : .04 + tuck * .4
    const rise = drop - ankle.position.length() * (1 - Math.cos(shin))
    const thigh = Math.acos(T.MathUtils.clamp(1 - rise / knee.position.length(), -1, 1))
    bones[`hip${side}`].rotation.x = thigh
    knee.rotation.x = shin - thigh
    ankle.rotation.x = -shin
  }

  // Fit the stool to the underside of the posed trousers over its centre.
  model.updateMatrixWorld(true)
  const point = new T.Vector3()
  let height = Infinity
  for (const part of model.children) {
    if (!(part instanceof T.SkinnedMesh) || !part.name.endsWith('Bottom')) continue
    part.skeleton.update()
    for (let i = 0; i < part.geometry.attributes.position.count; i++) {
      part.getVertexPosition(i, point)
      const radius = Math.hypot(point.x * model.scale.x, point.z * model.scale.z)
      if (radius <= .152) height = Math.min(height, point.y)
    }
  }
  const seat = stool(seed)
  seat.position.copy(model.position)
  // The worn patch sits 0.4265 m above the feet on the unscaled stool.
  seat.scale.y = model.scale.y * (Number.isFinite(height) ? (height - .001) / .4265 : 1.12)
  model.parent!.add(seat)
}

export function pose(man: Person, doing: Pose, seed: number) {
  const { bones, model } = man, r = random(seed * 61 + 5)
  const spot = (x: number, y: number, z: number) => model.localToWorld(new T.Vector3(x, y, z))
  model.updateMatrixWorld(true)
  bones.head.rotation.set((r() - .5) * .15, (r() - .5) * .5, 0)
  if (doing === 'sit') {
    bones.torso.rotation.set(-.1 - .09 * r(), (r() - .5) * .18, 0)
    sit(man, seed, .15 * r())
    const stagger = .08 * (r() - .5)
    man.reach('L', spot(-.13, .62, -.3 + stagger))
    man.reach('R', spot(.13, .62, -.3 - stagger))
    man.shape('L', 'rest', .55)
    man.shape('R', 'rest', .7)
  } else if (doing === 'bag') {
    // Let the loaded arm hang longer than the free one. Turn the narrow
    // side of the bag toward the leg and gather its handles in the fingers.
    const forward = .06 + r() * .11
    man.reach('R', spot(.305, .82, -forward))
    man.reach('L', spot(-.25, .86 + r() * .06, forward - .12))
    man.shape('L', 'rest')
    const axis = spot(0, 0, 1).sub(spot(0, 0, 0))
    const grip = man.grip('R', axis, new T.Vector3())
    man.shape('R', 'wrapThin')
    const bag = carrier(['#c22a22', '#d8d4c4', '#3b6f9a'][seed % 3])
    bag.position.copy(model.worldToLocal(grip))
    bag.rotation.y = Math.PI / 2
    model.add(bag)
    bones.handR.attach(bag)
  } else if (doing === 'carry') {
    // A sack on the right shoulder, held up by that hand.
    man.reach('L', spot(-.26, .9, -.05))
    bones.torso.rotation.z = .09
    // The sack rides on the shoulder and the hand comes up to hold its tied neck.
    const sack = gunnySack()
    sack.position.set(.225, 1.49, .075)
    sack.rotation.set(.1, -.1, -.14)
    model.add(sack)
    model.updateMatrixWorld(true)
    man.reach('R', spot(.265, 1.49, -.17), spot(.7, 1.05, -.25).sub(spot(0, 1.4, 0)))
    man.shape('R', 'wrapThick')
    man.shape('L', 'rest')
    bones.head.rotation.z = .12
  } else if (doing === 'reach') {
    const across = .08 + .1 * r()
    bones.torso.rotation.set(-.1 - .06 * r(), .12, 0)
    model.updateMatrixWorld(true)
    man.reach('R', spot(across, 1.02, -.5))
    man.reach('L', spot(-.24, .94 + .08 * r(), -.18))
    man.shape('R', 'bowl', .65)
    man.shape('L', 'rest')
    bones.head.rotation.set(-.3, -Math.atan2(across, .5) - bones.torso.rotation.y, 0)
  } else if (doing === 'hips') {
    man.reach('R', spot(.17, 1.0, .02), new T.Vector3(1, -.2, .2).applyQuaternion(model.quaternion))
    man.reach('L', spot(-.17, 1.0, .02), new T.Vector3(-1, -.2, .2).applyQuaternion(model.quaternion))
  } else {
    man.reach('R', spot(.03, .9, .2)); man.reach('L', spot(-.03, .9, .2))
  }
}

// Baskets of greens and fruit on the ground, bananas and a balance from the awning frame, bags on a nail. A stall with
// no awning gets a bamboo rail to hang them from.
export function dressStall(g: T.Group, seed: number) {
  const reach = new T.Box3().setFromObject(g).max.y
  if (reach < 1.8) g.add(hangingRail(2.2, .2))
  const k = kit(g), r = random(seed)
  const heaps = ['#d07a1f', '#4f7a34', '#a9ab52', '#8d2a22']
  for (const [x, z, n] of [[-.62, .66, 0], [.05, .7, 1], [.7, .62, 2]] as const) {
    const cane = basket(.21, .26)
    cane.position.set(x, 0, z)
    cane.rotation.y = r() * 6
    g.add(cane)
    const colour = heaps[(seed + n) % heaps.length], green = colour === '#4f7a34'
    // A bed under the top layer, so the heap does not float in an empty basket.
    k.tube(tone(colour, .8, 3), x, .19, z, .18, .15, .03)
    const at: [number, number, number][] = []
    for (let i = 0; i < 46; i++) { const a = r() * 6.3, d = Math.sqrt(r()) * .16; at.push([x + Math.cos(a) * d, .215 + (1 - d / .17) * .09 * r() + r() * .02, z + Math.sin(a) * d]) }
    k.many(green ? new T.ConeGeometry(.028, .14, 7).rotateZ(1.3) : new T.SphereGeometry(.038, 10, 8), tone(colour, .55, 2), at)
  }
  for (const [x, z] of [[-.78, .2], [.82, .2]] as const) {
    wire(g, [[x, 1.91, z], [x, 1.66, z]], .004, '#2a241c')
    g.add(bananas(x, 1.66, z, seed + (x > 0 ? 1 : 0)))
  }
  g.add(handBalance(-.3 + r() * .2, 1.89, .2))
  for (let i = 0; i < 4; i++) {
    const bag = carrier(i % 2 ? '#c22a22' : '#d8d4c4'), x = .42 + i * .05
    bag.scale.setScalar(.6)
    bag.position.set(x, 1.5 - (i % 2) * .05, .2 + (i % 2) * .025)
    g.add(bag)
    wire(g, [[x, 1.91, .2], [x, 1.5 - (i % 2) * .05, .2 + (i % 2) * .025]], .0025, '#2a241c')
  }
  g.add(stallLitter(2.2, seed))
}
