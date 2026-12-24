import * as T from 'three'
import { suspend } from '../../../engine/cloth'
import type { XYZ } from '../../../engine/objects'
import { cloth, flower, plain, worn } from '../../household/cloth/print'

// Washing threaded and folded on poles that run along X. Each piece is one sheet with its own folds; its top
// follows the pole and the rest sways (engine/cloth.ts).

export const dyes = {
  white: () => plain('#d8d3c4'),
  navy: () => plain('#3d4a66'),
  khaki: () => plain('#93815a'),
  rose: () => plain('#a4564c'),
  stripe: () => cloth('roof-stripe', 256, 256, (c, r) => {
    c.fillStyle = '#c3ccd2'; c.fillRect(0, 0, 256, 256)
    for (let x = 0; x < 256; x += 32) { c.fillStyle = '#4f6e8e'; c.fillRect(x, 0, 9, 256); c.fillRect(x + 16, 0, 2, 256) }
    worn(c, r, 256, 256, .6)
  }),
  towel: () => cloth('roof-towel', 256, 256, (c, r) => {
    c.fillStyle = '#d8cfb6'; c.fillRect(0, 0, 256, 256)
    for (const y of [24, 40, 204, 220]) { c.fillStyle = '#a8443a'; c.fillRect(0, y, 256, 8) }
    worn(c, r, 256, 256, .8)
  }),
  floral: () => cloth('roof-floral', 256, 256, (c, r) => {
    c.fillStyle = '#5f7f78'; c.fillRect(0, 0, 256, 256)
    for (let x = 0; x < 4; x++) for (let y = 0; y < 4; y++) flower(c, x * 64 + 16 + (y % 2) * 30, y * 64 + 26 + r() * 8, 10, '#dccbb0', '#a2503e')
    worn(c, r, 256, 256, .5)
  }),
  sheet: () => cloth('roof-sheet', 512, 512, (c, r) => {
    c.fillStyle = '#d3ccb8'; c.fillRect(0, 0, 512, 512)
    for (let at = 0; at < 512; at += 64) {
      c.fillStyle = 'rgba(94,128,140,.34)'; c.fillRect(at, 0, 14, 512); c.fillRect(0, at, 512, 14)
      c.fillStyle = 'rgba(150,82,70,.4)'; c.fillRect(at + 32, 0, 3, 512); c.fillRect(0, at + 32, 512, 3)
    }
    worn(c, r, 512, 512, 1.4)
  }),
}
export type Dye = keyof typeof dyes

