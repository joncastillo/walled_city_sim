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
  return center + (rz + relief(x, y)) * Math.sqrt(1 - x * x / (rx * rx))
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
  const edge = new T.Color(sit ? '#936647' : '#69513e'), inner = new T.Color('#c18976')
  fur.patch(12, 9, (u, v) => ear(u, v, false), (u, v) => edge.clone().lerp(inner,
    Math.sin(Math.PI * u) ** .7 * Math.sin(Math.PI * v) ** .55)
    .multiplyScalar((.28 + v * .88) * (1 - .38 * hump((u - .4) / .28) * hump((v - .42) / .22))))
  fur.patch(9, 7, (u, v) => ear(u, v, true), (u, v) => edge.clone().multiplyScalar(1 - .38 * v))
  for (const u of [0, 1]) {
    fur.patch(2, 8, (a, v) => {
      const front = ear(u, v, false), back = ear(u, v, true)
      return [front[0] + side * 4 * Math.sin(Math.PI * a) * (1 - v), front[1], T.MathUtils.lerp(front[2], back[2], a)]
    }, () => edge)
    fur.strand([0, .24, .53, .81, 1].map(v => ear(u, v, false)), 2.2, .95, u ? '#806149' : '#bf9f79')
  }
  for (let i = 0; i < 10; i++) {
    const p = ear(.02, .11 + .061 * i, false)
    fur.strand([p, [p[0] + side * 5, p[1] + 5, p[2] + 1],
      [p[0] + side * (13 + 4 * Math.sin(i * 7)), p[1] + 7 + 4 * Math.sin(4 * i), p[2] - 6]], .59, .02, '#e8cda8', 3, 3)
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
    // The lid eclipses the top of the iris, particularly in the narrowed gaze.
    const axis = dx + side * (sit ? .09 : .04)
    const pupil = axis * axis * (sit ? 15 : 18) + (dy - .09) ** 2 * (sit ? 1 : .54)
    if (Math.abs(dy) > .77 || Math.abs(dx) > .86 || pupil < .94) return new T.Color('#171410')
    const fiber = .13 * Math.cos(27 * Math.atan2(dy, axis * 1.4))
    const rim = .29 * hump((Math.abs(axis) - .76) / .12)
    return iris.clone().multiplyScalar(Math.max(.1, .77 - .63 * dy + fiber - rim))
  })
  glass.oval(socket(.48 - side * .12, .68), [1.22, .79, .56], '#fff9e5', 8)
  glass.oval(socket(.48 - side * .23, .61), [.47, .34, .32], '#dfd6b9', 6)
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
    // Short guard hairs break the silhouette below each cheekbone. The
    // longest whiskers at the brow sweep up and out, clear of the eyes.
    for (let i = 0; i < 36; i++) {
      const t = i / 36, y = -4 - t * 26
      const x = 57 - t * t * 22 - 1 * Math.cos(i * 4)
      const z = faceDepth(x, y) - 3
      const length = 5 + 2 * Math.sin(i * 2.3 + side)
      fur.patch(1, 1, (u, v) => [
        side * (x + v * length), y + (u - .5) * (1 - v) * .83 - v * (4 + 4 * t),
        z - v * 7,
      ], t > .68 ? '#dbc4a7' : sit ? '#aa805a' : '#88715a')
    }
    for (let i = 0; i < 3; i++) {
      const x = 22 + i * 4, y = 18 + i
      fur.strand([[side * x, y, faceDepth(x, y) - 1], [side * (x + 5), 33, 55],
        [side * (x + i * 5 + 9), 50 + 4 * Math.sin(i * 3.9), 52 - i * 4]], .21, .02, '#ccba97', 5, 3)
    }
    const at = (x: number, y: number): Point => [x * side, y, faceDepth(x, y)]
    fur.strand([at(0, -29), at(6, -31), at(12, -32), at(19, -33)], .69, .22, '#736158')
    for (let i = 0; i < 6; i++) {
      const y = -18 - i * 1.7
      const p = at(14 + i % 2 * 3, y)
      fur.oval(p, [.74, .65, .65], '#765e4d', 5)
      fur.strand([p, [side * 42, y + 5 - i, 67 + i],
        [side * (79 + 5 * Math.sin(i * 5)), y + 10 - i * 5, 54 - i * 3]], .48, .035, '#e7d6b7', 6, 3)
    }
  }
  // The nose pad flares around the nostrils, then narrows into the philtrum.
  fur.patch(12, 6, (u, v) => {
    const a = 2 * u - 1, x = a * (8.2 - 7 * v * v)
    const y = -12 - 8 * v + 1.3 * Math.sin(Math.abs(a) * Math.PI) * (1 - v)
    return [x, y, faceDepth(x, y) + .6 + 2.8 * (1 - a * a) * Math.sin(v * Math.PI)]
  }, (u, v) => new T.Color('#bf7666').multiplyScalar(1.12 - .7 * v - .15 * hump((u - .5) * 12)))
  for (const s of [-1, 1]) {
    fur.strand([[s * 7, -13, faceDepth(7, -13) + 1], [s * 4.7, -14, faceDepth(4.7, -14) + 2],
      [s * 3.3, -16, faceDepth(3.3, -16) + 2.7]], .97, .24, '#542f28', 4)
  }
  fur.strand([-20, -22, -25, -29].map((y): Point => [0, y, faceDepth(0, y)]), .55, .45, '#7b5444')
}
