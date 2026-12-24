//<fishball-basket
//<phone-desk
//<piecework-table
//<radio-cassette
import { looseTapes } from './desk-wear'
//radio-cassette>
import { pieceExtras } from './desk-wear'
//piecework-table>
import { grime, deskExtras } from './desk-wear'
//phone-desk>
import { fishballLadle } from './fishball-ladle'
import { squareTin } from '../../../../../components/props/biscuit-tin'
//fishball-basket>
import { setback } from './plan'
import sweetsPacket from '/.local/street-detail/sweets.bin?url'
import drumPacket from '/.local/street-detail/drum.bin?url'
import basketPacket from '/.local/street-detail/basket.bin?url'
import { tier } from '../../../../../engine/quality'
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { random } from '../../../../../engine/objects'
import { streamDetail, unpackDetail } from '../../../../../engine/stream-detail'
import { settle } from '../../../shops/shared/settle'
import { map, mesh, sackShape, stockShapes } from './lane-goods-kit'
import { tag } from '../../../../../engine/tag'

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
  const g = new T.Group(), r = random(207), top = .72
  const dust = '#c9c0ae'
  const wood = worn('#54402c', 31, .8, 0, '#140d06', dust), paper = worn('#8c7a5c', 32, .95, 0, '#3a2a18', dust)
  const pale = worn('#c3b699', 33, .9), shell = worn('#4d545a', 34, .5, .2, '#14161a', dust), grey = worn('#7a7a74', 35, .5, .15, '#20201c', dust)
  const black = flat('#17181b', .45), cream = flat('#cfc9b4', .5)
  rbox(g, .86, .04, .46, wood, -.04, top - .02, 0)
  for (const [x, z] of [[-.43, -.19], [.35, -.19], [-.43, .19], [.35, .19]]) rbox(g, .045, top - .04, .045, wood, x, (top - .04) / 2, z)
  const wall = mesh(g, new T.PlaneGeometry(.92, .62), worn('#8a6f49', 36, .95), -.01, top + .3, -.235)
  wall.castShadow = false
  for (const [x, y, w, h, turn, c] of [[-.02, .43, .16, .13, .18, '#b59c74'], [.1, .47, .1, .12, -.12, '#a99a80'], [-.33, .49, .2, .09, .03, '#5c2b1e']] as const) mesh(g, new T.PlaneGeometry(w, h), worn(c, 37, .9), x, top + y, -.23).rotation.z = turn
  // Two piles of ledgers and loose slips.
  const pile = (x: number, w: number, n: number) => {
    let y = top
    for (let i = 0; i < n; i++) {
      const h = .02 + r() * .018
      rbox(g, w * (.9 + r() * .14), h, .2 + r() * .03, i % 3 ? paper : wood, x + (r() - .5) * .02, y + h / 2, -.07 + (r() - .5) * .016, .004).rotation.y = (r() - .5) * .1
      y += h
    }
    return y
  }
  const left = pile(-.27, .25, 6), mid = pile(-.005, .25, 5)
  rbox(g, .17, .006, .1, pale, -.29, left - .025, .06, .002).rotation.set(.1, .08, .03)
  rbox(g, .15, .004, .08, pale, -.28, left - .045, .068, .001).rotation.y = -.1
  const set = (x: number, y: number, m: M, turn: number) => {
    const p = new T.Group()
    p.position.set(x, y, -.07)
    p.rotation.y = turn
    g.add(p)
    const body = new RoundedBoxGeometry(.2, .085, .18, 3, .022), at = body.attributes.position
    for (let i = 0; i < at.count; i++) {
      const up = (at.getY(i) + .0425) / .085
      at.setX(i, at.getX(i) * (1 - .14 * up))
      if (at.getZ(i) > 0) at.setY(i, at.getY(i) * (1 - at.getZ(i) / .09 * .55 * up))
    }
    body.computeVertexNormals()
    mesh(p, body, m, 0, .043, 0)
    for (const s of [-1, 1]) rbox(p, .035, .035, .05, m, s * .06, .092, -.055, .01)
    tube(p, [[-.115, .115, -.055], [-.075, .15, -.055], [0, .156, -.055], [.075, .15, -.055], [.115, .115, -.055]], .017, m)
    for (const s of [-1, 1]) mesh(p, new T.SphereGeometry(.032, 16, 10), m, s * .113, .11, -.055).scale.set(1, .72, 1.1)
    return p
  }
  // Push buttons on the left set, a dial on the right one.
  const keys = set(-.27, left, shell, .06)
  rbox(keys, .09, .008, .095, grey, 0, .071, .025, .003).rotation.x = .33
  many(keys, new RoundedBoxGeometry(.015, .008, .014, 1, .003), cream, 12, (at, i) => {
    const row = Math.floor(i / 3)
    at.position.set((i % 3 - 1) * .023, .083 - row * .0068, -.002 + row * .0195)
    at.rotation.x = .33
  })
  const dial = set(0, mid, grey, -.22), face = new T.Group()
  face.position.set(0, .068, .034)
  face.rotation.x = -1.14
  dial.add(face)
  mesh(face, new T.CircleGeometry(.058, 32), cream, 0, 0, .006)
  mesh(face, new T.TorusGeometry(.059, .006, 8, 40), grey, 0, 0, .008)
  for (let i = 0; i < 10; i++) {
    const a = -.5 + i * .52
    mesh(face, new T.CircleGeometry(.0095, 12), black, Math.cos(a) * .042, Math.sin(a) * .042, .0075)
    mesh(face, new T.TorusGeometry(.0105, .002, 5, 14), grey, Math.cos(a) * .042, Math.sin(a) * .042, .009)
  }
  mesh(face, new T.CircleGeometry(.022, 24), grey, 0, 0, .01)
  // The coiled cord lying between them.
  const coil: number[][] = []
  for (let i = 0; i <= 260; i++) {
    const t = i / 260, a = i * .9
    coil.push([-.17 + t * .09 + Math.cos(a) * .012, mid + .012 + Math.sin(a) * .012, -.02 + Math.sin(t * 3) * .05])
  }
  tube(g, coil, .0038, grey, false, 520)
  // The box stand on the right with the old kettle.
  const stand = top + .19
  rbox(g, .3, .03, .26, wood, .28, stand, -.08)
  for (const x of [.14, .42]) rbox(g, .028, .25, .26, wood, x, top + .125, -.08)
  rbox(g, .25, .18, .02, flat('#0f0b07', 1), .28, top + .09, -.19)
  const tin = worn('#8b7b62', 38, .55, .45, '#2c2013', '#d8d0bc')
  const kettle = new T.Group()
  kettle.position.set(.29, stand + .015, -.07)
  g.add(kettle)
  mesh(kettle, lathe([[0, 0], [.11, .004], [.135, .04], [.128, .1], [.09, .145], [.05, .158], [0, .16]]), tin)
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
  rbox(g, .12, .006, .15, pale, -.43, top + .004, .08, .002).rotation.y = .5
  return g
}

