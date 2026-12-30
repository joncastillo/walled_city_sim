import * as T from 'three'
import { random } from '../../../../engine/objects'
import { hairMaterial, locks } from './hair-locks'
import type { Bones } from './skeleton'

// Millimetres in the clerk's head mesh. Sweep the fringe out from a
// slightly off-centre part. Leave the ear and the temple uncovered.
export function shortPerm(model: T.Group, bones: Bones) {
  const head = model.getObjectByName('clerkHead') as T.SkinnedMesh
  model.getObjectByName('clerkStrands')?.removeFromParent()
  const origin = head.skeleton.boneInverses[head.skeleton.bones.indexOf(bones.head)]
  const curls = locks(), rand = random(1276)
  const smooth = T.MathUtils.smoothstep
  function scalp(a: number, e: number, lift: number) {
    const y = Math.sin(e)
    const span = Math.sign(Math.cos(e)) * Math.abs(Math.cos(e)) ** (y > 0 ? .64 : .72)
    const x = 94 - 6 * Math.max(0, Math.cos(a)) - 10 * smooth(-y, .16, .84)
    return new T.Vector3(
      (x + lift) * span * Math.sin(a),
      1607 + (122 + lift) * y,
      -9 - (106 + lift) * span * Math.cos(a),
    )
  }
  const tau = Math.PI * 2
  for (let row = 0; row < 14; row++) {
    const end = -.82 + .175 * row
    const count = Math.round(40 * Math.cos(end * .79))
    for (let i = 0; i < count; i++) {
      const yaw = tau * ((i + rand() * .7) / count - .5)
      const a = Math.abs(yaw), e = end + .13 * rand()
      const edge = .57 - .485 * smooth(a, .38, 1.26) - .94 * smooth(a, 1.49, 2.29)
      if (e < edge) continue
      const front = 1 - smooth(a, .8, 1.83)
      const side = yaw < -.23 ? -1 : 1
      const run = .34 + .23 * rand(), wave = rand() * tau
      const width = 4.4 + 3.8 * rand(), height = 3.9 + 6.8 * rand()
      // Vary both the bend and the lift over each wave. Tuck the end
      // of each curl into the row below, except for a few loose tips.
      for (let k = 0; k < 3; k++) {
        const path = [], stray = k === 2
        const radius = [width, .57 + rand() * 1.44, .073 + rand() * .104][k]
        const offset = k ? .12 * rand() - .06 : 0
        for (let n = 0; n <= 9; n++) {
          const t = n / 9, u = 7 * t + wave + offset
          const turn = side * (front * (t - .43) * .65 + .064 * Math.cos(u)) + offset
          const pitch = (1 - t) * run * (1 - .67 * front) + .033 * Math.sin(u + t)
          const volume = Math.sin(t * Math.PI) * (height + 2.8 * Math.sin(u) + k * 3.12)
          path.push(scalp(yaw + turn, e + pitch, volume - 1.5 + (stray ? 4 : 0)))
        }
        curls.lock(path, t => radius * (1 - .97 * smooth(t, .44, 1)), 12, k ? 3 : 5, .68 + .75 * rand())
      }
    }
  }
  const fibres = hairMaterial(true)
  fibres.specularIntensity = .125
  fibres.roughness = .612
  fibres.bumpScale = .11
  const hair = new T.Mesh(curls.finish(), fibres)
  hair.name = 'short perm'
  hair.position.setFromMatrixPosition(origin)
  hair.castShadow = true
  bones.head.add(hair)

  // The earlobes sit at different heights and depths on this portrait.
  const pearl = new T.SphereGeometry(.0034, 12, 8)
  const ivory = new T.MeshStandardMaterial({ color: '#efe6cc', metalness: .28, roughness: .29 })
  for (const [x, y, z] of [[-75.1, 1556.5, -22.5], [75.8, 1561.2, -22.5]]) {
    const stud = new T.Mesh(pearl, ivory)
    stud.position.set(x, y, z).multiplyScalar(.001).applyMatrix4(origin)
    stud.name = x < 0 ? 'studL' : 'studR'
    bones.head.add(stud)
  }
}
