// Furnishings copied from two more cells of public/references/arranz.jpg: the settee corner above the pink rooms
// and the bun packing room below them.
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { random, rod } from '../../../engine/objects'
import { picture, wear } from '../brothel'

type XYZ = [number, number, number]
const made = new Map<string, T.MeshLambertMaterial>()
const finish = (name: string, color: string, draw?: (c: CanvasRenderingContext2D, r: () => number) => void) => {
  if (!made.has(name)) made.set(name, new T.MeshLambertMaterial({ side: T.DoubleSide, map: picture(name.length * 37, (c, r) => {
    c.fillStyle = color
    c.fillRect(0, 0, 512, 512)
    draw?.(c, r)
    wear(c, r)
  }) }))
  return made.get(name)!
}
const grain = (name: string, color: string) => finish(name, color, (c, r) => {
  for (let i = 0; i < 200; i++) {
    c.strokeStyle = r() < .5 ? 'rgba(40,20,8,.3)' : 'rgba(255,220,170,.18)'
    c.lineWidth = .5 + r() * 2
    const y = r() * 512
    c.beginPath(); c.moveTo(0, y); c.bezierCurveTo(170, y + r() * 16 - 8, 340, y + r() * 16 - 8, 512, y); c.stroke()
  }
})
const stripes = () => finish('stripes', '#d8c3b0', c => {
  for (let x = 0; x < 512; x += 64) { c.fillStyle = '#9d2f3a'; c.fillRect(x, 0, 24, 512); c.fillRect(x + 34, 0, 6, 512) }
})
const checks = () => finish('checks', '#bd7a62', c => {
  for (let i = 0; i < 512; i += 64) { c.fillStyle = 'rgba(90,30,25,.45)'; c.fillRect(i, 0, 10, 512); c.fillRect(0, i, 512, 10) }
})

const add = (g: T.Object3D, geometry: T.BufferGeometry, material: T.Material, at: XYZ) => {
  const mesh = new T.Mesh(geometry, material)
  mesh.position.set(...at)
  g.add(mesh)
  return mesh
}
const block = (g: T.Object3D, at: XYZ, size: XYZ, material: T.Material, soft = .008) =>
  add(g, new RoundedBoxGeometry(...size, 2, Math.min(soft, ...size.map(v => v * .45))), material, at)
const tube = (g: T.Object3D, points: XYZ[], radius: number, material: T.Material) =>
  add(g, new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p))), points.length * 8, radius, 8), material, [0, 0, 0])
// A cushion, dimpled and sagging a little.
function cushion(g: T.Object3D, at: XYZ, size: XYZ, material: T.Material) {
  const geometry = new RoundedBoxGeometry(...size, 6, Math.min(.05, size[1] * .45, size[2] * .45)), p = geometry.attributes.position
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i)
    if (y > 0) p.setY(i, y - .018 * Math.cos(x / size[0] * 9) ** 2 * Math.cos(z / size[2] * 3) + .007 * Math.sin(x * 23 + z * 31))
  }
  geometry.computeVertexNormals()
  return add(g, geometry, material, at)
}

