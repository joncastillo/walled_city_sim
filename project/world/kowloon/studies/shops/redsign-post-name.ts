import * as T from 'three'

// The strokes of 杏香齋 for the cut door post, written here so all three share one hand and no font or
// picture decides their shape. Each stroke is its run of points in a 100 x 100 cell (y downwards), then
// the brush width in millimetres at even steps along it.
type Stroke = [points: [number, number][], widths: number[]]

const xing: Stroke[] = [
  [[[2, 22], [50, 20.5], [96, 19]], [10, 8, 12]],
  [[[50, 2], [50.5, 30], [50, 55]], [15, 12, 11]],
  [[[47, 22], [29, 44], [3, 59]], [12, 10, 2.5]],
  [[[54, 22], [71, 40], [86, 49], [98, 51]], [5, 11, 17, 3]],
  [[[24, 59], [25, 99]], [13, 9]],
  [[[24, 62], [76, 60]], [8, 11]],
  [[[76, 59], [74, 98]], [14, 10]],
  [[[25, 92], [75, 91]], [9, 9]],
]

const heung: Stroke[] = [
  [[[81, 2], [50, 9], [11, 12.5]], [13, 9, 3]],
  [[[3, 28], [50, 26.5], [96, 25]], [10, 8, 12]],
  [[[49.5, 10], [50, 55]], [14, 11]],
  [[[46, 28], [28, 47], [2, 59]], [12, 10, 2.5]],
  [[[54, 29], [72, 42], [85, 52], [97, 55]], [5, 11, 17, 3]],
  [[[23, 54], [23, 99]], [13, 9]],
  [[[23, 58], [77, 56]], [8, 11]],
  [[[77, 55], [76, 98]], [14, 10]],
  [[[24, 75], [75, 74]], [7.5, 8]],
  [[[24, 92], [75, 91]], [9, 9]],
]

const zaai: Stroke[] = [
  [[[42, 1], [47, 9]], [6, 12]],
  [[[2, 13], [50, 12], [97, 11]], [8, 7, 10]],
  [[[6, 25], [35, 23.5]], [6, 9]],
  [[[35, 23.5], [33, 44], [28, 48]], [10, 8, 7]],
  [[[28, 48], [22, 45]], [7, 2]],
  [[[21, 26], [15, 40], [2, 50]], [9, 7, 2]],
  [[[38, 16], [45, 25]], [4, 9]],
  [[[61, 16], [54, 29]], [10, 3]],
  [[[49, 28], [49.5, 48]], [9, 8]],
  [[[49.5, 48], [42, 46]], [7, 2]],
  [[[85, 17], [74, 23], [63, 27]], [9, 7, 4]],
  [[[63, 25], [63, 46]], [9, 8]],
  [[[63, 46], [76, 38]], [8, 2]],
  [[[76, 24], [85, 37], [98, 44]], [4, 11, 3]],
  [[[16, 51], [14, 75], [2, 98]], [11, 8, 2.5]],
  [[[82, 51], [82, 99]], [11, 9]],
  [[[31, 58], [68, 57]], [6, 8]],
  [[[24, 69], [73, 68]], [7, 9]],
  [[[49, 69], [49, 96]], [9, 8]],
  [[[49, 96], [40, 94]], [7, 2]],
  [[[36, 77], [23, 92]], [8, 2.5]],
  [[[61, 77], [73, 91]], [4, 11]],
]

// A round dab of the brush, in metres on the face: x right, y up from the floor.
export type Dab = { x: number, y: number, r: number }

// A signboard hand is heavier than a pen's.
const WEIGHT = 1.3

// One character `wide` x `high` metres with its middle at (0, y).
function dabs(strokes: Stroke[], y: number, wide: number, high: number) {
  const out: Dab[] = []
  for (const [points, widths] of strokes) {
    const path = points.map(([px, py]) => new T.Vector3((px / 100 - .5) * wide, y + (.5 - py / 100) * high, 0))
    const curve = path.length > 2 ? new T.CatmullRomCurve3(path, false, 'centripetal') : new T.LineCurve3(path[0], path[1])
    const n = Math.ceil(curve.getLength() / .0008)
    for (let i = 0; i <= n; i++) {
      const t = i / n, at = t * (widths.length - 1), k = Math.min(Math.floor(at), widths.length - 2)
      const p = curve.getPointAt(t)
      const width = widths[k] + (widths[k + 1] - widths[k]) * (at - k)
      out.push({ x: p.x, y: p.y, r: width * WEIGHT / 2000 })
    }
  }
  return out
}

export const characterHigh = .22
// From the top: 杏, 香, 齋, each with the height of its middle above the floor.
export const characters = ([[xing, 1.74], [heung, 1.27], [zaai, .83]] as const)
  .map(([strokes, y]) => ({ y, dabs: dabs(strokes, y, .146, characterHigh) }))

// How far inside the brush stroke a point lies, in metres; negative outside.
export function inside(x: number, y: number) {
  let best = -1
  for (const c of characters) {
    if (Math.abs(y - c.y) > characterHigh / 2 + .02) continue
    for (const d of c.dabs) {
      const dx = x - d.x, dy = y - d.y
      if (Math.abs(dx) - d.r > .004 || Math.abs(dy) - d.r > .004) continue
      best = Math.max(best, d.r - Math.hypot(dx, dy))
    }
  }
  return best
}
