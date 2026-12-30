import * as T from 'three'
import { person, type Clothes, type PersonName } from '../../../../../components/characters/people'
import { brightShirt, printed, shorts, skirt, type Print } from '../../../../../components/characters/people/street-clothes'
import { accessorise, buildFor, idle, lookFor, weather } from '../../../../../components/characters/street-people'
import type { IdleCue } from '../../../../../components/characters/street-people/idle'
import { settle, tread } from '../../../../../components/characters/street-people/settle'
import { contactShadow } from '../../../../../components/vehicles/contact-shadow'
import { holdOf } from '../../../../../components/characters/people/pose'
import { raisedArmWalker, shirtColour } from './road-walkers'
import { atWork } from './front-work'
import { leatherShoes } from '../../../../../components/characters/people/finish'
import { handCarrier } from '../../../../../components/household/carrier-bag'

// One person of the pavement life (front-life.ts): dressed, posed, stood on the paving and given what they carry.
export type Pose = 'walk' | 'walk-r' | 'stand' | 'sit' | 'push' | 'serve'
export type Figure = [id: string, yaw: number, who: PersonName, clothes: Clothes, pose: Pose, extra?: {
  print?: Print, shorts?: boolean, skirt?: string, size?: number, girth?: number, bag?: string, bagSize?: number, bagStripe?: string,
  /** A sitter bent forward over their work, by this many radians. */
  lean?: number }]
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
  // The cast splits each pair of shoes between the shirt and limb maps.
  // Give both halves one leather finish, independent of the shirt print.
  if (!clothes.vest && !clothes.shoes && (who === 'barber' || who === 'porter' || who === 'elder' || who === 'clerk'))
    clothes.shoes = ['#352b26', '#231e1d', '#3d322e', '#262526'][n % 4]
  if (clothes.rolled) clothes.rolled = 'fitted'
  const body = person(who, { ...clothes, face: 'street-' + id })
  const holder = new T.Group(), { model, bones } = body
  holder.add(model)
  const [wide, high, deep] = buildFor(who, seed), girth = extra.girth ?? 1
  const size = extra.size ?? (pose === 'sit' ? 1 : high), broad = girth === 1 ? wide / high : girth
  model.scale.set(size * broad, size, size * (girth === 1 ? deep / high : girth * 1.06))
  accessorise(body, who, seed)
  model.updateMatrixWorld(true)
  if (id !== 'front-b6') brightShirt(body)
  const print = extra.print ?? prints[who]?.[n % 7]
  if (print && id !== 'front-b6' && !clothes.vest && !clothes.jacket) printed(body, print)
  // The women's flats are part of the blouse mesh on this cast.
  if (who === 'patient') {
    const blouse = model.getObjectByName('patientTop') as T.Mesh | undefined
    if (blouse) leatherShoes(blouse.material as T.MeshPhysicalMaterial, n % 2 ? '#412e26' : '#282429')
  }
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
    bones[`arm${rear}`].rotation.x = .135 * pace; bones[`elbow${rear}`].rotation.x = .29 * pace
    bones[`arm${lead}`].rotation.x = -.105 * pace; bones[`elbow${lead}`].rotation.x = .12
    bones.hips.rotation.y = .046 * sign; bones.torso.rotation.set(-.034, -.085 * sign, 0)
  } else if (pose === 'sit') {
    for (const s of ['L', 'R'] as const) {
      const a = s === 'L' ? -1 : 1
      bones[`hip${s}`].rotation.set(1.45, 0, a * .12); bones[`knee${s}`].rotation.x = -1.5; bones[`ankle${s}`].rotation.x = .05
      bones[`arm${s}`].rotation.set(.5, 0, a * .06); bones[`elbow${s}`].rotation.x = .75
    }
    bones.torso.rotation.x = -.2 - (extra.lean ?? 0); bones.head.rotation.x = -.1 + (extra.lean ?? 0) * .5
  } else if (pose === 'push') {
    for (const s of ['L', 'R'] as const) { bones[`arm${s}`].rotation.x = .62; bones[`elbow${s}`].rotation.x = .3; body.close(s, .85) }
    bones.torso.rotation.x = -.55; bones.head.rotation.set(.26, 0, 0)
    bones.hipR.rotation.x = -.2; bones.kneeR.rotation.x = -.2; bones.ankleR.rotation.x = .38
  } else if (pose === 'serve') {
    for (const s of ['L', 'R'] as const) { bones[`arm${s}`].rotation.x = .34; bones[`elbow${s}`].rotation.x = .9; body.close(s, .45) }
    bones.torso.rotation.x = -.14; bones.head.rotation.x = -.22
  } else {
    // At ease, the weight on one leg and the other knee soft.
    const sign = n % 2 ? -1 : 1
    bones.hips.rotation.z = .03 * sign; bones.torso.rotation.z = -.03 * sign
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
  const lead = pose === 'walk' || pose === 'push' ? 'L' : pose === 'walk-r' ? 'R' : undefined
  const feet = pose === 'sit' ? undefined : settle(body, seed, lead)
  // The handcart rests on its legs. Bend to the low handles with the
  // knees and hips before placing the palms.
  if (pose === 'push') {
    bones.hips.position.y -= .061
    bones.hips.position.z += .026
    feet?.()
  }
  if (pose === 'sit') {
    holder.updateMatrixWorld(true)
    const ankle = bones.ankleL.getWorldPosition(new T.Vector3()).y - holder.getWorldPosition(new T.Vector3()).y
    model.position.y += size * (body.restAnkles.L.y + tread(body)) - ankle
  }
  holder.updateMatrixWorld(true)
  atWork(body, holder, id, yaw)
  body.update(0, .5)
  if (carried) {
    // The bag hangs plumb, flat beside the leg.
    carried.quaternion.copy(carried.parent!.getWorldQuaternion(new T.Quaternion()).invert()).multiply(holder.getWorldQuaternion(new T.Quaternion()))
    carried.rotateY(Math.PI / 2)
  }
  if (pose !== 'sit') holder.add(contactShadow(.62, .55))
  const stance = pose === 'sit' ? 'sit' : id === 'front-c4' || pose === 'push' || pose === 'serve' ? 'busy'
    : pose === 'stand' && !carried ? 'stand' : 'walk'
  idle(body, stance, seed, cue, feet)
  return body
}
