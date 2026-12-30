import * as T from 'three'
import { painted } from '../../../materials/painted'

const finishes = new Map<string, T.Material>()

// A used corrugated iron sheet, ridges along Z, centered on the origin. Metres.
export function roofSheet(width: number, length: number, color: string, random: () => number) {
  if (!finishes.has(color)) {
    const metal = painted('roof', color).clone()
    metal.side = T.DoubleSide
    finishes.set(color, metal)
  }
  return new T.Mesh(roofSheetGeometry(width, length, random), finishes.get(color)!)
}

export function roofSheetGeometry(width: number, length: number, random: () => number) {
  const across = Math.round(width / .076) * 6, along = 14
  const geometry = new T.PlaneGeometry(width, length, across, along).rotateX(-Math.PI / 2)
  const { position, uv } = geometry.attributes
  const bend = .02 + random() * .05, twist = (random() - .5) * .07, corner = random() < .5 ? -1 : 1
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i), z = position.getZ(i)
    const u = x / width * 2, v = z / length * 2
    const fold = Math.max(0, u * corner + v - 1.35)
    const ragged = Math.abs(v) > .99 ? .03 * Math.sin(x * 41 + length * 9) : 0
    position.setXYZ(i, x, .011 * Math.sin(x / .076 * Math.PI * 2) - bend * (1 - v * v) + twist * u * v - fold * .12, z + ragged)
    uv.setXY(i, x / .9, z / .9)
  }
  geometry.computeVertexNormals()
  return geometry
}
