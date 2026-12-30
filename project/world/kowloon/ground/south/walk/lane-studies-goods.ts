//<fishball-basket
//<phone-desk
//<piecework-table
//<radio-cassette
import { radioWrappers } from './radio-wrappers'
import { looseTapes } from './desk-wear'
//radio-cassette>
import { radio as cassetteSet } from '../../../../../components/household/radio'
import { pieceTable, pieceLitter } from './piecework-table'
//piecework-table>
import { grime, deskExtras } from './desk-wear'
//phone-desk>
import { fishballLadle } from './fishball-ladle'
//fishball-basket>
import { wrappingStool } from './wrapping-stool'
import { setback } from './plan'
import sweetsPacket from '/.local/street-detail/sweets.bin?url'
import drumPacket from '/.local/street-detail/drum.bin?url'
import basketPacket from '/.local/street-detail/basket.bin?url'
import { tier } from '../../../../../../engine/quality'
import { mirroredMap } from '../../../../../materials/painted'
import { reclaimed } from '../../../../../materials/reclaimed'
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { random } from '../../../../../../engine/objects'
import { streamDetail, unpackDetail } from '../../../../../../engine/stream-detail'
import { settle } from '../../../shops/shared/settle'
import { map, mesh, sackShape, stockShapes } from './lane-goods-kit'
import { tag } from '../../../../../../engine/tag'

// Street goods for cutouts goods-5 (fish-ball basket), 6 (gas cylinders), 7 (telephones, kettle, abacus),
// 8 (stools and wrapper cartons), 9 (piecework table) and 12 (radio cassette). All shapes and maps are made here.
// Each group stands on y = 0 and faces +z. Positions are invented.

type M = T.MeshStandardMaterial
const flat = (color: string, roughness = .7, metalness = 0) => new T.MeshStandardMaterial({ color, roughness, metalness })
// Blotched grime over a base colour.
function worn(base: string, seed: number, roughness = .7, metalness = 0, dirt = '#1d140a', dust = '#e6dcc4'): M {
  const m = map(256, 256, (c, r) => {
    c.fillStyle = base
    c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 420; i++) {
      const x = r() * 256, y = r() * 256, s = 2 + r() * r() * 34, g = c.createRadialGradient(x, y, 0, x, y, s)
      const tone = r() < .65 ? dirt : dust
      g.addColorStop(0, tone + '38')
      g.addColorStop(1, tone + '00')
      c.fillStyle = g
      c.fillRect(x - s, y - s, s * 2, s * 2)
    }
  }, seed)
  return new T.MeshStandardMaterial({ map: m, bumpMap: m, bumpScale: 1.5, roughness, metalness })
}
const rbox = (g: T.Group, w: number, h: number, d: number, m: T.Material, x: number, y: number, z: number, edge = .008) =>
  mesh(g, new RoundedBoxGeometry(w, h, d, 2, Math.min(edge, w / 3, h / 3, d / 3)), m, x, y, z)
const tube = (g: T.Group, points: number[][], radius: number, m: T.Material, closed = false, parts = 24) =>
  mesh(g, new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p => new T.Vector3(p[0], p[1], p[2])), closed), parts, radius, 6, closed), m)
const lathe = (profile: number[][], seg = 32) => new T.LatheGeometry(profile.map(p => new T.Vector2(p[0], p[1])), seg)
function many(g: T.Group, geometry: T.BufferGeometry, material: T.Material, count: number, place: (at: T.Object3D, i: number) => void, tints?: string[], r?: () => number) {
  const m = new T.InstancedMesh(geometry, material, count), at = new T.Object3D(), tint = new T.Color()
  for (let i = 0; i < count; i++) {
    at.rotation.set(0, 0, 0)
    at.scale.set(1, 1, 1)
    place(at, i)
    at.updateMatrix()
    m.setMatrixAt(i, at.matrix)
    if (tints) m.setColorAt(i, tint.set(tints[Math.floor(r!() * tints.length)]))
  }
  m.castShadow = m.receiveShadow = true
  m.computeBoundingSphere()
  g.add(m)
  return m
}
// Across the street these pieces occupy a few pixels. Keep every instance,
// tint and transform, and use the original mesh as the camera approaches.
const packets = { basket: basketPacket, drum: drumPacket, sweets: sweetsPacket }
function detail(mesh: T.InstancedMesh, id: keyof typeof stockShapes) {
  const url = packets[id]
  mesh.userData.updateDetail = streamDetail(mesh, async () => {
    const response = await fetch(url)
    if (!response.ok) throw Error('Street detail unavailable')
    return unpackDetail(await response.arrayBuffer())
  }, tier === 'low' ? 6 : 9)
}

