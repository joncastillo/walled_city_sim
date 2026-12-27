// Lucky papers that hang on shop and home walls: the diamond fuk paper with its incense shelf, a framed blessing card
// and red-ink paper slips. Metres; each faces +Z with the wall behind it at z 0. The lettering comes from the picture
// files beside this module (guide.mjs draws the flat guides).
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { box, random, rod, wire } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { glossy, laneReflection } from '../../../materials/shop-reflection'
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

// The height of the fuk paper off the wall at a point of its own square (u, v from -.5 to .5): cockled by the paste,
// with a ridge where it was folded in the shop it came from.
const fukHeight = (u: number, v: number) => .0018 + .0007 * Math.sin(u * 19 + v * 7 + 1) * Math.sin(v * 13 - u * 4)
  + .00022 * Math.sin(u * 61 - v * 23) * Math.sin(v * 47 + 2) + .0011 * Math.exp(-(((u - v * .06) / .022) ** 2))

// The square itself, cut a little unevenly, its lowest corner unstuck and rolled forward.
function fukSheet(side: number) {
  const shape = new T.PlaneGeometry(side, side, 48, 48), at = shape.attributes.position
  const fold = .052, roll = .0175
  for (let i = 0; i < at.count; i++) {
    const u = at.getX(i) / side, v = at.getY(i) / side
    // Knife cuts wander slowly; they are not torn.
    let x = u * side, y = v * side, z = fukHeight(u, v)
    if (Math.abs(u) > .499) x += .0007 * Math.sin(v * 11 + u * 9) + .00025 * Math.sin(v * 43)
    if (Math.abs(v) > .499) y += .0007 * Math.sin(u * 13 + v * 5) + .00025 * Math.sin(u * 37)
    // Past the fold line the corner (-.5, -.5) wraps round a small roller, so its pale back shows.
    const past = fold - (u + v + 1) * side * Math.SQRT1_2
    if (past > 0) {
      const turn = past / roll, back = (past - roll * Math.sin(turn)) * Math.SQRT1_2
      x += back
      y += back
      z += roll * (1 - Math.cos(turn))
    }
    at.setXYZ(i, x, y, z)
  }
  shape.computeVertexNormals()
  return shape
}

