// Lucky papers that hang on shop and home walls: the diamond fuk paper with its incense shelf, a framed blessing card
// and red-ink paper slips. Metres; each faces +Z with the wall behind it at z 0. The lettering comes from the picture
// files beside this module (guide.mjs draws the flat guides).
import * as T from 'three'
import { box, random, rod, wire } from '../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { glossy } from '../../../materials/shop-reflection'
import { frameBrass, mouldedFrame } from './frame'
import { knotTassel, silkCord } from './tassel'
import fukPicture from './fuk.webp?url'
import blessingPicture from './blessing.webp?url'
import slipsPicture from './ink-slips.webp?url'

const pictures = new Map<string, T.MeshStandardMaterial>()
function printed(url: string, roughness = .82, ownLight = .04) {
  let made = pictures.get(url)
  if (!made) {
    const map = new T.TextureLoader().load(url)
    map.colorSpace = T.SRGBColorSpace
    map.anisotropy = 8
    // The rooms these hang in are dim: a trace of its own light keeps the lettering legible.
    pictures.set(url, made = new T.MeshStandardMaterial({ map, roughness, side: T.DoubleSide,
      emissive: '#ffffff', emissiveMap: map, emissiveIntensity: ownLight }))
  }
  return made
}

// A thin sheet with real shape: cockled where the paste dried, its edges not quite straight. `lift` says how far a
// point (u, v from -.5 to .5) stands off the wall; `uv` says which part of the picture it shows.
function sheet(w: number, h: number, seed: number, lift: (u: number, v: number) => number, uv?: (x: number, y: number) => [number, number]) {
  const shape = new T.PlaneGeometry(w, h, 16, 24), at = shape.attributes.position, map = shape.attributes.uv, r = random(seed)
  for (let i = 0; i < at.count; i++) {
    const u = at.getX(i) / w, v = at.getY(i) / h
    let x = u * w, y = v * h
    if (Math.abs(u) > .499) x += (r() - .5) * .0024
    if (Math.abs(v) > .499) y += (r() - .5) * .0024
    at.setXYZ(i, x, y, .0014 + .0007 * Math.sin(u * 23 + v * 9 + seed) * Math.sin(v * 17 - u * 5) + lift(u, v))
    if (uv) map.setXY(i, ...uv(x, y))
  }
  shape.computeVertexNormals()
  return shape
}

// The soft shade a sheet or frame throws on the wall just below it.
let shade: T.MeshBasicMaterial | undefined
function shadow(g: T.Object3D, w: number, h: number, drop: number, turn = 0) {
  shade ??= new T.MeshBasicMaterial({ transparent: true, depthWrite: false, map: canvasMap(64, 64, c => {
    c.filter = 'blur(4px)'
    c.fillStyle = 'rgba(0,0,0,.5)'
    c.fillRect(8, 8, 48, 48)
  }) })
  const m = new T.Mesh(new T.PlaneGeometry(w * 64 / 48, h * 64 / 48), shade)
  m.position.set(.003, -drop, .0002)
  m.rotation.z = turn
  g.add(m)
}

