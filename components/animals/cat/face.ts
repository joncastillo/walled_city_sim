import * as T from 'three'
import { Skin, type Point, tau, section } from './skin'

// The contour turns from a broad forehead through the cheekbones to a
// narrower lower jaw. The same surface locates eyes, lips and whisker roots.
const profile = [
  [50, 0, 0, -10], [46, 29, 29, -9], [40, 44, 42, -7],
  [31, 53, 50, -5], [20, 57, 54, -3], [11, 59, 54, -2],
  [4, 60, 53, -1], [-4, 61, 53, 0], [-11, 59, 54, 1],
  [-18, 54, 52, 5], [-26, 45, 46, 10], [-35, 35, 40, 13],
  [-43, 22, 31, 17], [-48, 0, 0, 18],
]
const hump = (x: number) => Math.exp(-x * x)
function relief(x: number, y: number) {
  const a = Math.abs(x)
  const muzzle = 10 * hump((a - 10) / 15) * hump((y + 22) / 10)
  const bridge = 12 * hump(x / 10) * hump((y + 11) / 16)
  const chin = 8 * hump(x / 17) * hump((y + 36) / 8)
  const brow = 4 * hump((a - 19) / 17) * hump((y - 15 - .21 * (a - 20)) / 6)
  return muzzle + bridge + chin + brow
}

function faceDepth(x: number, y: number) {
  const i = profile.findIndex(row => row[0] <= y)
  const t = (profile[i - 1][0] - y) / (profile[i - 1][0] - profile[i][0])
  const [, rx, rz, center] = section(profile, (i - 1 + t) / (profile.length - 1))
  return center + rz * Math.sqrt(1 - x * x / (rx * rx)) + relief(x, y)
}

function earShell(fur: Skin, side: number, sit: boolean) {
  // One ear follows a sound behind the reclining cat.
  const swivel = !sit && side < 0
  const ear = (u: number, v: number, back: boolean): Point => {
    const f = u * 2 - 1, bell = 1 - v ** 1.65
    const x = 38 + v * (swivel ? 24 : 12) + f * (21 * bell + 1) + 4 * Math.sin(v * Math.PI)
    const y = 23 + v * (swivel ? 34 : 48 + 3 * side) - f * 10 * bell
    const z = 16 - v * (swivel ? 28 : 10) - f * 15 * bell
    return [side * x, y, z - (back ? 24 + (1 - f * f) * 9 : 17 * (1 - f * f)) * bell]
  }
  const edge = new T.Color(sit ? '#936647' : '#69513e'), inner = new T.Color('#ca8c78')
  fur.patch(12, 9, (u, v) => ear(u, v, false), (u, v) => edge.clone().lerp(inner,
    Math.sin(Math.PI * u) ** .7 * Math.sin(Math.PI * v) ** .55).multiplyScalar(.35 + v * .9))
  fur.patch(9, 7, (u, v) => ear(u, v, true), (u, v) => edge.clone().multiplyScalar(1 - .38 * v))
  for (const u of [0, 1]) {
    fur.patch(2, 8, (a, v) => {
      const front = ear(u, v, false), back = ear(u, v, true)
      return [front[0] + side * 4 * Math.sin(Math.PI * a) * (1 - v), front[1], T.MathUtils.lerp(front[2], back[2], a)]
    }, () => edge)
    fur.strand([0, .24, .53, .81, 1].map(v => ear(u, v, false)), 2.5, 1.1, u ? '#806149' : '#d7bc92')
  }
  for (let i = 0; i < 10; i++) {
    const p = ear(.035, .13 + .059 * i, false)
    fur.strand([p, [p[0] + side * 5, p[1] + 6, p[2] + 1],
      [p[0] + side * (10 + 4 * Math.sin(i * 7)), p[1] + 10, p[2] - 4]], .78, .02, '#eee2c7', 3, 3)
  }
}

function eye(glass: Skin, side: number, sit: boolean) {
  const iris = new T.Color(sit ? '#b1ab6e' : '#b99764')
  const socket = (u: number, v: number): Point => {
    const dx = u * 2 - 1, dy = v * 2 - 1
    const x = side * (21 + 11 * dx)
    const y = 4 + dx * 2.4 + dy * (sit ? 8 : 5.1) * Math.sin(u * Math.PI) ** .68
    return [x, y, faceDepth(x, y) + .52 + 4.1 * (1 - dx * dx) * (1 - dy * dy)]
  }
  glass.patch(24, 14, socket, (u, v) => {
    const dx = u * 2 - 1, dy = v * 2 - 1
    const pupil = (dx + .075) ** 2 * (sit ? 14 : 20) + dy * dy
    if (Math.abs(dy) > .77 || Math.abs(dx) > .86 || pupil < .94) return new T.Color('#171410')
    const fiber = .09 * Math.cos(39 * Math.atan2(dy, dx))
    return iris.clone().multiplyScalar(.68 - .6 * dy + fiber)
  })
  glass.oval(socket(.48 - side * .12, .68), [1.08, .87, .78], '#fff9e5', 8)
}

// +Z is forward. The rows of whiskers sweep back towards the cheek.
export function catFace(fur: Skin, glass: Skin, sit: boolean) {
  fur.patch(52, 26, (u, v) => {
    const [y, rx, rz, center] = section(profile, v)
    const a = (u - .5) * tau, x = rx * Math.sin(a), front = Math.cos(a)
    return [x, y, center + rz * front + Math.max(0, front) * relief(x, y)]
  }, 'face')
  for (const side of [-1, 1]) {
    earShell(fur, side, sit)
    eye(glass, side, sit)
    const at = (x: number, y: number): Point => [x * side, y, faceDepth(x, y)]
    fur.strand([at(0, -29), at(8, -31), at(18, -28)], .82, .26, '#564335')
    for (let i = 0; i < 6; i++) {
      const y = -18 - i * 1.7
      const p = at(14 + i % 2 * 3, y)
      fur.oval(p, [.74, .65, .65], '#765e4d', 5)
      fur.strand([p, [side * 42, y + 5 - i, 67 + i],
        [side * (79 + 5 * Math.sin(i * 5)), y + 10 - i * 5, 54 - i * 3]], .48, .035, '#e7d6b7', 6, 3)
    }
  }
  fur.loft([[-11, 0, 6, 2, 66], [-13, 0, 8, 4, 68], [-16, 0, 5, 4, 68],
    [-19, 0, 1, 1, 66]], '#975345', 12)
  for (const s of [-1, 1]) fur.oval([s * 5, -14, 70.6], [2.1, 1.05, .7], '#452721', 8)
  fur.strand([[0, -17, 68], [0, -22, faceDepth(0, -22)], [0, -29, faceDepth(0, -29)]], .77, .54, '#624334')
}
