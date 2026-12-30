import * as T from 'three'
import { random } from '../../../../engine/objects'
import type { Locks } from '../people/hair-locks'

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
    const part = (i === 0 ? 0 : i === 1 ? -5 : -13) * (1 - T.MathUtils.smoothstep(i, 3, 7)) * (1 - T.MathUtils.smoothstep(j, 0, 4))
    const start = part + side * x + (i > 0 && i < 4 && j === 0 ? side * (i === 1 ? -.65 : .28) : 0)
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
  const core = new T.Vector3(0, 1218, 38), n = new T.Vector3(), shape = new T.Vector3(1.3, .8, 1)
  return (u: number, j: number, lift = 0) => {
    // The part turns into a downsweep behind each temple. Walk across
    // the guides as the hair curves around the head toward the knot.
    const t = j / 36
    const row = u
    const bendAt = T.MathUtils.smoothstep(u, .111, .24) * (1 - T.MathUtils.smoothstep(u, .25, .96))
    const curve = Math.sin(Math.PI * .5 * Math.min(1, j / 10)) * (1 - T.MathUtils.smoothstep(j, 10, 34))
    u += bendAt * curve * (side < 0 ? .216 : .17)
    const p = columns[j].getPoint(T.MathUtils.clamp(u, 0, 1))
    if (j < 5 && u > .15 && u < .53) p.z -= 1.96 * Math.sin(j * Math.PI / 5) * Math.sin((u - .15) * Math.PI / .38)
    // Soften the change of direction where the high crown meets the part.
    const round = T.MathUtils.smoothstep(p.y, 1224, 1298)
      * T.MathUtils.smoothstep(p.z, -25, 22) * (1 - T.MathUtils.smoothstep(p.z, 76, 114))
    const radius = Math.hypot(p.x / 74, (p.y - 1221) / 100, (p.z - 40) / 88)
    const scale = 1 + .92 * round * (1 / Math.max(.8, radius) - 1)
    p.y = 1221 + (p.y - 1221) * scale
    p.x *= scale
    // Curve in behind the helix. Keep the cross-section away from the ear canal.
    const ear = Math.exp(-(((p.y - 1196) / 16) ** 2 + ((p.z - 37) / 15) ** 2))
    p.x -= side * 9 * ear
    // Vary the line of growth, including the transition to the sideburn.
    const atRoot = 1 - T.MathUtils.smoothstep(t, 0, .18)
    const edge = (.74 * Math.sin(73 * u) + .38 * Math.cos(141 * u + side) + .21 * Math.sin(225 * u)) * atRoot
    // A soft stagger breaks the straight seam seen from above.
    const part = (1 - T.MathUtils.smoothstep(u, .23, .3)) * atRoot
    p.x += edge * (.9 + .5 * side) + part * (2.1 * Math.cos(47 * u) + .54 * Math.sin(137 * u) - side * .4)
    p.y += edge * .52
    const bend = T.MathUtils.smoothstep(u, .04, .2)
    p.x -= (2.4 + 6 * (1 - T.MathUtils.smoothstep(u, .14, .221))) * bend * part
    p.y += 2 * Math.exp(-(((u - .243) / .073) ** 2)) * atRoot
    const brow = Math.exp(-(((u - .305) / .17) ** 2)) * atRoot
    p.y += 4.4 * brow
    p.z += .9 * brow
    p.x += side * 1.1 * brow
    // The short side starts lower than the brushed side of the part.
    // Its fine roots cross the forehead before disappearing behind the ear.
    const temple = Math.exp(-(((u - .385) / .122) ** 2)) * atRoot
    p.y -= temple * (side < 0 ? 16.9 : 8.4)
    p.x -= side * temple * (side < 0 ? 2.8 : 1.7)
    p.z -= temple * (side < 0 ? 10.2 : 6.9)
    p.y += 19 * Math.exp(-(((u - .657) / .044) ** 2)) * atRoot
    p.x += side * 4 * Math.exp(-(((u - .66) / .056) ** 2)) * atRoot
    p.z -= 1.6 * Math.exp(-(((u - .7) / .058) ** 2)) * atRoot
    // Guide the edge of the sweep across the top of the ear.
    const sideburn = T.MathUtils.smoothstep(u, .35, .52) * (1 - T.MathUtils.smoothstep(u, .58, .726))
    const band = sideburn * (1 - T.MathUtils.smoothstep(p.z, 37, 90))
    p.y -= band * (side < 0 ? 23.5 : 16)
    const fold = T.MathUtils.smoothstep(Math.abs(p.x), 56, 70)
    p.x += side * band * (4.3 - 4.7 * fold)
    const alongEar = Math.exp(-(((p.z - 34) / 26) ** 2 + ((p.y - 1206) / 20) ** 2))
    p.x += side * 2.75 * alongEar * fold
    p.z -= band * 3
    const outer = Math.exp(-(((p.y - 1274) / 30) ** 2 + ((p.z + 9) / 39) ** 2))
    p.x += side * 1.8 * outer * T.MathUtils.smoothstep(Math.abs(p.x), 38, 59)
    // The short visible part turns toward the ear before the roots
    // disappear under the crown. Rotate around the centre of the head.
    const partTurn = .14 * T.MathUtils.smoothstep(row, .06, .145)
      * (1 - T.MathUtils.smoothstep(row, .15, .228)) * (1 - T.MathUtils.smoothstep(j, 1, 11))
    const x = p.x, y = p.y - 1217
    p.x = x * Math.cos(partTurn) - y * Math.sin(partTurn)
    p.y = 1217 + y * Math.cos(partTurn) + x * Math.sin(partTurn)
    n.subVectors(p, core).multiply(shape).normalize()
    const turn = side + Math.sin(row * 31 + t * 3)
    const ridge = .16 * Math.sin(58 * row + turn) + .078 * Math.sin(135 * row + turn)
    return p.addScaledVector(n, (lift + ridge) * Math.sin(Math.PI * t) ** .64)
  }
}

