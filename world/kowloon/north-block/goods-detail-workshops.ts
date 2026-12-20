import * as T from 'three'

// Stock and fittings in the noodle works and cycle shop, studied from fish-ball-factory (flat baskets),
// barbecue-meat-factory (gas cylinder, red basin), study-7 (kettle, telephone, tied papers) and city2 (stool, piecework carton).
// Room frame: the street is at -z and +x is on the viewer's left.
let seed = 29
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647

// One small mottled map per colour: grime in blotches over the base.
function worn(base: string, lines = false) {
  const c = document.createElement('canvas')
  c.width = c.height = 64
  const g = c.getContext('2d')!
  g.fillStyle = base; g.fillRect(0, 0, 64, 64)
  if (lines) for (let i = 0; i < 64; i += 4) { g.fillStyle = 'rgba(70,45,20,.35)'; g.fillRect(i, 0, 2, 64); g.fillStyle = 'rgba(255,230,180,.2)'; g.fillRect(0, i, 64, 1) }
  for (let i = 0; i < 130; i++) {
    g.fillStyle = rnd() < .7 ? `rgba(40,28,14,${.05 + rnd() * .14})` : `rgba(235,225,200,${.05 + rnd() * .12})`
    g.fillRect(rnd() * 64, 64 * Math.sqrt(rnd()), 1 + rnd() * 5, 1 + rnd() * 4)
  }
  const map = new T.CanvasTexture(c)
  map.colorSpace = T.SRGBColorSpace
  return map
}
const skin = (base: string, roughness = .7, metalness = 0, lines = false) => {
  const map = worn(base, lines)
  return new T.MeshStandardMaterial({ map, roughness, metalness, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: .07 })
}
function add(to: T.Object3D, geo: T.BufferGeometry, mat: T.Material, x = 0, y = 0, z = 0) {
  const mesh = new T.Mesh(geo, mat)
  mesh.position.set(x, y, z); to.add(mesh)
  return mesh
}
function many(to: T.Object3D, geo: T.BufferGeometry, mat: T.Material, count: number, place: (at: T.Object3D, i: number) => void) {
  const mesh = new T.InstancedMesh(geo, mat, count), at = new T.Object3D()
  for (let i = 0; i < count; i++) { at.position.set(0, 0, 0); at.rotation.set(0, 0, 0); at.scale.set(1, 1, 1); place(at, i); at.updateMatrix(); mesh.setMatrixAt(i, at.matrix) }
  mesh.computeBoundingSphere()
  to.add(mesh)
  return mesh
}
const lathe = (profile: number[][], seg = 20) => new T.LatheGeometry(profile.map(([r, y]) => new T.Vector2(r, y)), seg)
const tube = (points: number[][], r: number) => new T.TubeGeometry(new T.CatmullRomCurve3(points.map(([x, y, z]) => new T.Vector3(x, y, z))), 16, r, 6)

// Wide woven trays of fresh noodle nests on the serving counter.
function baskets(room: T.Group) {
  const bamboo = skin('#9a7440', .8, 0, true), dough = skin('#d9bc6a', .6)
  bamboo.side = T.DoubleSide
  const nest = new T.TorusKnotGeometry(.026, .006, 48, 4, 5, 8).rotateX(Math.PI / 2).scale(1, .8, 1)
  for (const [x, y, r] of [[-.5, .92, .15], [-.97, .92, .17], [-.97, .99, .16]]) {
    add(room, lathe([[0, .008], [r * .86, .008], [r, .055], [r * 1.02, .06], [r * .94, 0], [0, 0]]), bamboo, x, y, .06)
    add(room, new T.TorusGeometry(r * 1.01, .008, 6, 28).rotateX(Math.PI / 2), bamboo, x, y + .058, .06)
    many(room, nest, dough, 14, (at, i) => {
      const d = i < 5 ? r * .28 : r * .7, a = i < 5 ? i / 5 * 6.28 : i / 9 * 6.28
      at.position.set(x + Math.cos(a) * d, y + .035 + rnd() * .006, .06 + Math.sin(a) * d); at.rotation.y = rnd() * 6
    })
  }
}

