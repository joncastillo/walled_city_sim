import * as T from 'three'
import type { Locks } from './hair-locks'

// The sweet wrapper's knot is lower than Mei's. Comb the sides and the
// nape into the existing tie, then follow the bend of the cast ponytail.
// Guide rows run from the centre of the part down towards each ear.
const crown = [
  [[0,1300,1], [0,1313,36], [0,1308,72], [0,1299,96], [0,1278,120], [0,1246,131], [0,1220,133]],
  [[18,1301,4], [29,1309,34], [35,1303,73], [36,1289,96], [32,1272,116], [22,1244,129], [13,1217,134]],
  [[34,1284,-2], [52,1291,22], [57,1285,58], [56,1275,87], [46,1254,109], [32,1236,124], [18,1215,132]],
  [[47,1262,-4], [64,1266,13], [71,1253,46], [69,1248,71], [59,1236,97], [41,1220,119], [20,1211,133]],
  [[49,1235,-6], [62,1227,14], [69,1224,43], [68,1219,69], [56,1212,95], [40,1206,116], [20,1202,132]],
  [[50,1195,44], [54,1188,56], [57,1182,71], [50,1180,86], [40,1184,105], [28,1191,121], [14,1198,132]],
  [[27,1157,51], [31,1157,61], [29,1159,77], [26,1169,96], [21,1177,110], [15,1185,121], [7,1190,135]],
]

function crownHair(batch: Locks, rand: () => number) {
  const runs = crown.map(row => new T.CatmullRomCurve3(row.map(([x,y,z]) => new T.Vector3(x,y,z))))
  const rows = 23, columns = 78
  // Each section spans the part, temple and nape. Carry the fine texture
  // along the comb direction so the scalp stays covered between locks.
  const sections = Array.from({ length: rows + 1 }, (_, j) => {
    const t = j / rows
    return new T.CatmullRomCurve3(runs.map(path => path.getPoint(t)))
  })
  for (const side of [-1, 1]) {
    const start = batch.count()
    const point = (j: number, u: number, lift: number) => {
      const p = sections[j].getPoint(u), t = j / rows
      const depth = Math.sin(t * Math.PI)
      const slope = (p.y - 1224) / 84
      p.x = side * (p.x + lift * p.x / 69)
      p.y += lift * slope
      p.z += lift * t + depth * Math.sin(u * 19 + 2 * t)
      return p
    }
    for (let j = 0; j <= rows; j++) for (let k = 0; k <= columns; k++) {
      const t = j / rows, u = k / columns
      const wave = .48 * Math.sin(u * 73 + t * 2) + .23 * Math.sin(u * 167 - t)
      batch.point(point(j, u, wave), side * u * .77, .07 + t * .75, 1 + wave * .17)
    }
    batch.connect(start, rows, columns, side < 0)
    for (let i = 0; i < 111; i++) {
      const fine = i >= 54
      const at = .015 + (fine ? rand() : (i + rand()) / 54) * .95
      const lift = fine ? rand() * 3.3 : rand() * .94
      const offset = .026 * (2 * rand() - 1)
      const path = sections.map((_, j) => {
        const t = j / rows, bend = Math.sin(t * Math.PI)
        return point(j, at + offset * bend, (lift + 1.88) * bend - 1.97)
      })
      const width = fine ? .057 + .11 * rand() : .51 + .62 * rand()
      batch.lock(path, t => width * Math.sin(t * Math.PI) ** .66, 18, fine ? 3 : 5, .77 + .74 * rand(), .44)
    }
  }
}

function tail(batch: Locks, rand: () => number) {
  // Height, depth and radii around the tied length in bind millimetres.
  const outline = [[1218,135,16,12], [1199,148,30,21], [1170,165,30,20], [1141,162,36,23],
    [1116,152,36,22], [1092,142,31,20], [1065,141,25,17], [1040,149,12,8]]
  for (let i = 0; i < 89; i++) {
    const angle = i * 2.4, fine = i >= 33, curl = (rand() - .5) * .81
    const depth = fine ? 1 + rand() * .21 : .91 + rand() * .11
    const length = 12 * rand() - 11
    const path = outline.map(([y,z,rx,rz], j) => {
      const t = j / (outline.length - 1), a = angle + t * curl + .22 * Math.sin(t * 5 + angle)
      return new T.Vector3(rx * depth * Math.cos(a), y + t * t * length, z + rz * depth * Math.sin(a))
    })
    const width = fine ? .085 + .09 * rand() : 2.4 + 3.28 * rand()
    batch.lock(path, t => width * (.6 + .4 * Math.sin(t * 4)) * (1 - t ** 5), 19, fine ? 3 : 6, 1 + .51 * rand())
  }
}

export function tiedHair(batch: Locks, rand: () => number) {
  crownHair(batch, rand)
  tail(batch, rand)
  for (const side of [-1, 1]) for (let i = 0; i < 54; i++) {
    const off = 2 * rand() - 1, lift = 6 * rand(), end = (side > 0 ? 1142 : 1150) + 53 * rand()
    const bow = Math.sin(i * 1.42) * 2.1
    const path = [[28,1275,-16], [50,1242 + off * 12,-19 + 3 * off], [58 + bow,1216,-8 + off * 8],
      [60 + bow,1191,-3 + off * 9], [58 + bow,(end + 1191) / 2,2 + off * 12],
      [56 - bow,end,11 + off * 16]].map(([x,y,z]) => new T.Vector3(side * (x + lift), y, z))
    const radius = i < 11 ? .28 + rand() * .42 : .067 + rand() * .105
    batch.lock(path, t => radius * (1 - t ** 1.35) ** 1.6, 16, 4, 1 + rand() * .6)
  }
  // Sweep the temple into the tie in a shallow arc above each ear.
  for (const side of [-1, 1]) for (let i = 0; i < 40; i++) {
    const f = (i + rand()) / 40, rise = (rand() - .5) * 4.9, curl = 2.1 * rand()
    const path = [[43,1235,-6], [56,1236,8], [65,1239,23], [70,1238,47],
      [69,1230,62], [63,1225,78], [51,1218,99]].map(([x,y,z], j) => {
      const t = j / 6, h = Math.sin(Math.PI * t)
      return new T.Vector3(side * (x - f * f * 6 + curl * h), y + 38 * f - 10 + rise - h * 2, z + f * 12)
    })
    const width = i % 3 === 0 ? .06 + .08 * rand() : .58 + .96 * rand()
    batch.lock(path, t => width * Math.sin(Math.PI * t) ** .72, 16, 4, .84 + rand() * .52)
  }
}
