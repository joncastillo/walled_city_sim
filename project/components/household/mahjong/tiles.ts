import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { canvasMap } from '../../../materials/canvas-map'
import { random } from '../../../../engine/objects'
import { plain } from '../worn-kit'

// Mahjong tiles: an ivory body with a green back, and an engraved face painted from one shared sheet. Metres.
export const tileSize = { wide: .026, long: .035, thick: .019 }
const { wide, long, thick } = tileSize, back = thick * .36

// Eight faces across and two down: circles, bamboos, characters, winds and dragons.
const faces = ['o1', 'o3', 'o5', 'o8', 'b2', 'b3', 'b6', 'b9', '\u4E00', '\u4E94', '\u516B', '\u6771', '\u897F', '\u4E2D', '\u767C', ' ']
let sheet: T.MeshStandardMaterial | undefined
function faceSheet() {
  return sheet ??= new T.MeshStandardMaterial({ roughness: .3, map: canvasMap(1024, 352, c => {
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    for (const [i, face] of faces.entries()) {
      const x = (i % 8) * 128, y = Math.floor(i / 8) * 176
      c.fillStyle = '#e4ddc4'
      c.fillRect(x, y, 128, 176)
      const spots = (n: number) => Array.from({ length: n }, (_, k) => n === 1 ? [64, 88] : n === 2 ? [64, 50 + k * 76]
        : n === 3 ? [28 + k * 36, 36 + k * 52] : n === 5 ? [[32, 40], [96, 40], [64, 88], [32, 136], [96, 136]][k]
        : [36 + (k % 2) * 56, 22 + Math.floor(k / 2) * (132 / (Math.ceil(n / 2) - 1))])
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
      } else if (i >= 8 && i < 11) {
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
  }) })
}

// Where a tile goes: its middle on the table, its turn, and how it rests.
export type Laid = { x: number, z: number, y: number, yaw: number, pose: 'down' | 'up' | 'standing', face?: number }

// All tiles as three meshes, one for each finish.
export function tiles(list: Laid[]) {
  const g = new T.Group(), r = random(88)
  const body = new RoundedBoxGeometry(wide, thick - back, long, 1, .0028).translate(0, -back / 2, 0)
  const cap = new RoundedBoxGeometry(wide, back, long, 1, .0028).translate(0, (thick - back) / 2, 0)
  const bodies: T.BufferGeometry[] = [], caps: T.BufferGeometry[] = [], printed: T.BufferGeometry[] = []
  const matrix = new T.Matrix4(), turn = new T.Quaternion(), at = new T.Vector3(), one = new T.Vector3(1, 1, 1)
  for (const tile of list) {
    // Face down the green cap is on top; face up the ivory is; standing, the face looks along +Z.
    const tip = tile.pose === 'down' ? 0 : tile.pose === 'up' ? Math.PI : -Math.PI / 2
    turn.setFromEuler(new T.Euler(tip, tile.yaw, 0, 'YXZ'))
    at.set(tile.x, tile.y + (tile.pose === 'standing' ? long / 2 : thick / 2), tile.z)
    matrix.compose(at, turn, one)
    bodies.push(body.clone().applyMatrix4(matrix))
    caps.push(cap.clone().applyMatrix4(matrix))
    if (tile.pose === 'down') continue
    // The face lies on the ivory side, which is -Y of the body.
    const face = new T.PlaneGeometry(wide - .004, long - .004).rotateX(Math.PI / 2)
    const n = tile.face ?? Math.floor(r() * (faces.length - 1)), uv = face.attributes.uv
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (n % 8 + uv.getX(i)) / 8, 1 - (Math.floor(n / 8) + 1 - uv.getY(i)) / 2)
    printed.push(face.translate(0, -thick / 2 - .0002, 0).applyMatrix4(matrix))
  }
  g.add(new T.Mesh(mergeGeometries(bodies), plain('#ddd5ba', .28)))
  g.add(new T.Mesh(mergeGeometries(caps), plain('#1f6a48', .24)))
  if (printed.length) g.add(new T.Mesh(mergeGeometries(printed), faceSheet()))
  return g
}
