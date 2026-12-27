import * as T from 'three'
import { box, random, rod } from '../../../../../engine/objects'
import { aged } from '../../../../materials/oxidation'
import { reclaimed } from '../../../../materials/reclaimed'

// Green corrugated sheet on a timber and angle-iron frame, falling towards the street (-Z) to shed rain.
export function awning(g: T.Group, x: number, face: number, width = 2.28) {
  const reach = .7, high = 2.47, low = 2.33, r = random(48)
  const green = ['#557260', '#4a6655', '#627a62'].map(c => {
    const m = aged(c).clone() as T.MeshStandardMaterial
    m.side = T.DoubleSide
    return m
  })
  const iron = aged('#3d3f38'), timber = reclaimed(2)
  const sheets = 3, wide = width / sheets
  for (let s = 0; s < sheets; s++) {
    // Each sheet laps the next and sags a little differently.
    const geometry = new T.PlaneGeometry(wide + .03, reach, 64, 6).rotateX(-Math.PI / 2)
    const at = geometry.attributes.position, uv = geometry.attributes.uv, sag = .006 + r() * .012, ragged = r() * 6
    for (let i = 0; i < at.count; i++) {
      const px = at.getX(i), pz = at.getZ(i), t = pz / reach + .5
      const lip = t < .01 ? .008 * Math.sin(px * 23 + ragged) : 0
      at.setXYZ(i, px, low + (high - low) * t + .013 * Math.sin((px + s * wide) * Math.PI * 2 / .076) - sag * Math.sin(t * Math.PI) + lip + s * .004, pz)
      uv.setXY(i, (px + s * wide) / .9, pz / .9)
    }
    geometry.computeVertexNormals()
    const sheet = new T.Mesh(geometry, green[s])
    sheet.position.set(x - width / 2 + wide * (s + .5), 0, face - reach / 2 - .01)
    g.add(sheet)
    // Roofing nails along the front purlin.
    for (let i = 0; i < 6; i++) {
      const nx = x - width / 2 + wide * s + .05 + i * .14
      rod(g, [nx, low + .045, face - reach + .06], [nx, low + .062, face - reach + .06], .009, iron, 8)
    }
  }
  const half = width / 2 - .03
  rod(g, [x - half - .03, low - .012, face - reach + .045], [x + half + .03, low - .012, face - reach + .045], .018, iron, 10)
  box(g, [x, high - .045, face - .035], [width - .02, .05, .05], timber)
  for (const dx of [-half, 0, half]) {
    rod(g, [x + dx, high - .04, face - .04], [x + dx, low - .02, face - reach + .045], .012, iron, 8)
  }
  // Knee braces stay at the ends, clear of the doorway and the sign.
  for (const dx of [-half, half]) {
    rod(g, [x + dx, 2.02, face - .012], [x + dx, low + .005, face - reach * .62], .011, iron, 8)
    box(g, [x + dx, 2.02, face - .008], [.05, .1, .014], iron)
  }
}