// A square of red paper pasted up on its corner; `side` is the square's edge. The lowest corner has come unstuck.
export function fukPaper(side = .19) {
  const g = new T.Group(), diagonal = side * Math.SQRT2
  const turned = sheet(side, side, 41, (u, v) => {
    // In the sheet's own axes the corner (-.5, -.5) becomes the lowest point once turned.
    const peel = Math.max(0, (-u - v - .62) / .38)
    return peel * peel * .022
  }, (x, y) => [.5 + (x - y) * Math.SQRT1_2 / diagonal, .5 + (x + y) * Math.SQRT1_2 / diagonal])
  turned.rotateZ(Math.PI / 4)
  g.add(new T.Mesh(turned, printed(fukPicture)))
  shadow(g, side, side, .009, Math.PI / 4)
  // Brass drawing pins hold the other three corners, each with a little rust bled into the paper round it.
  const brass = glossy({ color: '#a98d4a' }, .5)
  const rust = new T.MeshStandardMaterial({ color: '#4a2412', roughness: .9, transparent: true, opacity: .45, depthWrite: false })
  // A shallow domed head, its rim on the paper.
  const head = new T.SphereGeometry(.0064, 18, 5, 0, Math.PI * 2, 0, Math.PI / 3).translate(0, -.0032, 0).rotateX(Math.PI / 2)
  for (const [x, y, tipX, tipY] of [[0, 1, .08, -.05], [-1, 0, -.04, -.14], [1, 0, .11, .09]]) {
    const at = [x * (diagonal / 2 - .012), y * (diagonal / 2 - .012)]
    const stain = new T.Mesh(new T.CircleGeometry(.0074, 14), rust)
    stain.position.set(at[0] + .0006, at[1] - .0016, .00235)
    stain.scale.y = 1.2
    const pin = new T.Mesh(head, brass)
    pin.position.set(at[0], at[1], .0022)
    // None was pushed in quite square.
    pin.rotation.set(tipX, tipY, 0)
    g.add(stain, pin)
  }
  return g
}

// The paint and board of the incense shelf, made once.
let censer: T.Material | undefined, plank: T.Material | undefined, soot: T.Material | undefined
function shelfPaints() {
  // A tin painted red with two gold bands: chipped to the metal, rusting from the foot, smoked at the lip.
  censer ??= glossy({ side: T.DoubleSide, map: canvasMap(256, 96, c => {
    const r = random(61)
    c.fillStyle = '#8d2a1e'
    c.fillRect(0, 0, 256, 96)
    c.fillStyle = '#b4924c'
    for (const y of [17, 72]) c.fillRect(0, y, 256, 5)
    for (let i = 0; i < 110; i++) {
      const low = i % 3 > 0, x = r() * 256, y = low ? 96 - r() * r() * 30 : r() * 96
      c.fillStyle = i % 7 ? '#5a2c12b0' : '#aaa290'
      c.fillRect(x, y, 1 + r() * (low ? 7 : 3), 1 + r() * 3)
    }
    const smoke = c.createLinearGradient(0, 0, 0, 30)
    smoke.addColorStop(0, 'rgba(20,14,8,.75)')
    smoke.addColorStop(1, 'rgba(20,14,8,0)')
    c.fillStyle = smoke
    c.fillRect(0, 0, 256, 30)
    // The soldered side seam.
    c.fillStyle = '#2a140c'
    c.fillRect(126, 0, 2, 96)
    c.fillStyle = '#c0a890'
    c.fillRect(128, 0, 1, 96)
  }) }, .3)
  // A dark offcut of board: grain, scorch specks and a film of fallen ash round the tin.
  plank ??= new T.MeshStandardMaterial({ roughness: .75, map: canvasMap(256, 128, c => {
    const r = random(62)
    c.fillStyle = '#5b4330'
    c.fillRect(0, 0, 256, 128)
    for (let i = 0; i < 90; i++) {
      c.fillStyle = i % 3 ? '#2a1a0c60' : '#9a7a5238'
      c.fillRect(r() * 256 - 40, r() * 128, 30 + r() * 150, .7 + r() * 2)
    }
    for (let i = 0; i < 700; i++) {
      const near = i % 2, x = near ? 128 + (r() - .5) * r() * 190 : r() * 256, y = r() * 128
      c.fillStyle = i % 9 ? '#bcb6a650' : '#140c06a0'
      c.fillRect(x, y, 1 + r() * 2.5, 1 + r() * 2)
    }
  }) })
  // Years of smoke on the wall: widest and faintest at the top.
  soot ??= new T.MeshBasicMaterial({ transparent: true, depthWrite: false, map: canvasMap(128, 256, c => {
    const r = random(63)
    for (let i = 0; i < 70; i++) {
      const up = r(), x = 64 + (r() - .5) * (18 + up * 62), y = 232 - up * 190, reach = 10 + up * 18 + r() * 8
      const blot = c.createRadialGradient(x, y, 0, x, y, reach)
      blot.addColorStop(0, 'rgba(14,9,4,' + (.11 * (1 - up * .75)).toFixed(3) + ')')
      blot.addColorStop(1, 'rgba(14,9,4,0)')
      c.fillStyle = blot
      c.fillRect(x - reach, y - reach, reach * 2, reach * 2)
    }
  }) })
  return { censer, plank, soot }
}

