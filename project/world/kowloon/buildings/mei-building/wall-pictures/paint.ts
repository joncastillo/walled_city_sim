// Paints a wall picture: colour, relief and a normal map from one height field. Arithmetic only, so that a worker
// can run it.
import { clamp, fbm, hash, smooth } from '../../../../../materials/lattice-noise'

// The dado's mosaic, in metres, as in clinic-finish.ts.
const tile = .033

type Texel = { color: number[], height: number, rough: number }
export type Wall = (u: number, v: number) => Texel

// Metres of depth for one unit of the height field: deeper than life, so flake steps and pits read in soft lamplight.
const depth = .02

/** Small round pits where nails, knocks and blown lime have taken the plaster out. */
function pocked(texel: Wall, span: number, tall: number, above: number): Wall {
  return (u, v) => {
    const t = texel(u, v)
    // Below the capping course the wall is tiled: cut each joint deep and wide enough to read across the room.
    if (v * tall < above) {
      const a = u * span / tile % 1, b = v * tall / tile % 1
      const face = smooth(.02, .17, Math.min(a, 1 - a, b, 1 - b))
      const worn = .8 + fbm(u, v, 40, 26, 399, 2) * .2
      return { color: t.color.map(c => c * (.66 + .34 * face) * worn + 8), height: .42 + face * .34 + (t.height - .7) * .5, rough: face > .5 ? t.rough : .9 }
    }
    if (v * tall < above + .02) return t
    const cell = .055, x = u * span / cell, y = v * tall / cell
    const i = Math.floor(x), j = Math.floor(y), worn = fbm(u, v, 7, 5, 401, 3)
    if (hash(i, j, 403) < .93 - (worn - .5) * .5) return t
    const radius = .08 + hash(i, j, 405) ** 2 * .2
    const dx = x - i - .5 - (hash(i, j, 407) - .5) * .4, dy = y - j - .5 - (hash(i, j, 409) - .5) * .4
    const d = Math.hypot(dx, dy) / (radius * (.8 + fbm(u, v, 300, 200, 411, 2) * .4))
    if (d >= 1) return t
    const hole = clamp((1 - d) * 2.5)
    // The floor of a pit is shaded at the top and catches the lamp along the bottom lip.
    const shade = 1 - hole * (.38 + clamp(dy / radius) * .3 - clamp(-dy / radius) * .2)
    return { color: t.color.map((c, k) => (c * (1 - hole * .5) + [128, 114, 94][k] * hole * .5) * shade), height: t.height - hole * .22, rough: .95 }
  }
}

export type Picture = {
  // The surface, the metres it covers along and up, the height of its mosaic, and how many texels wide it is painted.
  texel: Wall, span: number, tall: number, dado: number, width: number,
  // tooth is the strength of the tiling fine grain; its lattice shows where it is strong on a plain wall.
  // marks below 1 leaves out the pockmarks and flattens the lips and steps, for walls that read as shot at.
  tooth: number, marks: number,
}
export type Painted = { width: number, height: number, color: Uint8Array<ArrayBuffer>, shape: Uint8Array<ArrayBuffer>, normals: Uint8Array<ArrayBuffer> }

export function paintWall({ texel, span, tall, dado, width, marks }: Picture): Painted {
  const height = Math.round(width * tall / span), full = marks < 1 ? texel : pocked(texel, span, tall, dado)
  const heights = new Float32Array(width * height)
  // Painted in full, not with paint() of rooms/meis-home/surfaces.ts: that draws a small copy first, which left most heights unset (a grid of
  // dots in the normal map), and repaints later over the lips and shading added below.
  const color = new Uint8Array(width * height * 4), shape = new Uint8Array(width * height * 4)
  for (let j = 0; j < height; j++) for (let i = 0; i < width; i++) {
    const t = full((i + .5) / width, (j + .5) / height), k = j * width + i
    heights[k] = t.height
    color.set([clamp(t.color[0], 0, 255), clamp(t.color[1], 0, 255), clamp(t.color[2], 0, 255), 255], k * 4)
    shape.set([clamp(t.height) * 255, clamp(t.rough) * 255, 0, 255], k * 4)
  }
  const normals = new Uint8Array(width * height * 4)
  const at = (i: number, j: number) => heights[clamp(j, 0, height - 1) * width + clamp(i, 0, width - 1)]
  // Chipped paint stands up in a lip round each chip, pale where it has cracked away from what is under it.
  const bare = heights.slice(), reach = Math.max(2, Math.round(.007 * width / span))
  for (let j = Math.ceil(dado / tall * height) + reach; j < height; j++) for (let i = 0; i < width; i++) {
    const k = j * width + i
    if (bare[k] <= .56) continue
    let near = 0
    for (const [x, y] of [[1, 0], [-1, 0], [0, 1], [0, -1], [.7, .7], [-.7, .7], [.7, -.7], [-.7, -.7]])
      for (let r = 1; r <= reach; r++) {
        const n = clamp(j + Math.round(y * r), 0, height - 1) * width + clamp(i + Math.round(x * r), 0, width - 1)
        if (bare[n] < .46) { near = Math.max(near, 1 - (r - 1) / reach); break }
      }
    if (!near) continue
    heights[k] += near * .2 * marks
    for (let c = 0; c < 3; c++) color[k * 4 + c] = Math.min(255, color[k * 4 + c] * (1 + near * .2 * marks))
  }
  const slope = depth * marks / (2 * span / width)
  for (let j = 0; j < height; j++) for (let i = 0; i < width; i++) {
    // Tile joints are drawn a little deeper than life so that they survive the mipmaps at play distance.
    const relief = (j + .5) / height * tall < dado ? slope * .75 : slope
    const nx = (at(i - 1, j) - at(i + 1, j)) * relief, ny = (at(i, j - 1) - at(i, j + 1)) * relief
    const length = Math.hypot(nx, ny, 1), k = j * width + i
    normals.set([128 + nx / length * 127, 128 + ny / length * 127, 128 + 127 / length, 255], k * 4)
    // A step casts a thin shadow below it: darken where the paint just above stands proud.
    const under = clamp((Math.max(at(i, j + 2), at(i, j + 4)) - at(i, j)) * 2.4 * marks, 0, (j + .5) / height * tall < dado ? .12 : .45)
    for (let c = 0; c < 3; c++) color[k * 4 + c] *= 1 - under
  }
  return { width, height, color, shape, normals }
}
