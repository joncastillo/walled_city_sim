import { sections } from '../shared/said'
import * as T from 'three'
import { box, rod, wire } from '../../../../engine/objects'
import { snacks } from './provisions-snacks'
import { abacus } from '../../../../components/props/abacus'
import { standFan } from '../../../../components/household/stand-fan'
import { shrine } from '../../../../components/household/shrine'

// What a shopkeeper keeps at hand: a two pan balance, an abacus and a small table fan. Loose, so out of any baked light.
export function provisionsKit(g: T.Group) {
  const room = new T.Group(), top = .888
  room.userData.excludeFromBake = true
  g.add(room)
  const said = sections(room)
  const brass = new T.MeshStandardMaterial({ color: '#b08d3f', roughness: .35, metalness: .85, envMapIntensity: .7 })
  const dark = new T.MeshStandardMaterial({ color: '#2a2622', roughness: .55, metalness: .2 })
  const wood = new T.MeshStandardMaterial({ color: '#6a4528', roughness: .6, metalness: 0 })

  // A balance with two brass pans on chains.
  const scale = new T.Group()
  box(scale, [0, .008, 0], [.12, .016, .07], dark)
  rod(scale, [0, .016, 0], [0, .27, 0], .008, brass, 10)
  box(scale, [0, .27, 0], [.4, .008, .01], brass)
  for (const s of [-1, 1]) {
    const x = s * .19, y = .27
    wire(scale, [[x, y, 0], [x - .06, y - .14, .0], [x, y - .17, 0]], .0015, '#b08d3f')
    wire(scale, [[x, y, 0], [x + .06, y - .14, .0], [x, y - .17, 0]], .0015, '#b08d3f')
    const pan = new T.Mesh(new T.SphereGeometry(.085, 20, 8, 0, 6.3, 0, 1.0), brass)
    pan.material = brass
    pan.scale.y = .35
    pan.position.set(x, y - .19, 0)
    scale.add(pan)
  }
  box(scale, [.19, .095, 0], [.02, .03, .02], dark)
  scale.position.set(3.48, top, 1.34)
  scale.rotation.y = .35
  room.add(scale)

  said('shop-balance')
  // A small one, to fit the strip between the account slips and the counter's edge.
  const counting = abacus(11, 11)
  counting.scale.setScalar(.7)
  counting.position.set(3.04, top, 1.322)
  counting.rotation.y = -.04
  room.add(counting)

  said('shop-abacus')
  snacks(room, top)

  const altar = shrine()
  altar.position.set(2.09, 1.93, 2.425)
  altar.rotation.y = Math.PI
  room.add(altar)
  said('shop-shrine')

  const fan = standFan(.2, '#7f9a86')
  fan.position.set(3.94, top, 1.38)
  fan.rotation.y = -1.9
  fan.scale.setScalar(.85)
  room.add(fan)
  said('shop-table-fan')
}
