import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { canvasMap } from '../../../materials/canvas-map'
import { random } from '../../../../engine/objects'

// Mahjong tiles: an ivory body with a green back, and an engraved face painted from one shared sheet. Metres.
export const tileSize = { wide: .026, long: .035, thick: .019 }
const { wide, long, thick } = tileSize

// Eight faces across and three down: circles, bamboos, characters, winds and dragons.
const faces = [
  'o1', 'o3', 'o5', 'o8', 'b2', 'b3', 'b6', 'b9',
  '\u4E00', '\u4E94', '\u516B', '\u6771', '\u897F', '\u4E2D', '\u767C', ' ',
  '\u5357', '\u5317', '\u4E8C', '\u4E09', '\u56DB', '\u516D', '\u4E03', '\u4E5D',
]
let sheet: T.MeshStandardMaterial | undefined
function faceSheet() {
  if (sheet) return sheet
  const map = canvasMap(1024, 704, c => {
    // The last row wraps the sides and backs. The dark hairline is the bond between layers.
    c.fillStyle = '#e4ddc4'
    c.fillRect(0, 528, 1024, 176)
    c.fillStyle = '#215f48'
    c.fillRect(0, 636, 1024, 68)
    c.fillStyle = '#163e31'
    c.fillRect(0, 635, 1024, 2)
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    for (const [i, face] of faces.entries()) {
      const x = (i % 8) * 128, y = Math.floor(i / 8) * 176
      c.fillStyle = '#e4ddc4'
      c.fillRect(x, y, 128, 176)
      const spots = (n: number) => Array.from({ length: n }, (_, k) => n === 1 ? [64, 88] : n === 2 ? [64, 50 + k * 76]
        : n === 9 ? [30 + k % 3 * 34, 40 + Math.floor(k / 3) * 48]
        : n === 6 ? [36 + k % 2 * 56, 36 + Math.floor(k / 2) * 52]
        : n === 3 ? [28 + k * 36, 36 + k * 52] : n === 5 ? [[32, 40], [96, 40], [64, 88], [32, 136], [96, 136]][k]
        : [36 + (k % 2) * 56, 31 + Math.floor(k / 2) * 38])
      const inks = ['#1f4f8a', '#1f6b42', '#a02c22']
      if (face[0] === 'o') for (const [k, [px, py]] of spots(+face[1]).entries()) {
        const r = face === 'o1' ? 46 : +face[1] > 6 ? 17 : 21
        for (const [size, ink] of [[1, inks[k % 3]], [.64, '#e4ddc4'], [.36, inks[(k + 2) % 3]]] as const) {
          c.fillStyle = ink
          c.beginPath()
          c.arc(x + px, y + py, r * size, 0, 7)
          c.fill()
        }
      } else if (face[0] === 'b') for (const [k, [px, py]] of spots(+face[1]).entries()) {
        const h = +face[1] > 6 ? 30 : 46
        c.fillStyle = k % 4 === 0 ? inks[2] : inks[1]
        c.fillRect(x + px - 7, y + py - h / 2, 14, h)
        c.fillStyle = '#e4ddc4'
        for (const at of [-h / 4, h / 4]) c.fillRect(x + px - 7, y + py + at, 14, 3)
      } else if ((i >= 8 && i < 11) || i >= 18) {
        c.font = 'bold 74px "Microsoft JhengHei", "Noto Serif CJK TC", serif'
        c.fillStyle = '#1d2430'
        c.fillText(face, x + 64, y + 48)
        c.fillStyle = inks[2]
        c.fillText('\u842C', x + 64, y + 128)
      } else {
        c.font = 'bold 106px "Microsoft JhengHei", "Noto Serif CJK TC", serif'
        c.fillStyle = face === '\u4E2D' ? inks[2] : face === '\u767C' ? inks[1] : '#1d2430'
        c.fillText(face, x + 64, y + 92)
      }
    }
    const wear = random(126)
    for (let i = 0; i < 7600; i++) {
      c.fillStyle = i % 3 ? '#50361d15' : '#fff8d929'
      c.fillRect(wear() * 1024, wear() * 704, 1 + 9 * wear() ** 6, 1)
    }
  }, false, 512)
  return sheet = new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: .00014, roughness: .32 })
}

// Where a tile goes: its middle on the table, its turn, and how it rests.
export type Laid = { x: number, z: number, y: number, yaw: number, pose: 'down' | 'up' | 'standing', face?: number }

// One continuous shell. Project the print onto the actual front, including its rolled edge.
// The local +Z edge is uppermost when a tile stands facing the player.
function tileShell() {
  const shell = new RoundedBoxGeometry(wide, thick, long, 1, .0024)
  const { position, uv } = shell.attributes
  for (const group of shell.groups) {
    for (let i = group.start; i < group.start + group.count; i++) {
      const x = position.getX(i) / wide, z = position.getZ(i) / long
      if (group.materialIndex === 3) uv.setXY(i, (64 + x * 120) / 1024, 1 - (88 - z * 166) / 704)
      else if (group.materialIndex === 2) uv.setXY(i, .5 + x * .9, (34 + z * 48) / 704)
      else {
        const along = (group.materialIndex ?? 0) < 2 ? z : x
        uv.setXY(i, .5 + along * .9, (88 - position.getY(i) / thick * 144) / 704)
      }
    }
  }
  return shell
}

export function tiles(list: Laid[]) {
  const shell = tileShell(), front = shell.groups[3], r = random(88)
  const pieces: T.BufferGeometry[] = []
  // Reserve the exposed red dragons before dealing the remaining visible faces.
  const pool = faces.flatMap((_, n) => Array<number>(4 - list.filter(t => t.face === n).length).fill(n))
  for (const tile of list) {
    const piece = shell.clone(), uv = piece.attributes.uv
    const n = tile.face ?? (tile.pose === 'down' ? 15 : pool.splice(Math.floor(r() * pool.length), 1)[0])
    for (let i = front.start; i < front.start + front.count; i++) {
      uv.setXY(i, uv.getX(i) + (n % 8) / 8, uv.getY(i) - Math.floor(n / 8) / 4)
    }
    const tip = tile.pose === 'down' ? 0 : tile.pose === 'up' ? Math.PI : -Math.PI / 2
    const height = tile.pose === 'standing' ? long : thick
    pieces.push(piece.rotateX(tip).rotateY(tile.yaw).translate(tile.x, tile.y + height / 2, tile.z))
  }
  const g = new T.Group()
  g.add(new T.Mesh(mergeGeometries(pieces), faceSheet()))
  return g
}
