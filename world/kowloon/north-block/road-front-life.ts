import * as T from 'three'
import { person, type Clothes, type PersonName } from '../../../components/characters/people'
import { brightShirt, printed, shorts, skirt, type Print } from '../../../components/characters/people/street-clothes'
import { contactShadow } from '../../../components/vehicles/contact-shadow'
import { carrierBag } from '../../../components/household/carrier-bag'
import { laceCover } from '../../../components/household/lace-cover'
import { basinStand } from '../../../components/props/basin-stand'
import { basket } from '../../../components/props/ground'
import { milkChurn } from '../../../components/props/milk-churn'
import { bag } from '../../../components/props/rubbish'
import { slatCrate } from '../../../components/props/slat-crate'
import { stool } from '../../../components/props/stool'
import { handcart } from '../../../components/street/handcart'
import { poleAwning } from '../../../components/street/pole-awning'
import { aged } from '../../../materials/oxidation'
import { random } from '../../../engine/objects'
import { tier } from '../../../engine/quality'
import { laneBin } from '../ground/south/walk/lane-bins'

// The life on the pavement under the boards, after public/references/city4.jpg and the sharper copy of the same view,
// public/references/study-5.jpg: thirty-five people and what stands among them. The letters follow the photograph
// from its left edge (the junction, here the east end) to its right edge (the west end):
//   a  five by the junction railing, one a girl in white with a red bag;
//   b  thirteen: a bunch walking with a child, a woman and a man by a heap of white sacks, a bare-backed man at a
//      handcart of metal cans and baskets, and two behind the cart;
//   c  eight: two walking off along the road edge in white, a yellow shirt, a red basin on a stand, a stool under a
//      white cloth, metal bins;
//   d  four at the stalls, a girl with a striped bag, a flowered blouse, jeans;
//   e  five at the awning on poles: a green top and cream skirt, a heavy man in a checked shirt and black shorts.
// The photograph shows no bicycle that can be made out, so none is added. Faces are the project's cast. Where each
// stands along this road is invented; so are the poses and colours of those half hidden behind others.
// Positions are in the standing list of the road's plan.

type Pose = 'walk' | 'walk-r' | 'stand' | 'sit' | 'push' | 'serve'
type Figure = [id: string, yaw: number, who: PersonName, clothes: Clothes, pose: Pose, extra?: {
  print?: Print, shorts?: boolean, skirt?: string, size?: number, girth?: number, bag?: string }]

// Facing: 0 looks at the road, PI at the shops, -PI/2 walks east (the photograph's left), PI/2 walks west.
const east = -Math.PI / 2, west = Math.PI / 2, road = 0, shops = Math.PI
const white = '#e9e6dc', black = '#1f2024', grey = '#77776f', dark = '#34353b', blue = '#8fa9bd', jeans = '#5b7289'
const own = { ownSkin: true }

