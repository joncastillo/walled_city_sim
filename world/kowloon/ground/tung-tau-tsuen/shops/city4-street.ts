import * as T from 'three'
import { tag } from '../../../../../engine/tag'
import { box, random } from '../../../../../engine/objects'
import { belishaBeacon } from '../../../../../components/street/belisha-beacon'
import { keepLeftBollard } from '../../../../../components/street/keep-left-bollard'
import { tiledJamb } from '../../../../../components/architecture/tiled-jamb'
import { newsprint, wrapper } from '../../../../../components/props/street-litter/paper'
import { city4Spots } from './plan'

// Street fittings in front of the name boards in public/references/city4.jpg (study-5.jpg is the sharper view):
// beacons, a keep-left bollard, a tiled doorway and paper in the gutter. The people, cart, awning and goods of the same
// view are in north-block/road-front-life.ts. Exact places and backs are inferred. No zebra crossing is painted by the
// beacons, since lorries stand at this kerb.
export function city4Street(g: T.Group) {
  const put = <O extends T.Object3D>(model: O, spot: keyof typeof city4Spots, id: string, yaw = 0, y = 0) => {
    const [x, z] = city4Spots[spot]
    model.position.set(x, y, z)
    model.rotation.y = yaw
    g.add(tag(model, id))
    return model
  }
  put(belishaBeacon(), 'beacon-east', 'road-belisha-beacon')
  put(belishaBeacon(), 'beacon-west', 'road-belisha-beacon', 1.2)
  put(keepLeftBollard(), 'keep-left', 'road-keep-left', Math.PI)
  const door = tiledJamb(.2, 2.3)
  door.position.set(13.66, 0, .12)
  door.rotation.y = Math.PI
  g.add(tag(door, 'road-tiled-door'))
  gutterPaper(g)
}

// Paper, wrappers and a sheet of newsprint blown into the gutter and along the edge of the pavement.
function gutterPaper(g: T.Group) {
  const r = random(4104), sheets = [wrapper(0), wrapper(1), wrapper(2), wrapper(3), newsprint(0), newsprint(1)]
  const shapes = sheets.map((_, i) => {
    const shape = new T.PlaneGeometry(i > 3 ? .3 : .13, i > 3 ? .24 : .1, 5, 4), p = shape.attributes.position
    for (let k = 0; k < p.count; k++) p.setZ(k, r() * r() * .03)
    shape.computeVertexNormals()
    return shape.rotateX(-Math.PI / 2)
  })
  for (let i = 0; i < 120; i++) {
    const kind = i % 15 === 0 ? 4 + (i % 2) : i % 4
    // Thickest where the sweepers miss: against the kerb, on either side of it.
    const off = (r() - .35) * r() * 1.3
    const sheet = new T.Mesh(shapes[kind], sheets[kind])
    sheet.position.set(6 + r() * 11.1, .005 + r() * .006, -3.3 + off)
    sheet.rotation.y = r() * 6.3
    sheet.scale.setScalar(.35 + r() * .75)
    g.add(tag(sheet, 'road-gutter-paper'))
  }
  for (let i = 0; i < 70; i++) {
    const bit = box(g, [6 + r() * 11.1, .006, -3.4 - r() * r() * .55], [.008 + r() * .03, .004, .006 + r() * .02], ['#d8d3c4', '#8a6a3a', '#b8b2a2', '#c07a2a'][i % 4])
    bit.rotation.y = r() * 3
    tag(bit, 'road-gutter-paper')
  }
  // West of the gate study-5 shows the same: a broken white line of scraps along the kerb, clear of the two gullies.
  const gullies = [-14.6, -9.6]
  for (let i = 0; i < 170; i++) {
    // Gathered in drifts, not spread evenly.
    const x = [-15.3, -13.2, -10.6, -8.1, -6.2, -5.2][i % 6] + (r() - .5) * (.6 + r() * 1.6)
    if (gullies.some(at => Math.abs(x - at) < .42)) continue
    const sheet = new T.Mesh(shapes[i % 4], sheets[i % 4])
    sheet.position.set(x, .005 + r() * .006, -3.47 - r() * r() * .45)
    sheet.rotation.y = r() * 6.3
    sheet.scale.setScalar(.3 + r() * .6)
    g.add(tag(sheet, 'road-gutter-paper'))
  }
}
