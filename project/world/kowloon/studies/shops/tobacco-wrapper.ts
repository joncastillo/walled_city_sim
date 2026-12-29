// One continuous skin for the cabinet packs. Dimensions in metres, with +z facing the glass.
import * as T from 'three'
import { canvasMap } from '../../../../materials/canvas-map'
import { random } from '../../../../../engine/objects'

export const packHeight = .082
const halfWidth = .0225, halfDepth = .011

// The two ends of the cut on the narrow panel, measured down from the lid.
export const lidCut = { back: 40, front: 62, panel: 236 }

export function wrappedPack() {
  // Keep box material order. Move the horizontal rings to the folds, then project
  // the print back onto the finished surface so it stays straight across the cut.
  const shape = new T.BoxGeometry(2, 2, 2, 3, 9, 3)
  const { position, normal, uv } = shape.attributes
  const edge = (v: number, half: number) => Math.sign(v) * (half - (Math.abs(v) < .9 ? .0011 : 0))
  for (let i = 0; i < position.count; i++) {
    const sx = position.getX(i), sz = position.getZ(i)
    const row = Math.round((1 - position.getY(i)) * 4.5)
    const z = edge(sz, halfDepth)
    const t = (z / halfDepth + 1) / 2
    const cut = packHeight * T.MathUtils.lerp(lidCut.back, lidCut.front, t) / lidCut.panel
    // Soft shoulders, a raised tear strip and a recessed edge under the lid.
    const down = [0, .00065, .0069, .0072, .0079, cut - .00045, cut, cut + .00045, packHeight - .0007, packHeight][row]
    const inset = [.00055, 0, 0, -.00009, 0, 0, .00032, 0, 0, .00055][row]
    const corner = Math.abs(sx * sz) > .9 ? .00033 : 0
    const x = edge(sx, halfWidth) - Math.sign(sx) * (corner + inset * Math.abs(sx))
    const depth = z - Math.sign(sz) * (corner + inset * Math.abs(sz))
    position.setXYZ(i, x, packHeight / 2 - down, depth)
    const nx = normal.getX(i), ny = normal.getY(i), nz = normal.getZ(i)
    const u = nx ? -nx * depth / halfDepth : (nz || 1) * x / halfWidth
    const v = ny ? -ny * depth / halfDepth : 1 - 2 * down / packHeight
    uv.setXY(i, .5 + u / 2, .5 + v / 2)
  }
  // Keep the narrow folds from smoothing the normals across the printed panels.
  const folded = shape.toNonIndexed()
  folded.computeVertexNormals()
  return folded
}

// A shared linear map for the tucked ends. The smooth doubled film catches a
// narrower reflection than the scuffed flat area. No extra transparent shell.
let foldMap: T.Texture | undefined
export function endFolds() {
  if (foldMap) return foldMap
  foldMap = canvasMap(128, 64, c => {
    const r = random(831)
    c.fillStyle = '#999999'
    c.fillRect(0, 0, 128, 64)
    for (let i = 0; i < 110; i++) {
      c.fillStyle = '#ffffff26'
      c.fillRect(r() * 128, r() * 64, 1 + 6 * r(), .7)
    }
    for (const x of [0, 128]) {
      const tip = x ? 108 : 20
      c.beginPath()
      c.moveTo(x, 0)
      c.lineTo(tip, 24)
      c.lineTo(tip, 40)
      c.lineTo(x, 64)
      c.fillStyle = '#747474'
      c.fill()
      c.strokeStyle = '#383838'
      c.lineWidth = 2
      c.stroke()
    }
    c.fillStyle = '#bcbcbc'
    c.fillRect(20, 31, 88, 1.5)
  })
  foldMap.colorSpace = T.NoColorSpace
  return foldMap
}
