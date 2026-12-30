import * as T from 'three'
import { random } from '../../../../engine/objects'
import { bobCut } from './bob'
import type { Locks } from './hair-locks'

// P36. The hair turns under just above the pullover. Keep the side
// part while lowering the side panels to cover the tops of the ears.
export const roundCut = bobCut.map((guides, i) => guides.map((row, k) => row.map(([x, y, z], j) => {
  const { smoothstep } = T.MathUtils
  const crown = smoothstep(y, 57, 115)
  const lower = 1 - smoothstep(y, -53, 42)
  const temple = smoothstep(k, 4, 8) * (1 - smoothstep(k, 10, 13)) * (1 - smoothstep(z, 55, 125))
  const gather = smoothstep(j / (row.length - 1), .28, .88)
  return [x * (.976 - .025 * lower) + (i === 0 ? -1 : 1) * temple * 10 * (1 - gather),
    y - 25 * lower - crown * 4 - 6 * temple + 1.8 * Math.sin(k * .78 + j) * temple,
    z - temple * 11 + 3 * lower * gather]
})))

// The passage worker's shorter, tucked cut leaves more of the neck visible.
export const croppedCut = roundCut.map(side => side.map(guide => guide.map(([x, y, z]) => {
  const low = 1 - T.MathUtils.smoothstep(y, -78, 12)
  return [x * (.988 - low * .068), y + low * 31, z - low * 7]
})))

const cuts = [
  [[-20,77,-10], [-16,88,-26], [1,73,-41], [18,55,-38], [35,40,-24], [50,33,-10]],
  [[-20,73,-12], [-5,95,-29], [23,81,-39], [46,53,-32], [59,36,-13], [67,16,2]],
  [[-20,71,-13], [11,96,-27], [42,78,-35], [65,49,-17], [73,25,5], [65,2,14]],
]

// A fine fringe sweeps across the higher side of the part. Taper
// individual fibres at the temples rather than drawing an opaque edge.
export function brushedEnds(batch: Locks) {
  const next = random(36507)
  const { sin, cos, PI } = Math
  const lock = (points: T.Vector3[], width: number, lift: number, value: number) => {
    const path = points.map((p, j) => p.clone().add(new T.Vector3(.54 * lift, .31 * lift, -lift)
      .multiplyScalar(sin(PI * j / (points.length - 1)))))
    batch.lock(path, t => width * sin(PI * t) ** .64, 18, width > .45 ? 5 : 3, value)
  }
  for (let i = 0; i < 221; i++) {
    const s = next() * 2, part = Math.floor(s), blend = s - part, k = next() - .5
    const guides = cuts[part].map(([x, y, z], j) => {
      const p = new T.Vector3(x, y, z).lerp(new T.Vector3(...cuts[part + 1][j]), blend)
      const end = j / 5
      p.x += k * 11 + next() + 4 * sin(j * .72 + k * 2)
      p.y += k * 12 + next() * 2 + 3.2 * cos(s * 10) - 6 * end ** 3
      p.z += k * 3
      return p
    })
    lock(guides, i < 78 ? .28 + .96 * next() : .064 + .15 * next(), 6 * next() ** 2, .72 + next() * 1.56)
  }
  for (const side of [-1, 1]) {
    for (let i = 0; i < 187; i++) {
      const u = next(), k = next() - .5
      const wave = 6 * sin(8 * u) - k * 4
      const guide = [
        [52+u*23,68,4+u*32], [71+u*19,51,1+u*44], [79+u*23+wave,20,5+u*55],
        [78+u*24+wave,-15+u*9,13+u*65], [68+u*26,-39-u*21,18+u*59],
        [64+u*20,-52-u*34,28+u*52], [59+u*9,-57-u*39,39+u*50],
      ]
      const path = guide.map(([x,y,z], j) => new T.Vector3(side * (x + k * 5 + next()),
        y + k * 12 + next() * 2 + (side > 0 ? 6 : 0), z + 4 * k + 1.8 * sin(u * 17 + j * .63)))
      lock(path, i < 63 ? .73 + next() * 1.3 : .062 + .21 * next(), 4 * next(), .86 + next() * 1.35)
    }
  }
}
