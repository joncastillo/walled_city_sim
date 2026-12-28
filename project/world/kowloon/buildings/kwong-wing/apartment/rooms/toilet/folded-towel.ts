import * as T from 'three'
import { random } from '../../../../../../../../engine/objects'
import { lightGraphics } from '../../../../../../../../engine/quality'
import { canvasMap } from '../../../../../../../materials/canvas-map'

// Follow both faces from the short tail, over the 12 mm rail, to the long tail.
// Extra samples turn the cloth under at the binding without separate piping.
export function foldedTowel(map: T.Texture, width: number, drop: number, phase: number, slope: number) {
  const radius = .0137
  const arc = Math.PI * radius
  const back = .78 * drop
  const length = back + arc + drop
  const columns = [0, .0008, .003, .006]
  for (let i = 1; i < 40; i++) columns.push(.006 + (width - .012) * i / 40)
  columns.push(width - .006, width - .003, width - .0008, width)

  // Distance along the cloth also sets the texture scale across the bend.
  const rows = [0, .001, .004, .007, .009]
  for (let i = 1; i < 16; i++) rows.push(.009 + (back - .009) * i / 16)
  for (let i = 0; i <= 12; i++) rows.push(back + arc * i / 12)
  for (let i = 1; i < 20; i++) rows.push(back + arc + (drop - .009) * i / 20)
  rows.push(length - .009, length - .007, length - .004, length - .001, length)

  const positions: number[] = [], colors: number[] = [], uv: number[] = [], indices: number[] = []
  const stride = columns.length, layer = stride * rows.length
  function quad(a: number, b: number, c: number, d: number) {
    indices.push(a, b, c, a, c, d)
  }
  for (const face of [1, -1]) {
    for (const s of rows) {
      const angle = Math.PI * T.MathUtils.clamp((s - back) / arc, 0, 1)
      const rear = s < back
      const fall = Math.max(0, back - s, s - back - arc)
      const v = fall / (rear ? back : drop)
      const end = Math.min(s, length - s)
      for (const across of columns) {
        const u = across / width - .5
        const edge = Math.min(across, width - across)
        const roll = Math.min(edge / .006, end / .009)
        const binding = roll < 1 ? .0008 * Math.sin(Math.PI * roll) : 0
        const thickness = .00125 + binding - .00065 * Math.max(0, 1 - roll * 7)
        // The rail presses the extra binding outwards at the bend.
        const r = radius + face * thickness + binding * Math.max(0, 1 - fall / .04)
        const wave = 12 * u + phase + .65 * v + .28 * Math.sin(4 * v + 5 * u)
        const fold = Math.sin(wave) + .32 * Math.cos(23 * u - .8 * v + phase)
        const curl = Math.exp(-edge / .014) * v ** 3
        const lift = .004 * fold + .006 * curl + .002 * Math.sin(31 * u + phase)
        const sway = .004 * Math.sin(5 * v + 4 * u + phase) + .006
        const depth = v * (.006 + .013 * fold) + (rear ? -1 : 1) * (.003 * v + .006 * curl)
        positions.push(
          across - width / 2 + v * (sway - .017 * u),
          r * Math.sin(angle) - fall - slope * u * v + lift * v ** 2,
          -r * Math.cos(angle) + depth,
        )
        uv.push(across / width, 1 - s / length)
        const valley = Math.max(0, -fold) * v
        const shade = (face < 0 ? .78 : 1) - .13 * valley - .06 * Math.exp(-end / .018)
        colors.push(shade, shade, shade * (1 - .05 * Math.exp(-end / .025)))
      }
    }
  }

  // Join the four cut edges to the inside using the same vertices.
  for (let j = 0; j < rows.length; j++) {
    for (let i = 0; i < stride; i++) {
      const a = j * stride + i, b = a + stride
      if (i && j) {
        quad(a - stride - 1, a - 1, a, a - stride)
        quad(a - stride - 1 + layer, a - stride + layer, a + layer, a - 1 + layer)
      }
      if (j < rows.length - 1) {
        if (!i) quad(a, a + layer, b + layer, b)
        if (i === stride - 1) quad(a, b, b + layer, a + layer)
      }
      if (i) {
        if (!j) quad(a - 1, a, a + layer, a - 1 + layer)
        if (j === rows.length - 1) quad(a, a - 1, a - 1 + layer, a + layer)
      }
    }
  }
  const cloth = new T.BufferGeometry()
  cloth.setIndex(indices)
  cloth.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  cloth.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  cloth.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  cloth.computeVertexNormals()
  const material = new T.MeshStandardMaterial({
    map, vertexColors: true, roughness: .96, bumpMap: lightGraphics ? null : cottonPile(), bumpScale: .00075,
  })
  return new T.Mesh(cloth, material)
}

// Keep dye out of the height map. The pile wears flatter beside the stitching.
let pile: T.Texture | undefined
function cottonPile() {
  if (pile) return pile
  pile = canvasMap(256, 768, c => {
    const noise = random(183)
    const image = c.createImageData(256, 768)
    for (let y = 0; y < 768; y++) {
      const end = Math.min(y, 767 - y)
      for (let x = 0; x < 256; x++) {
        const bound = end < 9 || x < 6 || x > 249
        const stitch = end === 6 && x % 3 !== 0
        const nap = bound ? 32 : 105 + 28 * Math.sin(x / 9 + Math.cos(y / 13))
        const height = stitch ? 200 : 76 + noise() * nap + 16 * ((x + y) % 2)
        const p = (y * 256 + x) * 4
        image.data[p] = image.data[p + 1] = image.data[p + 2] = height
        image.data[p + 3] = 255
      }
    }
    c.putImageData(image, 0, 0)
  })
  pile.colorSpace = T.NoColorSpace
  return pile
}
