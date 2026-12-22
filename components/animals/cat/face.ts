import * as T from 'three'
import { Skin, type Point } from './skin'

// +Z is forward. A short nose bridge rises between the eyes, then separates
// into two whisker pads. The outer corner of each eye sits higher than the duct.
export function catFace(fur: Skin, glass: Skin, sit: boolean) {
  const ivory = '#e4d6bb'
  fur.loft([
    [51, 0, 0, 0, -10], [48, 0, 25, 27, -9], [42, 0, 41, 40, -8],
    [32, 0, 50, 48, -5], [21, 0, 56, 54, -3], [10, 0, 59, 54, -2],
    [4, 0, 60, 53, -1], [-4, 0, 61, 53, 0], [-11, 0, 58, 56, 1],
    [-18, 0, 52, 52, 6], [-26, 0, 43, 47, 11], [-35, 0, 32, 39, 14],
    [-42, 0, 19, 28, 17], [-46, 0, 0, 0, 18],
  ], 'face', 36)
  fur.oval([0, -32, 50], [20, 12, 15], ivory)
  for (const side of [-1, 1]) {
    // Curled pinna. The hollow inner surface darkens at its root.
    const ear = (u: number, v: number, back: boolean): Point => {
      const f = u * 2 - 1, bell = 1 - v ** 1.45
      return [side * (38 + v * 13 + f * (22 * bell + 1)), 24 + v * (49 + side * 3) - f * 5 * bell,
        17 - v * 9 - f * 12 * bell - (back ? 29 : 13 * (1 - f * f)) * bell]
    }
    const earEdge = new T.Color(sit ? '#81523a' : '#4a382e'), pink = new T.Color('#ae7265')
    fur.patch(12, 9, (u, v) => ear(u, v, false), (u, v) => earEdge.clone().lerp(pink,
      Math.sin(Math.PI * u) ** 1.1 * Math.sin(Math.PI * v) ** .54))
    fur.patch(12, 8, (u, v) => ear(u, v, true), () => earEdge)
    for (const u of [0, 1]) fur.patch(1, 9, (a, v) => ear(u, v, !!a), () => earEdge)
    for (const edge of [0, 1]) {
      const points = [0, .24, .53, .81, 1].map(v => ear(edge, v, false))
      fur.strand(points, 2.3, 1.2, edge ? '#684132' : '#c8aa8a')
    }
    for (let i = 0; i < 6; i++) {
      const p = ear(.04, .18 + .07 * i, false)
      fur.strand([p, [p[0] + side * 7, p[1] + 6, p[2] + 1], [p[0] + side * 12, p[1] + 10, p[2] - 3]], .85, .03, ivory, 3, 3)
    }
    const iris = new T.Color(sit ? '#bac372' : '#c7964e')
    const irisHeight = sit ? 6.2 : 4.15
    glass.patch(22, 12, (u, v) => {
      const dx = u * 2 - 1, dy = v * 2 - 1, span = Math.sin(u * Math.PI) ** .68
      return [side * (21 + 10.5 * dx), 5 + dx * 2.18 + dy * (irisHeight + 1.4) * span,
        49.2 - 4.3 * dx + 5.9 * (1 - dx * dx) * (1 - dy * dy)]
    }, (u, v) => {
      const dx = u * 2 - 1, dy = v * 2 - 1
      if (Math.abs(dy) > .72 || Math.abs(dx) > .86 || (dx + .06) ** 2 * 17 + dy * dy < .93)
        return new T.Color('#16120f')
      return iris.clone().multiplyScalar(.71 - .65 * dy)
    })
    glass.oval([side * 20 - 2.6, 7.5, 55.1 + side], [1.04, 1.04, .9], '#fffdf3', 7)
    fur.oval([side * 11, -21, 53], [14, 10, 12], sit ? ivory : '#d6c3a7', 16)
    fur.strand([[0, -30, 64], [side * 8, -32, 62], [side * 17, -29, 59]], .95, .45, '#54342e')
    for (let i = 0; i < 5; i++) {
      const y = -18 - i * 1.85
      fur.oval([side * (15 + i % 2 * 3), y, 64 - (i % 2)], [.87, .76, .76], '#59463a', 5)
      fur.strand([[side * 18, y, 60], [side * 45, y + 5 - i, 67 + i],
        [side * (76 + i * 3), y + 10 - i * 5, 58 - i * 2]], .53, .05, '#f2e5ce', 6, 3)
    }
  }
  fur.loft([[15, 0, 2, 3, 47], [1, 0, 7, 6, 50], [-11, 0, 9, 8, 56],
    [-18, 0, 3, 3, 57]], u => new T.Color(sit ? '#efd5b5' : '#b29376').multiplyScalar(.76 + .23 * Math.sin(u * Math.PI)), 14)
  fur.loft([[-10, 0, 5, 3, 65], [-12, 0, 8, 4, 65], [-16, 0, 5, 4, 65],
    [-18, 0, 1, 1, 66]], '#9c574b', 12)
  for (const s of [-1, 1]) fur.oval([s * 5, -14, 68], [2.2, 1.05, .7], '#452721', 8)
  fur.strand([[0, -17, 67], [0, -22, 63], [0, -30, 64]], .84, .53, '#5c392f')
}