// A liquefied gas cylinder for the boiler, its hose, and a red plastic wash basin.
function gas(room: T.Group) {
  const steel = skin('#5d6f78', .48, .45), red = skin('#a92a1d', .42), black = skin('#1d1c1a', .7)
  const x = .02, z = 3.0
  add(room, lathe([[0, .03], [.13, .035], [.155, .09], [.155, .48], [.135, .55], [.06, .59], [0, .595]]), steel, x, 0, z)
  add(room, new T.CylinderGeometry(.125, .125, .05, 20, 1, true), steel, x, .03, z)
  add(room, new T.CylinderGeometry(.085, .085, .09, 16, 1, true, 0, 5).rotateY(.6), steel, x, .63, z)
  add(room, new T.CylinderGeometry(.022, .028, .06, 8), skin('#8b7436', .4, .7), x, .62, z)
  add(room, new T.TorusGeometry(.156, .006, 4, 28).rotateX(Math.PI / 2), black, x, .3, z)
  add(room, tube([[x, .63, z], [x - .14, .66, z], [x - .24, .35, z + .05], [x - .2, .03, z + .2], [x - .45, .02, z + .35]], .012), black)
  const basin = [[0, .012], [.14, .014], [.19, .115], [.215, .12], [.215, .108], [.19, .1], [.14, 0], [0, 0]]
  const pan = add(room, lathe(basin, 24), red, .34, 0, 2.75)
  pan.material.side = T.DoubleSide
}

// The counter top is at .85 along the left wall.
function counter(room: T.Group) {
  const alu = skin('#a9a79c', .38, .7), y = .852
  const kettle = new T.Group()
  kettle.position.set(-1.14, y, 3.08); kettle.rotation.y = -.5
  room.add(kettle)
  add(kettle, lathe([[0, 0], [.092, .002], [.11, .03], [.108, .1], [.075, .15], [.045, .16], [0, .163]]), alu)
  add(kettle, lathe([[0, .185], [.012, .182], [.018, .17], [.006, .16]], 10), skin('#1c1a17', .5))
  add(kettle, tube([[.095, .06, 0], [.14, .09, 0], [.165, .15, 0], [.195, .165, 0]], .013), alu)
  add(kettle, tube([[-.07, .14, 0], [-.075, .215, 0], [0, .255, 0], [.07, .215, 0], [.07, .14, 0]], .008), skin('#2b2118', .55))
  // Telephone: sloped base, dial, handset across the top.
  const phone = new T.Group()
  phone.position.set(-1.16, y, 1.55); phone.rotation.y = -Math.PI / 2 + .15
  room.add(phone)
  const bake = skin('#24262a', .25)
  add(phone, new T.CylinderGeometry(.075, .115, .085, 4).rotateY(Math.PI / 4).scale(1.15, 1, 1), bake, 0, .043, 0)
  add(phone, new T.CylinderGeometry(.047, .047, .01, 20).rotateX(Math.PI / 2 - .6), skin('#b9b4a2', .4, .3), 0, .058, -.074)
  many(phone, new T.CircleGeometry(.0075, 8), bake, 10, (at, i) => {
    const a = i * .55 + .6, u = Math.sin(a) * .033
    at.position.set(Math.cos(a) * .033, .058 + u * .82 + .0035, -.074 + u * .56 - .0048); at.rotation.set(.6, Math.PI, 0, 'YXZ')
  })
  add(phone, tube([[-.11, .095, 0], [-.07, .132, 0], [0, .14, 0], [.07, .132, 0], [.11, .095, 0]], .017), bake)
  for (const s of [-1, 1]) add(phone, new T.CylinderGeometry(.031, .035, .032, 14), bake, s * .108, .098, 0)
  add(phone, tube([[.12, .09, 0], [.17, .02, .02], [.14, .005, .08], [.07, .02, .08]], .004), bake)
  // Bundles of old accounts tied with string.
  const paper = skin('#b7a37c', .9), string = skin('#6d5a34', .9)
  for (const [x, z, n, yaw] of [[-1.3, 2.05, 16, .12], [-1.28, 2.3, 9, -.2]]) {
    many(room, new T.BoxGeometry(.17, .007, .22), paper, n, (at, i) => { at.position.set(x + (rnd() - .5) * .016, y + .004 + i * .0075, z + (rnd() - .5) * .016); at.rotation.y = yaw + (rnd() - .5) * .14 })
    const h = n * .0075
    add(room, new T.BoxGeometry(.182, h + .006, .006), string, x, y + h / 2, z).rotation.y = yaw
    add(room, new T.BoxGeometry(.006, h + .006, .232), string, x, y + h / 2, z).rotation.y = yaw
  }
}

