import * as T from 'three'
import type { Person } from '../people'
import { plantLocal } from '../people/pose'

// Several shoes are split across the trouser, shirt and skin meshes.
// Sandals instead have their own rubber sole attached to the ankle.
export function tread({ model, bones }: Person) {
  if (bones.ankleL.children.length) return .002
  let depth = 0
  for (const mesh of model.children) {
    if (!(mesh instanceof T.SkinnedMesh) || !/(Top|Limbs|Bottom)$/.test(mesh.name)) continue
    const g = mesh.geometry
    if (!g.boundingBox && g.attributes.position.array) g.computeBoundingBox()
    if (g.boundingBox) depth = Math.max(depth, -g.boundingBox.min.y)
  }
  return depth || .002
}

// The photograph catches some neighbours halfway through a step. While
// they are waiting, keep the same lead foot but rest both shoes on the
// ground. Solve in the rig's own space before height and build are applied.
export function settle(body: Person, seed: number, lead?: 'L' | 'R') {
  const { bones, restAnkles } = body
  const { hips } = bones
  const scale = hips.position.y / .84
  const sole = tread(body)
  const forward = lead ?? (seed % 2 ? 'R' : 'L')
  const stride = (lead ? .085 + .012 * (seed % 4) : .012 + .008 * (seed % 5)) * scale
  const spread = ((seed * 7) % 6 - 2) * .005 * scale
  const steps = (['L', 'R'] as const).map(side => {
    const sign = side === 'L' ? -1 : 1
    const target = restAnkles[side].clone()
    // Account for the thickness of the tread below the model origin.
    target.y += sole
    target.x += sign * spread
    target.z += side === forward ? -stride : stride
    const yaw = -sign * (.04 + ((seed + sign) % 5) * .026)
    const hip = bones[`hip${side}`].position.clone().applyQuaternion(hips.quaternion)
    const length = bones[`knee${side}`].position.length() + bones[`ankle${side}`].position.length()
    const x = Math.abs(target.x - hip.x) + .025 * scale
    const z = target.z - hip.z
    const height = target.y - hip.y + Math.sqrt(length * length - x * x - z * z)
    return { side, target, yaw, height }
  })
  // A little flexion leaves room for the pelvis to move without a snap
  // into a locked knee at the limit of the weight transfer.
  hips.position.y = Math.min(...steps.map(s => s.height)) - .0025 * scale
  const place = () => {
    for (const { side, target, yaw } of steps) plantLocal(bones, side, target, yaw)
  }
  place()
  return place
}