function printed(w: number, h: number, paint: (c: CanvasRenderingContext2D, r: () => number) => void, seed: number, roughness = .75) {
  return new T.MeshStandardMaterial({ map: map(w, h, paint, seed), roughness })
}

// goods-5: a deep cane basket, really woven, heaped with fish balls.
function fishBalls() {
  const g = new T.Group(), r = random(205)
  const cane = [worn('#6e4820', 11, .6), worn('#4e3216', 12, .65), worn('#875f2c', 13, .55)]
  const lift = .05, h = .36, radius = (t: number) => .235 + .09 * Math.sin(t * 1.7) 
  const stakes = 36
  for (let row = 0; row < 24; row++) {
    const t = row / 23, ring: number[][] = []
    for (let i = 0; i < stakes; i++) {
      const a = i / stakes * Math.PI * 2, out = radius(t) + ((i + row) % 2 ? .008 : -.006)
      ring.push([Math.cos(a) * out, lift + t * h + (r() - .5) * .006, Math.sin(a) * out])
    }
    tube(g, ring, .0075, cane[row % 7 === 3 ? 1 : row % 3 ? 0 : 2], true, 144)
  }
  for (let i = 0; i < stakes; i++) {
    const a = (i + .5) / stakes * Math.PI * 2
    tube(g, [0, .25, .5, .75, 1].map(t => [Math.cos(a) * radius(t), lift + t * (h + .012), Math.sin(a) * radius(t)]), .0055, cane[1], false, 8)
  }
  const top = lift + h + .012, rim = radius(1)
  for (const [dr, dy] of [[0, .006], [.012, -.012], [-.008, -.018]]) mesh(g, new T.TorusGeometry(rim + dr, .012, 7, 72), cane[dr ? 1 : 2], 0, top + dy, 0).rotation.x = Math.PI / 2
  // Lashings round the rim and two bent handles.
  many(g, new T.TorusGeometry(.019, .004, 5, 10), cane[2], 48, (at, i) => {
    const a = i / 48 * Math.PI * 2
    at.position.set(Math.cos(a) * rim, top, Math.sin(a) * rim)
    at.rotation.y = -a
  })
  const iron = flat('#1b1712', .6, .4)
  for (const s of [-1, 1]) tube(g, [[s * rim * .72, top - .06, rim * .74], [s * rim * .66, top + .008, rim * .8], [s * rim * .45, top + .02, rim * .92], [s * rim * .3, top - .055, rim * .96]], .009, iron)
  mesh(g, new T.CircleGeometry(radius(0), 40), cane[1], 0, lift + .005, 0).rotation.x = -Math.PI / 2
  mesh(g, new T.CircleGeometry(rim - .03, 40), worn('#a98d52', 14), 0, top - .075, 0).rotation.x = -Math.PI / 2
  const balls = many(g, stockShapes.basket(true), flat('#ffffff', .38), 1100, at => {
    const a = r() * Math.PI * 2, d = Math.sqrt(r()) * (rim - .032)
    at.position.set(Math.cos(a) * d, top - .065 + (1 - (d / rim) ** 2) * .075 * Math.sqrt(r()), Math.sin(a) * d)
    at.scale.setScalar(.82 + r() * .3)
  }, ['#d4b45c', '#c6a248', '#dcc070', '#b8923e', '#e0c884'], r)
  detail(balls, 'basket')
  // Enamel basin under the left side, a dark crock behind and a red cloth.
  const basin = mesh(g, lathe([[0, .01], [.12, .012], [.165, .07], [.185, .074], [.185, .066], [.16, .056], [.12, 0], [0, 0]]), worn('#cfd2c6', 15, .25), -.33, 0, .16)
  ;(basin.material as M).side = T.DoubleSide
  mesh(g, lathe([[0, 0], [.15, .01], [.19, .2], [.17, .34], [.13, .36], [0, .36]]), worn('#2b2620', 16, .45), .42, 0, -.08)
  const cloth = mesh(g, sackShape(.34, .14, .2, 17), worn('#8e2418', 17, .9), -.34, .07, -.24)
  cloth.rotation.y = .7
  //<fishball-basket
  fishballLadle(g, top, rim)
  //fishball-basket>
  return g
}