// city2: a square wooden stool and an open carton of twisted pink wrappers from piecework.
function stool(room: T.Group) {
  const wood = skin('#8a5a26', .5), x = -.92, z = .5
  add(room, new T.BoxGeometry(.26, .035, .26), wood, x, .42, z)
  many(room, new T.BoxGeometry(.03, .41, .03), wood, 4, (at, i) => at.position.set(x + (i % 2 ? .095 : -.095), .205, z + (i < 2 ? .095 : -.095)))
  for (const s of [-1, 1]) add(room, new T.BoxGeometry(.19, .025, .018), wood, x, .13, z + s * .095)
  const card = skin('#8d6c43', .9)
  add(room, new T.BoxGeometry(.3, .22, .26), card, -1.32, .11, .52).rotation.y = .1
  const open = new T.Group()
  open.position.set(x, .438, z); open.rotation.y = -.18
  room.add(open)
  add(open, new T.BoxGeometry(.23, .006, .2), card, 0, .003, 0)
  for (const s of [-1, 1]) {
    add(open, new T.BoxGeometry(.008, .1, .2), card, s * .115, .05, 0)
    add(open, new T.BoxGeometry(.23, .1, .008), card, 0, .05, s * .1)
  }
  many(open, new T.OctahedronGeometry(.018).scale(1.5, .7, .7), skin('#d58ab6', .35), 80, (at, i) => {
    at.position.set((rnd() - .5) * .19, .02 + i / 80 * .075 + rnd() * .012, (rnd() - .5) * .16); at.rotation.set(rnd() * 3, rnd() * 3, rnd() * 3)
  })
}

// P36: a printed carton of wrapped pieces and an enamel work tray, left on the flour sacks.
function piecework(room: T.Group) {
  const card = skin('#b59a68', .85), x = .93, y = 1.09, z = .9
  const face = document.createElement('canvas')
  face.width = 128; face.height = 80
  const g = face.getContext('2d')!
  g.fillStyle = '#c4a870'; g.fillRect(0, 0, 128, 80); g.fillStyle = '#8c2416'; g.fillRect(6, 6, 116, 5); g.fillRect(6, 69, 116, 5)
  g.font = '700 38px "PMingLiU", serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('\u{871c}\u{68d7}', 64, 41)
  const map = new T.CanvasTexture(face)
  map.colorSpace = T.SRGBColorSpace
  const box = new T.Group()
  box.position.set(x, y, z); box.rotation.y = .25
  room.add(box)
  add(box, new T.BoxGeometry(.24, .15, .17), card, 0, .075, 0)
  add(box, new T.PlaneGeometry(.22, .135).rotateY(Math.PI), new T.MeshStandardMaterial({ map, roughness: .8 }), 0, .075, -.087)
  for (const s of [-1, 1]) add(box, new T.BoxGeometry(.24, .003, .09), card, 0, .165, s * .12).rotation.x = -s * .5
  many(box, new T.OctahedronGeometry(.016).scale(1.4, .7, .7), skin('#d9cfae', .4), 45, (at) => {
    at.position.set((rnd() - .5) * .2, .148 + rnd() * .018, (rnd() - .5) * .13); at.rotation.set(rnd() * 3, rnd() * 3, rnd() * 3)
  })
  const white = skin('#cdd0c8', .25, .2)
  add(room, new T.BoxGeometry(.22, .012, .17), white, x - .25, y + .006, z - .02)
  add(room, new T.TorusGeometry(.1, .006, 4, 4).rotateX(Math.PI / 2).rotateY(Math.PI / 4).scale(1.55, 1, 1.2), skin('#27406b', .3), x - .25, y + .015, z - .02)
  many(room, new T.IcosahedronGeometry(.017, 0), skin('#a8501c', .4), 22, (at) => at.position.set(x - .25 + (rnd() - .5) * .17, y + .025 + rnd() * .012, z - .02 + (rnd() - .5) * .12))
}