// Age on the red paper: dye faded by the tube, smoke from the incense, a damp tide, fly specks and the fold rubbed
// pale. Drawn upright as the diamond is seen, then turned into the square's own axes.
let worn: { front: T.Material, age: T.Material, back: T.Material, stain: T.Material, brass: T.Material } | undefined
function fukMaterials() {
  if (worn) return worn
  const front = printed(fukPicture).clone()
  front.side = T.FrontSide
  const age = new T.MeshStandardMaterial({ roughness: .9, transparent: true, depthWrite: false, map: canvasMap(512, 512, c => {
    const r = random(44), half = 362
    c.translate(256, 256)
    c.rotate(Math.PI / 4)
    const blot = (x: number, y: number, reach: number, color: string) => {
      const fill = c.createRadialGradient(x, y, 0, x, y, reach)
      fill.addColorStop(0, color)
      fill.addColorStop(1, color.slice(0, 7) + '00')
      c.fillStyle = fill
      c.fillRect(x - reach, y - reach, reach * 2, reach * 2)
    }
    // Uneven fading, strongest near the top, and grime settled toward the foot.
    for (let i = 0; i < 90; i++) {
      const x = (r() - .5) * half * 2, y = (r() - .5) * half * 2
      blot(x, y, 18 + r() * r() * 90, y < -40 ? '#dc9a7840' : i % 3 ? '#3a120830' : '#d8907024')
    }
    blot(0, -half, 250, '#d9a58068')
    blot(0, -half * .55, 190, '#48300c48')
    blot(20, half, 230, '#1c0c0478')
    // The edges have browned.
    c.strokeStyle = '#3814080e'
    for (let wide = 40; wide > 2; wide -= 3) {
      c.lineWidth = wide
      c.beginPath()
      c.moveTo(0, -half)
      c.lineTo(half, 0)
      c.lineTo(0, half)
      c.lineTo(-half, 0)
      c.closePath()
      c.stroke()
    }
    // A broken tide mark where damp rose from the lower edge.
    for (let x = -185; x <= 185; x += 4) {
      const y = 150 - x * .12 + Math.sin(x * .045) * 12 + (r() - .5) * 9
      blot(x, y + 7, 9 + r() * 7, '#4a28081c')
      if (r() < .7) blot(x, y, 2 + r() * 2.5, '#48240840')
    }
    // Fibres, fly dirt and flour dust.
    for (let i = 0; i < 2600; i++) {
      c.fillStyle = i % 2 ? '#f0c8a024' : '#2c080428'
      c.fillRect((r() - .5) * half * 2, (r() - .5) * half * 2, 1 + r() * 5, 1)
    }
    for (let i = 0; i < 70; i++) {
      c.fillStyle = i % 4 ? '#1c0c0699' : '#d8ccb070'
      c.beginPath()
      c.arc((r() - .5) * half * 1.7, (r() - .5) * half * 1.7, .7 + r() ** 3 * 2.6, 0, 6.3)
      c.fill()
    }
    // The fold (the square's own middle line, u near 0) has lost its dye in broken dashes.
    c.rotate(-Math.PI / 4)
    for (let y = -250; y < 250; y += 5 + r() * 16) {
      c.fillStyle = r() < .4 ? '#e8b8a050' : '#f0d8c022'
      c.fillRect(-y * .06 + (r() - .5) * 4, y, .8 + r() * 1.4, 1 + r() * 4)
    }
  }) })
  // The unprinted back: dye soaked through unevenly to a paler pink, with old paste on it.
  const back = new T.MeshStandardMaterial({ roughness: .95, side: T.BackSide, emissive: '#b8705a', emissiveIntensity: .03,
    map: canvasMap(128, 128, c => {
      const r = random(45)
      c.fillStyle = '#b46452'
      c.fillRect(0, 0, 128, 128)
      for (let i = 0; i < 700; i++) {
        c.fillStyle = i % 3 ? '#d8a88c50' : '#7a2c2050'
        c.fillRect(r() * 128, r() * 128, 1 + r() * 5, 1 + r() * 2)
      }
    }) })
  // Rust and damp bled into the paper round a pin, ragged and uneven.
  const stain = new T.MeshStandardMaterial({ roughness: .9, transparent: true, depthWrite: false, map: canvasMap(64, 64, c => {
    const r = random(46)
    for (let i = 0; i < 40; i++) {
      const x = 32 + (r() - .5) * 20, y = 34 + (r() - .5) * 20 + r() * 8, reach = 3 + r() * 9
      const fill = c.createRadialGradient(x, y, 0, x, y, reach)
      fill.addColorStop(0, 'rgba(48,20,4,.3)')
      fill.addColorStop(1, 'rgba(48,20,4,0)')
      c.fillStyle = fill
      c.fillRect(x - reach, y - reach, reach * 2, reach * 2)
    }
  }) })
  // Pressed brass gone dull, with brown tarnish and a little green.
  const brass = glossy({ map: canvasMap(64, 64, c => {
    const r = random(47)
    c.fillStyle = '#96793c'
    c.fillRect(0, 0, 64, 64)
    for (let i = 0; i < 220; i++) {
      c.fillStyle = ['#4a2c10a0', '#2a1c0880', '#c8ac6860', '#56644470'][i % 4]
      c.fillRect(r() * 64, r() * 64, 1 + r() * 7, 1 + r() * 4)
    }
  }) }, .1)
  brass.shininess = 35
  brass.specular.set('#4a4234')
  return worn = { front, age, back, stain, brass }
}

