import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { aged } from '../../../../materials/oxidation'
import { tag } from '../../../../../engine/tag'
import { box, random, rod } from '../../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'
import { angleIron } from '../../../../components/props/angle-iron'
import { surfaceSpots } from './lane-surfaces'
import { serviceCanopy } from '../../../../components/electrical/service-canopy'
import { ajarDoor } from '../../../../components/architecture/ajar-door'
import { snackWrapper } from '../../../../components/street/snack-wrapper'
import { newsprint, wrapper } from '../../../../components/props/street-litter/paper'
import { centerAt } from '../tung-tau-tsuen/approach/plan'
import { gateHalfWidth } from '../tung-tau-tsuen/shops/plan'
import { litterScrap } from './litter-scrap'
import { troddenNewspaper } from './trodden-newspaper'

// What public/references/city3.jpg shows round the louvred door (lane-iron-frames), seen looking south from
// z -29.6: the closed roof of pipes, the lamp high on the right, rubbish trodden along the floor, a heap of flattened
// board with a red cloth against the left wall and a rusty bar fallen across by the right one. The left of the photo
// is the +x wall. Places are read off the photo, not measured; the packet's print is invented.
const near = -28.6
export function laneDrift(g: T.Group, rest: (x: number, z: number) => number) {
  // across: -1 at the right wall of the photo (-x), 1 at the left (+x).
  const at = (across: number, z: number): [number, number, number] => {
    const x = centerAt(z) + across * (gateHalfWidth - .08)
    return [x, rest(x, z), z]
  }
  const canopy = serviceCanopy({ half: gateHalfWidth, reach: 3 })
  // Match the shear of the passage walls at both ends of the canopy.
  const canopyZ = -26.4
  canopy.matrixAutoUpdate = false
  canopy.matrix.makeTranslation(centerAt(canopyZ), 0, canopyZ)
  canopy.matrix.elements[8] = centerAt(canopyZ + .5) - centerAt(canopyZ - .5)
  g.add(tag(canopy, 'lane-pipe-canopy'))
  lamp(g, centerAt(-26.3) - gateHalfWidth + .42, 2.04, -26.3)

  // On the plain stretch of the right wall between the pipe post and the bill-pasted bay.
  const door = ajarDoor()
  const dz = -28.59, lean = Math.atan(centerAt(dz + .5) - centerAt(dz - .5))
  door.position.set(centerAt(dz) - gateHalfWidth + .006, 0, dz)
  door.rotation.y = Math.PI / 2 + lean
  g.add(tag(door, 'lane-ajar-door'))

  const litter = (o: T.Object3D, across: number, z: number, turn: number, lift = 0) => {
    const [x, y, zz] = at(across, z)
    o.position.set(x, y + lift, zz)
    o.rotation.y = turn
    g.add(tag(o, 'lane-drift-litter'))
    return o
  }
  const r = random(909)
  const crumpled = (material: T.Material, w: number, d: number, high: number) => {
    const shape = new T.PlaneGeometry(w, d, 7, 6), p = shape.attributes.position
    for (let i = 0; i < p.count; i++) p.setZ(i, r() * high * (1 - Math.abs(p.getX(i)) / w))
    shape.computeVertexNormals()
    return new T.Mesh(shape.rotateX(-Math.PI / 2), material)
  }
  const film = (color: string) => new T.MeshStandardMaterial({ color, roughness: .34, side: T.DoubleSide, flatShading: true })
  litter(snackWrapper(), .72, near + .17, .5)
  litter(crumpled(film('#cfcdc4'), .2, .3, .09), .28, near + .45, -.6)
  // Keep the old 8 by 7 sheet draws so the wrappers and scraps stay put.
  for (let i = 0; i < 56; i++) r()
  litter(troddenNewspaper(), -.62, near + .83, .3)
  // The clump at the right foot of the picture: film, a green wrapper, a purple one, peel and a dark rag.
  for (let i = 0; i < 26; i++) {
    const color = ['#9aa19c', '#4f8a3a', '#b9bdb6', '#5c3f78', '#a8762c', '#23262a'][i % 6]
    litter(crumpled(film(color), .05 + r() * .12, .04 + r() * .1, .045), -.45 - r() * .5, near - .1 + r() * .65, r() * 6, r() * .012)
  }
  // The long drift by the left wall: paper, wrappers and crumbs, thickest at the foot of the wall.
  const sheets = [wrapper(0), wrapper(1), wrapper(2), wrapper(3), newsprint(0)]
  for (let i = 0; i < 46; i++) {
    const out = r() * r()
    litter(crumpled(sheets[i % sheets.length], .05 + r() * .11, .04 + r() * .09, .04), .96 - out * .8, -26.7 + r() * 1.8, r() * 6, r() * .03 * (1 - out))
  }
  for (let i = 0; i < 70; i++) {
    const [x, y, z] = at(.95 - r() * r() * 1.7, near + r() * 3.6)
    const bit = litterScrap(g, 700 + i, [x, y, z], [.02 + r() * .05, .015 + r() * .04], ['#908469', '#6a3a26', '#3f5c46', '#c4beac'][i % 4])
    bit.rotation.y = r() * 6
    tag(bit, 'lane-drift-litter')
  }
  // A dented yellow tin on its side and two drink cartons.
  const tin = new T.Group()
  const label = new T.MeshStandardMaterial({ color: '#c99d1e', roughness: .4, metalness: .45 })
  const body = new T.Mesh(new T.CylinderGeometry(.033, .033, .115, 18), label)
  body.rotation.z = Math.PI / 2
  body.position.y = .033
  tin.add(body)
  for (const s of [-1, 1]) rod(tin, [s * .056, .033, 0], [s * .061, .033, 0], .035, '#8d8f8a', 18)
  litter(tin, .62, -26.55, .9)
  heap(g, at(.8, -25.35), r)

  // city3: lean on solid render between the opening and the broken patch on the jamb.
  // Match the grille's 4 mm wall offset and 160 mm render face in lane-surfaces.
  const { wall, z } = surfaceSpots.stairGrille
  const head = new T.Vector3(.32, .46, .162)
    .applyAxisAngle(new T.Vector3(0, 1, 0), Math.PI / 2 + wall.yaw)
    .add(new T.Vector3(wall.x + .004, 0, z))
  const foot = new T.Vector3(...at(-.35, -27.5))
  const bar = angleIron(foot.distanceTo(head))
  bar.name = 'leaning-bar'
  bar.position.copy(foot)
  bar.lookAt(head)
  g.add(tag(bar, 'lane-drift-litter'))
}