// A little bracket shelf with a tin of burnt-down joss sticks, to stand under a lucky paper. Origin at the shelf top.
export function jossShelf() {
  const g = new T.Group(), r = random(77), paint = shelfPaints()
  const rim = glossy({ color: '#8f8770' }, .5), iron = glossy({ color: '#35302a' }, .25)
  const ash = new T.MeshStandardMaterial({ color: '#9a958a', roughness: 1 }), paste = new T.MeshStandardMaterial({ color: '#8a6a3a', roughness: 1 })
  const dyed = new T.MeshStandardMaterial({ color: '#a5321f', roughness: .8 })
  const smoke = new T.Mesh(new T.PlaneGeometry(.15, .3), paint.soot)
  smoke.position.set(0, .2, .0004)
  g.add(smoke)
  shadow(g, .172, .04, .03)
  box(g, [0, -.007, .037], [.18, .014, .074], paint.plank)
  for (const x of [-.065, .065]) {
    rod(g, [x, -.058, .003], [x, -.014, .056], .0035, iron, 6)
    box(g, [x, -.037, .0022], [.01, .056, .0024], iron)
    // Screw heads above and below the strut.
    for (const y of [-.024, -.048]) rod(g, [x, y, .003], [x, y, .0052], .0028, rim, 8)
  }
  const wall = new T.Mesh(new T.CylinderGeometry(.027, .027, .052, 28, 1, true), paint.censer)
  wall.position.set(0, .026, .038)
  // The seam is turned to one side, as a tin is set down.
  wall.rotation.y = .7
  g.add(wall)
  for (const [y, thick] of [[.0022, .0022], [.006, .0011], [.046, .0011], [.052, .0017]]) {
    const ring = new T.Mesh(new T.TorusGeometry(.0272, thick, 6, 28), rim)
    ring.position.set(0, y, .038)
    ring.rotation.x = Math.PI / 2
    g.add(ring)
  }
  // Ash heaped a little in the middle, below the lip.
  const bed = new T.Mesh(new T.SphereGeometry(.0262, 24, 5, 0, Math.PI * 2, 0, Math.PI / 2), ash)
  bed.scale.y = .2
  bed.position.set(0, .043, .038)
  g.add(bed)
  // Burnt-down sticks: bare red bamboo, a few with some brown paste and its grey ash still on top.
  for (let i = 0; i < 13; i++) {
    const x = (r() - .5) * .03, z = .038 + (r() - .5) * .026, tall = .03 + r() * .05
    const lean = [(r() - .5) * .032, (r() - .5) * .022]
    const at = (t: number): [number, number, number] => [x + lean[0] * t, .045 + tall * t, z + lean[1] * t]
    rod(g, at(0), at(1), .0009, dyed, 5)
    if (i % 3) continue
    const burnt = 1.25 + r() * .3
    rod(g, at(1), at(burnt), .0017, paste, 6)
    rod(g, at(burnt), at(burnt + .1), .0014, ash, 6)
  }
  // Fallen ash and two dropped stubs on the board.
  for (let i = 0; i < 22; i++) box(g, [(r() - .5) * .15, .0006, .012 + r() * .055], [.0015 + r() * .005, .0012, .0015 + r() * .003], ash)
  rod(g, [.036, .001, .05], [.074, .001, .061], .0009, dyed, 5)
  rod(g, [-.07, .001, .03], [-.044, .001, .064], .0009, dyed, 5)
  return g
}