// A square of red paper pasted up on its corner; `side` is the square's edge. The lowest corner has come unstuck.
export function fukPaper(side = .19) {
  const g = new T.Group(), diagonal = side * Math.SQRT2, paint = fukMaterials()
  const shape = fukSheet(side), at = shape.attributes.position, map = shape.attributes.uv
  // The age layer keeps the square's own UVs; the print shows the diamond in the middle of its picture.
  const ageShape = shape.clone(), lifted = ageShape.attributes.position, out = ageShape.attributes.normal
  for (let i = 0; i < lifted.count; i++) lifted.setXYZ(i, lifted.getX(i) + out.getX(i) * .00035,
    lifted.getY(i) + out.getY(i) * .00035, lifted.getZ(i) + out.getZ(i) * .00035)
  for (let i = 0; i < at.count; i++) {
    const u = map.getX(i) - .5, v = map.getY(i) - .5
    map.setXY(i, .5 + (u - v) * Math.SQRT1_2 * side / diagonal, .5 + (u + v) * Math.SQRT1_2 * side / diagonal)
  }
  for (const [geometry, material] of [[shape, paint.front], [shape, paint.back], [ageShape, paint.age]] as const) {
    const m = new T.Mesh(geometry, material)
    m.rotation.z = Math.PI / 4
    g.add(m)
  }
  shadow(g, side, side, .009, Math.PI / 4)
  // Brass drawing pins hold the other three corners: a shallow pressed cap with a rolled rim, about 12 mm across.
  const head = new T.LatheGeometry([[.0049, 0], [.0062, .0003], [.0064, .0009], [.0057, .0012], [.0051, .0009],
    [.0045, .0012], [.003, .0019], [0, .0022]].map(([r, y]) => new T.Vector2(r, y)), 24).rotateX(Math.PI / 2)
  const mark = new T.PlaneGeometry(.021, .023)
  for (const [x, y, tipX, tipY] of [[0, 1, .1, -.06], [-1, 0, -.05, -.17], [1, 0, .13, .1]]) {
    const px = x * (diagonal / 2 - .012), py = y * (diagonal / 2 - .012)
    // The same point in the square's own axes, to sit on the paper's surface there.
    const z = fukHeight((px + py) * Math.SQRT1_2 / side, (py - px) * Math.SQRT1_2 / side)
    const stain = new T.Mesh(mark, paint.stain)
    stain.position.set(px + .0006, py - .0022, z + .0008)
    const pin = new T.Mesh(head, paint.brass)
    pin.position.set(px, py, z + .0012)
    // None was pushed in quite square.
    pin.rotation.set(tipX, tipY, 0)
    g.add(stain, pin)
  }
  return g
}

// The paint and board of the incense shelf, made once.
let censer: T.Material | undefined, plank: T.Material | undefined, soot: T.Material | undefined
let cinder: T.Material | undefined, dust: T.Material | undefined
function shelfPaints() {
  // A tin painted red with two gold bands: chipped to the metal, rusting from the foot, smoked at the lip.
  censer ??= glossy({ side: T.DoubleSide, map: canvasMap(512, 192, c => {
    const r = random(61)
    c.scale(2, 2)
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
    // The paint is off the rolled lip and foot, leaving dull tinplate and rust; the beads are rubbed bright.
    for (const [y, h] of [[0, 9], [89, 7]]) {
      c.fillStyle = '#6c6454'
      c.fillRect(0, y, 256, h)
      for (let i = 0; i < 260; i++) {
        c.fillStyle = ['#5a2a0c90', '#2a1a0c70', '#9a907870'][i % 3]
        c.fillRect(r() * 256, y + r() * h, 1 + r() * 7, 1 + r() * 2)
      }
    }
    for (const y of [27, 67]) for (let i = 0; i < 90; i++) {
      c.fillStyle = '#b8ac9480'
      c.fillRect(r() * 256, y + r() * 2, 1 + r() * 5, 1)
    }
    // Scratches from striking matches and setting it down.
    c.strokeStyle = '#d8c0a050'
    c.lineWidth = .5
    for (let i = 0; i < 40; i++) {
      const x = r() * 256, y = 24 + r() * 56
      c.beginPath()
      c.moveTo(x, y)
      c.lineTo(x + 3 + r() * 12, y + (r() - .5) * 6)
      c.stroke()
    }
  }) }, .14)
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
  // Incense ash: soft grey and buff grains with black crumbs of burnt paste.
  cinder ??= new T.MeshStandardMaterial({ roughness: 1, map: canvasMap(128, 128, c => {
    const r = random(64)
    c.fillStyle = '#8c877a'
    c.fillRect(0, 0, 128, 128)
    for (let i = 0; i < 1500; i++) {
      c.fillStyle = ['#c8c2b0a0', '#5c564aa0', '#a89c84a0', '#1c1812c0'][i % 9 ? i % 3 : 3]
      c.fillRect(r() * 128, r() * 128, 1 + r() * 3, 1 + r() * 3)
    }
  }) })
  // Ash that has sifted on to the board, thickest round the tin, with a clean crescent where the tin once stood.
  dust ??= new T.MeshStandardMaterial({ roughness: 1, transparent: true, depthWrite: false, map: canvasMap(256, 112, c => {
    const r = random(65)
    for (let i = 0; i < 2600; i++) {
      const spread = r(), turn = r() * Math.PI * 2
      const x = 128 + Math.cos(turn) * spread ** 1.4 * 122, y = 58 + Math.sin(turn) * spread * 52
      if (Math.hypot(x - 168, y - 66) < 20 && Math.hypot(x - 163, y - 64) > 15) continue
      c.fillStyle = i % 8 ? 'rgba(188,180,164,' + (.5 * (1 - spread)).toFixed(2) + ')' : 'rgba(20,14,8,.5)'
      c.fillRect(x, y, .8 + r() * 2.4, .8 + r() * 1.8)
    }
  }) })
  return { censer, plank, soot, cinder, dust }
}