// A wooden settee with bent ends and a slatted back. 1.44 wide, its back to -Z.
function settee() {
  const g = new T.Group(), wood = grain('redwood', '#7c4330'), w = 1.4
  for (const x of [-w / 2, w / 2]) {
    tube(g, [[x, 0, .27], [x, .36, .28], [x, .6, .2], [x, .66, 0], [x, .76, -.17], [x, 1.0, -.26]], .028, wood)
    tube(g, [[x, 0, -.26], [x, .5, -.27], [x, 1.0, -.26]], .028, wood)
    rod(g, [x, .34, -.27], [x, .34, .28], .022, wood, 8)
    for (const z of [-.1, .07]) rod(g, [x, .34, z], [x, z < 0 ? .7 : .62, z], .012, wood, 6)
  }
  block(g, [0, .34, .26], [w, .06, .04], wood)
  block(g, [0, .34, -.25], [w, .06, .04], wood)
  tube(g, [[-w / 2, 1, -.26], [-w / 4, 1.05, -.27], [0, 1.02, -.27], [w / 4, 1.05, -.27], [w / 2, 1, -.26]], .03, wood)
  block(g, [0, .6, -.25], [w, .04, .03], wood)
  for (let i = 1; i < 11; i++) rod(g, [-w / 2 + i * w / 11, .6, -.25], [-w / 2 + i * w / 11, 1.02, -.265], .012, wood, 6)
  cushion(g, [0, .43, .01], [w - .08, .13, .5], checks())
  cushion(g, [0, .72, -.2], [w - .12, .34, .07], stripes()).rotation.x = -.1
  // Painted boards line the wall behind and boards of the same make the floor before it.
  const planks = (name: string, color: string, gap: string) => finish(name, color, (c, r) => {
    for (let x = 0; x < 512; x += 64) {
      c.fillStyle = `rgba(60,50,30,${r() * .18})`
      c.fillRect(x, 0, 64, 512)
      c.fillStyle = gap
      c.fillRect(x, 0, 4, 512)
    }
  })
  add(g, new T.PlaneGeometry(1.9, 2.45), planks('boarding', '#aab597', '#59604a'), [.02, 1.225, -.315])
  block(g, [.02, .05, -.303], [1.9, .1, .02], wood)
  add(g, new T.PlaneGeometry(1.9, 1.35).rotateX(-Math.PI / 2), planks('flooring', '#a49271', '#4e4230'), [.02, .006, .36])
  // A framed print of a flower hung over the settee, and schoolbooks left open on the boards in front.
  block(g, [-.3, 1.5, -.295], [.34, .44, .025], wood)
  add(g, new T.PlaneGeometry(.28, .38), finish('tulip', '#e4dcc4', c => {
    c.strokeStyle = '#4c6a48'; c.lineWidth = 12
    c.beginPath(); c.moveTo(256, 430); c.quadraticCurveTo(230, 330, 256, 230); c.stroke()
    c.fillStyle = '#b5434c'
    c.beginPath(); c.moveTo(190, 130); c.quadraticCurveTo(200, 250, 256, 240); c.quadraticCurveTo(312, 250, 322, 130)
    c.lineTo(290, 170); c.lineTo(256, 110); c.lineTo(222, 170); c.fill()
  }), [-.3, 1.5, -.28])
  const page = finish('page', '#e9e2cc', c => {
    c.fillStyle = 'rgba(45,35,30,.55)'
    for (let y = 60; y < 470; y += 38) c.fillRect(50, y, 260 + (y % 5) * 40, 9)
  })
  for (const [x, z, turn, cover] of [[-.42, .55, .5, '#3f6c8c'], [.05, .68, -.3, '#a5402f'], [.4, .5, 1.2, '#587a5e']] as const) {
    const book = new T.Group()
    block(book, [0, .006, 0], [.31, .008, .22], finish('cover' + cover, cover))
    for (const s of [-1, 1]) block(book, [s * .072, .018, 0], [.14, .01, .2], page).rotation.z = s * .09
    book.position.set(x, 0, z)
    book.rotation.y = turn
    g.add(book)
  }
  return g
}
// The small square table beside it, with a mug and a folded paper.
function sidetable() {
  const g = new T.Group(), wood = grain('redwood', '#7c4330')
  block(g, [0, .46, 0], [.38, .035, .34], wood)
  block(g, [0, .42, 0], [.33, .05, .29], wood)
  for (const x of [-.15, .15]) for (const z of [-.13, .13]) rod(g, [x * 1.1, 0, z * 1.1], [x, .44, z], .018, wood, 8)
  add(g, new T.CylinderGeometry(.038, .034, .09, 18, 1, true), finish('mug', '#d9d6ca'), [.09, .525, .02])
  add(g, new T.TorusGeometry(.025, .006, 6, 14), finish('mug', '#d9d6ca'), [.135, .525, .02])
  block(g, [-.06, .485, -.02], [.17, .012, .13], finish('news', '#cfc6ae', c => {
    c.fillStyle = 'rgba(40,35,30,.6)'
    c.fillRect(30, 30, 450, 60)
    for (let y = 130; y < 500; y += 26) for (const x of [30, 270]) c.fillRect(x, y, 210, 8)
  })).rotation.y = .2
  return g
}