export const figures: Figure[] = [
  ['front-a1', .35, 'clerk', { ...own, top: '#d5cfbd', bottom: grey, rolled: true }, 'stand'],
  ['front-a2', west - .2, 'barber', { ...own, top: white, bottom: black, rolled: true }, 'stand', { shorts: true }],
  ['front-a3', .5, 'porter', { ...own, top: white, bottom: black, rolled: true }, 'walk', { shorts: true }],
  ['front-a4', .2, 'clerk', { ...own, top: white, bottom: dark, rolled: true }, 'walk-r'],
  ['front-a5', east, 'patient', { top: white, bottom: white }, 'walk', { skirt: white, size: .95, bag: '#b02a22' }],

  ['front-b1', west - .3, 'clerk', { top: '#3a3b40', bottom: '#2b2b2e' }, 'stand'],
  ['front-b2', west - .7, 'patient', { top: '#c98c84', bottom: dark }, 'walk'],
  ['front-b3', -.4, 'porter', { ...own, top: blue, bottom: grey, rolled: true }, 'walk-r'],
  ['front-b4', east + .5, 'barber', { ...own, top: white, bottom: dark, rolled: true }, 'walk'],
  ['front-b5', west - .25, 'boy', { top: white, bottom: white }, 'walk', { shorts: true }],
  ['front-b6', west - .1, 'mum', { top: white, bottom: '#d9d4c6', jacket: '#e4e0d4' }, 'walk-r'],
  ['front-b7', -1.1, 'elder', { ...own, top: '#d9cfae', bottom: '#b5ae9b', rolled: true }, 'walk'],
  ['front-b8', east + .25, 'clerk', { ...own, top: '#cfc9b8', bottom: dark, rolled: true }, 'walk'],
  ['front-b9', west - .5, 'mum', { top: white, bottom: dark, jacket: white }, 'stand'],
  ['front-b10', .5, 'barber', { ...own, top: white, bottom: dark, rolled: true }, 'stand'],
  // The bare back at the cart's handles.
  ['front-b11', west, 'porter', { ...own, top: '#232b3a', bottom: '#232b3a', vest: 'shorts', bare: true }, 'push'],
  ['front-b12', -.15, 'clerk', { ...own, top: white, bottom: dark, rolled: true }, 'stand'],
  ['front-b13', .3, 'elder', { top: '#2f2f33', bottom: '#2b2a2c' }, 'sit'],

  ['front-c1', -.9, 'patient', { top: '#a83a30', bottom: jeans }, 'walk', { bag: '#d8d4c8' }],
  ['front-c2', .25, 'barber', { ...own, top: white, bottom: dark, rolled: true }, 'stand'],
  ['front-c3', shops + .12, 'clerk', { ...own, top: white, bottom: '#6f7062', rolled: true }, 'walk'],
  ['front-c4', shops - .1, 'porter', { ...own, top: white, bottom: '#8d8c86', vest: 'shorts' }, 'walk-r', { bag: '#cbb27a' }],
  ['front-c5', shops + .3, 'clerk', { ...own, top: '#d99a2b', bottom: dark, rolled: true }, 'walk-r'],
  ['front-c6', shops - .5, 'elder', { top: '#8397ab', bottom: dark }, 'stand'],
  ['front-c7', road - .15, 'keeper', { top: '#9a9c9d', bottom: '#3d3d42' }, 'serve', { print: 'stripe' }],
  ['front-c8', east + .4, 'barber', { ...own, top: '#d8d6cf', bottom: grey, rolled: true }, 'stand'],

  ['front-d2', shops + .6, 'patient', { top: '#d6b8b2', bottom: white }, 'stand', { skirt: '#d5dbe0', size: .84, bag: '#e2e0da' }],
  ['front-d3', shops + .15, 'patient', { top: '#d3d0c8', bottom: black }, 'walk', { print: 'floral' }],
  ['front-d4', shops - .12, 'porter', { ...own, top: '#c3ccd2', bottom: jeans, rolled: true }, 'walk-r'],
  ['front-d5', road + .2, 'elder', { top: '#b9b4a6', bottom: dark }, 'serve'],

  ['front-e1', .3, 'patient', { top: '#4f6143', bottom: '#d9cba4' }, 'stand', { skirt: '#d9cba4' }],
  ['front-e2', shops + .7, 'clerk', { ...own, top: '#dfe0dc', bottom: grey, rolled: true }, 'stand', { shorts: true }],
  ['front-e3', shops + .35, 'barber', { ...own, top: '#cdbfc4', bottom: '#b7bcc2', rolled: true }, 'walk', { print: 'stripe', bag: '#a8485a' }],
  ['front-e4', shops + .45, 'porter', { ...own, top: '#e4ddca', bottom: black, rolled: true }, 'walk-r', { print: 'plaid', shorts: true, girth: 1.28 }],
  ['front-e5', west - .7, 'mum', { top: white, bottom: '#31293a', jacket: '#e6e0d8' }, 'stand'],
]

type Stand = (model: T.Object3D, id: string, yaw?: number, y?: number) => T.Object3D

