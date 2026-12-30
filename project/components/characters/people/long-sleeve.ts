import * as T from 'three'
import type { Panel } from './shirt-panel'

const { smoothstep, lerp } = T.MathUtils
const { sin, cos, PI } = Math
const bell = (v: number) => Math.exp(-v * v)

// Upper arm and elbow shared by the two seated workers. The grey knit
// bunches above the wrist and reveals a little of the pale shirt below.
const elbowRoll = [
  [143, 53], [160, 51], [176, 50], [189, 50], [198, 51], [207, 50], [215, 52],
  [223, 54], [231, 53], [239, 52], [249, 53], [261, 51], [277, 50], [294, 48],
]
const turned = [...elbowRoll,
  [301, 50], [306, 54], [314, 55], [321, 53], [327, 49], [329, 50], [332, 51],
  [339, 51], [343, 50], [344, 48], [344, 45], [342, 43], [340, 42],
  [346, 42], [354, 42], [356, 41], [356, 39], [350, 38],
]
const full = [...elbowRoll,
  [310, 46], [326, 44], [343, 43], [358, 42], [371, 40], [380, 41], [387, 40],
  [393, 42], [398, 40], [401, 37], [402, 39], [407, 39], [409, 38], [423, 37],
  [425, 38], [428, 37], [428, 34], [424, 33], [412, 33],
]

// The bind pose bends slightly at the elbow. Ease the forearm into that
// angle over the elbow crease. The turn-back inside the wrist hides the cut.
export function longSleeve(panel: Panel, side: number, last: number[], knit: boolean) {
  const profile = knit ? turned : full
  for (const [d, rad] of profile) {
    const elbow = smoothstep(d, 182, 281), below = d - 230
    const band = knit ? smoothstep(d, 320, 334) : smoothstep(d, 387, 402)
    const edge = last.map((_, j) => {
      const a = -PI * (.75 + 2 * j / (last.length - 1))
      const rumple = bell(below / 65) * sin(d * .19 + 3 * cos(a)) + bell((d - 383) / 24) * sin(d * .25 + 2 * sin(a))
      const fold = (2.5 * rumple + 1.6 * sin(6 * a + d * .027) + sin(9 * a - d * .021 + side)) * (1 - .84 * band)
      const r = rad + fold + (knit ? 6 * (1 - band) * smoothstep(d, 133, 201) : 0), f = r * cos(a), z = r * sin(a)
      const x = 326.1 + lerp(.739, .689, elbow) * below + .673 * f + .287 * z * elbow
      const y = 1099.4 - lerp(.673, .611, elbow) * below + .739 * f - .262 * z * elbow
      const depth = 57.1 + lerp(.009, -.389, elbow) * below + z * (1 - .08 * elbow)
      const turn = knit ? d === 327 || d === 344 : d === 401 || d === 409 || d === 425
      const lining = knit && d >= 340 && rad <= 42
      const shade = turn ? .64 : d > 410 && rad < 36 ? .45 : .94 + fold * .047
      const crease = (1 - band) * (rumple * 2.8 + sin(a * 3 + d * .06))
      return panel.point(new T.Vector3(side * x, y, depth), a * 54, d, shade, 1, crease, lining, elbow)
    })
    panel.join(last, edge, side < 0)
    last = edge
  }
}