// What has collected on the card and its pane: paper browned from the edges in, foxing spots, dust lying along the
// bottom of the glass and one wiped smear.
let age: T.MeshStandardMaterial | undefined
function glassGrime() {
  return age ??= new T.MeshStandardMaterial({ roughness: .9, transparent: true, depthWrite: false, map: canvasMap(256, 344, c => {
    const r = random(1989)
    for (const [x, y, dx, dy, reach, tone] of [[0, 0, 1, 0, 30, '74'], [256, 0, -1, 0, 24, '60'], [0, 0, 0, 1, 26, '48'], [0, 344, 0, -1, 64, '90']] as const) {
      const fade = c.createLinearGradient(x, y, x + dx * reach, y + dy * reach)
      fade.addColorStop(0, '#6a4618' + tone)
      fade.addColorStop(1, '#6a461800')
      c.fillStyle = fade
      c.fillRect(0, 0, 256, 344)
    }
    for (let i = 0; i < 110; i++) {
      c.fillStyle = i % 3 ? '#7a481c58' : '#4a2a1070'
      c.beginPath()
      c.arc(r() * 256, 344 - r() ** 1.7 * 344, .4 + r() ** 3 * 4, 0, 6.3)
      c.fill()
    }
    for (let i = 0; i < 900; i++) {
      c.fillStyle = '#b8a88834'
      c.fillRect(r() * 256, 344 - r() ** 3 * 46, 1 + r(), 1)
    }
    // One wipe of a sleeve has thinned the film.
    c.filter = 'blur(9px)'
    c.strokeStyle = '#e8e4d80e'
    c.lineCap = 'round'
    c.lineWidth = 30
    c.beginPath()
    c.moveTo(150, 250)
    c.quadraticCurveTo(195, 212, 232, 205)
    c.stroke()
  }) })
}

// A framed calendar card for a family's safety: dark moulded wood with a beaded brass edge, the card behind a pane,
// hung by a cord from a brass eye with a red knot and tassel below. The origin is the middle of the card; the eye is
// centred `h / 2 + .046` above it.
export function blessingCard() {
  const g = new T.Group(), w = .172, h = .232
  const card = new T.Mesh(sheet(w + .008, h + .008, 5, () => 0), printed(blessingPicture, .7))
  g.add(card)
  g.add(mouldedFrame(w, h))
  const grime = new T.Mesh(new T.PlaneGeometry(w, h), glassGrime())
  grime.position.z = .0058
  g.add(grime)
  const pane = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshPhongMaterial({ color: '#c8d8d4', transparent: true, opacity: .07,
    depthWrite: false, shininess: 120, specular: 0x777777 }))
  pane.position.z = .0065
  g.add(pane)
  const brass = frameBrass()
  // Brass pins at the mitres.
  for (const x of [-1, 1]) for (const y of [-1, 1]) rod(g, [x * (w / 2 + .013), y * (h / 2 + .013), .01], [x * (w / 2 + .013), y * (h / 2 + .013), .0165], .0028, brass, 8)
  const top = h / 2 + .02
  const ring = (radius: number, y: number, x = 0, z = 0) => {
    const m = new T.Mesh(new T.TorusGeometry(radius, .0012, 6, 14), brass)
    m.position.set(x, y, z)
    g.add(m)
  }
  // A cord knotted through two screw eyes in the top rail, drawn up to the hanging eye.
  for (const x of [-.066, .066]) {
    rod(g, [x, top - .004, 0], [x, top + .002, 0], .0013, brass, 6)
    ring(.0036, top + .0045, x)
    g.add(silkCord([[x, top + .0065, 0], [x / 2, top + .0132, 0], [0, top + .021, 0]], .0012))
    // The knotted end hangs short of the frame.
    g.add(silkCord([[x, top + .007, 0], [x * 1.06, top + .004, .003], [x * 1.09, top - .004, .006]], .0008))
  }
  ring(.006, top + .026)
  const tassel = knotTassel(brass)
  tassel.position.set(0, -top + .002, .006)
  g.add(tassel)
  return g
}

