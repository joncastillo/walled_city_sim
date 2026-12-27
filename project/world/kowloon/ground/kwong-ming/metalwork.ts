import { doorFurniture } from './door-furniture'
import { shutterPaper } from './shutter-paper'
import * as T from 'three'
import { wallFinish } from '../../../../materials/wall-finish'
import { box, rod } from '../../../../../engine/objects'
import { gatePaint, tealPaint } from '../../../../materials/shop-metal'
import { aged } from '../../../../materials/oxidation'

const fold = [[0, 0.001], [0.13, 0.006], [0.26, 0.017], [0.43, 0.022],
  [0.65, 0.021], [0.84, 0.015], [0.94, 0.007], [1, 0.001]]

export function rollerShutter(g: T.Group, side: number, z: number, height: number, width: number,
  backing: T.Material) {
  const clean = side === 1
  const count = Math.round(height / (clean ? .058 : .076))
  const slatPitch = height / count
  const steel = aged(clean ? '#64766c' : '#505e58')
  const track = aged(clean ? '#5d6559' : '#6f6050')
  const edge = width / 2 - 0.038
  const geometry = new T.BufferGeometry()
  const positions: number[] = []
  const uv: number[] = []
  const indices: number[] = []
  for (let i=0; i<count; i++) {
    const base = i*slatPitch
    const start = positions.length / 3
    for (const [row, inset] of fold) {
      const y = Math.min(height, base + row * slatPitch)
      for (let j=0; j<=8; j++) {
        const end = j/4-1
        const dent = Math.exp(-32*((end+.25)**2 + (y-.42)**2))
        const depth = clean ? inset*.82 : inset*(1-.83*dent)
        positions.push(side * (1.47 - depth), y, z + end * edge)
        uv.push((end + 1) / 2, y / height)
      }
    }
    for (let row = 0; row < fold.length - 1 && base + fold[row][0] * slatPitch < height; row++) {
      for(let j=0;j<8;j++){
        const a = start + row*9 + j, b = a+9
        if (side > 0) indices.push(a,a+1,b,a+1,b+1,b)
        else indices.push(a,b,a+1,a+1,b,b+1)
      }
    }
  }
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  const paint = wallFinish('folded', clean ? 7 : 29, clean ? '#96a59e' : '#78857d', clean ? .43 : 1.1)
  shutterPaper(paint,side)
  paint.roughness = clean ? .57 : .84
  paint.normalScale.setScalar(.32)
  g.add(new T.Mesh(geometry, paint))
  box(g, [side * 1.483, height / 2, z], [0.018, height - 0.008, width - 0.052], backing)
  for (const end of [-1, 1]) {
    const jamb = z + end * (width / 2 - 0.032)
    box(g, [side * 1.454, height / 2, jamb], [0.085, height, 0.062], track)
    box(g, [side * 1.407, height / 2, jamb + end * 0.012], [0.012, height - 0.016, 0.017], steel)
    for (const y of [0.19, 0.66, 1.18, 1.73]) {
      rod(g, [side * 1.411, y, jamb], [side * 1.402, y, jamb], 0.009, steel, 8)
    }
  }
  box(g, [side * 1.443, height - 0.063, z], [0.079, 0.106, width - 0.15], track)
  box(g, [side * 1.439, 0.034, z], [0.053, 0.068, width - 0.104], track)
  if (!clean) {
    box(g,[side*1.444,.42,z-edge*.25],[.009,.174,.384],track)
    for(const dz of [-.17,.17]) for(const y of [.353,.487]){
      const at = z-edge*.25+dz
      rod(g,[side*1.44,y,at],[side*1.434,y,at],.008,steel,8)
    }
  }
  const lock = z + (clean ? 0.36 : -0.26)
  box(g, [side * 1.411, 0.145, lock], [0.025, 0.105, 0.147], track)
  for (const offset of [-0.047, 0.047])
    rod(g, [side * 1.406, 0.15, lock + offset], [side * 1.38, 0.15, lock + offset], 0.009, steel)
  rod(g, [side * 1.38, 0.15, lock - 0.047], [side * 1.38, 0.15, lock + 0.047], 0.009, steel)
}

export function barredDoor(g: T.Group, side: number, z: number, width: number, index: number) {
  const enamel = index === 0 || index === 2
  const frame = index % 3 === 0 ? tealPaint() : gatePaint(index % 3 === 1 ? '#d8cabd' : '#ffffff')
  // Plain sheet welded behind the lower bars.
  box(g, [side * 1.393, .56, z], [.008, .95, width - .1], frame)
  const trim = aged(index % 2 ? '#8c7558' : '#52625a')
  box(g, [side * 1.467, 1.1, z], [0.082, 2.2, width - 0.056], '#292520')
  const end = width / 2 - 0.028
  for (const dz of [-end, end]) {
    box(g, [side * 1.407, 1.094, z + dz], [0.124, 2.188, 0.047], frame)
    for (const y of [0.31, 1.89]) {
      const hinge = z + dz - Math.sign(dz) * 0.028
      rod(g, [side * 1.341, y - 0.055, hinge], [side * 1.341, y + 0.055, hinge], 0.017, trim)
    }
  }
  const bars = Math.floor(width / 0.11)
  for (let i = 1; i <= bars; i++) {
    const zz = z - end + 2 * end * i / (bars + 1)
    box(g, [side * 1.378, 1.097, zz], [0.032, 2.12, 0.021], frame)
  }
  for (const [y, height] of [[0.063, 0.053], [1.06, 0.071], [2.122, 0.045]])
    box(g, [side * 1.359, y, z], [0.041, height, width - 0.092], frame)
  const lock = z + (index % 2 ? -1 : 1) * end * 0.76
  box(g, [side * 1.333, 1.055, lock], [0.027, 0.108, 0.096], trim)
  if (enamel) {
    for (const dz of [-.033, .031]) {
      rod(g, [side * 1.319, 1.091, lock + dz], [side * 1.315, 1.091, lock + dz], .005, '#b0a181', 8)
    }
  }
  rod(g, [side * 1.311, 1.055, lock], [side * 1.282, 1.055, lock], 0.018, frame, 12)
  doorFurniture(g, side, z, width, lock, index)
}
