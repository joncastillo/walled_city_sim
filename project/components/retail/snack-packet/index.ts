import * as T from 'three'
import { random } from '../../../../engine/objects'
import { lightGraphics } from '../../../../engine/quality'
import { backSheet, frontSheet, reliefSheet, SEAL, SNACKS } from './print'

export { SNACKS }

// A sealed foil snack packet hung from its top seal: a pillow of air over the lumps of what is inside, side folds
// drawn in, flat crimped seals with pinked ends and creases gathering into them. The printing is in print.ts.
// .085 by .17. The origin is at the middle of the top edge; the front faces +Z.

const WIDE = .085, HIGH = .17
// Two columns to each tooth of the pinking.
const COLUMNS = 36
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
    return new T.MeshPhongMaterial({ map, bumpMap: relief, bumpScale: 1.4, shininess, specular })
  }
  return materials = { front: foil(frontSheet(), 48, '#6c675c'), back: foil(backSheet(), 70, '#8a857a') }
}

// One face of the pouch. The same seed gives both faces the same creases and lumps, so they meet at the sides.
function skin(kind: number, side: 1 | -1, seed: number) {
  const r = random(seed * 977 + 3), phase = r() * 6.3, depth = .013 + r() * .003
  // Pieces pressing through the film, most of them settled low.
  const lumps = Array.from({ length: 7 }, () => ({ u: (r() - .5) * 1.3, v: .16 + r() * r() * .6, h: .0012 + r() * .0022 }))
  const sheet = new T.PlaneGeometry(WIDE, HIGH, COLUMNS, ROWS.length - 1), at = sheet.attributes.position, uv = sheet.attributes.uv
  for (let i = 0; i < at.count; i++) {
    const column = i % (COLUMNS + 1), row = ROWS.length - 1 - Math.floor(i / (COLUMNS + 1))
    const v = ROWS[row], u = column / COLUMNS * 2 - 1
    // 0 on the seals, 1 where the air is.
    const along = Math.min(1, Math.max(0, (v - SEAL) / (1 - 2 * SEAL)))
    const body = Math.sin(along * Math.PI) ** .5
    // u is mirrored on the back, so what lies at one place on the packet is read by that place.
    const across = u * side
    const round = Math.max(0, 1 - Math.abs(across) ** 2.4) ** .8
    let thick = body * round * depth * (1.12 - .24 * along)
    for (const l of lumps) thick += l.h * body * round * Math.exp(-(((across - l.u) / .24) ** 2 + ((v - l.v) / .055) ** 2))
    // Gathers where the pillow is pinched into each seal.
    const near = Math.min(Math.abs(v - SEAL - .045), Math.abs(v - 1 + SEAL + .045))
    const gather = body ? Math.sin(across * 17 + phase) * .0017 * Math.exp(-((near / .05) ** 2)) * round : 0
    const crinkle = Math.sin(across * 8 + v * 19 + phase) * Math.sin(v * 33 - across * 5 + phase) * .0009 * body * round
    // The two films never cross: at the sides and on the seals they stay a hair apart.
    const z = Math.max(0, thick + side * (gather + crinkle)) + .0003
    const pinked = column % 2 && (row === 0 || row === ROWS.length - 1) ? (row ? -.0026 : .0026) : 0
    at.setXYZ(i, side * u * WIDE / 2 * (1 - .085 * body), (v - 1) * HIGH + pinked, side * z)
    uv.setXY(i, (kind + column / COLUMNS) / SNACKS, v + pinked / HIGH)
  }
  sheet.computeVertexNormals()
  return sheet
}

export function snackPacket(kind: number, seed = 1) {
  const g = new T.Group(), k = kind % SNACKS, { front, back } = finishes()
  g.add(new T.Mesh(skin(k, 1, seed), front), new T.Mesh(skin(k, -1, seed), back))
  return g
}
