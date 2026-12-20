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

export function workshopGoods(room: T.Group, kind: string) {
  seed = 29
  if (kind === 'noodle') { baskets(room); gas(room) }
  if (kind === 'cycle') { counter(room); stool(room) }
}