// A turned rod along X: a ball end, a neck and a collar at each side of a plain shaft.
let turned: { shape: T.BufferGeometry, wood: T.Material } | undefined
function slipRod() {
  if (!turned) {
    const end = [[0, .079], [.0045, .0778], [.0072, .0752], [.0074, .0728], [.0058, .0704], [.0038, .0692], [.0072, .0678],
      [.0072, .0656], [.0055, .0644]]
    const profile = [...end.map(([r, y]) => new T.Vector2(r, -y)), ...end.map(([r, y]) => new T.Vector2(r, y)).reverse()]
    const map = canvasMap(128, 256, c => {
      const r = random(53)
      c.fillStyle = '#5e3f24'
      c.fillRect(0, 0, 128, 256)
      for (let i = 0; i < 150; i++) {
        c.fillStyle = i % 3 ? '#2a180a66' : '#a87c4a50'
        c.fillRect(r() * 128, r() * 256 - 40, .6 + r() * 2, 30 + r() * 150)
      }
      // Dust and fly dirt.
      for (let i = 0; i < 260; i++) {
        c.fillStyle = i % 4 ? '#a89e8840' : '#140e0890'
        c.fillRect(r() * 128, r() * 256, 1 + r() * 2, 1 + r() * 2)
      }
    })
    turned = { shape: new T.LatheGeometry(profile, 14).rotateZ(Math.PI / 2), wood: glossy({ map }, .14) }
  }
  return new T.Mesh(turned.shape, turned.wood)
}

// Brown rust that has crept out round a nail and run a little way down the limewash. The nail is at the origin.
let rust: T.MeshBasicMaterial | undefined
function rustMark() {
  rust ??= new T.MeshBasicMaterial({ transparent: true, depthWrite: false, map: canvasMap(64, 128, c => {
    const r = random(91)
    const halo = c.createRadialGradient(32, 24, 1, 32, 24, 18)
    halo.addColorStop(0, 'rgba(60,28,8,.75)')
    halo.addColorStop(1, 'rgba(60,28,8,0)')
    c.fillStyle = halo
    c.fillRect(0, 0, 64, 64)
    const run = c.createLinearGradient(0, 24, 0, 124)
    run.addColorStop(0, 'rgba(78,40,12,.55)')
    run.addColorStop(1, 'rgba(78,40,12,0)')
    c.fillStyle = run
    for (let y = 24, x = 30; y < 124; y += 4) c.fillRect(x += (r() - .5) * 2.4, y, 2 + r() * 3, 4)
    // Crumbs of wash knocked out when it was driven.
    for (let i = 0; i < 22; i++) {
      c.fillStyle = 'rgba(30,22,14,.6)'
      c.fillRect(32 + (r() - .5) * 22, 24 + (r() - .5) * 20, 1 + r() * 2, 1 + r() * 2)
    }
  }) })
  const m = new T.Mesh(new T.PlaneGeometry(.03, .06), rust)
  m.position.set(0, -.019, .0004)
  return m
}