// A sawn offcut: edges knocked round and nicked, never quite straight. Its top stays at y 0, the back face at z 0.
function offcut(w: number, t: number, d: number) {
  const shape = new T.BoxGeometry(w, t, d, 48, 4, 20), at = shape.attributes.position
  for (let i = 0; i < at.count; i++) {
    let x = at.getX(i), y = at.getY(i), z = at.getZ(i)
    // How near the point is to the top or bottom, the front and an end.
    const flat = Math.max(0, 1 - (t / 2 - Math.abs(y)) / .0035), front = Math.max(0, 1 - (d / 2 - z) / .0045)
    const end = Math.max(0, 1 - (w / 2 - Math.abs(x)) / .0045)
    const nick = Math.max(0, Math.sin(x * 173 + 1) * Math.sin(x * 71) - .45) * .006
    y -= Math.sign(y) * flat * (front * front * (.0018 + nick) + end * end * .0016)
    z -= front * (flat * flat * .0014 + .0008 * Math.sin(x * 47) ** 2)
    x -= Math.sign(x) * end * (flat * flat * .0014 + .0009 * Math.sin(z * 139 + Math.sign(x)) ** 2)
    at.setXYZ(i, x, y - t / 2, z + d / 2)
  }
  shape.computeVertexNormals()
  return shape
}

// A reused food tin in one pressed profile: foot seam, two raised beads and a rolled lip, with one dent.
function canShape() {
  const profile = [[0, .0004], [.0262, .0004], [.0284, .0012], [.0285, .0038], [.027, .005], [.027, .0128],
    [.0279, .0145], [.027, .0162], [.027, .0358], [.0279, .0375], [.027, .0392], [.027, .0486], [.0284, .05],
    [.0287, .0516], [.0276, .0528], [.0262, .0518], [.0261, .041]]
  // The lathe's own join is turned to the back (-Z).
  const shape = new T.LatheGeometry(profile.map(([r, y]) => new T.Vector2(r, y)), 48).rotateY(Math.PI)
  const at = shape.attributes.position, uv = shape.attributes.uv
  for (let i = 0; i < at.count; i++) {
    const x = at.getX(i), y = at.getY(i), z = at.getZ(i)
    const near = Math.max(0, 1 - Math.hypot(Math.atan2(x, z) + 1.1, (y - .026) / .027) / .7)
    const squeeze = 1 - .11 * near * near
    at.setXYZ(i, x * squeeze, y, z * squeeze)
    uv.setY(i, y / .0528)
  }
  shape.computeVertexNormals()
  // Shade smoothly across the join, where the first and last columns are the same points.
  const normal = shape.attributes.normal, n = new T.Vector3()
  for (let i = 0, last = at.count - profile.length; i < profile.length; i++) {
    n.set(normal.getX(i) + normal.getX(last + i), normal.getY(i) + normal.getY(last + i), normal.getZ(i) + normal.getZ(last + i)).normalize()
    for (const k of [i, last + i]) normal.setXYZ(k, n.x, n.y, n.z)
  }
  return shape
}

