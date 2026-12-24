import * as T from 'three'
import { tag } from '../../../../../engine/tag'
import { box, random } from '../../../../../engine/objects'
import { lightGraphics } from '../../../../../engine/quality'
import { belishaBeacon } from '../../../../../components/street/belisha-beacon'
import { keepLeftBollard } from '../../../../../components/street/keep-left-bollard'
import { canvasAwning } from '../../../../../components/street/canvas-awning'
import { bagHeap } from '../../../../../components/street/bag-heap'
import { bambooBasket, basinStand, dustbin, towelRack } from '../../../../../components/street/pavement-goods'
import { tiledJamb } from '../../../../../components/architecture/tiled-jamb'
import { handcart } from '../../../../../components/street/handcart'
import { newsprint, wrapper } from '../../../../../components/props/street-litter/paper'
import { city4Spots } from './plan'
import { canLoad, city4People } from './city4-people'

// The street life in front of the name boards in public/references/city4.jpg (study-5.jpg is the sharper view):
// beacons, a keep-left bollard, refuse put out at the kerb, a canvas awning, a tiled doorway, goods left on the
// pavement, a cart of aluminium cans and the people going by. The order along the road follows the photo, whose left
// is the east; exact places, the backs of things and all colours of small goods are inferred. No zebra crossing is
// painted by the beacons, since lorries stand at this kerb.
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
  put(bagHeap(.95, .6, 3, 12), 'heap-middle', 'road-litter-heap')
  put(bagHeap(1, .6, 8, 14), 'heap-west', 'road-litter-heap', .2)
  put(dustbin(2), 'dustbin', 'road-dustbin', .5)
  put(basinStand(), 'basin-stand', 'road-basin-stand', .3)
  put(towelRack(), 'towel-rack', 'road-towel-rack', Math.PI - .15)
  put(bambooBasket(), 'basket', 'road-bamboo-basket')
  const cart = put(handcart(9), 'cart', 'road-cart-churns')
  cart.add(canLoad())
  // Awning and doorway stand on the fronts of bays 8 and 9, whose walls are at z .26 and .12.
  const awning = canvasAwning({ width: 1.8, depth: 1.35, seed: 4 })
  awning.position.set(15, 0, .23)
  awning.rotation.y = Math.PI
  g.add(tag(awning, 'road-canvas-awning'))
  const door = tiledJamb(.2, 2.3)
  door.position.set(13.66, 0, .12)
  door.rotation.y = Math.PI
  g.add(tag(door, 'road-tiled-door'))
  gutterPaper(g)
  if (!lightGraphics) city4People(g, put)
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
}
