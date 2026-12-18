import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { box, random, rod, wire } from '../../../../engine/objects'
import { radio } from '../../../../components/household/radio'
import { weave } from '../../../../components/household/cloth'
import { layout } from './layout'

// Loose things a working shop leaves out. Kept out of the baked light because they get moved and added to.
export function mess(g: T.Group) {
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