function figure([id, yaw, who, clothes, pose, extra = {}]: Figure, stand: Stand, n: number) {
  let body
  // The clinic's figures are not loaded on every tier; Mum stands in for them.
  try { body = person(who, clothes) } catch { body = person(who === 'boy' ? 'clerk' : 'mum', clothes) }
  const holder = new T.Group(), { model, bones } = body
  holder.add(model)
  const size = extra.size ?? 1 + (n % 5 - 2) * .013, girth = extra.girth ?? 1
  model.scale.set(size * girth, size, size * girth * (girth > 1 ? 1.06 : 1))
  model.updateMatrixWorld(true)
  const heel = bones.ankleL.getWorldPosition(new T.Vector3()).y / size
  brightShirt(body)
  if (extra.print) printed(body, extra.print)
  if (extra.shorts) shorts(body)
  if (extra.skirt) skirt(body, extra.skirt)
  const turnIn = { L: -1.1, R: 1.1 }
  // Hands hang thumb forward, not palm forward as the rig rests. No two stand quite alike.
  for (const s of ['L', 'R'] as const) { bones[`elbow${s}`].rotation.y = turnIn[s]; body.close(s, .3) }
  bones.head.rotation.y = ((n * 37) % 11 - 5) * .055
  bones.head.rotation.x = -((n * 13) % 5) * .03
  if (pose === 'walk' || pose === 'walk-r') {
    const lead = pose === 'walk' ? 'L' : 'R', rear = pose === 'walk' ? 'R' : 'L', sign = pose === 'walk' ? 1 : -1
    const pace = .72 + (n % 4) * .1
    bones[`hip${lead}`].rotation.x = .33 * pace; bones[`knee${lead}`].rotation.x = -.13 * pace; bones[`ankle${lead}`].rotation.x = .1 * pace
    bones[`hip${rear}`].rotation.x = -.2 * pace; bones[`knee${rear}`].rotation.x = -.48 * pace; bones[`ankle${rear}`].rotation.x = -.25 * pace
    bones[`arm${rear}`].rotation.x = .28 * pace; bones[`elbow${rear}`].rotation.x = .38 * pace
    bones[`arm${lead}`].rotation.x = -.26 * pace; bones[`elbow${lead}`].rotation.x = .12
    bones.hips.rotation.y = .08 * sign; bones.torso.rotation.set(-.05, -.14 * sign, 0)
  } else if (pose === 'sit') {
    for (const s of ['L', 'R'] as const) {
      const a = s === 'L' ? -1 : 1
      bones[`hip${s}`].rotation.set(1.45, 0, a * .12); bones[`knee${s}`].rotation.x = -1.5; bones[`ankle${s}`].rotation.x = .05
      bones[`arm${s}`].rotation.set(.5, 0, a * .06); bones[`elbow${s}`].rotation.x = .75
    }
    bones.torso.rotation.x = -.2; bones.head.rotation.x = -.1
  } else if (pose === 'push') {
    for (const s of ['L', 'R'] as const) { bones[`arm${s}`].rotation.x = .62; bones[`elbow${s}`].rotation.x = .3; body.close(s, .85) }
    bones.torso.rotation.x = -.38; bones.head.rotation.set(.22, 0, 0)
    bones.hipL.rotation.x = .5; bones.kneeL.rotation.x = -.35; bones.ankleL.rotation.x = -.14
    bones.hipR.rotation.x = -.2; bones.kneeR.rotation.x = -.2; bones.ankleR.rotation.x = .38
  } else if (pose === 'serve') {
    for (const s of ['L', 'R'] as const) { bones[`arm${s}`].rotation.x = .34; bones[`elbow${s}`].rotation.x = .9; body.close(s, .45) }
    bones.torso.rotation.x = -.14; bones.head.rotation.x = -.22
  } else {
    // At ease, the weight on one leg and the other knee soft.
    const free = n % 2 ? 'L' : 'R', sign = free === 'R' ? 1 : -1
    bones.hips.rotation.z = .03 * sign; bones.torso.rotation.z = -.03 * sign
    bones[`hip${free}`].rotation.x = .1; bones[`knee${free}`].rotation.x = -.2; bones[`ankle${free}`].rotation.x = .1
    bones.armL.rotation.z = -.04; bones.armR.rotation.z = .04; bones.elbowL.rotation.x = .12 + (n % 3) * .12; bones.elbowR.rotation.x = .14
  }
  let carried: T.Object3D | undefined
  if (extra.bag) {
    carried = carrierBag({ color: extra.bag, size: .82, seed: n + 3 })
    bones.armR.rotation.set(-.04, 0, .13); bones.elbowR.rotation.x = .08
    body.close('R', .85)
    carried.position.set(0, -.075, -.008)
    bones.handR.add(carried)
  }
  stand(holder, id, yaw)
  // Set the lower sole on the paving.
  holder.updateMatrixWorld(true)
  let lowest = Infinity
  for (const s of ['L', 'R'] as const) for (const z of [.04, -.12])
    lowest = Math.min(lowest, bones[`ankle${s}`].localToWorld(new T.Vector3(0, -heel, z)).y - holder.getWorldPosition(new T.Vector3()).y)
  model.position.y -= lowest
  holder.updateMatrixWorld(true)
  body.update(0, .5)
  if (carried) {
    // The bag hangs plumb, flat beside the leg.
    carried.quaternion.copy(carried.parent!.getWorldQuaternion(new T.Quaternion()).invert()).multiply(holder.getWorldQuaternion(new T.Quaternion()))
    carried.rotateY(Math.PI / 2)
  }
  if (pose !== 'sit') holder.add(contactShadow(.62, .55))
}