// One of three paper slips (0, 1, 2) hung from a nail on twine between two turned rods. The origin is its middle.
// The paper is pasted round both rods, and each slip hangs a little out of level from its own nail.
let fibre: { hemp: T.Material, iron: T.Material } | undefined
export function inkSlip(n: 0 | 1 | 2) {
  const g = new T.Group(), w = .13, h = .28, nail = h / 2 + .06, rodZ = .0075, wrap = .0068
  const { hemp, iron } = fibre ??= { hemp: new T.MeshStandardMaterial({ color: '#a58c60', roughness: 1 }),
    iron: glossy({ color: '#4a3020' }, .2) }
  const print = printed(slipsPicture, .9, .08)
  // The paper hangs a little slack between the rods, comes forward to pass round them and its long edges curl.
  const paper = sheet(w, h, 43 + n * 2, (u, v) => .006 * (1 - 4 * v * v) * (.4 + .2 * n) + .012 * Math.max(0, Math.abs(u) - .36) * (1 - 2 * Math.abs(v))
    + (rodZ + wrap - .0034) * Math.max(0, (Math.abs(v) - .38) / .12) ** 2)
  // A small tear in one long edge, at a different height and side on each slip.
  const at = paper.attributes.position, uv = paper.attributes.uv, side = n === 1 ? -1 : 1, tear = [-.052, .031, -.008][n]
  for (let i = 0; i < at.count; i++) {
    let x = at.getX(i)
    if (x * side > w * .49) x -= side * .007 * Math.max(0, 1 - Math.abs(at.getY(i) - tear) / .018)
    at.setX(i, x)
    uv.setX(i, (n + T.MathUtils.clamp(x / w + .5, 0, 1)) / 3)
  }
  paper.computeVertexNormals()

  // Everything below the nail swings about it. Its parts keep the slip's own coordinates.
  const swing = new T.Group(), hung = new T.Group()
  swing.position.y = nail
  swing.rotation.z = [.028, -.012, -.022][n]
  hung.position.y = -nail
  swing.add(hung)
  g.add(swing)
  const front = new T.Mesh(paper, print)
  front.position.z = .002
  hung.add(front)
  shadow(hung, w, h, .012)
  for (const e of [-1, 1]) {
    const y = e * h / 2
    const bar = slipRod()
    bar.position.set(0, y, rodZ)
    hung.add(bar)
    shadow(hung, .15, .013, .008 - y)
    // The end of the paper, turned over the rod and pasted down behind it.
    const hem = new T.CylinderGeometry(wrap, wrap, w - .002, 14, 1, true, e > 0 ? -.3 : -Math.PI, Math.PI + .3)
    hem.rotateZ(Math.PI / 2)
    const p = hem.attributes.position, m = hem.attributes.uv
    for (let i = 0; i < p.count; i++) m.setXY(i, (n + p.getX(i) / w + .5) / 3, (e > 0 ? .955 : .005) + m.getX(i) * .04)
    const sleeve = new T.Mesh(hem, print)
    sleeve.position.set(0, y, rodZ)
    hung.add(sleeve)
  }
  // Twine tied twice round the top rod just outside the paper, and drawn taut up to the nail.
  const tie = .0668, top = h / 2
  const turn = new T.TorusGeometry(.0058, .0011, 5, 14).rotateY(Math.PI / 2)
  for (const s of [-1, 1]) {
    for (const d of [-.0011, .0011]) {
      const loop = new T.Mesh(turn, hemp)
      loop.position.set(s * tie + d, top, rodZ)
      hung.add(loop)
    }
    rod(hung, [s * tie, top + .0058, rodZ], [s * .0026, nail + .0022, .009], .001, hemp, 5)
    const knot = new T.Mesh(new T.DodecahedronGeometry(.0024), hemp)
    knot.position.set(s * tie, top + .006, rodZ + .002)
    hung.add(knot)
  }
  const over = new T.Mesh(new T.TorusGeometry(.0034, .001, 5, 12, Math.PI), hemp)
  over.position.set(0, nail, .009)
  hung.add(over)
  // The loose tail of one knot hangs down past the rod.
  const end = n === 1 ? -tie : tie
  wire(hung, [[end, top + .006, rodZ + .003], [end + .003, top - .004, rodZ + .009], [end + .001, top - .022 - n * .005, rodZ + .006]], .0007, hemp)
  // A rusty nail driven in slightly downwards, its flat head standing proud of the twine.
  rod(g, [0, nail - .001, -.002], [0, nail + .0015, .0125], .0022, iron, 7)
  rod(g, [0, nail + .0014, .012], [0, nail + .0017, .0138], .0044, iron, 10)
  const mark = rustMark()
  mark.position.y += nail
  g.add(mark)
  return g
}
