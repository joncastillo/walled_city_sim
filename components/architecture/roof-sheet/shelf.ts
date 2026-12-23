import * as T from 'three'
import { box, rod, wire, type XYZ } from '../../../engine/objects'
import { aged } from '../../../materials/oxidation'

// What holds a scrap sheet used as a cable shelf: two angle irons under it, fixed through the ridges, and the
// sheet's own long edges hemmed. Parts are children of the sheet, so they sag and tilt with it.
export function carry(sheet: T.Mesh, width: number, length: number) {
  const at = sheet.geometry.attributes.position, uv = sheet.geometry.attributes.uv
  const iron = aged('#6b5b4a'), head = aged('#8d877a')
  for (const end of [-1, 1]) {
    const z = end * length * .34
    let low = 0
    for (let i = 0; i < at.count; i++) if (Math.abs(at.getZ(i) - z) < length / 20 && Math.abs(at.getX(i)) < width * .42) low = Math.min(low, at.getY(i))
    box(sheet, [0, low - .006, z], [width + .09, .006, .038], iron)
    box(sheet, [0, low - .022, z + end * .016], [width + .09, .032, .006], iron)
    for (const x of [-.36, -.12, .12, .36]) {
      rod(sheet, [x * width, low - .018, z - end * .004], [x * width, low - .008, z - end * .004], .0055, head, 6)
      rod(sheet, [x * width, low - .011, z - end * .004], [x * width, low - .009, z - end * .004], .012, iron, 10)
    }
  }
  for (const side of [-1, 1]) {
    const edge: XYZ[] = []
    for (let i = 0; i < at.count; i++) if (Math.abs(uv.getX(i) - side * width / 1.8) < 1e-4) edge.push([at.getX(i), at.getY(i), at.getZ(i)])
    edge.sort((a, b) => a[2] - b[2])
    if (edge.length > 2) wire(sheet, edge.filter((_, i) => i % 2 === 0 || i === edge.length - 1), .0065, iron)
  }
}
