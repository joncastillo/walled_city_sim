// Furnishings copied from two more cells of public/references/arranz.jpg: the settee corner above the pink rooms
// and the bun packing room below them.
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { random, rod } from '../../../engine/objects'
import { picture, wear } from '../brothel'

type XYZ = [number, number, number]
const made = new Map<string, T.MeshLambertMaterial>()
const finish = (name: string, color: string, draw?: (c: CanvasRenderingContext2D, r: () => number) => void) => {
  // One sided, or a solid piece shadows itself in a checker. Only the open mug needs its inside.
  if (!made.has(name)) made.set(name, new T.MeshLambertMaterial({ side: name === 'mug' ? T.DoubleSide : T.FrontSide, map: picture(name.length * 37, (c, r) => {
    c.fillStyle = color
    c.fillRect(0, 0, 512, 512)
    draw?.(c, r)
    wear(c, r)
  }) }))
  return made.get(name)!
}
const grain = (name: string, color: string) => finish(name, color, (c, r) => {
  // Broad bands of early and late wood, a few fine lines, knots and the dark handled patches.
  for (let y = 0; y < 512; y += 24 + r() * 50) {
    c.fillStyle = r() < .5 ? `rgba(90,52,24,${.06 + r() * .1})` : `rgba(255,232,190,${.05 + r() * .08})`
    c.fillRect(0, y, 512, 8 + r() * 30)
  }
  for (let i = 0; i < 46; i++) {
    c.strokeStyle = `rgba(56,30,12,${.12 + r() * .16})`
    c.lineWidth = .8 + r() * 1.2
    const y = r() * 512
    c.beginPath(); c.moveTo(0, y); c.bezierCurveTo(170, y + r() * 18 - 9, 340, y + r() * 18 - 9, 512, y); c.stroke()
  }
  for (let i = 0; i < 5; i++) {
    const x = r() * 512, y = r() * 512
    for (let k = 3; k; k--) { c.strokeStyle = 'rgba(56,28,10,.35)'; c.beginPath(); c.ellipse(x, y, k * 7, k * 2.6, 0, 0, 7); c.stroke() }
    c.fillStyle = 'rgba(56,28,10,.6)'; c.beginPath(); c.ellipse(x, y, 6, 3, 0, 0, 7); c.fill()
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

// A baked bun: flat and pale underneath, domed and egg-glazed brown on top.
let baked: T.Material | undefined
const loaf = new T.LatheGeometry([[0, 0], [.03, 0], [.043, .006], [.048, .017], [.046, .029], [.037, .041], [.022, .049], [0, .052]]
  .map(([r, h]) => new T.Vector2(r, h)), 20)
function bun(g: T.Object3D, x: number, y: number, z: number, turn: number) {
  baked ??= new T.MeshStandardMaterial({ roughness: .38, map: picture(211, (c, r) => {
    // Down the picture is down the bun.
    const crust = c.createLinearGradient(0, 0, 0, 512)
    for (const [at, color] of [[0, '#8a4312'], [.3, '#b4661c'], [.55, '#d8993c'], [.72, '#e8c27a'], [1, '#d9b980']] as const) crust.addColorStop(at, color)
    c.fillStyle = crust
    c.fillRect(0, 0, 512, 512)
    for (let i = 0; i < 2600; i++) {
      c.fillStyle = r() < .5 ? 'rgba(90,40,8,.14)' : 'rgba(255,225,160,.14)'
      c.fillRect(r() * 512, r() * 440, 2 + r() * 6, 2 + r() * 4)
    }
  }) })
  const b = add(g, loaf, baked, [x, y, z])
  b.rotation.y = turn
  b.scale.set(1, .9 + .16 * Math.abs(Math.sin(turn * 7)), .92)
}
// Golden buns in an open wooden crate, its foot at y.
function crate(g: T.Object3D, x: number, y: number, z: number, turn: number, full: boolean | number) {
  const c = new T.Group(), wood = grain('deal', '#a88258'), jitter = random(Math.round((x + z) * 90))
  const nail = finish('nail', '#4a3a30'), liner = finish('greaseproof', '#e8e0cc')
  block(c, [0, .012, 0], [.42, .024, .3], wood)
  for (const s of [-1, 1]) {
    for (const y2 of [.05, .115]) {
      block(c, [0, y2, s * .147], [.42, .048, .014], wood, .004)
      block(c, [s * .207, y2, 0], [.014, .048, .29], wood, .004)
      for (const t of [-1, 1]) add(c, new T.SphereGeometry(.0045, 6, 4), nail, [t * .195, y2, s * .1545])
    }
    for (const t of [-1, 1]) block(c, [s * .195, .075, t * .135], [.028, .15, .028], wood)
  }
  // Lining paper, its edge turned over one end.
  block(c, [0, .026, 0], [.39, .003, .27], liner)
  block(c, [-.212, .128, .02], [.004, .03, .2], liner).rotation.z = .12
  // The baker's mark stencilled on the long side.
  add(c, new T.PlaneGeometry(.075, .042), finish('crate-mark', '#a88258', k => {
    k.fillStyle = '#7d2b26'
    k.textAlign = 'center'
    k.font = 'bold 320px serif'
    k.fillText(String.fromCharCode(0x5305), 256, 370)
  }), [.07, .05, .1555])
  // Rows of four by three, a second layer resting in the hollows of the first.
  const count = full === true ? 17 : full || 0
  for (let n = 0; n < count; n++) {
    const up = n >= 12, i = up ? (n - 12) % 3 : n % 4, j = up ? Math.floor((n - 12) / 3) : Math.floor(n / 4)
    bun(c, -.144 + (i + (up ? .5 : 0)) * .096 + (jitter() - .5) * .01, .028 + (up ? .042 : 0) + jitter() * .006,
      -.088 + (j + (up ? .5 : 0)) * .088 + (jitter() - .5) * .008, jitter() * 6)
  }
  c.position.set(x, y, z)
  c.rotation.y = turn
  g.add(c)
}
let dust: T.Material | undefined
function flourDust() {
  return dust ??= new T.MeshLambertMaterial({ transparent: true, depthWrite: false, map: picture(223, (c, r) => {
    c.clearRect(0, 0, 512, 512)
    for (let i = 0; i < 24; i++) {
      const x = 60 + r() * 392, y = 60 + r() * 392, size = 20 + r() * 50, g = c.createRadialGradient(x, y, 0, x, y, size)
      g.addColorStop(0, 'rgba(244,236,214,.3)')
      g.addColorStop(1, 'rgba(244,236,214,0)')
      c.fillStyle = g
      c.fillRect(x - size, y - size, size * 2, size * 2)
    }
    for (let i = 0; i < 1400; i++) { c.fillStyle = 'rgba(248,242,224,.5)'; c.fillRect(20 + r() * 470, 20 + r() * 470, 1 + r() * 2, 1 + r() * 2) }
  }) })
}
// The counter scale the finished crates are priced by: an enamel body, its round dial to the front, a tin pan.
function scale(g: T.Object3D, x: number, y: number, z: number) {
  const body = finish('scale-enamel', '#5f7468'), tin = finish('scale-tin', '#b4b6ae')
  block(g, [x, y + .045, z], [.13, .09, .085], body, .022)
  const face = add(g, new T.CircleGeometry(.036, 28), finish('scale-dial', '#e6e0cc', c => {
    c.strokeStyle = c.fillStyle = '#2a2420'
    for (let i = 0; i < 50; i++) {
      const a = i / 50 * Math.PI * 2, inner = i % 5 ? 210 : 180
      c.lineWidth = i % 5 ? 4 : 9
      c.beginPath(); c.moveTo(256 + Math.cos(a) * inner, 256 + Math.sin(a) * inner); c.lineTo(256 + Math.cos(a) * 236, 256 + Math.sin(a) * 236); c.stroke()
    }
    c.textAlign = 'center'
    c.font = 'bold 72px serif'
    c.fillText(String.fromCharCode(0x65a4), 256, 370)
    c.fillStyle = '#a5281e'
    c.beginPath(); c.moveTo(240, 270); c.lineTo(350, 120); c.lineTo(270, 280); c.fill()
  }), [x, y + .05, z + .0445])
  add(face, new T.TorusGeometry(.037, .004, 6, 28), tin, [0, 0, 0])
  rod(g, [x, y + .09, z], [x, y + .115, z], .009, tin, 10)
  add(g, new T.LatheGeometry([[0, 0], [.07, 0], [.088, .018], [.092, .018], [.074, -.006], [0, -.006]].map(([r, h]) => new T.Vector2(r, h)), 32), tin, [x, y + .121, z])
}
// The long table where the buns are packed, its top scrubbed pale, a crate filling and paper to hand.
function packtable() {
  const g = new T.Group(), wood = grain('deal', '#a88258'), top = grain('scrubbed', '#c3a57c')
  block(g, [0, .76, 0], [1.2, .055, .72], top, .012)
  block(g, [0, .7, 0], [1.08, .07, .6], wood)
  for (const x of [-.53, .53]) for (const z of [-.29, .29]) rod(g, [x, 0, z], [x, .74, z], .028, wood, 10)
  for (const x of [-.53, .53]) rod(g, [x, .2, -.29], [x, .2, .29], .016, wood, 8)
  rod(g, [-.53, .2, 0], [.53, .2, 0], .016, wood, 8)
  crate(g, -.28, .788, .02, .12, true)
  crate(g, .3, .788, -.14, -.25, 6)
  // Squares of paper to wrap with, a little askew, and buns waiting beside them.
  const sheet = finish('greaseproof', '#e8e0cc')
  for (let i = 0; i < 7; i++) block(g, [.16 + i * .003, .789 + i * .0022, .21], [.21, .002, .17], sheet, 0).rotation.y = i * .05 - .1
  for (let i = 0; i < 5; i++) bun(g, -.18 + i % 3 * .098 + Math.floor(i / 3) * .05, .787, .2 + Math.floor(i / 3) * .09, i * 1.9)
  // A day's knocks: paler scrubbed rings and flour across the top.
  add(g, new T.PlaneGeometry(1.14, .66).rotateX(-Math.PI / 2), flourDust(), [0, .7885, 0])
  scale(g, .47, .787, .22)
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
// Coarse crisscross jute, raised thread by thread.
let jute: T.Texture | undefined
const weave = () => {
  if (!jute) {
    jute = picture(227, (c, r) => {
      c.fillStyle = '#404040'
      c.fillRect(0, 0, 512, 512)
      for (let y = 0; y < 512; y += 8) for (let x = 0; x < 512; x += 8) {
        const over = (x + y) / 8 % 2
        c.fillStyle = `rgb(${[0, 1, 2].map(() => 150 + Math.round(r() * 20)).join()})`
        c.fillRect(x + (over ? 1 : 0), y + (over ? 0 : 1), over ? 6 : 8, over ? 8 : 6)
      }
    })
    jute.colorSpace = T.NoColorSpace
    jute.repeat.set(2, 2)
  }
  return jute
}
// Flour sacks, slumped, stacked three high, the grade stencilled on their faces.
function floursacks() {
  const g = new T.Group()
  const cloth = (name: string, color: string) => {
    const material = finish(name, color, (c, r) => {
      // Slubbed threads both ways, then the print, then the flour rubbed over both.
      for (let i = 0; i < 512; i += 6) {
        c.fillStyle = `rgba(92,68,36,${.08 + r() * .2})`
        c.fillRect(i, 0, 2, 512)
        c.fillStyle = `rgba(92,68,36,${.08 + r() * .2})`
        c.fillRect(0, i, 512, 2)
      }
      c.fillStyle = 'rgba(125,43,38,.88)'
      c.textAlign = 'center'
      c.font = 'bold 150px serif'
      c.fillText(String.fromCharCode(0x4e19), 256, 250)
      c.font = 'bold 70px serif'
      c.fillText(String.fromCharCode(0x9eb5, 0x7c89), 256, 360)
      c.strokeStyle = 'rgba(125,43,38,.7)'
      c.lineWidth = 8
      c.strokeRect(106, 92, 300, 304)
      for (let i = 0; i < 40; i++) {
        const x = r() * 512, y = r() * 512, size = 20 + r() * 60, dusted = c.createRadialGradient(x, y, 0, x, y, size)
        dusted.addColorStop(0, `rgba(246,240,224,${.1 + r() * .25})`)
        dusted.addColorStop(1, 'rgba(246,240,224,0)')
        c.fillStyle = dusted
        c.fillRect(x - size, y - size, size * 2, size * 2)
      }
    })
    material.bumpMap = weave()
    material.bumpScale = 2.2
    return material
  }
  const stitch = finish('twine', '#8a7650')
  const sack = (at: XYZ, size: XYZ, turn: number, material: T.Material) => {
    const geometry = new T.BoxGeometry(...size, 24, 20, 16), p = geometry.attributes.position
    const shape = (u: number, v: number, w: number): XYZ => {
      // Pinch the seams and let the middle belly out; creases run in from the sewn ends.
      const belly = 1 + .18 * (1 - v * v), pinch = 1 - .42 * u ** 8 - .14 * w ** 6
      const crease = (.008 * Math.sin(v * 11 + u * 3) * u ** 4 + .004 * Math.sin(u * 17 + w * 9)) * (1 - w ** 6 * .5)
      return [u * size[0] / 2 * (1 - .12 * v ** 6) * (1 - .1 * w * w * w * w),
        v * size[1] / 2 * pinch + .012 * Math.sin(u * 9 + w * 6) * (1 - v * v) - .012 * Math.max(0, -v) * (1 - u * u),
        w * size[2] / 2 * belly * (1 - .2 * u ** 4) + crease]
    }
    for (let i = 0; i < p.count; i++) p.setXYZ(i, ...shape(p.getX(i) / size[0] * 2, p.getY(i) / size[1] * 2, p.getZ(i) / size[2] * 2))
    geometry.computeVertexNormals()
    const one = new T.Group()
    add(one, geometry, material, [0, 0, 0])
    // The sewn mouth at each end: a flat hem standing proud, its corners out as ears, and the running stitch.
    for (const s of [-1, 1]) {
      block(one, [s * size[0] * .505, 0, 0], [.022, size[1] * .5, size[2] * .9], material, .01)
      for (let k = 0; k < 11; k++) {
        rod(one, [s * (size[0] * .505 + .012), -.008, (k / 11 - .47) * size[2] * .86], [s * (size[0] * .505 + .012), .008, (k / 11 - .43) * size[2] * .86], .0022, stitch, 4)
      }
    }
    one.position.set(...at)
    one.rotation.y = turn
    g.add(one)
  }
  const white = cloth('sack', '#cfc3a6'), tan = cloth('sack2', '#b39a6e')
  sack([-.12, .14, 0], [.46, .3, .34], .08, white)
  sack([.3, .13, .04], [.4, .28, .3], -.4, tan)
  sack([-.1, .4, -.01], [.44, .27, .32], -.14, tan)
  sack([-.13, .645, 0], [.42, .25, .3], .2, white)
  return g
}

export const drawnProps: Record<string, () => T.Object3D> = { canesettee: settee, sidetable, packtable, buncrates, floursacks }