function stoolAt(g: T.Group, x: number, z: number, h: number, seat: M, legs: M, turn: number) {
  const s = new T.Group()
  s.position.set(x, 0, z)
  s.rotation.y = turn
  g.add(s)
  rbox(s, .27, .035, .27, seat, 0, h, 0, .008)
  // Apron boards under the seat, pegged heads on top and a worn foot pad under each leg.
  for (const d of [-1, 1]) { rbox(s, .2, .045, .016, legs, 0, h - .04, d * .105, .003); rbox(s, .016, .045, .2, legs, d * .105, h - .04, 0, .003) }
  for (const dx of [-1, 1]) for (const dz of [-1, 1]) { rbox(s, .016, .003, .016, legs, dx * .105, h + .0185, dz * .105, .001); rbox(s, .04, .008, .04, flat('#3a2a1c', .9), dx * .105, .004, dz * .105, .002) }
  for (const dx of [-1, 1]) for (const dz of [-1, 1]) rbox(s, .034, h - .01, .034, legs, dx * .105, (h - .02) / 2, dz * .105, .005)
  for (const d of [-1, 1]) { rbox(s, .21, .028, .018, legs, 0, h * .36, d * .105, .003); rbox(s, .018, .028, .21, legs, d * .105, h * .5, 0, .003) }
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
  const wood = worn('#5a2c18', 41, .45), ochre = worn('#b9881c', 42, .3, .1), card = worn('#9a7748', 43, .9), steel = worn('#a8a89e', 44, .28, .8)
  const lilac = ['#d8a6cf', '#eac6e0', '#c98cc4', '#f0dcea', '#b98ac2']
  tableAt(g, .62, .4, h, wood, .1, -.1)
  stoolAt(g, -.33, .14, .44, ochre, wood, .25)
  stoolAt(g, .06, .25, .36, wood, wood, -.15)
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
  rbox(g, .02, .16, .03, flat('#a82018', .5), .075, h + .1, -.11).rotation.z = .08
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
  // Carton of bought paper on the floor behind the stools.
  const blue = printed(256, 192, c => {
    c.fillStyle = '#d6d2c4'; c.fillRect(0, 0, 256, 192); c.fillStyle = '#1f4f9c'; c.fillRect(0, 20, 256, 60); c.fillStyle = '#fff'; c.font = 'bold 36px sans-serif'; c.fillText('SUN HING', 30, 62)
    c.fillStyle = '#b3241c'; c.font = 'bold 52px serif'; c.fillText('紙品', 60, 140)
  }, 51)
  rbox(g, .24, .2, .18, card, -.42, .1, -.2)
  rbox(g, .22, .18, .17, blue, -.42, .29, -.2).rotation.y = .14
  wrappers(g, 90, 52, q => [(q() - .5) * .9, .006, -.05 + q() * .45], lilac)
  return g
}