// study-14: the red steel jerry can used for carrying water and fuel.
function jerrycan(room: T.Group) {
  const red = skin('#9e2318', .45, .35), x = .24, z = 3.3, can = new T.Group()
  can.position.set(x, 0, z); can.rotation.y = -.35
  room.add(can)
  add(can, new T.BoxGeometry(.28, .34, .12), red, 0, .17, 0)
  for (const s of [-1, 1]) for (const lean of [-1, 1]) add(can, new T.BoxGeometry(.3, .012, .006), red, 0, .17, s * .063).rotation.z = lean * .86
  for (const hx of [-.06, 0, .06]) add(can, tube([[hx - .025, .34, 0], [hx - .02, .385, 0], [hx + .02, .385, 0], [hx + .025, .34, 0]], .006), red)
  add(can, new T.CylinderGeometry(.022, .022, .06, 10), skin('#2d2c29', .5, .6), .11, .365, 0).rotation.z = -.5
}

// P39: tall glass bottles and jars of stock standing along the top of the Wah Sing cold cabinet.
function cabinetTop(room: T.Group) {
  const profile = [[0, 0], [.045, .004], [.048, .15], [.018, .2], [.016, .25], [.02, .262], [0, .262]]
  const y = 2.212, liquid = ['#7a4a14', '#3d5a2c', '#b98a2a', '#5a2412']
  const bottles = many(room, lathe(profile, 12), new T.MeshStandardMaterial({ roughness: .1, metalness: .25, transparent: true, opacity: .82 }), 11, (at, i) => {
    at.position.set(1.4 + (rnd() - .5) * .06, y, 2.0 + i * .092); at.scale.set(1, .7 + rnd() * .35, 1)
  })
  const tint = new T.Color()
  for (let i = 0; i < 11; i++) bottles.setColorAt(i, tint.set(liquid[Math.floor(rnd() * 4)]))
  many(room, new T.CylinderGeometry(.0495, .0495, .055, 12, 1, true), skin('#d8ccaa', .7), 11, (at, i) => {
    at.position.copy(new T.Vector3().setFromMatrixPosition(matrixOf(bottles, i))); at.position.y += .055
  })
}
const matrixOf = (mesh: T.InstancedMesh, i: number) => { const m = new T.Matrix4(); mesh.getMatrixAt(i, m); return m }

// P32: a discarded two-speaker radio cassette, back in use on the cycle counter.
function radioSet(room: T.Group) {
  const set = new T.Group()
  set.position.set(-1.2, .866, 2.62); set.rotation.y = -Math.PI / 2 - .12
  room.add(set)
  const shell = skin('#77756c', .4, .4), dark = skin('#191816', .6), chrome = skin('#b4b2a8', .3, .8)
  add(set, new T.BoxGeometry(.34, .16, .09), shell, 0, .08, 0)
  for (const s of [-1, 1]) {
    add(set, new T.CircleGeometry(.052, 20).rotateY(Math.PI), dark, s * .108, .07, -.046)
    for (const r of [.02, .037, .054]) add(set, new T.TorusGeometry(r, .0028, 4, 20), chrome, s * .108, .07, -.047)
  }
  add(set, new T.BoxGeometry(.085, .055, .004), dark, 0, .058, -.047)
  add(set, new T.BoxGeometry(.2, .026, .004), skin('#d6c890', .3), 0, .134, -.047)
  add(set, tube([[-.14, .16, 0], [-.12, .2, 0], [.12, .2, 0], [.14, .16, 0]], .008), dark)
  add(set, new T.CylinderGeometry(.002, .002, .3, 5), chrome, .12, .28, .02).rotation.z = -.55
}

export function workshopGoods(room: T.Group, kind: string) {
  seed = 29
  // The factory's shop centre sits .57 nearer Keung's than its machines and counter (shops.ts).
  const works = new T.Group()
  works.position.x = .57
  if (kind === 'noodle') { room.add(works); piecework(works); jerrycan(works) }
  if (kind === 'cycle') radioSet(room)
  if (kind === 'store') {
    const stock = new T.Group()
    stock.position.z = .19 // with the shop's model (original-shops.ts)
    room.add(stock)
    cabinetTop(stock)
  }
  if (kind === 'noodle') { baskets(works); gas(works) }
  if (kind === 'cycle') { counter(room); stool(room) }
}
