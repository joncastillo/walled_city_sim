import * as T from 'three'
import type { Locks } from './hair-locks'

// Break the lower edge above the brows. The crown falls diagonally
// from his left. Several separated locks lie further down the forehead.
const lines = [
  [[-31,1120,-40], [-43,1111,-56], [-46,1098,-55], [-49,1080,-45], [-52,1060,-37]],
  [[-22,1137,-53], [-31,1120,-78], [-37,1107,-74], [-39,1096,-71], [-43,1084,-65]],
  [[-14,1140,-51], [-21,1125,-79], [-23,1111,-86], [-25,1095,-81], [-26,1088,-78]],
  [[-19,1132,-55], [-18,1124,-81], [-14,1113,-86], [-12,1102,-86], [-17,1091,-82]],
  [[-12,1137,-55], [-7,1125,-81], [-3,1113,-90], [5,1102,-88], [13,1095,-85]],
  [[-4,1142,-53], [7,1123,-84], [11,1107,-87], [15,1096,-87], [21,1087,-80]],
  [[-1,1144,-48], [11,1124,-82], [22,1106,-89], [26,1096,-86], [30,1092,-80]],
  [[6,1138,-49], [22,1122,-82], [30,1109,-85], [35,1098,-81], [40,1088,-73]],
  [[17,1136,-50], [35,1119,-71], [42,1106,-73], [43,1095,-68], [45,1086,-62]],
  [[29,1121,-43], [47,1108,-58], [49,1089,-51], [51,1070,-41], [53,1057,-32]],
]

export function cropEnds(batch: Locks, next: () => number) {
  for (const line of lines) {
    for (let i = 0; i < 37; i++) {
      const fine = i > (Math.abs(line[0][0]) > 26 ? 1 : 5)
      const side = next() - .5, lift = next() * 3.1
      const reach = (next() - .48) * (fine ? 12 : 6)
      const path = line.map(([x,y,z], j) => {
        const t = j / 4, arc = Math.sin(t * Math.PI)
        const spread = side * (10.4 - 4.2 * t * t) + next() * 1.38
        return new T.Vector3(x + spread + .93 * Math.sin(j + 4 * side),
          y + reach * t * t + lift * arc, z - lift * arc + .49 * spread * Math.sign(x))
      })
      const radius = fine ? .045 + next() * .114 : .18 + next() * .38
      batch.lock(path, t => radius * Math.sin(Math.PI * t) ** .75 * (1.16 - .66 * t), 12, fine ? 3 : 5, .89 + next() * .57)
    }
  }
}