// goods-6: blue-grey gas cylinders crowded behind a drum of marinating meat and a steel pan.
function cylinders() {
  const g = new T.Group(), r = random(206)
  const steel = [worn('#3f5266', 21, .42, .45), worn('#4a5d70', 22, .46, .45), worn('#374657', 23, .5, .4)]
  const black = flat('#14161a', .7), brass = flat('#8b7436', .35, .8)
  const bottle = (x: number, z: number, y: number, m: M, turn: number) => {
    const c = new T.Group()
    c.position.set(x, y, z)
    c.rotation.y = turn
    g.add(c)
    mesh(c, lathe([[0, .04], [.11, .045], [.14, .09], [.14, .43], [.132, .47], [.1, .505], [.045, .525], [0, .527]]), m)
    mesh(c, new T.CylinderGeometry(.118, .118, .06, 28, 1, true), m, 0, .034, 0)
    for (const at of [.1, .415]) mesh(c, new T.TorusGeometry(.141, .0045, 6, 40), m, 0, at, 0).rotation.x = Math.PI / 2
    // The guard collar: an arc of plate with two hand slots, rolled along the top.
    const guard = mesh(c, new T.CylinderGeometry(.092, .092, .05, 28, 1, true, .7, 4.9), m, 0, .535, 0)
    ;(guard.material as M).side = T.DoubleSide
    for (const a of [.75, 2.3, 4.0, 5.55]) rbox(c, .028, .075, .008, m, Math.sin(a) * .092, .585, Math.cos(a) * .092).rotation.y = a
    mesh(c, new T.TorusGeometry(.092, .01, 8, 40, 4.9), m, 0, .625, 0).rotation.set(-Math.PI / 2, 0, .7 - Math.PI / 2)
    mesh(c, new T.CylinderGeometry(.024, .03, .05, 10), brass, 0, .545, 0)
    mesh(c, new T.CylinderGeometry(.034, .034, .014, 8), black, 0, .582, 0)
    mesh(c, new T.CylinderGeometry(.012, .012, .05, 8), brass, .03, .548, 0).rotation.z = Math.PI / 2
  }
  bottle(-.02, -.02, 0, steel[0], .2)
  bottle(.27, .08, -.02, steel[2], -.6)
  rbox(g, .6, .2, .28, worn('#241d16', 24), .05, .1, -.3)
  bottle(-.13, -.3, .2, steel[1], -.3)
  bottle(.17, -.31, .24, steel[0], .7)
  // Steel pan resting over the drum, and the blue drum heaped with red meat.
  const pan = mesh(g, lathe([[0, .01], [.13, .012], [.17, .075], [.182, .08], [.182, .07], [.165, .062], [.13, 0], [0, 0]]), worn('#9d9a90', 25, .25, .85), -.24, .46, -.06)
  ;(pan.material as M).side = T.DoubleSide
  mesh(g, new T.CircleGeometry(.14, 32), worn('#4a2014', 26, .3), -.24, .51, -.06).rotation.x = -Math.PI / 2
  const drum = mesh(g, new T.CylinderGeometry(.19, .175, .34, 32, 1, true), worn('#1f3660', 27, .5, .2), -.25, .17, .24)
  ;(drum.material as M).side = T.DoubleSide
  mesh(g, new T.TorusGeometry(.19, .011, 8, 48), steel[2], -.25, .34, .24).rotation.x = Math.PI / 2
  mesh(g, new T.CircleGeometry(.18, 32), worn('#4a1a0e', 28, .3), -.25, .3, .24).rotation.x = -Math.PI / 2
  const meat = many(g, stockShapes.drum(true), flat('#ffffff', .28), 110, at => {
    const a = r() * 6.28, d = Math.sqrt(r()) * .14
    at.position.set(-.25 + Math.cos(a) * d, .31 + r() * .045 * (1 - d * 4), .24 + Math.sin(a) * d)
    at.rotation.set((r() - .5) * .8, r() * 6.28, (r() - .5) * .8)
  }, ['#8e3418', '#a84a22', '#6e2410', '#b0603a'], r)
  detail(meat, 'drum')
  tube(g, [[-.02, .56, -.02], [.1, .66, .04], [.3, .6, -.1], [.44, .2, .0], [.46, .02, .2]], .011, black)
  // Soot-dark sheet behind.
  rbox(g, .95, 1.15, .02, worn('#1c1613', 30, .9), .03, .575, -.47)
  return g
}

