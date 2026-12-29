import * as T from 'three'
import { rubbishPile, type Refuse } from '../../../components/props/rubbish'
import { householdStrip } from '../../../components/props/rubbish/household-strip'

// G42 describes low strips at the wall foot. Leave room for the downpipes (70 mm offset and up to 70 mm radius).
export function wallLitter(r: () => number) {
  const rows: T.Group[] = []
  function pile(length: number, depth: number, kind: Refuse) {
    if (kind !== 'household') {
      const other = rubbishPile(length, depth, r, kind)
      other.scale.y = .55
      return other
    }
    const row = householdStrip(length, depth * .8, r)
    for (const item of row.children) item.position.x += .145
    rows.push(row)
    return row
  }

  // The cross lane is built after its walls. Wait until both floor meshes exist before seating the pieces.
  function seat(...floors: T.Mesh[]) {
    for (const row of rows) {
      row.updateMatrixWorld(true)
      const area = new T.Box3().setFromObject(row, true)
      area.min.y = -.4
      area.max.y = .4
      const paving: T.Triangle[] = []
      for (const { geometry } of floors) {
        const index = geometry.index, at = geometry.attributes.position
        const face = new T.Triangle(), bounds = new T.Box3()
        for (let i = 0; i < (index?.count ?? at.count); i += 3) {
          face.a.fromBufferAttribute(at, index ? index.getX(i) : i)
          face.b.fromBufferAttribute(at, index ? index.getX(i + 1) : i + 1)
          face.c.fromBufferAttribute(at, index ? index.getX(i + 2) : i + 2)
          bounds.min.copy(face.a).min(face.b).min(face.c)
          bounds.max.copy(face.a).max(face.b).max(face.c)
          if (area.intersectsBox(bounds)) paving.push(face.clone())
        }
      }
      for (const item of row.children) {
        const box = new T.Box3().setFromObject(item, true)
        box.max.y = .4
        // Find the highest surface under this footprint to within half a millimetre.
        let low = -.045, high = .15
        for (let i = 0; i < 9; i++) {
          box.min.y = (low + high) / 2
          if (paving.some(face => box.intersectsTriangle(face))) low = box.min.y
          else high = box.min.y
        }
        item.position.y += high + .001
      }
    }
  }
  return { pile, seat }
}