// A dried, sugared piece: lumpy, folded and a little flat.
function shrivelled(size: number, seed: number) {
  const raw = new T.IcosahedronGeometry(size, 2), at = raw.attributes.position, p = new T.Vector3(), r = random(seed)
  const a = r() * 6, b = r() * 6
  for (let i = 0; i < at.count; i++) {
    p.fromBufferAttribute(at, i)
    const n = p.clone().normalize()
    p.multiplyScalar(1 + .28 * Math.sin(n.x * 7 + a) * Math.sin(n.y * 9 + b) + .16 * Math.sin((n.z - n.x) * 13 + a))
    at.setXYZ(i, p.x * 1.2, p.y * .68, p.z * .9)
  }
  raw.computeVertexNormals()
  return raw
}

// goods-9: the long work table with a HONEY carton, a white tray of red pieces, loose wrappers and bagged stock.
function pieceTable() {
  const g = new T.Group(), r = random(209), h = .66
  const top = worn('#a5642a', 61, .35), card = worn('#d8d0ba', 62, .85), white = worn('#dcdcd2', 63, .3)
  tableAt(g, .96, .52, h, top)
  // P36's carton: cream card, the name running down a brown panel, oranges in leaf above and beside it.
  const orange = (c: CanvasRenderingContext2D, x: number, y: number, s: number) => {
    const shade = c.createRadialGradient(x - s * .3, y - s * .3, s * .1, x, y, s)
    shade.addColorStop(0, '#f4a63a'); shade.addColorStop(1, '#b8520e')
    c.fillStyle = shade; c.beginPath(); c.arc(x, y, s, 0, 7); c.fill()
    c.fillStyle = '#3f6a26'
    for (const turn of [-.7, .5]) { c.beginPath(); c.ellipse(x + s * .7 * Math.sin(turn), y - s * 1.05, s * .5, s * .2, turn, 0, 7); c.fill() }
  }
  const side = (text: boolean) => printed(512, 280, (c, q) => {
    c.fillStyle = '#e4dabd'; c.fillRect(0, 0, 512, 280)
    if (text) {
      c.save(); c.translate(256, 140); c.rotate(-.02)
      c.fillStyle = '#5a3212'; c.fillRect(-178, -54, 356, 108)
      c.strokeStyle = '#d8b25a'; c.lineWidth = 5; c.strokeRect(-170, -46, 340, 92)
      c.fillStyle = '#f2d98a'; c.font = '900 88px Georgia, serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('HONEY', 0, 4, 320)
      c.restore()
      orange(c, 54, 92, 34); orange(c, 80, 190, 44); orange(c, 44, 236, 24); orange(c, 462, 206, 30)
      c.fillStyle = '#8c2416'; c.textAlign = 'center'; c.font = 'bold 34px "KaiTi",serif'; c.fillText('\u{9999}\u{6a59}\u{871c}\u{7cd6}', 272, 46)
      c.font = 'bold 22px Arial'; c.fillText('PURE BEE PRODUCT  12 x 1 LB', 272, 246)
    } else { orange(c, 256, 140, 66); orange(c, 190, 186, 40) }
    c.strokeStyle = '#9a8a66'; c.lineWidth = 4; c.strokeRect(4, 4, 504, 272)
    for (let i = 0; i < 70; i++) { c.fillStyle = `rgba(110,80,40,${q() * .1})`; c.beginPath(); c.ellipse(q() * 512, q() * 280, 2 + q() * 22, 2 + q() * 10, q() * 3, 0, 7); c.fill() }
  }, 64)
  const honey = new T.Group()
  honey.position.set(.2, h, -.08)
  honey.rotation.y = -1.02
  g.add(honey)
  const ends = side(false)
  const faces = [ends, ends, card, card, side(true), side(false)]
  const boxShape = new T.BoxGeometry(.44, .24, .2)
  const b = new T.Mesh(boxShape, faces)
  b.position.y = .12
  b.castShadow = b.receiveShadow = true
  honey.add(b)
  rbox(honey, .44, .008, .2, card, 0, .243, 0, .002)
  const oranges = printed(256, 128, c => { c.fillStyle = '#d9cfb4'; c.fillRect(0, 0, 256, 128); c.fillStyle = '#7a3416'; c.fillRect(8, 8, 150, 26); c.fillStyle = '#d4701c'; c.beginPath(); c.arc(196, 62, 42, 0, 7); c.fill(); c.fillStyle = '#3d6a2a'; c.fillRect(184, 12, 34, 14) }, 65)
  mesh(honey, new T.PlaneGeometry(.43, .19), oranges, 0, .249, 0).rotation.x = -Math.PI / 2
  // White enamel tray heaped with red preserved pieces.
  const t = tray(g, .34, .25, white, -.16, h, .09, .16)
  const piece = shrivelled(.0135, 661), little = shrivelled(.012, 662)
  many(t, piece, flat('#ffffff', .42), 300, at => {
    const x = (r() - .5) * .28, z = (r() - .5) * .19
    at.position.set(x, .014 + r() * .032 * (1 - Math.abs(x) * 5), z)
    at.rotation.set(r() - .5, r() * 6, r() - .5)
    at.scale.set(.7 + r() * .7, .6 + r() * .5, .7 + r() * .5)
  }, ['#8e2a12', '#a8421a', '#6a180c', '#b8602a', '#7c2e10'], r)
  const back = tray(g, .28, .2, worn('#9a9a92', 66, .3, .7), -.19, h, -.17, -.05)
  many(back, little, flat('#ffffff', .4), 110, at => { at.position.set((r() - .5) * .23, .015 + r() * .016, (r() - .5) * .15); at.rotation.set(r(), r() * 6, r()) }, ['#5e2410', '#7a2c14', '#48180a'], r)
  const pale = ['#f0ece4', '#e8d8dc', '#dcc0cc', '#f6f4ee']
  wrappers(g, 520, 67, q => { const a = q() * 6.28, d = Math.sqrt(q()); return [.0 + Math.cos(a) * d * .11, h + .008 + q() * .07 * (1 - d), .02 + Math.sin(a) * d * .15] }, pale)
  // Loose squares of paper at the front, and cut scraps.
  for (const [x, z, turn, w] of [[.3, .17, .1, .17], [.08, .19, .5, .09], [.06, .2, -.2, .085], [-.02, .22, .9, .07]]) rbox(g, w, .004, w * .72, flat('#e8e4d6', .75), x, h + .003 + r() * .006, z, .001).rotation.y = turn
  // Bagged stock stood at the back.
  const film = new T.MeshStandardMaterial({ color: '#e4dad8', roughness: .18, transparent: true, opacity: .6 })
  mesh(g, sackShape(.15, .2, .12, 68), film, -.015, h + .1, -.16)
  wrappers(g, 260, 69, q => [-.015 + (q() - .5) * .11, h + .02 + q() * .17, -.16 + (q() - .5) * .08], pale)
  // Two clear bags of finished sweets thrown on top of the carton, the film slack round them.
  for (const [x, y, w, turn, seed] of [[.17, h + .29, .24, -.3, 71], [.25, h + .36, .17, .5, 72]] as const) {
    const bag = new T.Group()
    bag.position.set(x, y, -.15); bag.rotation.set(.08, turn, (seed % 2 ? -1 : 1) * .1)
    g.add(bag)
    wrappers(bag, seed === 71 ? 240 : 140, seed + 9, q => { const a = q() * 6.28, d = Math.sqrt(q()); return [Math.cos(a) * d * w * .4, (q() - .5) * .05 * (1 - d * .7), Math.sin(a) * d * .065] }, pale)
    mesh(bag, sackShape(w, .085, .18, seed), film, 0, 0, 0)
  }
  // A square biscuit tin of wrappers waiting at the back.
  const tin = squareTin()
  tin.position.set(-.38, h + .1, -.17); tin.rotation.y = .16
  g.add(tin)
  return g
}