// Golden buns in an open wooden crate, its foot at y.
function crate(g: T.Object3D, x: number, y: number, z: number, turn: number, full: boolean) {
  const c = new T.Group(), wood = grain('deal', '#a88258'), bun = finish('crust', '#d99a3c'), jitter = random(Math.round((x + z) * 90))
  block(c, [0, .012, 0], [.42, .024, .3], wood)
  for (const s of [-1, 1]) {
    for (const y2 of [.05, .115]) {
      block(c, [0, y2, s * .147], [.42, .048, .014], wood)
      block(c, [s * .207, y2, 0], [.014, .048, .29], wood)
    }
    for (const t of [-1, 1]) block(c, [s * .195, .075, t * .135], [.028, .15, .028], wood)
  }
  if (full) for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) {
    const b = add(c, new T.SphereGeometry(.047, 14, 10), bun, [-.145 + i * .097 + (jitter() - .5) * .012, .112 + jitter() * .014, -.09 + j * .09])
    b.scale.y = .68
  }
  c.position.set(x, y, z)
  c.rotation.y = turn
  g.add(c)
}
// The long table where the buns are packed, its top scrubbed pale, a crate filling and paper to hand.
function packtable() {
  const g = new T.Group(), wood = grain('deal', '#a88258'), top = grain('scrubbed', '#c3a57c')
  block(g, [0, .76, 0], [1.2, .055, .72], top, .012)
  block(g, [0, .7, 0], [1.08, .07, .6], wood)
  for (const x of [-.53, .53]) for (const z of [-.29, .29]) rod(g, [x, 0, z], [x, .74, z], .028, wood, 10)
  for (const x of [-.53, .53]) rod(g, [x, .2, -.29], [x, .2, .29], .016, wood, 8)
  rod(g, [-.53, .2, 0], [.53, .2, 0], .016, wood, 8)
  crate(g, -.28, .79, .02, .12, true)
  crate(g, .3, .79, -.14, -.25, false)
  const sheet = finish('greaseproof', '#e8e0cc')
  for (let i = 0; i < 5; i++) block(g, [.3 + i * .006, .792 + i * .004, .2], [.24, .003, .18], sheet).rotation.y = i * .09
  for (let i = 0; i < 4; i++) {
    const b = add(g, new T.SphereGeometry(.047, 14, 10), finish('crust', '#d99a3c'), [.02 + i * .075, .815, .22 - i * .05])
    b.scale.y = .68
  }
  add(g, new T.TorusGeometry(.04, .006, 6, 20).rotateX(Math.PI / 2), finish('twine', '#8a7650'), [-.02, .795, -.22])
  return g
}
// Crates waiting on the floor, two stacked.
function buncrates() {
  const g = new T.Group()
  crate(g, -.2, 0, -.08, .1, true)
  crate(g, -.19, .15, -.09, -.08, true)
  crate(g, .24, 0, .08, -.5, true)
  return g
}
// Flour sacks, slumped, stacked three high, the grade stencilled on their faces.
function floursacks() {
  const g = new T.Group()
  const cloth = (name: string, color: string) => finish(name, color, c => {
    c.fillStyle = '#7d2b26'
    c.textAlign = 'center'
    c.font = 'bold 150px serif'
    c.fillText(String.fromCharCode(0x4e19), 256, 250)
    c.font = 'bold 70px serif'
    c.fillText(String.fromCharCode(0x9eb5, 0x7c89), 256, 360)
  })
  const sack = (at: XYZ, size: XYZ, turn: number, material: T.Material) => {
    const geometry = new T.BoxGeometry(...size, 16, 16, 12), p = geometry.attributes.position
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i) / size[0] * 2, v = p.getY(i) / size[1] * 2, w = p.getZ(i) / size[2] * 2
      // Pinch the seams and let the middle belly out.
      const belly = 1 + .18 * (1 - v * v), pinch = 1 - .32 * u ** 6 - .2 * w ** 6
      p.setXYZ(i, u * size[0] / 2 * (1 - .12 * v ** 6) * (1 - .08 * w * w),
        v * size[1] / 2 * pinch + .012 * Math.sin(u * 9 + w * 6) * (1 - v * v),
        w * size[2] / 2 * belly * (1 - .14 * u ** 4))
    }
    geometry.computeVertexNormals()
    add(g, geometry, material, at).rotation.y = turn
  }
  const white = cloth('sack', '#ded7c4'), tan = cloth('sack2', '#c9b894')
  sack([-.12, .15, 0], [.46, .3, .34], .08, white)
  sack([.3, .14, .04], [.4, .28, .3], -.4, tan)
  sack([-.1, .43, -.01], [.44, .27, .32], -.14, tan)
  sack([-.13, .68, 0], [.42, .25, .3], .2, white)
  return g
}

export const drawnProps: Record<string, () => T.Object3D> = { canesettee: settee, sidetable, packtable, buncrates, floursacks }