// Flattened cartons and sacking leant on the wall, a dull red cloth thrown over the top.
function heap(g: T.Group, at: [number, number, number], r: () => number) {
  const o = new T.Group()
  o.position.set(...at)
  const card = new T.MeshStandardMaterial({ roughness: .95, map: canvasMap(128, 128, c => {
    c.fillStyle = '#5a4630'; c.fillRect(0, 0, 128, 128)
    for (let x = 0; x < 128; x += 6) { c.fillStyle = '#0000002a'; c.fillRect(x, 0, 2, 128) }
    for (let i = 0; i < 500; i++) { c.fillStyle = r() < .6 ? '#15100a55' : '#c8b08830'; c.fillRect(r() * 128, r() * 128, 1 + r() * 14, 1 + r() * 5) }
  }) })
  for (let i = 0; i < 6; i++) {
    const slab = box(o, [-.02 - r() * .08, .04 + i * .038, (r() - .5) * .2], [.2 + r() * .12, .018 + r() * .02, .28 + r() * .22], card)
    slab.rotation.set((r() - .5) * .3, (r() - .5) * .9, (r() - .5) * .4)
  }
  const shape = new T.PlaneGeometry(.34, .44, 14, 16), p = shape.attributes.position
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i)
    p.setZ(i, -((x / .17) ** 2 * .09 + (y / .22) ** 2 * .1) + .018 * Math.sin(x * 47 + y * 13) + .012 * Math.sin(y * 61))
  }
  shape.computeVertexNormals()
  const cloth = new T.Mesh(shape.rotateX(-Math.PI / 2), new T.MeshStandardMaterial({ color: '#6b2c20', roughness: 1, side: T.DoubleSide }))
  cloth.position.set(-.08, .31, 0)
  cloth.rotation.z = .18
  o.add(cloth)
  g.add(tag(o, 'lane-drift-heap'))
}

