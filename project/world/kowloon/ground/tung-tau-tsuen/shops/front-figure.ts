import * as T from 'three'
import { person, type Clothes, type PersonName } from '../../../../../components/characters/people'
import { brightShirt, printed, shorts, skirt, type Print } from '../../../../../components/characters/people/street-clothes'
import { accessorise, buildFor, idle, lookFor, weather } from '../../../../../components/characters/street-people'
import type { IdleCue } from '../../../../../components/characters/street-people/idle'
import { contactShadow } from '../../../../../components/vehicles/contact-shadow'
import { holdOf } from '../../../../../components/characters/people/pose'
import { raisedArmWalker, shirtColour } from './road-walkers'
import { handCarrier } from '../../../../../components/household/carrier-bag'

// One person of the pavement life (front-life.ts): dressed, posed, stood on the paving and given what they carry.
export type Pose = 'walk' | 'walk-r' | 'stand' | 'sit' | 'push' | 'serve'
export type Figure = [id: string, yaw: number, who: PersonName, clothes: Clothes, pose: Pose, extra?: {
  print?: Print, shorts?: boolean, skirt?: string, size?: number, girth?: number, bag?: string, bagSize?: number, bagStripe?: string,
  /** A sitter bent forward over their work, by this many radians. */
  lean?: number,
  /** What the left and right hand close on, in the figure's own frame: metres right, up and forward of the feet. */
  hands?: [number, number, number][] }]
export type Stand = (model: T.Object3D, id: string, yaw?: number, y?: number) => T.Object3D

// Summer prints for figures the photograph shows too small to tell: most shirts of the day were plain.
const prints: Partial<Record<PersonName, (Print | undefined)[]>> = {
  clerk: [undefined, undefined, undefined, undefined, 'plaid'],
  barber: [undefined, undefined, 'plaid'],
  mum: ['floral', undefined, 'floral'],
  patient: [undefined, 'floral', 'stripe', 'floral'],
}

export function figure([id, yaw, who, clothes, pose, extra = {}]: Figure, stand: Stand, n: number, cue?: IdleCue) {
  if (id === 'front-e5') {
    const { holder, body } = raisedArmWalker(clothes)
    stand(holder, id, yaw)
    return body
  }
  // Each figure its own tone of skin and hair; the shared heads are few.
  const seed = n + 1
  clothes = { ...clothes, ...lookFor(who, seed) }
  const body = person(who, { ...clothes, face: 'street-' + id })
  const holder = new T.Group(), { model, bones } = body
  holder.add(model)
  const [wide, high, deep] = buildFor(who, seed), girth = extra.girth ?? 1
  const size = extra.size ?? (pose === 'sit' ? 1 : high), broad = girth === 1 ? wide / high : girth
  model.scale.set(size * broad, size, size * (girth === 1 ? deep / high : girth * 1.06))
  accessorise(body, who, seed)
  model.updateMatrixWorld(true)
  const heel = bones.ankleL.getWorldPosition(new T.Vector3()).y / size
  brightShirt(body)
  const print = extra.print ?? prints[who]?.[n % 7]
  if (print && !clothes.vest && !clothes.jacket) printed(body, print)
  if (extra.shorts) shorts(body)
  if (extra.skirt) skirt(body, extra.skirt)
  weather(body, seed)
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
    bones.torso.rotation.x = -.2 - (extra.lean ?? 0); bones.head.rotation.x = -.1 + (extra.lean ?? 0) * .5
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
    carried = handCarrier(extra.bag, extra.bagSize ?? .82, n + 3, extra.bagStripe)
    bones.armR.rotation.set(-.04, 0, .13); bones.elbowR.rotation.x = .08
    body.close('R', .85)
    carried.position.copy(holdOf('R'))
    bones.handR.add(carried)
  }
  if (id === 'front-d2') shirtColour(model, '#f2eee6')
  if (id === 'front-d3') shirtColour(model, '#34363d')
  stand(holder, id, yaw)
  // Set the lower sole on the paving.
  holder.updateMatrixWorld(true)
  let lowest = Infinity
  for (const s of ['L', 'R'] as const) for (const z of [.04, -.12])
    lowest = Math.min(lowest, bones[`ankle${s}`].localToWorld(new T.Vector3(0, -heel, z)).y - holder.getWorldPosition(new T.Vector3()).y)
  model.position.y -= lowest
  holder.updateMatrixWorld(true)
  if (extra.hands) for (const [i, s] of (['L', 'R'] as const).entries()) {
    const [x, y, z] = extra.hands[i]
    // Figures face -Z, so forward is -Z and their right is +X.
    body.reach(s, holder.localToWorld(new T.Vector3(x, y, -z)))
    body.close(s, .85)
  }
  body.update(0, .5)
  if (carried) {
    // The bag hangs plumb, flat beside the leg.
    carried.quaternion.copy(carried.parent!.getWorldQuaternion(new T.Quaternion()).invert()).multiply(holder.getWorldQuaternion(new T.Quaternion()))
    carried.rotateY(Math.PI / 2)
  }
  if (pose !== 'sit') holder.add(contactShadow(.62, .55))
  const stance = pose === 'sit' ? 'sit' : extra.hands || pose === 'push' || pose === 'serve' ? 'busy'
    : pose === 'stand' && !carried ? 'stand' : 'walk'
  idle(body, stance, seed, cue)
  return body
}