// goods-12: a dropped radio lying back among wrappers, a red tub rim and a round wooden lid, after P32.
function radio() {
  const g = new T.Group(), r = random(212)
  const shell = worn('#211b1a', 81, .2, .2, '#000000', '#7a6a58'), chrome = worn('#a9a69c', 82, .26, .85), dark = flat('#0b0908', .5)
  const set = new T.Group()
  set.position.set(0, .048, 0)
  set.rotation.set(-.38, .55, -.07)
  g.add(set)
  rbox(set, .34, .21, .15, shell, 0, .105, -.03, .024)
  // The speaker takes most of the face: a bright moulded surround, deep slats, two ribs and one round boss.
  rbox(set, .296, .136, .008, chrome, -.004, .082, .046, .014)
  rbox(set, .276, .118, .008, dark, -.004, .082, .048, .008)
  for (let i = 0; i < 11; i++) rbox(set, .268, .0046, .006, chrome, -.004, .03 + i * .0104, .054, .0016).rotation.x = .35
  for (const x of [-.072, .068]) rbox(set, .007, .116, .008, shell, x, .082, .056, .002)
  mesh(set, new T.CylinderGeometry(.027, .03, .014, 32), chrome, -.004, .082, .058).rotation.x = Math.PI / 2
  mesh(set, new T.CylinderGeometry(.018, .019, .018, 32), shell, -.004, .082, .062).rotation.x = Math.PI / 2
  mesh(set, new T.SphereGeometry(.007, 16, 10), chrome, -.004, .082, .071)
  mesh(set, new T.CylinderGeometry(.0085, .0095, .016, 18), shell, -.004, .016, .048).rotation.x = Math.PI / 2
  // The carrying slot moulded under the top, with a bright strip along its lip, and a lifted bar above it.
  rbox(set, .24, .034, .008, dark, -.004, .176, .044, .012)
  rbox(set, .26, .006, .012, chrome, -.004, .155, .048, .002)
  tube(set, [[-.12, .192, .02], [-.104, .214, .034], [0, .22, .038], [.104, .214, .034], [.12, .192, .02]], .0105, shell)
  // Side cheek: a ribbed panel, the tuning wheel standing proud of it and a jack.
  rbox(set, .006, .16, .11, dark, .171, .1, -.028, .002)
  mesh(set, new T.CylinderGeometry(.03, .03, .012, 28), chrome, .176, .13, -.02).rotation.z = Math.PI / 2
  for (let i = 0; i < 6; i++) rbox(set, .004, .003, .09, shell, .175, .04 + i * .01, -.028, .001)
  mesh(set, new T.TorusGeometry(.006, .0022, 6, 16), chrome, .175, .1, .016).rotation.y = Math.PI / 2
  const rim = mesh(g, new T.TorusGeometry(.1, .022, 12, 44), worn('#8e1c14', 84, .35), -.25, .075, -.05)
  rim.rotation.set(-1.15, .3, 0)
  mesh(g, new T.CylinderGeometry(.155, .15, .035, 40), worn('#96652a', 85, .55), .08, .17, -.17).rotation.set(1.0, 0, -.25)
  for (const k of [.04, .07, .1, .13]) mesh(g, new T.TorusGeometry(k, .0025, 5, 40), worn('#6e4718', 86, .6), .08, .185, -.15).rotation.set(1.0 - Math.PI / 2, 0, -.25)
  // Spilt wrappers heaped round and under it: crumpled printed papers and twists of bright foil.
  const print = map(256, 256, (c, q) => {
    c.fillStyle = '#d8d2cc'; c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 26; i++) {
      c.fillStyle = ['#8a5a9a', '#b83024', '#2c4a80', '#c89a30', '#f2ece2', '#5a4a5a', '#3a6a4a'][i % 7]
      c.save(); c.translate(q() * 256, q() * 256); c.rotate(q() * 3)
      c.fillRect(0, 0, 40 + q() * 90, 16 + q() * 44)
      c.restore()
    }
  }, 87)
  const scrap = new T.PlaneGeometry(.095, .07, 6, 5), p = scrap.attributes.position
  for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) * (.8 + r() * .4), p.getY(i) * (.8 + r() * .4), (r() - .5) * .022)
  scrap.computeVertexNormals()
  const paper = new T.MeshStandardMaterial({ map: print, roughness: .45, side: T.DoubleSide })
  const clear = (x: number, z: number) => z > -.02 && Math.abs(x) < .2
  many(g, scrap, paper, 150, at => {
    const x = (r() - .5) * .66, z = -.2 + r() * .44
    at.position.set(x, .006 + r() * (clear(x, z) ? .028 : .07), z)
    at.rotation.set(-Math.PI / 2 + (r() - .5) * .9, (r() - .5) * .9, r() * 6)
    at.scale.setScalar(.4 + r() * .6)
  }, ['#ffffff', '#e8d4ee', '#cfc4bc', '#f4e4c8', '#a89a98'], r)
  many(g, new T.OctahedronGeometry(.011).scale(2, .6, .8), flat('#ffffff', .25, .4), 130, at => {
    const x = (r() - .5) * .62, z = -.18 + r() * .42
    at.position.set(x, .008 + r() * (clear(x, z) ? .03 : .075), z)
    at.rotation.set((r() - .5) * 2, r() * 6, (r() - .5) * 2)
    at.scale.setScalar(.5 + r() * .7)
  }, ['#b9a4c8', '#e8e4dc', '#c04a30', '#c8a040', '#7a5a8a'], r)
  return g
}