// goods-7: a dust-furred clerk's desk with two telephones on ledgers, a kettle on a box stand and an abacus.
function deskPhones() {
  const g = new T.Group(), top = .72
  const dust = '#c9c0ae'
  // Old softwood, its grain and nail scars showing.
  const wood = reclaimed(2)
  const grey = worn('#7a7a74', 35, .5, .15, '#20201c', dust)
  rbox(g, .86, .04, .46, wood, -.04, top - .02, 0)
  for (const [x, z] of [[-.43, -.19], [.35, -.19], [-.43, .19], [.35, .19]]) rbox(g, .045, top - .04, .045, wood, x, (top - .04) / 2, z)
  const wall = mesh(g, new T.PlaneGeometry(.92, .62), worn('#8a6f49', 36, .95), -.01, top + .3, -.235)
  wall.castShadow = false
  // The box stand on the right with the old kettle.
  const stand = top + .19
  rbox(g, .3, .03, .26, wood, .28, stand, -.08)
  for (const x of [.14, .42]) rbox(g, .028, .25, .26, wood, x, top + .125, -.08)
  rbox(g, .25, .18, .02, flat('#0f0b07', 1), .28, top + .09, -.19)
  const tin = new T.MeshStandardMaterial({ map: mirroredMap('tinplate'), color: '#b9b4a6', roughness: .42, metalness: .55 })
  const kettle = new T.Group()
  kettle.position.set(.29, stand + .015, -.07)
  g.add(kettle)
  // Twice round, mirrored, so the picture meets itself.
  const belly = lathe([[0, 0], [.11, .004], [.135, .04], [.128, .1], [.09, .145], [.05, .158], [0, .16]])
  for (let i = 0; i < belly.attributes.uv.count; i++) belly.attributes.uv.setX(i, belly.attributes.uv.getX(i) * 2)
  mesh(kettle, belly, tin)
  mesh(kettle, new T.SphereGeometry(.022, 12, 8), tin, 0, .17, 0)
  tube(kettle, [[.1, .05, .02], [.14, .08, .03], [.165, .13, .035]], .016, tin)
  for (const z of [-.008, .008]) tube(kettle, [[-.085, .13, z], [-.08, .215, z], [-.02, .25, z], [.06, .235, z], [.08, .14, z]], .005, tin)
  rbox(kettle, .08, .022, .026, wood, -.02, .252, 0)
  // Abacus: black frame, dividing beam and fifteen rods of worn beads.
  const abacus = new T.Group()
  abacus.position.set(-.13, top + .014, .145)
  abacus.rotation.y = -.1
  g.add(abacus)
  const frame = worn('#2a2620', 39, .5, .1, '#000000', dust), bead = worn('#514636', 40, .45, 0, '#140d06', dust)
  for (const z of [-.068, .068, -.028]) rbox(abacus, .44, .028, .014, frame, 0, 0, z, .003)
  for (const x of [-.22, .22]) rbox(abacus, .016, .03, .15, frame, x, 0, 0, .003)
  for (let i = 0; i < 13; i++) mesh(abacus, new T.CylinderGeometry(.0025, .0025, .136, 6), grey, -.192 + i * .032, 0, 0).rotation.x = Math.PI / 2
  many(abacus, new T.SphereGeometry(.0145, 14, 8).scale(1, 1, .6), bead, 13 * 6, (at, i) => {
    const col = i % 13, k = Math.floor(i / 13)
    at.position.set(-.192 + col * .032, .001, k < 2 ? -.056 + k * .018 : -.012 + (k - 2) * .018 + (col % 3 === 1 ? .006 : 0))
  })
  return g
}