// A bulkhead lamp in a wire guard on its conduit, facing into the passage. It is the fitting only: it glows but lights
// nothing, so the baked light of the lane is unchanged.
function lamp(g: T.Group, x: number, y: number, z: number) {
  const o = new T.Group()
  o.position.set(x, y, z)
  const enamel = aged('#485052')
  const casework = new T.Mesh(new RoundedBoxGeometry(.024, .2, .24, 2, .009), enamel)
  casework.position.x = .012
  o.add(casework)

  const radius = .07, stretch = 1.35
  const lens = new T.Mesh(new T.SphereGeometry(radius, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2), pressedGlass())
  lens.rotation.z = -Math.PI / 2
  lens.scale.set(1, .8, stretch)
  lens.position.x = .0243
  o.add(lens)

  // The guard lands on the crown of the oval retaining bead at each slice of the glass.
  const wire = aged('#343838')
  const bead = radius + .005, lip = .0045
  const rim = new T.Mesh(new T.TorusGeometry(bead, lip, 10, 48), wire)
  rim.rotation.y = Math.PI / 2
  rim.scale.x = stretch
  rim.position.x = lens.position.x + lip
  o.add(rim)
  for (const z of [-.052, 0, .052]) {
    const rise = Math.sqrt(bead ** 2 - (z / stretch) ** 2)
    const hoop = new T.Mesh(new T.TorusGeometry(rise, .003, 8, 24, Math.PI), wire)
    hoop.rotation.z = -Math.PI / 2
    hoop.position.set(rim.position.x + lip + .0002, 0, z)
    o.add(hoop)
  }
  for (const y of [-.079, .079]) {
    for (const z of [-.1, .1]) rod(o, [.0243, y, z], [.028, y, z], .006, wire, 6)
  }
  // An arm back to the wall below the pipes, and its flex running up to the roof of cables.
  rod(o, [-.419, 0, 0], [-.0003, 0, 0], .014, wire, 8)
  // Cut the flat brace upright at the wall and level under the round arm.
  const brace = new T.Shape()
  brace.moveTo(-.419, -.23)
  brace.lineTo(-.083, -.0143)
  brace.lineTo(-.117, -.0143)
  brace.lineTo(-.419, -.208)
  brace.closePath()
  const strap = new T.Mesh(new T.ExtrudeGeometry(brace, { depth: .006, bevelEnabled: false }), wire)
  strap.position.z = -.003
  o.add(strap)
  rod(o, [.012, .1016, 0], [-.05, .5, .06], .006, '#141414', 6)
  g.add(tag(o, 'lane-drift-lamp'))
}

// Light fades into dirty glass under the lip.
function pressedGlass() {
  const map = canvasMap(256, 128, c => {
    const light = c.createLinearGradient(0, 0, 0, 128)
    light.addColorStop(0, '#fcfcf3')
    light.addColorStop(.48, '#e4edf0')
    light.addColorStop(.82, '#a4b6bf')
    light.addColorStop(1, '#494639')
    c.fillStyle = light
    c.fillRect(0, 0, 256, 128)
    const r = random(263)
    for (let i = 0; i < 1100; i++) {
      c.fillStyle = r() < .7 ? '#452d1855' : '#a6824d44'
      c.fillRect(r() * 256, 128 - r() ** 3 * 55, 1 + r(), 1)
    }
  })
  map.wrapT = T.ClampToEdgeWrapping
  return new T.MeshStandardMaterial({
    map, color: '#57595b', emissiveMap: map, emissive: '#f1f7ff', roughness: .32,
  })
}