// A grid of points swept by at(u, v), v running from the top of the piece downwards.
function piece(g: T.Group, dye: Dye, cols: number, rows: number, w: number, h: number, at: (u: number, v: number) => XYZ) {
  const position: number[] = [], uv: number[] = [], index: number[] = []
  for (let j = 0; j <= rows; j++) {
    for (let i = 0; i <= cols; i++) {
      position.push(...at(i / cols, j / rows))
      uv.push(i / cols * w / .6, 1 - j / rows * h / .6)
      if (i && j) {
        const a = j * (cols + 1) + i
        index.push(a - cols - 2, a - 1, a, a - cols - 2, a, a - cols - 1)
      }
    }
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geometry.setIndex(index)
  geometry.computeVertexNormals()
  const mesh = new T.Mesh(geometry, dyes[dye]())
  g.add(mesh)
  return mesh
}

// Vertical folds that deepen towards the hem.
const fold = (u: number, v: number, seed: number, deep: number) =>
  deep * Math.min(1, v * 1.6) * (Math.sin(u * 14 + seed) * .7 + Math.sin(u * 31 - seed * 2 + v * 3) * .3)

// Folded over one or two poles. path lists [y, z] from the front hem over the top to the back hem.
export function draped(g: T.Group, dye: Dye, x: number, wide: number, path: [number, number][], seed: number, deep = .018) {
  const points = path.map(([y, z]) => new T.Vector2(z, y))
  const length = points.reduce((sum, p, i) => i ? sum + p.distanceTo(points[i - 1]) : 0, 0)
  const high = Math.max(...path.map(p => p[0]))
  const mesh = piece(g, dye, Math.ceil(wide * 40), Math.ceil(length * 34), wide, length, (u, v) => {
    let far = v * length, i = 1
    while (i < points.length - 1 && far > points[i].distanceTo(points[i - 1])) far -= points[i].distanceTo(points[i++ - 1])
    const p = points[i - 1].clone().lerp(points[i], Math.min(1, far / points[i].distanceTo(points[i - 1])))
    const drop = high - p.y
    return [x + (u - .5) * wide * (1 - .05 * Math.sin(Math.min(1, drop * 1.6) * Math.PI)) + Math.sin(drop * 9 + seed) * .006,
      p.y - Math.sin(u * 7 + seed) * .012 * drop - (u - .5) * .025 * drop,
      p.x + fold(u, drop * 2, seed + (v > .5 ? 2 : 0), deep)]
  })
  suspend(mesh, wide, length, .07, .014)
}

// A short-sleeved shirt with the pole run in at one cuff and out at the other. y and z are the pole's.
export function threadedShirt(g: T.Group, dye: Dye, x: number, y: number, z: number, wide: number, long: number, seed: number) {
  const shirt = new T.Group()
  for (const side of [1, -1]) {
    piece(shirt, dye, 18, 20, wide, long, (u, v) => {
      const across = u - .5, neck = Math.max(0, 1 - Math.abs(across) / .17)
      const flare = 1 - .1 * Math.sin(v * Math.PI) + .04 * v
      return [x + across * wide * flare,
        y + .024 - Math.abs(across) * .06 - neck * side * .016 - v * long + Math.sin(u * 9 + seed) * .012 * v,
        z + side * (.024 + .012 * Math.sin(v * Math.PI) * Math.sin(u * Math.PI)) + fold(u, v, seed + side, .016)]
    })
  }
  // Sleeves: tubes about the pole that sag under it towards the cuff.
  for (const s of [-1, 1]) {
    piece(shirt, dye, 14, 6, .2, .16, (u, v) => {
      const a = u * Math.PI * 2, round = .05 - .016 * v
      return [x + s * (wide * .42 + v * .15), y + .024 - round * .9 - v * .012 + Math.cos(a) * round,
        z + Math.sin(a) * round * .66]
    })
  }
  // Collar points and the buttoned placket.
  for (const s of [-1, 1]) piece(shirt, dye, 2, 2, .06, .05, (u, v) =>
    [x + s * (.012 + u * .045 + v * .016), y + .018 - v * .05 - u * .006, z + .042 + v * .002])
  piece(shirt, dye, 1, 12, .03, long * .9, (u, v) => [x - .014 + u * .028, y - .002 - v * (long - .035), z + .042 + fold(.5, v, seed + 1, .016)])
  for (let i = 0; i < 4; i++) {
    const v = (.04 + i * (long - .12) / 3) / (long - .035)
    const button = new T.Mesh(new T.SphereGeometry(.0065, 8, 5), plain('#e8e2d0'))
    button.position.set(x, y - .002 - v * (long - .035), z + .046 + fold(.5, v, seed + 1, .016))
    shirt.add(button)
  }
  g.add(shirt)
  suspend(shirt, wide, long, .075, .014)
}

// Trousers hung over the pole by the waist, both legs falling in front with the seat behind.
export function hungTrousers(g: T.Group, dye: Dye, x: number, y: number, z: number, seed: number) {
  for (const s of [-1, 1]) draped(g, dye, x + s * .057, .1 + (s > 0 ? .004 : 0),
    [[y - .5 - (s > 0 ? .015 : 0), z + .046], [y - .03, z + .025], [y + .025, z], [y - .03, z - .025], [y - .15, z - .032]], seed + s, .009)
}