function tableAt(g: T.Group, w: number, d: number, h: number, m: M, x = 0, z = 0) {
  rbox(g, w, .028, d, m, x, h - .014, z, .006)
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) rbox(g, .04, h - .03, .04, m, x + sx * (w / 2 - .05), (h - .03) / 2, z + sz * (d / 2 - .05), .005)
}
// Twisted paper wrappers, heaped.
function wrappers(g: T.Group, n: number, seed: number, place: (r: () => number) => [number, number, number], tints: string[]) {
  const r = random(seed)
  many(g, new T.OctahedronGeometry(.012).scale(1.9, .7, .8), flat('#ffffff', .4), n, at => {
    at.position.set(...place(r))
    at.rotation.set((r() - .5) * 2, r() * 6, (r() - .5) * 2)
    at.scale.setScalar(.75 + r() * .5)
  }, tints, r)
}
function tray(g: T.Group, w: number, d: number, m: M, x: number, y: number, z: number, turn: number) {
  const t = new T.Group()
  t.position.set(x, y, z)
  t.rotation.y = turn
  g.add(t)
  rbox(t, w, .008, d, m, 0, .004, 0, .002)
  for (const s of [-1, 1]) { rbox(t, w, .028, .01, m, 0, .018, s * d / 2, .004); rbox(t, .01, .028, d, m, s * w / 2, .018, 0, .004) }
  return t
}

