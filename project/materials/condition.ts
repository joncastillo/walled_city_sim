import type { Object3D } from 'three'

export const conditions = ['clean', 'used', 'dirty', 'damaged', 'broken', 'repaired'] as const
export type Condition = typeof conditions[number]

// Keep intentional damage visible to scene review before meshes are batched.
// A repaired or dirty object can still work.
export function markCondition(object: Object3D, condition: Condition, damage?: string) {
  object.userData.condition = condition
  object.userData.working = condition !== 'broken'
  object.userData.repaired = condition === 'repaired'
  if (damage) object.userData.intentionalDamage = damage
  else delete object.userData.intentionalDamage
}