// A little bracket shelf with a tin of burnt-down joss sticks, to stand under a lucky paper. Origin at the shelf top.
export function jossShelf() {
  const g = new T.Group(), r = random(77), paint = shelfPaints()
  const rim = glossy({ color: '#6f6654' }, .2), iron = glossy({ color: '#35302a' }, .18)
  const ash = paint.cinder, paste = new T.MeshStandardMaterial({ color: '#7c5a30', roughness: 1 })
  const dyed = new T.MeshStandardMaterial({ color: '#9c2c1e', roughness: .85 })
  const smoked = new T.MeshStandardMaterial({ color: '#5c2418', roughness: .9 })
  const smoke = new T.Mesh(new T.PlaneGeometry(.15, .3), paint.soot)
  smoke.position.set(0, .2, .0004)
  g.add(smoke)
  shadow(g, .172, .04, .03)
  const board = new T.Mesh(offcut(.18, .014, .074), paint.plank)
  // The offcut stands a hair off the wall.
  board.position.z = .0006
  g.add(board)
  for (const x of [-.065, .065]) {
    rod(g, [x, -.058, .003], [x, -.0185, .052], .0035, iron, 6)
    box(g, [x, -.0398, .0022], [.01, .0512, .0024], iron)
    box(g, [x, -.0152, .032], [.01, .0022, .058], iron)
    // Screw heads above and below the strut.
    for (const y of [-.024, -.048]) rod(g, [x, y, .003], [x, y, .0052], .0028, rim, 8)
  }
  const dusting = new T.Mesh(new T.PlaneGeometry(.17, .066).rotateX(-Math.PI / 2), paint.dust)
  dusting.position.set(0, .0003, .038)
  g.add(dusting)
  const tin = new T.Mesh(canShape(), paint.censer)
  tin.position.set(0, .0002, .038)
  // The painted side seam is turned to one side, as a tin is set down.
  tin.rotation.y = .9
  g.add(tin)
  // Ash heaped unevenly, below the lip, pocked where old sticks were pulled out.
  const bed = new T.RingGeometry(.0002, .0262, 40, 10).rotateX(-Math.PI / 2), top = bed.attributes.position
  for (let i = 0; i < top.count; i++) {
    const x = top.getX(i), z = top.getZ(i), out = Math.hypot(x, z) / .0262
    top.setY(i, .0428 + (1 - out * out) * (.0045 + .0016 * Math.sin(x * 310 + 1) * Math.sin(z * 270)
      + .0007 * Math.sin(x * 890) * Math.sin(z * 760 + 2)))
  }
  bed.computeVertexNormals()
  const heap = new T.Mesh(bed, ash)
  heap.position.z = .038
  g.add(heap)
  // Burnt-down sticks: bare bamboo, dyed red, a few with some paste and a bent finger of ash still on top.
  for (let i = 0; i < 15; i++) {
    const x = (r() - .5) * .03, z = .038 + (r() - .5) * .026, tall = .024 + r() * .058
    const lean = [(r() - .5) * .034, (r() - .5) * .022]
    const at = (t: number): [number, number, number] => [x + lean[0] * t, .044 + tall * t, z + lean[1] * t]
    rod(g, at(0), at(1), .00075, i % 4 === 1 ? smoked : dyed, 5)
    if (i % 3) continue
    const burnt = 1.14 + r() * .36
    rod(g, at(1), at(burnt), .00155, paste, 7)
    const [bx, by, bz] = at(burnt), droop = (r() - .5) * .011
    rod(g, [bx, by, bz], [bx + droop * .3, by + .0042, bz], .0012, ash, 6)
    rod(g, [bx + droop * .3, by + .0042, bz], [bx + droop, by + .0068, bz + .0012], .00085, ash, 5)
  }
  // Fallen ash: crumbs of broken fingers, more of them near the tin, joined into one mesh.
  const crumbs: T.BufferGeometry[] = []
  for (let i = 0; i < 70; i++) {
    const turn = r() * Math.PI * 2, out = .035 + r() ** 2 * .048, size = .0005 + r() ** 3 * .0015
    const x = T.MathUtils.clamp(Math.cos(turn) * out, -.084, .084), z = .038 + T.MathUtils.clamp(Math.sin(turn) * out * .55, -.031, .031)
    crumbs.push(new T.IcosahedronGeometry(size, 0).scale(1 + r() * 1.6, .5, 1).rotateY(r() * 3).translate(x, size * .42, z))
  }
  g.add(new T.Mesh(mergeGeometries(crumbs), ash))
  crumbs.forEach(c => c.dispose())
  // Two dropped stubs lie on the board.
  rod(g, [.036, .001, .05], [.074, .001, .061], .00085, dyed, 5)
  rod(g, [-.07, .001, .03], [-.044, .001, .064], .00085, smoked, 5)
  return g
}