export function laneStudyGoods() {
  const root = new T.Group()
  // [maker, x, z, turn]: turn 0 faces south from the north wall, PI faces north from the south wall.
  for (const [make, x, z, turn, id] of [
    [fishBalls, 18.05, 11.45, Math.PI, 'shop-fishball-basket'], [cylinders, 10.1, 11.42, Math.PI, 'shop-meat-drum'],
    [deskPhones, 10.2, 5.37, 0, 'shop-phone-desk'], [stoolSet, 22.33, 11.5, Math.PI, 'shop-wrapping-stools'],
    [pieceTable, 21.3, 11.56, Math.PI, 'shop-piecework-table'], [radio, 23.24, 11.6, Math.PI, 'shop-radio-cassette'],
  ] as const) {
    const g = tag(make(), id)
    //<phone-desk
    if (id === 'shop-phone-desk') { grime(g, 307); deskExtras(g) }
    //phone-desk>
    //<piecework-table
    if (id === 'shop-piecework-table') { grime(g, 409); pieceExtras(g) }
    //piecework-table>
    //<radio-cassette
    if (id === 'shop-radio-cassette') { grime(g, 512); looseTapes(g) }
    //radio-cassette>
    settle(g)
    g.position.set(x, 0, z - (turn ? setback : 0))
    g.rotation.y = turn
    root.add(g)
  }
  return root
}
