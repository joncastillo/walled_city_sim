import * as T from 'three'
import type { Bones } from './skeleton'

// Shape the existing shirt vertices in the same axes as the straightened elbow.
// Leave the hand boundary in its original position. Dimensions in metres.
export function fitArm(p: T.Vector3, centre: T.Vector3, t: number, shoulder: T.Vector3, elbow: T.Vector3, along: T.Vector3) {
  const across = elbow.clone().sub(shoulder).cross(along).normalize()
  const back = across.clone().cross(along).normalize()
  const radial = p.sub(centre)
  const x = radial.dot(across), z = radial.dot(back)
  const angle = Math.atan2(z, x)
  const taper = T.MathUtils.smoothstep(t, .28, .94)
  const belly = Math.exp(-(((t - .33) / .19) ** 2))
  const width = .038 + .003 * belly - .016 * taper
  const depth = .04 + .003 * belly - .011 * taper
  const blend = T.MathUtils.smoothstep(t, -.1, .015) * (1 - T.MathUtils.smoothstep(t, .9, .98))
  const target = across.multiplyScalar(width * Math.cos(angle))
    .addScaledVector(back, depth * Math.sin(angle) - .002 * belly)
  radial.lerp(target, blend).add(centre)
}

// One closed fold, including the underside visible from below. Each row gives
// distance down the forearm, radius in metres and cloth brightness in the fold.
const profile = [
  [.025, .044, .74], [.016, .047, .87], [.023, .051, 1], [.045, .052, .98],
  [.071, .050, .89], [.08, .047, .61], [.086, .047, .68], [.09, .051, .94],
  [.106, .052, 1], [.15, .05, .95], [.165, .049, .83], [.169, .0495, .96],
  [.18, .049, .99], [.188, .047, .87], [.185, .044, .64], [.17, .0435, .57],
  [.06, .0435, .55],
]

export function foldedCuffs(bones: Bones, color: string) {
  const cotton = new T.MeshStandardMaterial({ color, vertexColors: true, roughness: .9 })
  for (const side of ['L', 'R'] as const) {
    const length = bones[`hand${side}`].position.length()
    const positions: number[] = [], colors: number[] = [], indices: number[] = []
    const count = 48, rows = profile.length
    for (let i = 0; i < count; i++) {
      const a = i * Math.PI * 2 / count, phase = side === 'L' ? .6 : 2.4
      const slant = .003 * Math.sin(a + phase) + .0015 * Math.cos(3 * a - phase)
      profile.forEach(([t, radius, light], j) => {
        const gather = Math.sin(5 * a + phase + 6 * t) + .5 * Math.sin(9 * a - 8 * t)
        const r = radius + .0012 * gather
        positions.push(r * Math.cos(a), -length * t + slant, r * Math.sin(a))
        const value = light * (.97 + .03 * gather)
        colors.push(value, value * .99, value * .96)
        const next = (i + 1) % count, row = (j + 1) % rows
        const a0 = i * rows + j, a1 = i * rows + row
        const b0 = next * rows + j, b1 = next * rows + row
        indices.push(a0, b0, a1, a1, b0, b1)
      })
    }
    const fold = new T.BufferGeometry()
    fold.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
    fold.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    fold.setIndex(indices)
    fold.computeVertexNormals()
    bones[`elbow${side}`].add(new T.Mesh(fold, cotton))
  }
}