// What has collected on the card and its pane: paper browned from the edges in, foxing spots, dust lying along the
// bottom of the glass and one wiped smear.
let age: T.MeshStandardMaterial | undefined
function glassGrime() {
  return age ??= new T.MeshStandardMaterial({ roughness: .9, transparent: true, depthWrite: false, map: canvasMap(512, 688, c => {
    const r = random(1989)
    // Drawn on a 256 by 344 sheet at twice the size, so the small freckles stay round.
    c.scale(2, 2)
    for (const [x, y, dx, dy, reach, tone] of [[0, 0, 1, 0, 30, '74'], [256, 0, -1, 0, 24, '60'], [0, 0, 0, 1, 26, '48'], [0, 344, 0, -1, 64, '90']] as const) {
      const fade = c.createLinearGradient(x, y, x + dx * reach, y + dy * reach)
      fade.addColorStop(0, '#6a4618' + tone)
      fade.addColorStop(1, '#6a461800')
      c.fillStyle = fade
      c.fillRect(0, 0, 256, 344)
    }
    // Foxing: soft-edged freckles of unlike size, most with smaller ones bred round them, thickest towards the foot.
    for (let i = 0; i < 46; i++) {
      const x = r() * 256, y = 344 - r() ** 1.7 * 344, big = .5 + r() ** 4 * 3.4
      for (let k = 0; k < 1 + i % 6; k++) {
        const px = x + (k ? (r() - .5) * 18 : 0), py = y + (k ? (r() - .5) * 18 : 0), reach = k ? .4 + r() * .9 : big
        const spot = c.createRadialGradient(px, py, 0, px, py, reach)
        spot.addColorStop(0, '#6a3c14a0')
        spot.addColorStop(.6, '#7a481c60')
        spot.addColorStop(1, '#7a481c00')
        c.fillStyle = spot
        c.fillRect(px - reach, py - reach, reach * 2, reach * 2)
      }
    }
    // Damp once got in at one lower corner and dried to a ragged tide line.
    c.beginPath()
    c.moveTo(0, 262)
    for (let i = 1; i <= 24; i++) {
      const a = i / 24 * Math.PI / 2, reach = 1 + (r() - .5) * .14
      c.lineTo(Math.sin(a) * 104 * reach, 344 - Math.cos(a) * 82 * reach)
    }
    c.filter = 'blur(1.5px)'
    c.strokeStyle = '#7a4a1830'
    c.lineWidth = 2.6
    c.stroke()
    c.lineTo(0, 344)
    c.fillStyle = '#8a5a2420'
    c.fill()
    c.filter = 'none'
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

// The pane: old sheet glass, never quite flat, so what it mirrors bends and slides as a walker passes. It only adds
// light, and leaves the card as it is where it mirrors nothing bright.
let glazing: { shape: T.BufferGeometry, skin: T.Material } | undefined
function sheetGlass(w: number, h: number) {
  if (!glazing) {
    const shape = new T.PlaneGeometry(w, h, 16, 20), at = shape.attributes.position, normal = shape.attributes.normal
    const n = new T.Vector3()
    for (let i = 0; i < at.count; i++) {
      const u = at.getX(i) / w, v = at.getY(i) / h
      n.set(.09 * Math.sin(v * 11 + u * 4) + .16 * u, .07 * Math.sin(u * 9 - v * 6) + .16 * v, 1).normalize()
      normal.setXYZ(i, n.x, n.y, n.z)
    }
    glazing = { shape, skin: new T.MeshPhongMaterial({ color: '#000000', specular: '#2c2c28', shininess: 260,
      envMap: laneReflection(), combine: T.AddOperation, reflectivity: .2, transparent: true,
      blending: T.AdditiveBlending, depthWrite: false }) }
  }
  return new T.Mesh(glazing.shape, glazing.skin)
}

// The tooth of cheap card stock, for the light to catch.
let tooth: T.Texture | undefined
function paperTooth() {
  return tooth ??= canvasMap(256, 344, c => {
    const r = random(389)
    c.fillStyle = '#808080'
    c.fillRect(0, 0, 256, 344)
    for (let i = 0; i < 7000; i++) {
      c.fillStyle = i % 2 ? '#b0b0b050' : '#50505050'
      c.fillRect(r() * 256, r() * 344, 1 + r() * 4, 1 + r())
    }
  })
}

// A framed calendar card for a family's safety: dark moulded wood with a beaded brass edge, the card behind a pane,
// hung by a cord from a brass eye with a red knot and tassel below. The origin is the middle of the card; the eye is
// centred `h / 2 + .046` above it. It hangs a little out of level about that eye, and the tassel hangs plumb.
export function blessingCard() {
  const g = new T.Group(), w = .172, h = .232, top = h / 2 + .02, eye = top + .026, tilt = -.022
  // Everything swings about the hanging eye; the parts keep the card's own coordinates.
  const swing = new T.Group(), hung = new T.Group()
  swing.position.y = eye
  swing.rotation.z = tilt
  hung.position.y = -eye
  swing.add(hung)
  g.add(swing)
  const stock = printed(blessingPicture, .7)
  stock.bumpMap = paperTooth()
  stock.bumpScale = .5
  // The card has cockled in the damp: it bellies forward in waves, and stays flat where the frame pinches it.
  hung.add(new T.Mesh(sheet(w + .008, h + .008, 5,
    (u, v) => .0018 * Math.max(0, 1 - 4 * u * u) * Math.max(0, 1 - 4 * v * v) * (1 + Math.sin(v * 13 + u * 5))), stock))
  hung.add(mouldedFrame(w, h))
  const grime = new T.Mesh(new T.PlaneGeometry(w, h), glassGrime())
  grime.position.z = .0064
  hung.add(grime)
  const pane = sheetGlass(w, h)
  pane.position.z = .0069
  hung.add(pane)
  const brass = frameBrass()
  // Brass pins at the mitres.
  for (const x of [-1, 1]) for (const y of [-1, 1]) rod(hung, [x * (w / 2 + .013), y * (h / 2 + .013), .01], [x * (w / 2 + .013), y * (h / 2 + .013), .0165], .0028, brass, 8)
  const ring = (radius: number, y: number, x = 0, z = 0) => {
    const m = new T.Mesh(new T.TorusGeometry(radius, .0012, 8, 24), brass)
    m.position.set(x, y, z)
    hung.add(m)
  }
  // A cord knotted through two screw eyes in the top rail, drawn up to the hanging eye.
  for (const x of [-.066, .066]) {
    rod(hung, [x, top - .004, 0], [x, top + .002, 0], .0013, brass, 6)
    ring(.0036, top + .0045, x)
    hung.add(silkCord([[x, top + .0065, 0], [x / 2, top + .0132, 0], [0, top + .021, 0]], .0012))
    // The knotted end sticks out over the front of the rail, clear of the wood.
    hung.add(silkCord([[x, top + .0065, 0], [x * 1.07, top + .0056, .006], [x * 1.11, top + .0022, .013]], .0008))
  }
  ring(.006, eye)
  // A third screw eye under the bottom rail carries the knot.
  rod(hung, [0, -top + .003, .002], [0, -top - .003, .002], .0013, brass, 6)
  ring(.0036, -top - .0062, 0, .002)
  const tassel = knotTassel(brass)
  tassel.position.set(0, -top - .0082, .002)
  tassel.rotation.z = -tilt
  hung.add(tassel)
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