// A heap of tied white film bags and a sack or two, as lies by the handcart and at the right edge of the photograph.
function sacks(seed: number, wide: number, deep: number) {
  const g = new T.Group(), r = random(seed)
  const whites = ['#d9d7cf', '#c9c6bb', '#e3e0d6', '#b9ab8c', '#cbd0d2']
  for (let i = 0; i < 9; i++) {
    const made = bag(g, (['bag-0', 'bag-1', 'bag-2'] as const)[i % 3], whites[i % whites.length])
    const s = .95 + r() * .5, up = i > 5
    made.scale.set(s, s * (.6 + r() * .35), s)
    made.position.set((r() - .5) * (wide - .3) * (up ? .5 : 1), up ? .2 + r() * .1 : -.005, (r() - .5) * (deep - .24) * (up ? .4 : 1))
    made.rotation.set((r() - .5) * .5, r() * 6, (r() - .5) * .5)
  }
  g.add(contactShadow(wide * 1.25, deep * 1.3))
  return g
}

// The cart of the photograph: metal cans stood on the bed, baskets heaped at the far end.
function loadedCart() {
  const g = handcart(37)
  for (const [x, z, radius, high] of [[.34, -.11, .12, .36], [.34, .13, .115, .34], [.08, .1, .125, .4], [.07, -.14, .1, .3]]) {
    const can = milkChurn(radius, high)
    can.position.set(x, .678, z)
    can.rotation.y = x * 9
    g.add(can)
  }
  const under = basket(.21, .22)
  under.position.set(-.34, .68, .02)
  const over = basket(.19, .18)
  over.position.set(-.36, .9, -.01)
  over.rotation.z = .2
  g.add(under, over)
  return g
}

function things(stand: Stand) {
  const put = (model: T.Object3D, id: string, yaw = 0, shade?: [number, number]) => {
    if (shade) model.add(contactShadow(...shade))
    stand(model, id, yaw)
  }
  put(loadedCart(), 'front-cart', .04)
  put(sacks(71, .8, .6), 'front-sacks', .2)
  put(sacks(19, .9, .55), 'front-sacks-west', -.15)
  put(basinStand(), 'front-basin', .2, [.6, .6])
  const seat = stool(aged('#5c4229'), .5, .17)
  const cloth = laceCover(.19, .25)
  cloth.position.y = .5
  seat.add(cloth)
  put(seat, 'front-stool', .4, [.5, .5])
  for (const [id, height, seed, tip] of [['front-bin-a', .5, 3, 0], ['front-bin-b', .46, 8, .16], ['front-bin-c', .52, 5, 0]] as const) {
    const bin = new T.Group()
    laneBin(bin, 0, 0, height, seed, tip)
    put(bin, id, seed)
  }
  const perch = slatCrate(.42, .43, .38, 4)
  put(perch, 'front-b13', .3 + .04, [.55, .5])
  const cane = basket(.2, .27)
  put(cane, 'front-basket', 0, [.55, .55])
  const pair = new T.Group(), low = slatCrate(.42, .26, .4, 2), top = slatCrate(.4, .24, .38, 5)
  top.position.set(.015, .262, -.01)
  top.rotation.y = .14
  pair.add(low, top)
  put(pair, 'front-crates', .1, [.58, .55])
  // Its wall end stands on the shop front, its poles on the pavement.
  put(poleAwning(), 'front-awning')
}

// stand sets a model at its place in the plan's standing list.
// Returns the ids it set down.
export function roadFrontLife(place: Stand) {
  const built = new Set<string>()
  const stand: Stand = (model, id, yaw, y) => { built.add(id); return place(model, id, yaw, y) }
  things(stand)
  // Thirty-five figures are too many for the smaller texture tiers' memory and frame rate: they get every other one.
  figures.forEach((f, n) => { if (tier === 'high' || n % 2 === 0) figure(f, stand, n) })
  return built
}
