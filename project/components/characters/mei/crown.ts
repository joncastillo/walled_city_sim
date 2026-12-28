import * as T from 'three'
import { random } from '../../../../engine/objects'
import type { Locks } from './locks'

// Cross the part, brow, temple, ear and nape in that order. Each row follows
// the sweep from the root around the head to the elastic. Bind millimetres.
const guides = [
  [[0,1320,43], [0,1315,69], [0,1299,94], [0,1287,110], [0,1277,119], [0,1271,128]],
  [[0,1316,2], [21,1316,32], [26,1307,77], [21,1291,104], [14,1275,118], [5,1268,128]],
  [[0,1298,-32], [32,1308,-13], [45,1306,42], [40,1287,87], [26,1273,115], [9,1266,128]],
  [[0,1262,-40], [33,1284,-40], [57,1289,8], [56,1279,67], [38,1267,110], [12,1262,128]],
  [[24,1255,-37], [44,1270,-34], [67,1273,-2], [69,1268,56], [49,1261,105], [13,1258,128]],
  [[42,1248,-26], [57,1259,-22], [71,1255,6], [74,1253,54], [53,1253,103], [13,1254,128]],
  [[54,1238,-9], [65,1244,-8], [74,1239,18], [75,1239,54], [54,1244,102], [12,1251,128]],
  [[55,1222,-2], [65,1228,6], [73,1229,26], [74,1226,58], [52,1235,105], [11,1249,128]],
  [[54,1193,11], [62,1215,17], [70,1223,32], [70,1219,58], [48,1225,108], [10,1247,128]],
  [[57,1197,21], [64,1216,36], [69,1218,51], [63,1204,77], [44,1216,111], [8,1246,128]],
  [[48,1167,26], [58,1182,56], [58,1190,77], [51,1198,98], [34,1211,118], [5,1245,128]],
  [[27,1148,57], [33,1156,80], [35,1174,99], [30,1192,115], [20,1210,127], [2,1244,128]],
  [[0,1141,68], [0,1151,90], [0,1170,108], [0,1187,121], [0,1211,129], [0,1243,128]],
]

function panel(side: number) {
  const rows = guides.map((row, i) => new T.CatmullRomCurve3(row.map(([x,y,z], j) => {
    const part = -11 * (1 - T.MathUtils.smoothstep(i, 3, 7)) * (1 - T.MathUtils.smoothstep(j, 0, 4))
    const start = part + side * x + (i > 0 && i < 4 && j === 0 ? side * .5 : 0)
    // The two sides meet the curved forehead at different depths under the side part.
    if (i >= 3 && i <= 6 && j === 0) {
      const a = Math.abs(start)
      const depth = -39 + .123 * (y - 1260) + .0043 * a * a + .00062 * Math.max(0, a - 26) ** 3
      return new T.Vector3(start, y, depth)
    }
    const swept = i > 1 && i < 6 && j === 1 ? -side * 5 : 0
    return new T.Vector3(start, y, z + swept)
  })))
  const columns = Array.from({ length: 37 }, (_, j) =>
    new T.CatmullRomCurve3(rows.map(row => row.getPoint(j / 36)), false, 'catmullrom'))
  const core = new T.Vector3(0, 1218, 38), n = new T.Vector3()
  return (u: number, j: number, lift = 0) => {
    const p = columns[j].getPoint(u)
    const t = j / 36
    if (j < 5 && u > .15 && u < .53) p.z -= 3 * Math.sin(j * Math.PI / 5) * Math.sin((u - .15) * Math.PI / .38)
    // Soften the change of direction where the high crown meets the part.
    p.y += Math.exp(-(((p.x + 2) / 44) ** 2)) * T.MathUtils.smoothstep(p.y, 1295, 1315) * 3
    // Curve in behind the helix. Keep the cross-section away from the ear canal.
    const ear = Math.exp(-(((p.y - 1196) / 16) ** 2 + ((p.z - 37) / 15) ** 2))
    p.x -= side * 9 * ear
    n.subVectors(p, core).multiply(new T.Vector3(1.3, .8, 1)).normalize()
    const ridge = .18 * Math.sin(116 * u + t) + .09 * Math.sin(275 * u - 2 * t) + .045 * Math.sin(451 * u + 4 * t)
    return p.addScaledVector(n, (lift + ridge) * Math.sin(Math.PI * t) ** .55)
  }
}

export function crown(batch: Locks) {
  const rand = random(18442)
  for (const side of [-1, 1]) {
    const surface = panel(side), start = batch.count(), rows = 104
    for (let i = 0; i <= rows; i++) {
      const u = i / rows
      for (let j = 0; j <= 36; j++) {
        const shade = .91 + .14 * Math.sin(94 * u) + .08 * Math.sin(172 * u)
        batch.point(surface(u, j), 3.4 * u, .98 * j / 36 + (u < .24 ? .009 : 0), shade)
      }
    }
    batch.connect(start, rows, 36, side < 0)
    // Short, irregular growth breaks the edge of the part and the temple.
    for (let i = 0; i < 106; i++) {
      const u = .215 + rand() * .454, lift = .5 + rand() * 2, length = 3 + Math.floor(rand() * 5)
      const hair = Array.from({ length: length + 1 }, (_, j) => surface(u, j, lift))
      const root = hair[0]
      root.y -= 1.4 + rand() * 4
      root.x -= side * rand() * 4
      root.z += 1.2
      hair[1].z -= rand() * 2
      hair[1].y -= rand() * 2
      const r = .055 + rand() * .11
      batch.lock(hair, t => r * Math.sin(Math.PI * t) ** .65, 7, 3, 1.8 + rand() * 1.8)
    }
    // Fine curved hairs just above the brushed surface, rooted at different depths.
    for (let i = 0; i < 62; i++) {
      const u = .03 + rand() * .91, lift = .6 + rand() ** 3 * 4, arc = rand() * .018
      const hair = Array.from({ length: 9 }, (_, j) => surface(u + arc * Math.sin(j / 2), j * 4, lift))
      const r = .05 + rand() * .11
      batch.lock(hair, t => r * (1 - t ** 3), 17, 3, .84 + rand() * 1.1)
    }
  }
}