// Fair the guides into one continuous surface between the part and the
// tie. The silhouette and roots stay in place at the ends of each row.
function smooth(points: T.Vector3[][]) {
  const q = new T.Vector3()
  for (let pass = 0; pass < 3; pass++) {
    for (let i = 1; i < points.length - 1; i++) {
      const row = points[i]
      for (let j = 1; j < row.length - 1; j++) {
        q.addVectors(row[j - 1], row[j + 1]).add(points[i - 1][j]).add(points[i + 1][j])
        row[j].lerp(q.multiplyScalar(.25), .54)
      }
    }
  }
}

export function crown(batch: Locks, makePanel = panel) {
  const rand = random(18442), fringe = random(8521), rows = 104
  const left = makePanel(-1), right = makePanel(1)
  // Both panels start on the same line until they split at the brow.
  const part = Array.from({ length: makePanel === panel ? rows / 4 + 1 : 1 }, (_, i) =>
    left(i / rows, 0).lerp(right(i / rows, 0), .5))
  for (const side of [-1, 1]) {
    const surface = side < 0 ? left : right, start = batch.count()
    const grid = Array.from({ length: rows + 1 }, (_, i) =>
      Array.from({ length: 37 }, (_, j) => j === 0 && i < part.length ? part[i] : surface(i / rows, j)))
    smooth(grid)
    for (let i = 0; i <= rows; i++) {
      const u = i / rows
      const shade = .84 + .071 * Math.sin(84 * u + side) + .077 * Math.sin(219 * u)
      const root = makePanel !== panel ? 0 : .0165 * (1 - T.MathUtils.smoothstep(u, .092, .17))
        + .030 * (1 - T.MathUtils.smoothstep(u, .2, .28))
      for (let j = 0; j <= 36; j++) {
        const trail = u * 1.5 + .147 * side + .0047 * Math.sin(29 * u + .2 * j)
        const p = grid[i][j]
        const arc = T.MathUtils.smoothstep(j, 0, 1.65) * (1 - T.MathUtils.smoothstep(j, 2, 13))
        const along = makePanel === panel ? .91 * j / 36 + root + .023 * arc : .91 * j / 36 - .013 * arc
        batch.point(p, trail, along, shade)
      }
    }
    batch.connect(start, rows, 36, side < 0)
    // Short, irregular growth breaks the edge of the part and the temple.
    for (let i = 0; i < 127; i++) {
      const u = .127 + rand() * .344, lift = .3 + rand() * 2.1, length = 3 + Math.floor(rand() * 5)
      const hair = Array.from({ length: length + 1 }, (_, j) => surface(u, j, lift))
      const root = hair[0]
      root.y -= 1.1 + rand() ** 2 * 6.3
      root.x -= side * (.35 + rand() * (u < .265 ? 6.1 : 3.8))
      root.z += .24 + rand() * .36
      hair[1].y -= rand() * .47
      const r = .039 + rand() * .067
      batch.lock(hair, t => r * Math.sin(Math.PI * t) ** .75, 7, 3, 2.6 + rand() * 2.4)
    }
    // Short soft hairs sit ahead of the thicker roots and soften the
    // line against the skin while the larger lengths turn back.
    for (let i = 0; i < 88; i++) {
      const u = .18 + fringe() * .38
      const line = Array.from({ length: 6 }, (_, j) => surface(u, j, .1))
      const stretch = 1.2 + 7.6 * fringe() ** 1.45
      const spread = 1.4 * Math.sin(i * 7.14)
      for (let j = 0; j < 5; j++) {
        const w = (5 - j) / 5
        line[j].x -= side * (.3 + stretch * .09) * w + spread * w * w
        line[j].y -= stretch * w * w * (1.19 + .3 * spread)
        line[j].z -= w * 2.85
      }
      const r = .039 + fringe() * .064
      batch.lock(line, t => r * Math.sin(t * Math.PI) ** .77, 6, 3, 1.44 + fringe() * 1.81)
    }
    // Fine curved hairs just above the brushed surface, rooted at different depths.
    for (let i = 0; i < 73; i++) {
      const u = .032 + rand() * .925, lift = .72 + rand() ** 2.25 * 4.36, arc = (rand() - .5) * .042
      const hair = Array.from({ length: 16 }, (_, j) => surface(u + arc * Math.sin(j / 4), 2 + j * 2, lift))
      const r = .045 + rand() * .08
      batch.lock(hair, t => r * Math.sin(Math.PI * t) ** .45, 25, 3, 1.7 + rand() * 1.5)
    }
  }
}
