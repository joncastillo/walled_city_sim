import { sections } from '../shared/said'
import * as T from 'three'
import { artMap } from '../../../../materials/painted'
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
  rod(scale, [0, .016, 0], [0, .38, 0], .008, brass, 10)
  box(scale, [0, .38, 0], [.4, .008, .01], brass)
  for (const s of [-1, 1]) {
    const x = s * .19, y = .38
    wire(scale, [[x, y, 0], [x - .06, y - .14, .0], [x, y - .17, 0]], .0015, '#b08d3f')
    wire(scale, [[x, y, 0], [x + .06, y - .14, .0], [x, y - .17, 0]], .0015, '#b08d3f')
    const pan = new T.Mesh(new T.SphereGeometry(.085, 20, 8, 0, 6.3, 0, 1.0), brass)
    pan.material = brass
    pan.scale.y = .35
    pan.position.set(x, y - .19, 0)
    scale.add(pan)
  }
  box(scale, [.19, .2, 0], [.02, .03, .02], dark)
  scale.position.set(3.5, top, 1.27)
  scale.rotation.y = .35
  room.add(scale)

  said('shop-balance')
  // An opened biscuit tin at the counter's front edge, its lid laid by and the biscuits in rows.
  const tin = new T.MeshStandardMaterial({ color: '#8f2f22', roughness: .35, metalness: .55 }), bake = new T.MeshStandardMaterial({ color: '#c49250', roughness: .85 })
  const open = new T.Group()
  box(open, [0, .004, 0], [.17, .008, .12], tin)
  for (const [x, z, w, d] of [[-.085, 0, .006, .12], [.085, 0, .006, .12], [0, -.06, .17, .006], [0, .06, .17, .006]]) box(open, [x, .035, z], [w, .07, d], tin)
  for (let row = 0; row < 3; row++) for (let k = 0; k < 9; k++) {
    const biscuit = new T.Mesh(new T.CylinderGeometry(.019, .019, .007, 14), bake)
    biscuit.position.set(-.064 + k * .016, .05 + ((k * 3 + row) % 4) * .002, -.038 + row * .038)
    biscuit.rotation.z = Math.PI / 2 - .25
    open.add(biscuit)
  }
  box(open, [.155, .005, .01], [.12, .01, .175], tin).rotation.y = .25
  // The lid lies printed side up.
  const art = new T.Mesh(new T.PlaneGeometry(.114, .168).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({ map: artMap('biscuitlid'), roughness: .35, metalness: .3 }))
  art.position.set(.155, .0106, .01)
  art.rotation.y = .25
  open.add(art)
  open.position.set(4.14, .768, 1.64)
  room.add(open)
  said('shop-biscuits')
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
  fan.position.set(3.79, top, 1.52)
  fan.rotation.y = -1.9
  fan.scale.setScalar(.85)
  room.add(fan)
  // Its flex runs to the back of the counter and drops to the floor behind.
  wire(room, [[3.83, top + .004, 1.64], [3.81, top + .004, 1.695], [3.81, top - .06, 1.712], [3.8, .4, 1.705], [3.77, .012, 1.73], [3.9, .008, 1.9]], .0038, '#24201c')
  said('shop-table-fan')
}
