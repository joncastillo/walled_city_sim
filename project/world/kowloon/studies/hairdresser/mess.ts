import { sections } from '../../shops/shared/said'
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { box, random, rod, wire } from '../../../../../engine/objects'
import { radio } from '../../../../components/household/radio'
import { weave } from '../../../../components/household/cloth'
import { doorAircon } from './aircon'
import { layout } from './layout'
import { enamel } from '../../../../components/signs/enamel'
import { shrine } from '../../../../components/household/shrine'
import { standFan } from '../../../../components/household/stand-fan'
import { barberTools } from './tools'
import { tinLid } from '../../../../components/props/biscuit-tin'
import { shopFinish } from '../../../../materials/shop-finish'
import { saucer, teaGlass } from '../../../../components/props/toiletries'
import { pail } from '../../../../components/household/pail'
import { cableClip, wallSocket } from '../../../../components/electrical/wall-socket'
import { comb, combFinish } from '../../../../components/props/barber-tools'
import { hairCurler } from '../../../../components/props/hair-curler'

const depthX = () => layout.depth - .02

// Loose things a working shop leaves out. Kept out of the baked light because they get moved and added to.
export function mess(g: T.Group, advance: number, fitted = false) {
  const room = new T.Group(), r = random(404)
  room.userData.excludeFromBake = true
  g.add(room)
  const said = sections(room)
  const x = -layout.depth + layout.shelfDepth / 2, top = .891
  const plastic = (color: string, rough = .5) => new T.MeshStandardMaterial({ color, roughness: rough, metalness: 0 })

  if (!fitted) {
    const set = radio('portable', '#3b3a35')
    set.position.set(x + .02, top, -1.22)
    set.rotation.y = .32
    room.add(set)
  }

  said('shop-salon-radio')
  // A tin tray of rollers, tipped out, with a few on the floor of it.
  const tray = new T.Mesh(new RoundedBoxGeometry(.2, .02, .14, 2, .006), plastic('#8f958f', .35))
  tray.position.set(x + .03, top + .01, -.8)
  tray.rotation.y = -.2
  room.add(tray)
  // Six lie in two rows of three in the tray, and three more rest in the hollows between them.
  for (let i = 0; i < 9; i++) {
    const upper = i > 5
    const along = upper ? [-.032, .032, -.032][i - 6] : (Math.floor(i / 3) - .5) * .064
    const across = upper ? (i < 8 ? .016 : -.016) : (i % 3 - 1) * .032
    const roller = hairCurler(['#d77f9c', '#5f8fbd', '#e5d27a'][i % 3], .052, .0125)
    roller.rotation.y = tray.rotation.y + (r() - .5) * .002
    roller.position.set(along + (r() - .5) * .0006, 0, across)
      .applyAxisAngle(new T.Vector3(0, 1, 0), tray.rotation.y)
    roller.position.x += tray.position.x
    roller.position.z += tray.position.z
    roller.position.y = top + .0201 + .0125 * 1.13 + (upper ? Math.sqrt((.0125 * 2.26) ** 2 - .016 ** 2) + .0001 : 0)
    room.add(roller)
  }

  said('shop-curlers')
  // A jar of combs and a tea glass with a saucer.
  const jar = new T.Mesh(new T.CylinderGeometry(.04, .036, .11, 20, 1, true), new T.MeshPhysicalMaterial({
    color: '#cfd8d2', transparent: true, opacity: .35, roughness: .08, side: T.DoubleSide }))
  jar.position.set(x + .09, top + .055, 1.38)
  room.add(jar)
  for (let i = 0; i < 6; i++) {
    const one = comb(combFinish((['black', 'tortoise', 'red'] as const)[i % 3]), .17, .03)
    one.position.set(jar.position.x + (r() - .5) * .022, top + .09, jar.position.z + (r() - .5) * .022)
    one.rotation.set((r() - .5) * .34, r() * 3, Math.PI / 2 + (r() - .5) * .34, 'YXZ')
    room.add(one)
  }
  said('shop-combs')
  const dish = saucer()
  dish.position.set(x - .02, top, 1.47)
  const glass = teaGlass()
  glass.position.set(x - .02, top + .004, 1.47)
  room.add(dish, glass)

  said('shop-tea-glass')
  // A hand towel dropped over the shelf edge, lumpy where it folded.
  const cloth = plastic('#d8d3c4', 1)
  weave(cloth, .34, .25)
  const linen = new T.PlaneGeometry(.34, .25, 34, 18)
  linen.rotateX(-Math.PI / 2)
  linen.rotateY(.1)
  const p = linen.attributes.position, edge = .098
  for (let i = 0; i < p.count; i++) {
    const across = p.getX(i), along = p.getZ(i), over = Math.max(0, across - edge)
    // Creases only ever lift it off the wood; past the front edge it hangs.
    const crease = (2 + Math.sin(across * 31 + 1) + Math.sin(along * 37)) * .003
    p.setXYZ(i, Math.min(across, edge + .004 * Math.min(1, over * 40)), over ? Math.max(-over, -.09) : crease * Math.min(1, (edge - across) * 25), along)
  }
  linen.computeVertexNormals()
  const towel = new T.Mesh(linen, cloth)
  cloth.side = T.DoubleSide
  // In the fitted shop the barber's tea stands there, so the towel is folded narrow and lies further along.
  towel.position.set(x + .07, top + .002, fitted ? 1.235 : .125)
  if (fitted) towel.scale.z = .5
  room.add(towel)

  said('shop-folded-towels')
  for (const [i, z] of [-.95, .112, .91].entries()) {
    const low = .606
    const lathe = (finish: T.Material, profile: number[][], at: number) => {
      const one = new T.Mesh(new T.LatheGeometry(profile.map(([r, h]) => new T.Vector2(r, h)), 40), finish)
      one.position.set(x + .01, low + .001, at)
      room.add(one)
      return one
    }
    if (i === 0) {
      lathe(shopFinish('tinart', .34, .25, '#d8d4c8', .15), [[0, 0], [.048, 0], [.05, .003], [.05, .056]], z)
      const lid = tinLid(.05)
      lid.position.set(x + .01, low + .066, z)
      room.add(lid)
    }
    // An enamel basin with a rolled rim.
    if (i === 1) {
      lathe(shopFinish('mouldplastic', .16, 0, '#cfe8df', .12), [[0, .004], [.05, .002], [.056, 0], [.06, .004], [.088, .048], [.097, .052], [.098, .058], [.092, .058], [.083, .051], [.054, .01], [0, .009]], z)
      const rim = new T.Mesh(new T.TorusGeometry(.095, .0033, 8, 48), shopFinish('mouldplastic', .2, 0, '#2a4c8c', .1))
      rim.rotation.x = Math.PI / 2
      rim.position.set(x + .01, low + .058, z)
      room.add(rim)
    }
    if (i === 2) for (let k = 0; k < 5; k++) {
      const rag = new T.Mesh(new RoundedBoxGeometry(.22 + r() * .03, .012, .17 + r() * .03, 3, .0055), shopFinish('ledgercloth', .95, 0, ['#e8e0ca', '#c4d0dc', '#ece4cc'][k % 3], .6))
      rag.position.set(x + (r() - .5) * .04, low + .007 + k * .0118, z)
      rag.rotation.y = (r() - .5) * .5
      room.add(rag)
    }
  }
  said('shop-shelf-odds')
  // A window air conditioner over the doorway and a conduit along the ceiling.
  if (!fitted) doorAircon(room, advance)
  rod(room, [-depthX(), 2.58, -1.52], [-.4, 2.58, -1.52], .013, '#8e9288', 8)
  for (const cx of [-1.8, -1.25, -.7, -.45]) box(room, [cx, 2.575, -1.52], [.04, .03, .036], '#6c6e66')
  said('shop-aircon')
  barberTools(room, x, top, r)
  // A projecting blade sign on an iron bracket, read from along the lane: this shop cuts hair for men and women.
  if (!fitted) for (const [face, yaw] of [[.011, 0], [-.011, Math.PI]] as const) {
    const blade = enamel('\u{5973}\u{5b50}\u{7f8e}\u{9aee}', .27, .86, '#d9d1b8', '#a02a20')
    blade.position.set(.42, 2.18, -layout.width / 2 + .34 + face)
    blade.rotation.y = yaw
    blade.userData.lettering = true
    room.add(blade)
  }
  if (!fitted) rod(room, [.02, 2.62, -layout.width / 2 + .34], [.5, 2.62, -layout.width / 2 + .34], .012, '#2f2b26', 8)
  if (!fitted) for (const dz of [-.08, .08]) rod(room, [.42, 2.62, -layout.width / 2 + .34 + dz], [.42, 2.6, -layout.width / 2 + .34 + dz], .004, '#2f2b26', 5)
  said('shop-salon-blade-sign')
  // A small shrine high on the mirror wall, above the mirror at one end.
  const altar = shrine()
  // Its shelf sits clear above the mirror's frame.
  altar.position.set(-layout.depth + .006, 2.05, -1.3)
  altar.rotation.y = Math.PI / 2
  altar.scale.setScalar(.85)
  room.add(altar)
  said('shop-shrine')
  // A pedestal fan by the cupboard, turned at the chairs, and a small table fan at the counter end.
  const pedestal = standFan(1.05, '#8aa28c')
  pedestal.position.set(-.45, 0, layout.width / 2 - .3)
  pedestal.rotation.y = -2.1
  room.add(pedestal)
  const small = standFan(.2, '#d9d2bc')
  small.position.set(x + .01, top, 1.235)
  small.rotation.y = 1.9
  small.scale.setScalar(.8)
  room.add(small)
  said('shop-salon-fan')
  // A bucket leaning in the back corner and a cord looped along the wall to a socket.
  const bucket = pail('#4f8a68')
  // In the fitted shop the open street door covers the corner, so it stands under the counter.
  bucket.position.set(-layout.depth + .19, .001, fitted ? .3 : -layout.width / 2 + .2)
  bucket.rotation.y = .7
  room.add(bucket)
  said('shop-salon-bucket')
  const back = -layout.depth + .012
  wire(room, [[back, 2.305, .86], [back, 2.2, .9], [back, 2.07, .85], [back, 1.975, .76], [back, 1.975, .66], [back + .016, 2.028, .614]], .006, '#2a2723')
  const socket = wallSocket()
  socket.position.set(back - .01, 2.08, .62)
  socket.rotation.y = Math.PI / 2
  room.add(socket)
  for (const [y, z] of [[2.07, .85], [1.975, .72]]) {
    const clip = cableClip(.006)
    clip.position.set(back - .004, y, z)
    clip.rotation.set(0, Math.PI / 2, Math.PI / 2)
    room.add(clip)
  }
  said('shop-power-cables')
}
