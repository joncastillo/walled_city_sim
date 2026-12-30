import * as T from 'three'
import type { Person } from '../../../../../components/characters/people'
import type { IdleCue } from '../../../../../components/characters/street-people/idle'

const child = 'front-b5', adult = 'front-b6'
const { clamp, lerp, smootherstep } = T.MathUtils

// The child looks up first. The adult answers after a short pause, then
// both look back along the road. The pose of the feet and hands is untouched.
export function companionGlance() {
  const placed = new Map<string, Person>()
  const target = new T.Vector3()
  function cue(id: string): IdleCue | undefined {
    if (id !== child && id !== adult) return
    const otherId = id === child ? adult : child
    const delay = id === child ? 0 : .48
    return ({ bones }, time) => {
      const other = placed.get(otherId)
      if (!other) return
      const at = time % 13 - 2 - delay
      const weight = smootherstep(at, 0, .67) * (1 - smootherstep(at, 1.8, 2.55))
      if (weight <= 0) return
      const { head, torso } = bones
      other.bones.head.localToWorld(target.set(0, .074, -.032))
      head.parent!.worldToLocal(target).sub(head.position)
      const yaw = Math.atan2(-target.x, -target.z)
      // Lead with the head and let the chest follow a little.
      const follow = clamp(yaw * .18, -.16, .16) * weight
      torso.rotation.y += follow
      const pitch = Math.atan2(target.y, Math.hypot(target.x, target.z))
      head.rotation.y = lerp(head.rotation.y, clamp(yaw - follow, -1.05, 1.05), weight)
      head.rotation.x = lerp(head.rotation.x, clamp(pitch, -.54, .54), weight)
    }
  }
  return { cue, add(id: string, person: Person) {
    if (id === child || id === adult) placed.set(id, person)
  } }
}
