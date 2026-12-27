import * as T from 'three'
import { random } from '../../../engine/objects'
import { shopFinish } from '../../materials/shop-finish'

// One scrap of street litter, lying on the floor. Metres; the pivot is its middle at floor level.
export function scrap(seed: number) {
  const r = random(seed * 977 + 13), kind = seed % 4
  if (kind === 3) {
    // A cigarette end: paper and a tan filter.
    const g = new T.Group(), long = .022 + r() * .025
    for (const [finish, length, x] of [[shopFinish('newsprint', .9, 0, '#f4f0e4'), long, 0],
      [shopFinish('manila', .8, 0, '#e8b070'), .022, (long + .022) / 2]] as const) {
      const end = new T.Mesh(new T.CylinderGeometry(.0042, .0042, length, 8).rotateZ(Math.PI / 2), finish)
      end.position.set(x, .0042, 0)
      g.add(end)
    }
    return g
  }
  const finish = [shopFinish('newsprint', .92, 0, '#d8d2c0', .8), shopFinish('manila', .9, 0, '#c8b090', 1), shopFinish('sweetwrap', .4, .15, '#e87858', 1)][kind]
  finish.side = T.DoubleSide
  const w = .05 + r() * (kind === 2 ? .03 : .11), d = .035 + r() * (kind === 2 ? .02 : .08)
  const sheet = new T.PlaneGeometry(w, d, 6, 5).rotateX(-Math.PI / 2), p = sheet.attributes.position, uv = sheet.attributes.uv
  const phase = r() * 6, u0 = r() * .5, v0 = r() * .5
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), edge = Math.hypot(x / w, z / d)
    // Torn at the rim, creased, one side curled up off the wet ground.
    p.setXYZ(i, x * (1 + .16 * Math.sin(z * 190 + phase)), .002 + Math.abs(Math.sin(x * 75 + phase) * Math.sin(z * 95)) * .009
      + Math.max(0, x / w + .1) * edge * .022, z * (1 + .14 * Math.sin(x * 160 + phase)))
    uv.setXY(i, u0 + uv.getX(i) * w * 2.5, v0 + uv.getY(i) * d * 2.5)
  }
  sheet.computeVertexNormals()
  return new T.Mesh(sheet, finish)
}
