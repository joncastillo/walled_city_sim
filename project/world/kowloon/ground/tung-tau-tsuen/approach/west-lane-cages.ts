import * as T from 'three'
import { box, rod } from '../../../../../../engine/objects'
import { tier } from '../../../../../../engine/quality'
import { tag } from '../../../../../../engine/tag'
import { paintedSteel } from '../../../../../components/architecture/barred-balcony'
import { windowPane } from '../../../../../components/architecture/window-pane'
import { wallFinish } from '../../../../../materials/wall-finish'

// blue2 / 4. The west lane is on the resident plan. Placement and dimensions
// are inferred, using the enclosure and cover notes in south/frontage/README.md.
// Metres from the exposed end of the rooms, looking out towards +z.
export function westLaneCages(parent: T.Group, x: number, wall: number) {
  const stack = tag(new T.Group(), 'road-balcony-cage')
  stack.position.set(x, 4.32, wall)
  parent.add(stack)
  const deck = wallFinish('cement', 429, '#827b6b')
  const oxide = paintedSteel('#84583c')
  const angle = paintedSteel('#454b43')
  const tin = paintedSteel('#929387', 1)
  const low = tier === 'low'
  const flats = [
    { shift: -.07, width: 2.88, depth: .72, paint: '#628573' },
    { shift: .23, width: 2.46, depth: .59, paint: '#856452' },
    { shift: -.04, width: 3.02, depth: .77, paint: '#628573' },
    { shift: -.23, width: 2.54, depth: .68, paint: '#617784' },
  ]
  for (const [level, flat] of flats.entries()) {
    const g = new T.Group()
    g.position.set(flat.shift, level * 2.7, 0)
    stack.add(g)
    const { width: w, depth: d } = flat
    const steel = paintedSteel(flat.paint)
    const edge = w / 2 - .036
    const top = 2.1

    // The projecting slab stops behind a steel channel. Leave the underside
    // open between joists so the web plates show from the junction.
    box(g, [0, -.055, d / 2], [w, .11, d - .006], deck)
    box(g, [0, -.065, d + .009], [w + .012, .13, .022], steel)
    box(g, [0, -.138, d - .006], [w + .012, .012, .052], oxide)
    for (let j = -2; j <= 2; j++) {
      const u = j * (edge - .09) / 2
      box(g, [u, -.149, d / 2 - .01], [.052, .074, d - .05], angle)
      if (Math.abs(j) !== 2) continue
      box(g, [u, -.32, .008], [.106, .34, .012], oxide)
      const web = new T.Shape()
      web.moveTo(.016, -.188)
      web.lineTo(d * .74, -.188)
      web.lineTo(.016, -.46)
      web.closePath()
      const plate = new T.ExtrudeGeometry(web, { depth: .012, bevelEnabled: false })
      plate.rotateY(-Math.PI / 2)
      const brace = new T.Mesh(plate, angle)
      brace.position.x = u + .006
      g.add(brace)
      if (!low) for (const offset of [-.032, .032]) for (const y of [-.225, -.452]) {
        rod(g, [u + offset, y, .015], [u + offset, y, .028], .011, oxide, 6)
      }
    }

    // Casements set back behind the projecting jambs, with a solid lower door panel.
    const door = level % 2 ? .64 : -.64
    for (const center of [door, -door]) {
      const sill = center === door ? .012 : .76
      const width = center === door ? .78 : 1.05
      const h = 1.99 - sill
      for (const side of [-1, 1]) {
        box(g, [center + side * (width / 2 + .021), sill + h / 2, .032], [.04, h, .06], angle)
      }
      for (const y of [.778, 1.968]) box(g, [center, y, .032], [width, .036, .06], steel)
      if (center === door) box(g, [center, .385, .023], [width, .746, .042], steel)
      const pane = windowPane(width, 1.15, level + (center === door ? 0 : 4))
      pane.position.set(center, 1.373, .009)
      g.add(pane)
      box(g, [center, 1.373, .03], [.031, 1.15, .038], angle)
    }

    // Keep the round pickets just inboard of the rails and clear of the corner posts.
    const front = d - .034
    const count = Math.round(2 * edge / (low ? .2 : .113))
    for (let i = 1; i < count; i++) {
      const u = edge * (2 * i / count - 1)
      const metal = (i + 3 * level) % 9 === 0 ? oxide : steel
      rod(g, [u, .002, front + .012], [u, top, front + .012], .009, metal, 8)
    }
    for (const s of [-1, 1]) {
      box(g, [s * edge, top / 2 + .001, front], [.042, top - .002, .042], steel)
      const returns = Math.round(front / (low ? .2 : .12))
      for (let i = 1; i < returns; i++) {
        const z = i * front / returns
        rod(g, [s * (edge + .012), .002, z], [s * (edge + .012), top, z], .009, steel, 8)
      }
    }
    for (const y of [.034, .81 + .056 * level, 1.77, top - .022]) {
      const finish = y < .1 ? oxide : steel
      box(g, [0, y, front + .033], [w, .036, .02], finish)
      for (const s of [-1, 1]) {
        box(g, [s * (edge + .033), y, (front + .024) / 2], [.02, .036, front + .018], finish)
      }
    }

    // Shallow cover with raised seams and a downturned drip edge.
    const reach = d + .095
    box(g, [0, top + .009, reach / 2 + .002], [w + .066, .014, reach], tin)
    box(g, [0, top - .014, reach + .009], [w + .066, .057, .01], oxide)
    const seams = Math.round(w / .24)
    for (let i = 0; i <= seams; i++) {
      box(g, [w * (i / seams - .5), top + .027, reach / 2 + .002], [.014, .018, reach], tin)
    }
  }
}
