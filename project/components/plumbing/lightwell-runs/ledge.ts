import * as T from 'three'
import { random } from '../../../../engine/objects'

// Keep the bearing surface level for the litter. Break away the lower arris
// and taper the plaster above the slab back towards the wall. Units in metres.
export function wornLedge(group: T.Group, width: number, back: number, y: number, out: number,
  edge: T.Material, plaster: T.Material, seed: number) {
  const r = random(seed)
  const spans = Math.ceil(width / .033)
  const chips = Array.from({ length: spans + 1 }, () => r() ** 3)
  const lean = .012 + r() * .016
  const phase = r() * 6
  for (const lip of [false, true]) {
    const depth = lip ? .05 : out
    const height = lip ? .248 : .09
    const geometry = new T.BoxGeometry(width - .004, height, depth - .002, spans, 4, 1)
    const { position, uv } = geometry.attributes
    for (let i = 0; i < position.count; i++) {
      const x = position.getX(i)
      const u = x / (width - .004) + .5
      const v = position.getY(i) / height + .5
      const chip = chips[Math.round(u * spans)]
      const wave = Math.sin(phase + 8 * u)
      const front = position.getZ(i) > 0
      let rise = 0, inset = 0
      if (lip) {
        rise = v * (.016 * wave - .009 * chip)
        if (front) inset = v * (lean + .005 * wave) + .004 * chip
      } else if (front) {
        const loss = .006 + .023 * chip + .004 * wave
        inset = Math.max(0, 1 - 4 * v) * loss + .003 * chip * (1 - v)
        rise = Math.max(0, 1 - 2 * v) * loss * .48
      }
      position.setY(i, position.getY(i) + rise)
      position.setZ(i, position.getZ(i) - inset)
      uv.setXY(i, uv.getX(i) + phase, uv.getY(i) + seed * .37)
    }
    geometry.computeVertexNormals()
    const mesh = new T.Mesh(geometry, lip ? plaster : edge)
    mesh.position.set(0, y + (lip ? .047 + height / 2 : 0), back + .001 + depth / 2)
    group.add(mesh)
  }
}