// goods-8: two stools and a low table with cartons of lilac wrappers, a tray of sweets and a yellow box.
function stoolSet() {
  const g = new T.Group(), r = random(208), h = .52
  const wood = worn('#5a2c18', 41, .45), card = worn('#9a7748', 43, .9), steel = worn('#a8a89e', 44, .28, .8)
  const lilac = ['#d8a6cf', '#eac6e0', '#c98cc4', '#f0dcea', '#b98ac2']
  tableAt(g, .62, .4, h, wood, .1, -.1)
  const feet: T.Vector3[] = []
  wrappingStool(g, -.33, .14, .44, .25, '#b9881c', '#5a2c18', 42, feet)
  wrappingStool(g, .06, .25, .36, -.15, '#5a2c18', '#5a2c18', 48, feet)
  // city2: the empty stool in shadow beside the sitter's, darker and taller.
  wrappingStool(g, .37, .27, .48, .12, '#38220f', '#2c1a0c', 53, feet)
  // Two open cartons tipped forward, spilling wrappers.
  const carton = (x: number, z: number, w: number, turn: number, seed: number) => {
    const c = new T.Group()
    c.position.set(x, h, z)
    c.rotation.y = turn
    g.add(c)
    rbox(c, w, .012, .2, card, 0, .006, 0, .002)
    rbox(c, w, .2, .01, card, 0, .1, -.1, .002)
    for (const s of [-1, 1]) rbox(c, .01, .15, .2, card, s * w / 2, .075, 0, .002)
    rbox(c, w, .035, .008, card, 0, .018, .1, .002)
    wrappers(c, 420, seed, q => { const z0 = (q() - .5) * .19; return [(q() - .5) * (w - .03), .015 + q() * (.11 - z0 * .55), z0] }, lilac)
  }
  carton(-.07, -.17, .2, .2, 45)
  carton(.23, -.16, .29, -.16, 46)
  // The printed flap of the carton under the metal tray, standing open: red with yellow bands (city2).
  const flap = printed(96, 256, (c, q) => {
    c.fillStyle = '#a02a1c'; c.fillRect(0, 0, 96, 256)
    c.fillStyle = '#e0b62c'; c.fillRect(0, 26, 96, 34); c.fillRect(14, 84, 68, 120); c.fillRect(0, 222, 96, 14)
    c.fillStyle = '#a02a1c'; for (let y = 96; y < 196; y += 26) { c.beginPath(); c.arc(48, y, 10, 0, 7); c.fill() }
    for (let i = 0; i < 90; i++) { c.fillStyle = i % 3 ? 'rgba(52,32,14,.25)' : 'rgba(232,214,170,.3)'; c.fillRect(q() * 96, q() * 256, 1 + q() * 8, 1 + q() * 3) }
  }, 55, .55)
  rbox(g, .046, .17, .007, flap, .056, h + .097, -.058, .002).rotation.z = .08
  const mint = tray(g, .22, .14, worn('#b8c8bc', 47, .35, .2), -.05, h + .21, -.2, .15)
  mint.rotation.x = .12
  many(mint, new T.IcosahedronGeometry(.008, 0), flat('#b98a3a', .4), 14, at => at.position.set((r() - .5) * .18, .012, (r() - .5) * .1))
  // Purple egg tray leaning at the back and a white bag over the big carton.
  const purple = flat('#5b3fa8', .35), eggs = new T.Group()
  eggs.position.set(.26, h + .3, -.27)
  eggs.rotation.x = 1.05
  g.add(eggs)
  rbox(eggs, .24, .012, .2, purple, 0, 0, 0, .004)
  many(eggs, new T.SphereGeometry(.022, 10, 6).scale(1, .5, 1), purple, 20, (at, i) => at.position.set((i % 5 - 2) * .046, .009, (Math.floor(i / 5) - 1.5) * .046))
  mesh(g, sackShape(.3, .05, .17, 48), worn('#c4c4bc', 48, .25), .25, h + .215, -.16).rotation.set(.1, -.2, .06)
  const sweets = tray(g, .24, .17, steel, .13, h, .03, -.3)
  const pieces = many(sweets, stockShapes.sweets(true), flat('#ffffff', .3), 60, at => { at.position.set((r() - .5) * .19, .018 + r() * .018, (r() - .5) * .12); at.rotation.set(r() - .5, r() * 6, r() - .5) }, ['#8a3c14', '#a85a20', '#5e260c'], r)
  detail(pieces, 'sweets')
  const juice = printed(128, 192, c => {
    c.fillStyle = '#e8b414'; c.fillRect(0, 0, 128, 192); c.fillStyle = '#fdf6e0'; c.fillRect(10, 58, 108, 54)
    c.fillStyle = '#2d6b30'; c.font = 'bold 40px serif'; c.textAlign = 'center'; c.fillText('菊花', 64, 100); c.fillStyle = '#c1481a'; c.beginPath(); c.arc(64, 148, 26, 0, 7); c.fill()
  }, 50, .5)
  rbox(g, .075, .11, .05, juice, .39, h + .055, .06, .004).rotation.y = -.25
  // Keep the fallen pieces clear of the stool pads, table legs and each other.
  for (const x of [-.16, .36]) feet.push(new T.Vector3(x, 0, .05))
  const fallen: T.Vector3[] = []
  for (let i = 0; i < 800 && fallen.length < 90; i++) {
    const p = new T.Vector3((r() - .5) * .9, .001, -.05 + r() * .45)
    if (feet.every(f => p.distanceTo(f) > .05) && fallen.every(f => p.distanceTo(f) > .04)) fallen.push(p)
  }
  // The loose paper opens into two pleated fans with a pinched centre.
  const scrap = new T.PlaneGeometry(.034, .017, 6, 4).rotateX(-Math.PI / 2)
  const points = scrap.attributes.position
  for (let i = 0; i < points.count; i++) {
    const x = points.getX(i), z = points.getZ(i), flare = Math.abs(x) / .017
    const ridge = Math.floor(i / 7) % 2 ? .004 : 0
    points.setXYZ(i, x, ridge * (.35 + flare) + flare ** 2 * r() * .004, z * (.18 + .82 * flare))
  }
  scrap.computeVertexNormals()
  const paper = flat('#ffffff', .64)
  paper.side = T.DoubleSide
  paper.flatShading = true
  many(g, scrap, paper, fallen.length, (at, i) => {
    at.position.copy(fallen[i])
    at.scale.set(.72 + r() * .28, .4 + r(), .65 + r() * .35)
    at.rotation.y = r() * Math.PI
  }, lilac, r)
  return g
}

