import * as T from 'three'
import { tag } from '../../../../../../engine/tag'
import { random } from '../../../../../../engine/objects'
import { belishaBeacon } from '../../../../../components/street/belisha-beacon'
import { keepLeftBollard } from '../../../../../components/street/keep-left-bollard'
import { tiledJamb } from '../../../../../components/architecture/tiled-jamb'
import { newsprint, wrapper } from '../../../../../components/props/street-litter/paper'
import { foldedPaper } from '../../../../../components/props/street-litter/folded-paper'
import { city4Spots, road, roadsideAt } from './plan'

// Street fittings in front of the name boards in public/references/city4.jpg (study-5.jpg is the sharper view):
// beacons, a keep-left bollard, a tiled doorway and paper in the gutter. The people, cart, awning and goods of the same
// view are in front-life.ts. Exact places and backs are inferred. No zebra crossing is painted by the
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
  put(keepLeftBollard(), 'keep-left', 'road-keep-left', Math.PI + .32)
  const door = tiledJamb(.2, 2.3)
  door.position.set(13.66, 0, .12)
  door.rotation.y = Math.PI
  g.add(tag(door, 'road-tiled-door'))
  gutterPaper(g)
}

// Paper, wrappers and a sheet of newsprint blown into the gutter and along the edge of the pavement.
function gutterPaper(g: T.Group) {
  const r = random(4104), sheets = [wrapper(0), wrapper(1), wrapper(2), wrapper(3), newsprint(0), newsprint(1)]
  const shapes = sheets.map((material, i) => {
    material.vertexColors = true
    return Array.from({ length: 4 }, (_, n) => foldedPaper(i > 3 ? .3 : .13, i > 3 ? .24 : .1, i * 4 + n))
  })

  // Keep each turned sheet inside one flat surface, clear of the stones and other scraps.
  const placed: { x: number, z: number, radius: number }[] = []
  const gullies = [-14.6, -9.6, 11.45, 15.74]
  function reserve(x: number, z: number, radius: number) {
    if (z + radius > road.curb - .008 && z - radius < road.curb + .164) return false
    if (!roadsideAt(x, z, radius)) return false
    if (Math.hypot(x - 13.5, z - (road.curb + .4)) < .2 + radius) return false
    // Include the wet patch around each grate.
    if (z - radius < road.curb + .19 && gullies.some(at => Math.abs(x - at) < .76 + radius)) return false
    if (placed.some(p => (p.x - x) ** 2 + (p.z - z) ** 2 < (p.radius + radius) ** 2)) return false
    placed.push({ x, z, radius })
    return true
  }

  function scatter(kind: number, centre: number, west: boolean, crumb = false) {
    const shape = shapes[kind][Math.floor(r() * 4)]
    const scale = crumb ? .09 + r() * .18 : (west ? .3 : .35) + r() * (west ? .6 : .75)
    const { width, height } = shape.parameters
    const radius = Math.hypot(width, height) * scale / 2
    for (let attempt = 0; attempt < 10; attempt++) {
      const x = attempt ? centre + (r() - .5) * .9 : centre
      if (x + radius > road.frontEast) continue
      const gutter = crumb || west || r() < .65
      const offset = radius + .009 + r() * r() * (gutter ? .4 : .55)
      const z = road.curb + (gutter ? -offset : .164 + offset)
      if (!reserve(x, z, radius)) continue
      const sheet = new T.Mesh(shape, sheets[kind])
      sheet.position.set(x, .005, z)
      sheet.rotation.y = r() * Math.PI * 2
      sheet.scale.setScalar(scale)
      g.add(tag(sheet, 'road-gutter-paper'))
      break
    }
  }

  // Settle the large sheets first while there is room for them between the drains.
  for (let i = 0; i < 8; i++) scatter(4 + i % 2, 6.6 + i * 1.4, false)
  for (let i = 0; i < 112; i++) scatter(i % 4, 6 + r() * 11.1, false)
  for (let i = 0; i < 70; i++) scatter(i % 2 ? 0 : 3, 6 + r() * 11.1, false, true)

  // West of the gate study-5 shows a broken white line of scraps along the kerb.
  const drifts = [-15.3, -13.2, -10.6, -8.1, -6.2, -5.2]
  for (let i = 0; i < 170; i++) {
    scatter(i % 4, drifts[i % drifts.length] + (r() - .5) * (.6 + r() * 1.6), true)
  }
}
