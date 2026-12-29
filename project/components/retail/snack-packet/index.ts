import * as T from 'three'
import { random } from '../../../../engine/objects'
import { lightGraphics } from '../../../../engine/quality'
import { backSheet, frontSheet, reliefSheet, SEAL, SNACKS, TEETH } from './print'

export { SNACKS }

// A sealed foil snack packet hung from its top seal: a pillow of air over the lumps of what is inside, side folds
// drawn in, flat crimped seals with pinked ends and creases gathering into them. The printing is in print.ts.
// .085 by .17. The origin is at the middle of the top edge; the front faces +Z.

const WIDE = .085, HIGH = .17
// Two columns to each tooth of the pinking.
const COLUMNS = 2 * TEETH
// Rows, closest where the seals turn into the pillow.
const ROWS = [0, .015, .045, .075, SEAL, .102, .118, .14, .17,
  ...Array.from({ length: 21 }, (_, i) => .2 + i * .03),
  .83, .86, .882, .898, 1 - SEAL, .925, .955, .985, 1]

let materials: { front: T.Material, back: T.Material } | undefined
function finishes() {
  if (materials) return materials
  // Phones go without the relief.
  const bump = lightGraphics ? null : reliefSheet()
  const foil = (map: T.Texture, shininess: number, specular: string) => {
    // The relief is one packet, the printed sheets six side by side.
    const relief = bump && bump.clone()
    if (relief) relief.repeat.x = SNACKS
    return new T.MeshPhongMaterial({ map, bumpMap: relief, bumpScale: .38, shininess, specular })
  }
  return materials = { front: foil(frontSheet(), 48, '#6c675c'), back: foil(backSheet(), 70, '#8a857a') }
}

// Use the same diagonals on both films. At each corner cut from the tip to the
// inside so that no triangle lies entirely on the shared perimeter.
function film(side: number) {
  const sheet = new T.PlaneGeometry(WIDE, HIGH, COLUMNS, ROWS.length - 1)
  const indices = sheet.index!.array
  const stride = COLUMNS + 1
  for (const cell of [0, COLUMNS * (ROWS.length - 1) - 1]) {
    const a = cell + Math.floor(cell / COLUMNS), b = a + stride
    indices.set([a, b, b + 1, a, b + 1, a + 1], cell * 6)
  }
  if (side < 0) {
    for (let i = 0; i < indices.length; i += 3) {
      const first = indices[i]
      indices[i] = indices[i + 1]
      indices[i + 1] = first
    }
  }
  return sheet
}

function skin(kind: number, side: 1 | -1, seed: number) {
  const r = random(seed * 977 + 3), phase = r() * 6.3, depth = .013 + r() * .003
  // Different pieces bear on each face, mostly in the lower half.
  const piece = random(seed * 731 + side * 173)
  const lumps = Array.from({ length: 7 }, () => ({
    u: (piece() - .5) * 1.3, v: .19 + piece() * piece() * .57, h: .0014 + piece() * .0024,
  }))
  const sheet = film(side), at = sheet.attributes.position, uv = sheet.attributes.uv
  for (let i = 0; i < at.count; i++) {
    const column = i % (COLUMNS + 1), row = ROWS.length - 1 - Math.floor(i / (COLUMNS + 1))
    const v = ROWS[row], u = column / COLUMNS * 2 - 1
    const end = Math.min(v, 1 - v), edge = Math.abs(u)
    const along = T.MathUtils.clamp((v - SEAL) / (1 - 2 * SEAL), 0, 1)
    const body = end <= SEAL ? 0 : Math.sqrt(Math.sin(along * Math.PI))
    const round = Math.sqrt(1 - u * u)
    // The side folds pull in unevenly and turn towards opposite faces.
    const tuck = Math.sin(phase + v * 22 + u * 3)
    const x = u * WIDE / 2 * (1 - body * (.09 + .032 * edge ** 3 * tuck))
    const bend = body * (.0024 * u * Math.sin(phase + v * 6) + .0015 * edge ** 4 * tuck)
    let depthHere = depth * (1.12 - .24 * along)
    for (const l of lumps) {
      depthHere += l.h * Math.exp(-(((u - l.u) / .21) ** 2 + ((v - l.v) / .048) ** 2))
    }
    // Narrow valleys fan in from the shoulders. Leave the centre of the print taut.
    const shoulder = Math.max(0, 1 - Math.abs(end - .18) / .15)
    const fold = Math.sin(u * (13 + end * 18) + phase + side * 2 + v * 4)
    depthHere -= .0048 * shoulder * (.32 + edge) * Math.max(0, fold) ** 3
    depthHere -= .003 * edge ** 3 * Math.max(0, tuck)
    // Pressed ribs fade into a flat grip under the clip. Both skins close at the cut.
    const grip = T.MathUtils.smoothstep(edge, .28, .46)
    const rib = end <= SEAL && column % 2 ? .00013 * grip : 0
    const half = !end || edge === 1 ? 0 : .00024 + rib + body * round * depthHere
    const pinked = column % 2 && !end ? (row ? -.0017 : .0017) : 0
    at.setXYZ(i, x, (v - 1) * HIGH + pinked, bend + side * half)
    // Inset the atlas by a few texels to keep adjacent inks off the folded edge.
    uv.setXY(i, (kind + .5 + side * u * .49) / SNACKS, v + pinked / HIGH)
  }
  sheet.computeVertexNormals()
  return sheet
}

export function snackPacket(kind: number, seed = 1) {
  const g = new T.Group(), k = kind % SNACKS, { front, back } = finishes()
  g.add(new T.Mesh(skin(k, 1, seed), front), new T.Mesh(skin(k, -1, seed), back))
  return g
}