// goods-12: a dropped radio lying back among wrappers, a red tub and a round wooden lid, after P32.
function radio() {
  const g = new T.Group()
  const set = cassetteSet('cassette', '#282b30')
  // Tip about the rear rubber feet, with the handle against the leaning lid.
  set.position.set(.096, .0155, .039)
  set.rotation.x = -.38
  g.add(set)

  // Follow the step from the door to the fascia, clear of the reel window and scale.
  const adhesive = worn('#c9b57c', 83, .32)
  adhesive.transparent = true
  adhesive.opacity = .76
  adhesive.side = T.DoubleSide
  const strip = new T.PlaneGeometry(.012, .085, 1, 4)
  const edge = strip.attributes.position
  const path = [[.122, .0513], [.11, .0513], [.1086, .0544], [.09, .0544], [.037, .0544]]
  for (let i = 0; i < edge.count; i++) {
    const [y, z] = path[Math.floor(i / 2)]
    edge.setXYZ(i, .045 + edge.getX(i) + .03 * (y - .08), y, z)
  }
  strip.computeVertexNormals()
  mesh(set, strip, adhesive)

  const tub = lathe([
    [0, .004], [.09, .006], [.115, .065], [.132, .072], [.134, .064], [.12, .058], [.096, 0], [0, 0],
  ], 40)
  const plastic = worn('#8e1c14', 84, .35)
  plastic.side = T.DoubleSide
  mesh(g, tub, plastic, -.233, .0006, -.01).scale.setScalar(.92)

  // Turn the grooves into the wood itself so they stay flush at every angle.
  const profile = [[0, -.015], [.145, -.015], [.15, -.01], [.15, .01], [.145, .015]]
  for (const radius of [.13, .1, .07, .04]) {
    profile.push([radius + .003, .015], [radius, .012], [radius - .003, .015])
  }
  profile.push([0, .015])
  const wood = map(256, 256, (c, q) => {
    c.fillStyle = '#96652a'
    c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 540; i++) {
      c.strokeStyle = q() < .6 ? '#45271340' : '#e2b67836'
      c.lineWidth = .4 + q() ** 3 * 2
      const x = q() * 300 - 60, y = q() * 256
      c.beginPath()
      c.moveTo(x, y)
      c.quadraticCurveTo(x + 20, y + 4, x + 40 + q() * 90, y - 2)
      c.stroke()
    }
  }, 85)
  const turned = lathe(profile, 64)
  const { position, uv } = turned.attributes
  for (let i = 0; i < position.count; i++) {
    uv.setXY(i, .5 + position.getX(i) / .3, .5 + position.getZ(i) / .3)
  }
  const timber = new T.MeshStandardMaterial({ map: wood, bumpMap: wood, bumpScale: .15, roughness: .61 })
  const lid = mesh(g, turned, timber, .04, .145, -.1283)
  lid.rotation.x = Math.PI / 2 + .36
  radioWrappers(g)
  return g
}

export function laneStudyGoods() {
  const root = new T.Group()
  // [maker, x, z, turn]: turn 0 faces south from the north wall, PI faces north from the south wall.
  for (const [make, x, z, turn, id] of [
    [fishBalls, 18.05, 11.45, Math.PI, 'shop-fishball-basket'], [cylinders, 10.1, 11.42, Math.PI, 'shop-meat-drum'],
    [deskPhones, 10.2, 5.37, 0, 'shop-phone-desk'], [stoolSet, 21.79, 12.5, Math.PI / 2, 'shop-wrapping-stools'],
    [pieceTable, 20.98, 11.56, Math.PI, 'shop-piecework-table'], [radio, 23.24, 11.6, Math.PI, 'shop-radio-cassette'],
  ] as const) {
    const g = tag(make(), id)
    //<phone-desk
    if (id === 'shop-phone-desk') { grime(g, 307); deskExtras(g) }
    //phone-desk>
    //<piecework-table
    //piecework-table>
    //<radio-cassette
    if (id === 'shop-radio-cassette') { looseTapes(g); grime(g, 512) }
    //radio-cassette>
    settle(g)
    //<piecework-table
    if (id === 'shop-piecework-table') g.add(pieceLitter())
    //piecework-table>
    g.position.set(x, 0, z - (turn ? setback : 0))
    g.rotation.y = turn
    root.add(g)
  }
  return root
}
