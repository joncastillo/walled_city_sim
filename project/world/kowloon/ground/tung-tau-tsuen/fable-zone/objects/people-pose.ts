import * as T from 'three'
import type { Person } from '../../../../../../components/characters/people'

// Still poses for people on the pavement. The rig (components/characters/people/skeleton.ts): the figure faces -z;
// a positive x turn swings a hip or an arm forward and bends an elbow; knees bend with negative x; a negative x
// turn leans the torso forward; a positive x turn at the ankle lifts the toes.
type Side = 'L' | 'R'
const other = (side: Side): Side => side === 'L' ? 'R' : 'L'
// The turn about the forearm that brings a palm in to face the thigh.
export const turnIn = (side: Side) => side === 'L' ? -1.1 : 1.1

// Caught in mid stride, the lead heel just down and the rear heel lifting. size 1 is a brisk adult step.
export function stride(body: Person, lead: Side, size = 1) {
  const b = body.bones, rear = other(lead), sign = lead === 'L' ? 1 : -1
  b[`hip${lead}`].rotation.x = .33 * size; b[`knee${lead}`].rotation.x = -.14 * size; b[`ankle${lead}`].rotation.x = .1 * size
  b[`hip${rear}`].rotation.x = -.2 * size; b[`knee${rear}`].rotation.x = -.5 * size; b[`ankle${rear}`].rotation.x = -.26 * size
  // Arms swing against the legs, the forward one more bent; hips and shoulders turn against each other.
  b[`arm${rear}`].rotation.x = .3 * size; b[`elbow${rear}`].rotation.x = .38 * size
  b[`arm${lead}`].rotation.x = -.28 * size; b[`elbow${lead}`].rotation.x = .12 * size
  // Hands hang thumb forward, not palm forward as the rig rests.
  for (const side of ['L', 'R'] as const) b[`elbow${side}`].rotation.y = turnIn(side)
  b.hips.rotation.y = .09 * size * sign
  b.torso.rotation.set(-.05 * size, -.16 * size * sign, 0)
  b.neck.rotation.y = .07 * size * sign
  body.close('L', .3); body.close('R', .3)
}

// Standing at ease with the weight on one leg and the other knee soft.
export function atEase(body: Person, weightOn: Side) {
  const b = body.bones, free = other(weightOn), sign = weightOn === 'L' ? 1 : -1
  b.hips.rotation.z = .035 * sign
  b[`hip${free}`].rotation.x = .1; b[`knee${free}`].rotation.x = -.2; b[`ankle${free}`].rotation.x = .1
  b.torso.rotation.z = -.03 * sign
}

// Set the figure down so that the lowest heel or ball of a foot rests on the ground it stands on.
// Call when the limbs are posed. heel is the ankle's height in the unposed figure.
export function plant(body: Person, heel: number) {
  const { model, bones } = body, low = new T.Vector3()
  model.position.y = 0
  model.updateMatrixWorld(true)
  const ground = model.parent!.getWorldPosition(new T.Vector3()).y, scale = model.getWorldScale(new T.Vector3()).y
  let lowest = Infinity
  for (const side of ['L', 'R'] as const) {
    const ankle = bones[`ankle${side}`]
    // Heel and ball of the foot in the ankle's own space; toes point to -z.
    for (const z of [.04, -.13]) lowest = Math.min(lowest, ankle.localToWorld(low.set(0, -heel, z)).y)
  }
  model.position.y = (ground - lowest) / scale * model.scale.y
  model.updateMatrixWorld(true)
}
