import * as T from 'three'
import clips from './gestures.json'
import type { Bones } from './skeleton'

// MotionBricks gestures are baked at 30 Hz. Add them above the existing gaze
// and work poses so a seated speaker keeps their feet and hand targets.
function pivot(bone: T.Bone) {
  const joint = new T.Group()
  bone.parent!.add(joint)
  joint.position.copy(bone.position)
  bone.position.setScalar(0)
  joint.add(bone)
  return joint
}

export function speechGesture(bones: Bones, name: string) {
  const torso = pivot(bones.torso), neck = pivot(bones.neck), head = pivot(bones.head)
  const pace = .9 + (name.charCodeAt(0) % 9) * .025
  const offset = [...name].reduce((sum, letter) => sum + letter.charCodeAt(0), 0)
  const interval = 5 + offset % 4
  let quietTime = offset % interval, clip = clips[0], sequence = 0
  return {
    begin(direction: string) {
      clip = clips[/curious|asking/.test(direction) ? 1 : /concern|worr/.test(direction) ? 2 : sequence++ % clips.length]
    },
    update(dt: number, seconds: number | null) {
      // Between lines, briefly shift attention, then settle back into the work pose.
      quietTime += dt
      const quiet = seconds === null
      const active = quiet ? clips[(Math.floor(quietTime / interval) + offset) % clips.length] : clip
      const frame = Math.max(0, quiet ? (quietTime % interval) * 16 * pace : seconds * 30 * pace)
      const i = Math.min(active.length - 2, Math.floor(frame))
      const weight = 1 - T.MathUtils.smoothstep(frame, active.length - 1, active.length + 13)
      const sample = (axis: number) => (quiet ? .55 : 1) * weight * T.MathUtils.lerp(active[i][axis], active[i+1][axis], Math.min(1, frame-i))
      torso.rotation.x = T.MathUtils.damp(torso.rotation.x, -sample(0) * .33, 12, dt)
      neck.rotation.x = T.MathUtils.damp(neck.rotation.x, -sample(0) * .19, 12, dt)
      head.rotation.x = T.MathUtils.damp(head.rotation.x, -sample(1) * .72, 12, dt)
      head.rotation.y = T.MathUtils.damp(head.rotation.y, sample(2) * .65, 12, dt)
    },
  }
}
