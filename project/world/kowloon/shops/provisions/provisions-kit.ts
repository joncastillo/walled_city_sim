import { sections } from '../shared/said'
import * as T from 'three'
import { artMap } from '../../../../materials/painted'
import { reclaimed } from '../../../../materials/reclaimed'
import { box, rod, wire } from '../../../../../engine/objects'
import { snacks } from './provisions-snacks'
import { abacus } from '../../../../components/props/abacus'
import { standFan } from '../../../../components/household/stand-fan'
import { shrine } from '../../../../components/household/shrine'
import { wallSocket } from '../../../../components/electrical/wall-socket'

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
  // A plywood offcut laid across the corks of the soft drink crate beside the counter, to give the tin a flat seat.
  // The corks stand at .769; the outer column and rows of bottles stay in sight.
  box(room, [4.19, .775, 1.64], [.34, .012, .19], reclaimed(1)).rotation.y = .035
  // An opened biscuit tin on the board, its lid laid by and the biscuits in rows.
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
  open.position.set(4.14, .781, 1.64)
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

  // It stands wholly on the end of the counter, clear of the cash box, the balance, the jar and the candle.
  const fan = standFan(.2, '#7f9a86', false, 'wrapped')
  fan.position.set(3.772, top + .0006, 1.43)
  fan.rotation.y = -2.15
  fan.scale.setScalar(.75)
  room.add(fan)
  fan.updateMatrix()
  const sleeve = new T.Vector3(0, .013, -.121).applyMatrix4(fan.matrix)
  room.add(fanFlex(sleeve, top))
  const socket = wallSocket()
  socket.position.set(3.9, .3, 2.4392)
  socket.rotation.y = Math.PI
  room.add(socket)
  said('shop-table-fan')
}

// Sample each bend as often as the long drop, so the tube cannot cut across the board corner.
class FlexPath extends T.CatmullRomCurve3 {
  override getPointAt(t: number, target?: T.Vector3) {
    return this.getPoint(t, target)
  }

  override getTangentAt(t: number, target?: T.Vector3) {
    return this.getTangent(t, target)
  }
}

function fanFlex(sleeve: T.Vector3, top: number) {
  const lie = top + .005
  const points = [
    [3.86, top + .007, 1.493], [3.864, lie, 1.512], [3.846, lie, 1.55], [3.834, lie, 1.63],
    // The back board ends at z = 1.69.
    [3.833, lie, 1.677], [3.833, top + .004, 1.692], [3.833, top - .009, 1.7], [3.833, top - .038, 1.702],
    [3.815, .41, 1.706], [3.82, .062, 1.725], [3.829, .019, 1.746], [3.841, .006, 1.775],
    [3.86, .005, 1.84], [3.93, .005, 2.08], [3.925, .005, 2.3], [3.912, .009, 2.37],
    [3.906, .032, 2.405], [3.906, .15, 2.4132], [3.906, .244, 2.4132],
  ]
  const path = new FlexPath([sleeve, ...points.map(([x, y, z]) => new T.Vector3(x, y, z))])
  const rubber = new T.MeshStandardMaterial({ color: '#302c25', roughness: .63 })
  return new T.Mesh(new T.TubeGeometry(path, points.length * 4, .0038, 6), rubber)
}
