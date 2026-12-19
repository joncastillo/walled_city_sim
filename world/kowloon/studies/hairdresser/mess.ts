import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { batch, box, random, rod, wire } from '../../../../engine/objects'
import { radio } from '../../../../components/household/radio'
import { weave } from '../../../../components/household/cloth'
import { doorAircon } from './aircon'
import { counterStock } from './counter'
import { layout } from './layout'
import { enamel } from '../../../../components/signs/enamel'
import { shrine } from '../../../../components/household/shrine'
import { standFan } from '../../../../components/household/stand-fan'
import { barberTools } from './tools'

const depthX = () => layout.depth - .02

// Loose things a working shop leaves out. Kept out of the baked light because they get moved and added to.
export function mess(g: T.Group, advance: number) {
  const room = new T.Group(), r = random(404)
  room.userData.excludeFromBake = true
  g.add(room)
  const x = -layout.depth + layout.shelfDepth / 2, top = .891
  const plastic = (color: string, rough = .5) => new T.MeshStandardMaterial({ color, roughness: rough, metalness: 0 })

  const set = radio('portable', '#3b3a35')
  set.position.set(x + .02, top, -1.22)
  set.rotation.y = .32
  room.add(set)

  // A tin tray of rollers, tipped out, with a few on the floor of it.
  const tray = new T.Mesh(new RoundedBoxGeometry(.2, .02, .14, 2, .006), plastic('#8f958f', .35))
  tray.position.set(x - .01, top + .01, -.8)
  tray.rotation.y = -.2
  room.add(tray)
  for (let i = 0; i < 9; i++) {
    const a = r() * 6.28, d = r() * .055
    const roller = new T.Mesh(new T.CylinderGeometry(.012, .012, .05, 10), plastic(['#d77f9c', '#5f8fbd', '#e5d27a'][i % 3], .7))
    roller.rotation.set(Math.PI / 2 + (r() - .5) * .3, 0, r() * 3)
    roller.position.set(tray.position.x + Math.cos(a) * d * 1.2, top + .03 + (i > 5 ? .02 : 0), tray.position.z + Math.sin(a) * d)
    room.add(roller)
  }

  // A jar of combs and a tea glass with a saucer.
  const jar = new T.Mesh(new T.CylinderGeometry(.04, .036, .11, 20, 1, true), new T.MeshPhysicalMaterial({
    color: '#cfd8d2', transparent: true, opacity: .35, roughness: .08, side: T.DoubleSide }))
  jar.position.set(x + .03, top + .055, 1.24)
  room.add(jar)
  for (let i = 0; i < 6; i++) {
    const comb = box(room, [jar.position.x + (r() - .5) * .03, top + .08, jar.position.z + (r() - .5) * .03], [.008, .15, .03], plastic(['#1c1b19', '#a33a2a', '#2c4b6b'][i % 3], .4))
    comb.rotation.set((r() - .5) * .5, r() * 3, (r() - .5) * .5)
  }
  rod(room, [x - .02, top, 1.47], [x - .02, top + .006, 1.47], .055, '#d8d2c2', 24)
  const glass = new T.Mesh(new T.CylinderGeometry(.034, .029, .085, 18, 1, true), new T.MeshPhysicalMaterial({
    color: '#c98a3a', transparent: true, opacity: .55, roughness: .1, side: T.DoubleSide }))
  glass.position.set(x - .02, top + .05, 1.47)
  room.add(glass)

  // A hand towel dropped over the shelf edge, lumpy where it folded.
  const cloth = plastic('#d8d3c4', 1)
  weave(cloth, .4, .3)
  const towel = new T.Mesh(new T.PlaneGeometry(.34, .5, 14, 18), cloth)
  const p = towel.geometry.attributes.position
  for (let i = 0; i < p.count; i++) p.setZ(i, (Math.sin(p.getX(i) * 31 + 1) + Math.sin(p.getY(i) * 23)) * .008 + Math.max(0, -p.getY(i)) * .1 * (1 + r() * .2))
  towel.geometry.computeVertexNormals()
  towel.rotation.set(-Math.PI / 2 + .12, 0, .16)
  towel.position.set(x + .1, top + .012, .02)
  room.add(towel)

  // Bottles, cups and tubs crowd the counter, with a few things set down where they were last used.
  const bottle = (z: number, h: number, rad: number, color: string, cap: string, tilt = 0, shelf = top, dx = 0) => {
    const body = new T.Mesh(new T.LatheGeometry([[0, 0], [rad, 0], [rad, h * .6], [rad * .5, h * .8], [rad * .36, h * .86], [rad * .36, h], [0, h]].map(([a, b]) => new T.Vector2(a, b)), 18),
      new T.MeshPhysicalMaterial({ color, roughness: .3, clearcoat: .3, transparent: color === '#cfd8d2', opacity: color === '#cfd8d2' ? .55 : 1 }))
    body.position.set(x + dx, shelf, z)
    body.rotation.set(tilt, r() * 6, 0)
    room.add(body)
    const lid = new T.Mesh(new T.CylinderGeometry(rad * .42, rad * .42, h * .12, 10), plastic(cap, .5))
    lid.position.set(x + dx, shelf + h * (1 + .05), z)
    lid.rotation.copy(body.rotation)
    room.add(lid)
  }
  bottle(-1.52, .2, .032, '#3f8f58', '#e8e4d6', .05)
  bottle(-1.43, .22, .03, '#d8dde0', '#c43a2e', -.03)
  bottle(.5, .13, .035, '#e7c342', '#3b7ac6')
  bottle(1.36, .17, .03, '#c9d6e8', '#2a2a28', .08)
  const cup = new T.Mesh(new T.CylinderGeometry(.045, .036, .09, 18, 1, true), plastic('#f0c53d', .35))
  cup.material.side = T.DoubleSide
  cup.position.set(x - .01, top + .045, .12)
  room.add(cup)
  const tub = new T.Mesh(new T.CylinderGeometry(.06, .058, .07, 20), plastic('#2d5fa6', .4))
  tub.position.set(x + .02, top + .035, -.62)
  room.add(tub)
  for (const [i, z] of [-.95, -.1, .88].entries()) {
    const low = .606
    if (i === 0) { const tin = new T.Mesh(new T.CylinderGeometry(.05, .05, .06, 18), plastic('#a8392c', .5)); tin.position.set(x + .01, low + .03, z); room.add(tin) }
    if (i === 1) { const bowl = new T.Mesh(new T.SphereGeometry(.09, 16, 10, 0, 6.3, 0, 1.45), plastic('#7fa7a0', .4)); bowl.material.side = T.DoubleSide; bowl.scale.y = .55; bowl.position.set(x, low + .04, z); room.add(bowl) }
    if (i === 2) for (let k = 0; k < 5; k++) { const rag = box(room, [x + (r() - .5) * .04, low + .006 + k * .012, z], [.22 + r() * .03, .01, .17 + r() * .03], ['#c9c2b0', '#b4bcc4', '#d4cdb8'][k % 3]); rag.rotation.y = (r() - .5) * .5 }
  }
  // A window air conditioner over the doorway and a conduit along the ceiling.
  doorAircon(room, advance)
  rod(room, [-depthX(), 2.58, -1.52], [-.4, 2.58, -1.52], .013, '#8e9288', 8)
  for (const cx of [-1.8, -1.25, -.7, -.45]) box(room, [cx, 2.575, -1.52], [.04, .03, .036], '#6c6e66')
  const stock = new T.Group()
  counterStock(stock)
  batch(stock)
  room.add(stock)
  barberTools(room, x, top, r)
  // A projecting blade sign on an iron bracket, read from along the lane: this shop cuts hair for men and women.
  for (const [face, yaw] of [[.011, 0], [-.011, Math.PI]] as const) {
    const blade = enamel('男女理髮', .27, .86, '#d9d1b8', '#a02a20')
    blade.position.set(.42, 2.18, -layout.width / 2 + .34 + face)
    blade.rotation.y = yaw
    blade.userData.lettering = true
    room.add(blade)
  }
  rod(room, [.02, 2.62, -layout.width / 2 + .34], [.5, 2.62, -layout.width / 2 + .34], .012, '#2f2b26', 8)
  for (const dz of [-.08, .08]) rod(room, [.42, 2.62, -layout.width / 2 + .34 + dz], [.42, 2.6, -layout.width / 2 + .34 + dz], .004, '#2f2b26', 5)
  // A small shrine high on the back wall, above the counter at the far end.
  const altar = shrine()
  altar.position.set(-layout.depth + .01, 1.5, -1.3)
  altar.rotation.y = Math.PI / 2
  altar.scale.setScalar(.85)
  room.add(altar)
  // A pedestal fan by the cupboard, turned at the chairs, and a small table fan at the counter end.
  const pedestal = standFan(1.05, '#8aa28c')
  pedestal.position.set(-.45, 0, layout.width / 2 - .3)
  pedestal.rotation.y = -2.1
  room.add(pedestal)
  const small = standFan(.2, '#d9d2bc')
  small.position.set(x + .03, top, 1.0)
  small.rotation.y = 1.9
  small.scale.setScalar(.8)
  room.add(small)
  // A bucket leaning in the back corner and a cord looped along the wall to a socket.
  const bucket = new T.Mesh(new T.CylinderGeometry(.16, .12, .27, 24, 1, true), plastic('#3f6b4c', .45))
  bucket.material.side = T.DoubleSide
  bucket.position.set(-layout.depth + .21, .14, -layout.width / 2 + .2)
  bucket.rotation.z = .12
  room.add(bucket)
  const lip = new T.Mesh(new T.TorusGeometry(.16, .011, 6, 28), bucket.material)
  lip.rotation.x = Math.PI / 2
  lip.position.set(bucket.position.x - .017, .27, bucket.position.z)
  room.add(lip)
  const back = -layout.depth + .012
  wire(room, [[back, 2.2, .9], [back, 2.12, .7], [back, 1.98, .85], [back, 2.02, 1.1], [back, 1.75, 1.2], [back, 1.2, 1.28], [back, 1.05, 1.5]], .006, '#2a2723')
  box(room, [back, 1.04, 1.5], [.012, .09, .06], '#d6d0c0')
}
