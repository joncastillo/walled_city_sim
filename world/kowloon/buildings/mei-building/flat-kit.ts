// Fixed fittings and household things for a small flat, placed against a wall face or on the floor, in the room's
// own metres: frames and hinges, a window with its curtain, tiles by the stove, wiring, papers and shrines, and
// what a family leaves about. All of it is inferred.
import * as T from 'three'
import { random } from '../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'
import { fine } from '../../../../materials/fine'
import { asCloth } from '../../../../materials/grain'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { frameOf, still, type Point } from './flat-shell'
import { netCurtain } from '../../../../components/household/cloth/sheer-shapes'
import { casements } from './flat-window'

type Span = { from: Point, to: Point }
type XYZ = [number, number, number]

// Pale grain for painted and bare timber, tinted by each material's own colour.
let grainMap: T.Texture | undefined
function timber() {
  return grainMap ??= canvasMap(256, 256, c => {
    const r = random(31)
    c.fillStyle = '#ded6c6'
    c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 90; i++) {
      const x = r() * 256
      c.strokeStyle = `rgba(48,30,14,${.1 + r() * .35})`
      c.lineWidth = .6 + r() * 2.2
      c.beginPath()
      c.moveTo(x, 0)
      c.bezierCurveTo(x + r() * 10 - 5, 85, x + r() * 10 - 5, 170, x, 256)
      c.stroke()
    }
    for (let i = 0; i < 70; i++) { c.fillStyle = `rgba(255,245,220,${r() * .7})`; c.fillRect(r() * 256, r() * 256, 1 + r() * 3, 2 + r() * 18) }
  })
}
const made = new Map<string, T.MeshStandardMaterial>()
export function finish(colour: string, roughness = .7, metalness = 0, surface?: 'wood' | 'china' | 'braid' | 'cloth') {
  const key = colour + roughness + metalness + surface
  let m = made.get(key)
  if (m) return m
  m = new T.MeshStandardMaterial({ color: colour, roughness, metalness, ...(surface && surface !== 'cloth' ? { map: surface === 'wood' ? timber() : fine(surface) } : {}) })
  if (surface === 'cloth') { m.side = T.DoubleSide; asCloth(m) }
  made.set(key, m)
  return m
}
export function add(g: T.Object3D, shape: T.BufferGeometry, material: T.Material, at: XYZ, yaw = 0) {
  const mesh = still(new T.Mesh(shape, material))
  mesh.position.set(...at)
  mesh.rotation.y = yaw
  g.add(mesh)
  return mesh
}
export const block = (g: T.Object3D, at: XYZ, size: XYZ, material: T.Material, yaw = 0) =>
  add(g, new RoundedBoxGeometry(...size, 1, Math.min(.004, Math.min(...size) * .3)), material, at, yaw)
export function bar(g: T.Object3D, a: XYZ, b: XYZ, radius: number, material: T.Material, sides = 10) {
  const from = new T.Vector3(...a), to = new T.Vector3(...b), line = to.clone().sub(from)
  const mesh = add(g, new T.CylinderGeometry(radius, radius, line.length(), sides), material, from.add(to).multiplyScalar(.5).toArray() as XYZ)
  mesh.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), line.normalize())
  return mesh
}
export function cord(g: T.Object3D, points: XYZ[], radius: number, material: T.Material) {
  const curve = new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p)), false, 'centripetal')
  return add(g, new T.TubeGeometry(curve, points.length * 10, radius, 6), material, [0, 0, 0])
}

// A group standing on a wall face: x runs along the wall from its left end, y up, z out into the room.
export function onWall(g: T.Object3D, face: Span) {
  const { yaw, out } = frameOf(face), group = new T.Group()
  group.position.set(face.from[0] + out[0] * .006, 0, face.from[1] + out[1] * .006)
  group.rotation.y = yaw
  g.add(group)
  return group
}

const wood = () => finish('#6a4a2e', .55, 0, 'wood')
const iron = () => finish('#37312b', .5, .6)
const brass = () => finish('#a4843f', .35, .8)

// Architraves round a doorway, its sill worn pale, and two hinges on one jamb.
export function doorFrame(w: T.Object3D, a: number, b: number, head = 2.05, paintColour = '#4d5f4c', hinge: 'left' | 'right' | 'none' = 'left') {
  const paint = finish(paintColour, .5, 0, 'wood')
  for (const x of [a - .03, b + .03]) block(w, [x, head / 2, .008], [.065, head, .026], paint)
  block(w, [(a + b) / 2, head + .033, .009], [b - a + .128, .068, .03], paint)
  // A hair short of the opening, so its ends hide in the jambs and share no face with a leaf standing open.
  block(w, [(a + b) / 2, .008, 0], [b - a - .004, .016, .05], finish('#77705f', .8, 0, 'wood'))
  const x = hinge === 'left' ? a + .008 : b - .008
  // A door hung on the far side of the wall shows no hinges here.
  for (const y of hinge === 'none' ? [] : [.28, 1.72]) {
    block(w, [x, y, .012], [.022, .095, .006], iron())
    bar(w, [x, y - .055, .017], [x, y + .055, .017], .007, iron())
  }
}

// The room side of a shut door: a painted panelled leaf over the plain one behind it, with the latch, a bolt, a
// chain and the red paper.
export function doorLeaf(w: T.Object3D, a: number, b: number, head: number, colour: string) {
  // Old gloss paint: brush drag, knocks, and grime at the foot.
  const map = canvasMap(256, 512, c => {
    const r = random(Math.round(a * 100) + 17)
    c.fillStyle = colour
    c.fillRect(0, 0, 256, 512)
    for (let i = 0; i < 420; i++) { c.fillStyle = r() < .5 ? '#00000010' : '#ffffff0c'; c.fillRect(r() * 256, r() * 512, 1 + r() * 4, 20 + r() * 90) }
    for (let i = 0; i < 260; i++) { c.fillStyle = r() < .7 ? `rgba(24,16,8,${r() * .5})` : `rgba(200,180,140,${r() * .5})`; c.fillRect(r() * 256, 512 - r() ** 2 * 512, 1 + r() * 5, 1 + r() * 3) }
    const foot = c.createLinearGradient(0, 512, 0, 400)
    foot.addColorStop(0, '#140d06b0'); foot.addColorStop(1, '#140d0600')
    c.fillStyle = foot
    c.fillRect(0, 400, 256, 112)
  })
  const paint = new T.MeshStandardMaterial({ map, roughness: .42, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: .04 })
  const dark = finish('#2c2a20', .7), mid = (a + b) / 2, wide = b - a
  block(w, [mid, head / 2, -.028], [wide - .006, head - .01, .012], paint)
  for (const [low, top] of [[.2, .86], [1.06, 1.88]]) {
    block(w, [mid, (low + top) / 2, -.021], [wide - .2, top - low, .004], dark)
    block(w, [mid, (low + top) / 2, -.017], [wide - .25, top - low - .05, .008], paint)
  }
  const hand = a + .075
  add(w, new T.CylinderGeometry(.03, .03, .008, 20).rotateX(Math.PI / 2), brass(), [hand, 1.0, -.018])
  bar(w, [hand, 1.0, -.018], [hand, 1.0, .018], .008, brass())
  add(w, new T.SphereGeometry(.024, 16, 12), brass(), [hand, 1.0, .026])
  block(w, [a + .1, 1.34, -.017], [.14, .032, .008], iron())
  bar(w, [a + .03, 1.34, -.008], [a + .17, 1.34, -.008], .007, brass())
  cord(w, [[a + .02, 1.19, -.008], [a + .08, 1.12, -.004], [a + .15, 1.18, -.014]], .0035, iron())
  // Hands have worn the paint through round the latch.
  block(w, [hand + .02, 1.12, -.0215], [.07, .11, .001], finish('#8a7658', .8, 0, 'wood'))
  sheet(w, mid, 1.58, .2, .2, Math.PI / 4, papers.fortune, 0).position.z = -.008
}

// A printed cotton curtain on a sagging wire, gathered to one side.
// 'rail' is where the wire is fixed, when it spans more than the cloth and a little past it.
export function curtain(w: T.Object3D, a: number, b: number, top: number, drop: number, colour: string, dots: string,
  rail: [number, number] = [a - .06, b + .2]) {
  const map = canvasMap(128, 128, c => {
    c.fillStyle = colour
    c.fillRect(0, 0, 128, 128)
    c.fillStyle = dots
    for (let j = 0; j < 6; j++) for (let i = 0; i < 6; i++) {
      c.beginPath(); c.arc(i * 22 + (j % 2) * 11, j * 22 + 6, 4, 0, 7); c.fill()
    }
    for (let y = 0; y < 128; y += 2) { c.fillStyle = '#00000012'; c.fillRect(0, y, 128, 1) }
    c.fillStyle = dots
    c.fillRect(0, 112, 128, 5)
  })
  const cloth = new T.MeshStandardMaterial({ map, roughness: .95, side: T.DoubleSide, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: .1 })
  const wide = b - a, shape = new T.PlaneGeometry(wide, drop, 40, 12), at = shape.attributes.position
  for (let i = 0; i < at.count; i++) {
    const x = at.getX(i), down = .5 - at.getY(i) / drop
    at.setXYZ(i, x + Math.sin(x * 23) * .008 * down, at.getY(i) - Math.max(0, down - .95) * Math.sin(x * 40) * .2, Math.sin(x / wide * 34) * (.014 + .012 * down))
  }
  shape.computeVertexNormals()
  add(w, shape, cloth, [(a + b) / 2, top - drop / 2, .075])
  cord(w, [[rail[0], top + .012, .06], [(a + b) / 2, top, .078], [rail[1], top + .01, .06]], .003, iron())
  for (const x of rail) bar(w, [x, top + .012, 0], [x, top + .012, .064], .006, brass())
  for (let i = 0; i < 7; i++) add(w, new T.TorusGeometry(.011, .0022, 5, 12), brass(), [a + .02 + i * (wide - .04) / 6, top, .075], Math.PI / 2)
}

// A painted timber casement over the barred opening: frame, a sill with its things, and a curtain.
export function windowFrame(w: T.Object3D, a: number, b: number, sill: number, head: number, colours: [string, string] | null, paintColour = '#56705f', net = colours !== null) {
  const paint = finish(paintColour, .5, 0, 'wood'), mid = (a + b) / 2
  for (const x of [a, mid, b]) block(w, [x, (sill + head) / 2, .004], [x === mid ? .032 : .05, head - sill, .03], paint)
  block(w, [mid, head, .01], [b - a + .1, .055, .04], paint)
  block(w, [mid, sill - .018, .045], [b - a + .12, .036, .11], finish('#8b8475', .8, 0, 'china'))
  block(w, [mid, sill - .05, .008], [b - a + .08, .03, .02], paint)
  for (const x of [mid - .05, mid + .05]) {
    bar(w, [x, sill + .2, .026], [x, sill + .28, .026], .005, brass())
    add(w, new T.SphereGeometry(.007, 8, 6), brass(), [x, sill + .28, .026])
  }
  casements(w, a, b, sill, head, paint)
  if (colours) curtain(w, a - .02, a + (b - a) * .42, head + .07, head - sill + .14, colours[0], colours[1])
  if (net) lacedHalf(w, colours ? a + (b - a) * .42 + .03 : a + .03, b - .03, sill, head, (b - a) / 2)
}

// A lace net across the lower part of the window, beside the printed curtain. It hangs clear of the casement left
// ajar, whose free edge swings further into the room the wider the leaf is.
function lacedHalf(w: T.Object3D, a: number, b: number, sill: number, head: number, leaf: number) {
  const out = Math.max(.064, leaf * .16 + .024), drop = (head - sill) * .6 - .012
  const net = netCurtain(b - a, drop, '#e6e1cf', { seed: Math.round(a * 37) })
  net.position.set((a + b) / 2, sill + .012 + drop, out)
  w.add(net)
  for (const x of [a - .025, b + .025]) bar(w, [x, sill + drop + .018, 0], [x, sill + drop + .018, out + .004], .0035, brass())
}

// White glazed tiles behind the stove and sink, grouted, greasy and chipped.
export function splashback(w: T.Object3D, a: number, b: number, low: number, high: number, seed: number) {
  const wide = b - a, tall = high - low, s = 360, size = .152
  const map = canvasMap(Math.round(wide * s), Math.round(tall * s), c => {
    const r = random(seed), t = size * s
    c.fillStyle = '#6f6550'
    c.fillRect(0, 0, wide * s, tall * s)
    for (let j = 0; j * t < tall * s; j++) for (let i = 0; i * t < wide * s; i++) {
      const v = 214 + Math.round(r() * 16)
      c.fillStyle = `rgb(${v},${v - 3},${v - 16})`
      c.fillRect(i * t + 1.5, j * t + 1.5, t - 3, t - 3)
      const shine = c.createLinearGradient(i * t, j * t, i * t + t, j * t + t)
      shine.addColorStop(0, '#ffffff30'); shine.addColorStop(1, '#5a421028')
      c.fillStyle = shine
      c.fillRect(i * t + 1.5, j * t + 1.5, t - 3, t - 3)
      if (r() < .09) {
        c.fillStyle = '#7a6e5a'
        c.beginPath(); c.moveTo(i * t + 2, j * t + 2); c.lineTo(i * t + 8 + r() * 14, j * t + 2); c.lineTo(i * t + 2, j * t + 8 + r() * 12); c.fill()
      }
    }
    for (let i = 0; i < 420; i++) {
      c.fillStyle = `rgba(120,70,10,${.1 + r() * .4})`
      c.beginPath(); c.arc(wide * s * (.5 + (r() - .5) * r() * 1.6), tall * s * (.8 - r() * r() * .8), .6 + r() * 2.4, 0, 7); c.fill()
    }
    const g = c.createLinearGradient(0, tall * s, 0, 0)
    g.addColorStop(0, '#3c240a80'); g.addColorStop(.4, '#5a3a1018'); g.addColorStop(1, '#5a3a1040')
    c.fillStyle = g
    c.fillRect(0, 0, wide * s, tall * s)
  })
  add(w, new T.PlaneGeometry(wide, tall), new T.MeshStandardMaterial({ map, roughness: .28, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: .05 }), [(a + b) / 2, (low + high) / 2, .001])
  for (const y of [low, high]) block(w, [(a + b) / 2, y, .004], [wide + .006, .012, .012], finish('#b9b29c', .4))
}

// A bakelite switch, its twin flex in a painted wooden channel up to the ceiling.
export function switchRun(w: T.Object3D, x: number, y: number, top: number) {
  const plate = finish('#d9d1b8', .4, 0, 'china'), dark = finish('#2e241a', .35)
  block(w, [x, y, .009], [.075, .075, .018], plate)
  add(w, new T.CylinderGeometry(.016, .02, .014, 14).rotateX(Math.PI / 2), dark, [x, y, .024])
  bar(w, [x, y, .03], [x, y - .016, .045], .0042, dark)
  block(w, [x, (y + .04 + top) / 2, .007], [.022, top - y - .04, .013], finish('#b7ad90', .6, 0, 'wood'))
  for (let h = y + .3; h < top - .05; h += .34) block(w, [x, h, .0145], [.03, .008, .003], iron())
  for (const s of [-1, 1]) add(w, new T.SphereGeometry(.004, 8, 6), iron(), [x + s * .026, y + .026, .019])
}
export function socket(w: T.Object3D, x: number, y: number) {
  block(w, [x, y, .009], [.08, .08, .018], finish('#d3cab0', .4, 0, 'china'))
  for (const [dx, dy] of [[0, .018], [-.018, -.012], [.018, -.012]]) block(w, [x + dx, y + dy, .019], [.008, .014, .002], finish('#1d1812', .5))
}

// A pasted or pinned sheet. 'curl' lifts its lower corner off the wall.
export function sheet(w: T.Object3D, x: number, y: number, wide: number, tall: number, turn: number, draw: (c: CanvasRenderingContext2D, W: number, H: number) => void, curl = .012) {
  const W = Math.round(wide * 620), H = Math.round(tall * 620)
  const map = canvasMap(W, H, c => {
    draw(c, W, H)
    const r = random(Math.round(x * 97 + y * 53))
    const age = c.createRadialGradient(W / 2, H / 2, 4, W / 2, H / 2, Math.hypot(W, H) / 2)
    age.addColorStop(.4, '#7a5a1c00'); age.addColorStop(1, '#6a44108a')
    c.fillStyle = age
    c.fillRect(0, 0, W, H)
    for (let i = 0; i < 90; i++) { c.fillStyle = `rgba(90,55,20,${r() * .4})`; c.fillRect(r() * W, r() * H, 1 + r() * 2, 1 + r() * 2) }
  })
  const shape = new T.PlaneGeometry(wide, tall, 8, 8), at = shape.attributes.position
  for (let i = 0; i < at.count; i++) {
    const corner = Math.max(0, at.getX(i) / wide + .5 - at.getY(i) / tall - .6)
    at.setZ(i, corner * corner * curl * 6 + Math.sin(at.getX(i) * 40 + at.getY(i) * 23) * .0008)
  }
  shape.computeVertexNormals()
  const mesh = add(w, shape, new T.MeshStandardMaterial({ map, roughness: .85, side: T.DoubleSide, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: .07 }), [x, y, .004])
  mesh.rotation.z = turn
  return mesh
}
const lines = (c: CanvasRenderingContext2D, r: () => number, x: number, y: number, wide: number, rows: number, pitch: number, size: number) => {
  c.fillStyle = '#2d2a22'
  for (let j = 0; j < rows; j++) for (let i = 0; i < wide / (size + 1); i++) if (r() < .86) c.fillRect(x + i * (size + 1), y + j * pitch, size * (.5 + r() * .5), size * (.7 + r() * .4))
}
const centred = (c: CanvasRenderingContext2D, text: string, x: number, y: number, px: number, colour: string, weight = 'bold') => {
  c.fillStyle = colour
  c.font = `${weight} ${px}px "Noto Serif CJK HK", "Songti TC", serif`
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.fillText(text, x, y)
}
export const papers = {
  // The red diamond at the door.
  fortune: (c: CanvasRenderingContext2D, W: number, H: number) => {
    c.fillStyle = '#a8281c'
    c.fillRect(0, 0, W, H)
    c.strokeStyle = '#d9a64a'
    c.lineWidth = 5
    c.strokeRect(9, 9, W - 18, H - 18)
    c.save()
    c.translate(W / 2, H / 2)
    c.rotate(-Math.PI / 4)
    centred(c, '福', 0, 4, W * .52, '#171008')
    c.restore()
  },
  couplet: (text: string) => (c: CanvasRenderingContext2D, W: number, H: number) => {
    c.fillStyle = '#b02e1f'
    c.fillRect(0, 0, W, H)
    for (const [i, ch] of [...text].entries()) centred(c, ch, W / 2, H * (i + .5) / text.length, Math.min(W * .76, H / text.length * .8), '#1d140b')
  },
  calendar: (c: CanvasRenderingContext2D, W: number, H: number) => {
    c.fillStyle = '#e4dcc4'
    c.fillRect(0, 0, W, H)
    c.fillStyle = '#a82a20'
    c.fillRect(0, 0, W, H * .3)
    centred(c, '恭賀新禧', W / 2, H * .11, W * .17, '#f1d488')
    centred(c, '永安米舖', W / 2, H * .23, W * .1, '#f4e6c0')
    centred(c, '一九八九年', W / 2, H * .37, W * .11, '#2c2118')
    centred(c, '24', W / 2, H * .57, W * .46, '#1f5a3a')
    centred(c, '十二月  星期日', W / 2, H * .75, W * .09, '#2c2118')
    centred(c, '宜嫁娶 掃舍  忌動土', W / 2, H * .85, W * .075, '#8a2a1c', 'normal')
    c.fillStyle = '#2c211866'
    for (let i = 0; i < 9; i++) c.fillRect(W * .12, H * (.91 + i * .008), W * .76, 1)
  },
  newsprint: (seed: number) => (c: CanvasRenderingContext2D, W: number, H: number) => {
    const r = random(seed)
    c.fillStyle = '#c3b795'
    c.fillRect(0, 0, W, H)
    centred(c, seed % 2 ? '華僑日報' : '東方日報', W / 2, H * .07, H * .08, '#241f18')
    c.fillStyle = '#2d2a22'
    c.fillRect(8, H * .13, W - 16, 3)
    for (let col = 0; col < 3; col++) {
      const x = 10 + col * (W - 16) / 3, wide = (W - 16) / 3 - 9
      c.fillRect(x, H * .16, wide * .9, 9)
      if (col === seed % 3) { c.fillStyle = '#6f6857'; c.fillRect(x, H * .2, wide, H * .22); c.fillStyle = '#423d32'; c.beginPath(); c.arc(x + wide / 2, H * .3, wide * .18, 0, 7); c.fill() }
      lines(c, r, x, col === seed % 3 ? H * .45 : H * .2, wide, Math.floor(H * (col === seed % 3 ? .5 : .75) / 8), 8, 4)
    }
  },
  // A scroll-style print of hills and water, from a shop.
  scenery: (c: CanvasRenderingContext2D, W: number, H: number) => {
    const sky = c.createLinearGradient(0, 0, 0, H)
    sky.addColorStop(0, '#8fb2c0'); sky.addColorStop(.6, '#e8d9ae'); sky.addColorStop(1, '#4f7f8a')
    c.fillStyle = sky
    c.fillRect(0, 0, W, H)
    for (const [base, rise, colour] of [[.62, .34, '#5d7466'], [.66, .22, '#3e5a47'], [.72, .1, '#2c4433']] as const) {
      c.fillStyle = colour
      c.beginPath()
      c.moveTo(0, H * base)
      for (let x = 0; x <= W; x += 6) c.lineTo(x, H * (base - rise * Math.max(0, Math.sin(x / W * (5 + rise * 9) + rise * 20)) * (.7 + .3 * Math.sin(x * .09))))
      c.lineTo(W, H * .75); c.lineTo(0, H * .75)
      c.fill()
    }
    c.fillStyle = '#b63a22'
    c.beginPath(); c.moveTo(W * .62, H * .83); c.quadraticCurveTo(W * .7, H * .74, W * .7, H * .86); c.fill()
    c.fillRect(W * .6, H * .85, W * .14, 4)
    c.strokeStyle = '#e9e2cf'
    c.lineWidth = W * .05
    c.strokeRect(0, 0, W, H)
    centred(c, '山明水秀', W * .5, H * .1, W * .08, '#40200f')
  },
  // A child's crayon drawing.
  drawing: (c: CanvasRenderingContext2D, W: number, H: number) => {
    c.fillStyle = '#e6e0ce'
    c.fillRect(0, 0, W, H)
    c.lineWidth = 5
    const path = (colour: string, pts: number[][]) => { c.strokeStyle = colour; c.beginPath(); for (const [x, y] of pts) c.lineTo(x * W, y * H); c.stroke() }
    path('#b8402c', [[.15, .55], [.35, .3], [.55, .55], [.15, .55]])
    path('#2d5f9a', [[.18, .55], [.18, .85], [.52, .85], [.52, .55]])
    path('#3c7a3a', [[.02, .87], [.3, .9], [.7, .86], [.98, .9]])
    c.strokeStyle = '#d8a020'; c.beginPath(); c.arc(W * .8, H * .2, W * .09, 0, 7); c.stroke()
    for (let i = 0; i < 9; i++) path('#d8a020', [[.8 + Math.cos(i * .7) * .12, .2 + Math.sin(i * .7) * .16], [.8 + Math.cos(i * .7) * .17, .2 + Math.sin(i * .7) * .23]])
    for (const [x, tall] of [[.68, .2], [.82, .14]]) {
      path('#38281c', [[x, .86], [x, .86 - tall], [x, .86]])
      path('#38281c', [[x - .05, .84 - tall / 2], [x + .05, .84 - tall / 2]])
      c.strokeStyle = '#38281c'; c.beginPath(); c.arc(x * W, (.83 - tall) * H, W * .035, 0, 7); c.stroke()
    }
  },
  award: (c: CanvasRenderingContext2D, W: number, H: number) => {
    c.fillStyle = '#e2d6b4'
    c.fillRect(0, 0, W, H)
    c.strokeStyle = '#a8761c'; c.lineWidth = 9; c.strokeRect(9, 9, W - 18, H - 18)
    centred(c, '獎　狀', W / 2, H * .22, H * .17, '#8c241a')
    lines(c, random(5), W * .14, H * .42, W * .72, 5, H * .09, 6)
    c.strokeStyle = '#a82a20'; c.lineWidth = 4; c.strokeRect(W * .7, H * .68, H * .17, H * .17)
  },
}
// A family photograph in a narrow frame.
export function photo(w: T.Object3D, x: number, y: number, wide: number, tall: number, heads: number, turn = 0) {
  sheet(w, x, y, wide, tall, turn, (c, W, H) => {
    c.fillStyle = '#d9d0bc'
    c.fillRect(0, 0, W, H)
    c.fillStyle = '#6c665a'
    c.fillRect(6, 6, W - 12, H - 12)
    for (let i = 0; i < heads; i++) {
      const cx = W * (i + 1) / (heads + 1), top = H * (.3 + (i % 3) * .07)
      c.fillStyle = i % 2 ? '#2b2822' : '#413c33'
      c.beginPath(); c.ellipse(cx, H * .9, W / (heads + 1) * .55, H * .9 - top - H * .12, 0, Math.PI, 0); c.fill()
      c.fillStyle = '#b4a992'; c.beginPath(); c.ellipse(cx, top, H * .085, H * .11, 0, 0, 7); c.fill()
      c.fillStyle = '#24211c'; c.beginPath(); c.ellipse(cx, top - H * .05, H * .095, H * .08, 0, Math.PI, 0); c.fill()
    }
  }, 0)
  const paint = finish('#3d2716', .4, 0, 'wood')
  for (const s of [-1, 1]) {
    block(w, [x + s * wide / 2, y, .009], [.014, tall + .014, .012], paint)
    block(w, [x, y + s * tall / 2, .009], [wide, .014, .012], paint)
  }
}

// A lacquered household shrine: tablet, burner with three sticks, a small red lamp and two oranges. Stands on the
// floor by the door for the earth god, or on a bracket higher up.
export function shrine(w: T.Object3D, x: number, y: number) {
  const red = finish('#8c1e16', .35, 0, 'wood'), gold = finish('#c59a3c', .4, .6), ash = finish('#8d877a', 1)
  block(w, [x, y + .165, .012], [.27, .33, .016], red)
  for (const s of [-1, 1]) block(w, [x + s * .127, y + .165, .045], [.018, .33, .06], red)
  block(w, [x, y + .34, .05], [.31, .03, .09], red)
  block(w, [x, y + .36, .05], [.27, .012, .08], gold)
  block(w, [x, y + .012, .065], [.3, .024, .13], red)
  sheet(w, x, y + .18, .14, .25, 0, papers.couplet('門口土地財神'), 0).position.z = .023
  add(w, new T.CylinderGeometry(.036, .027, .045, 16), brass(), [x, y + .047, .085])
  add(w, new T.CircleGeometry(.033, 16).rotateX(-Math.PI / 2), ash, [x, y + .07, .085])
  for (const [i, lean] of [-.02, .004, .024].entries()) {
    const top: XYZ = [x + lean, y + .2 - i % 2 * .02, .085 + lean * .3]
    bar(w, [x + lean * .3, y + .068, .085], top, .0018, finish('#8d6a32', .8), 5)
    add(w, new T.SphereGeometry(.0034, 6, 4), new T.MeshBasicMaterial({ color: '#ff7a2a' }), top)
  }
  for (const s of [-1, 1]) {
    add(w, new T.SphereGeometry(.028, 14, 10), finish('#d9821c', .6, 0, 'china'), [x + s * .09, y + .052, .09])
    bar(w, [x + s * .105, y + .07, .035], [x + s * .105, y + .13, .035], .006, brass())
    add(w, new T.SphereGeometry(.014, 10, 8).scale(1, 1.4, 1), new T.MeshBasicMaterial({ color: '#ff3b28' }), [x + s * .105, y + .147, .035])
  }
}

// A rail of iron hooks on a wooden batten.
export function hookRail(w: T.Object3D, x: number, y: number, wide: number, hooks: number) {
  block(w, [x, y, .012], [wide, .06, .022], wood())
  return Array.from({ length: hooks }, (_, i) => {
    const at = x - wide / 2 + wide * (i + .5) / hooks
    cord(w, [[at, y + .005, .022], [at, y - .03, .032], [at, y - .045, .05], [at, y - .022, .058]], .004, iron())
    return [at, y - .046, .05] as XYZ
  })
}
// A shirt or jacket hung by its collar from a hook: shoulders, sleeves and a body that falls in folds.
export function shirt(w: T.Object3D, [x, y, z]: XYZ, colour: string, long = .6) {
  const half = new T.Shape(), side = [[.035, 0], [.17, -.045], [.21, -.14], [.235, -.44], [.18, -.455], [.145, -.19], [.14, -.3], [.165, -long]]
  half.moveTo(0, -.035)
  for (const [u, v] of side) half.lineTo(u, v)
  for (const [u, v] of [...side].reverse()) half.lineTo(-u, v)
  half.closePath()
  const shape = new T.ExtrudeGeometry(half, { depth: .022, bevelEnabled: true, bevelThickness: .012, bevelSize: .01, bevelSegments: 2, curveSegments: 4 })
  const at = shape.attributes.position
  for (let i = 0; i < at.count; i++) at.setZ(i, at.getZ(i) + Math.sin(at.getX(i) * 52) * .014 * Math.min(1, -at.getY(i) * 3))
  shape.computeVertexNormals()
  const cloth = finish(colour, .95, 0, 'cloth')
  add(w, shape, cloth, [x, y, z - .006])
  for (const s of [-1, 1]) block(w, [x + s * .03, y - .028, z + .03], [.065, .022, .006], cloth).rotation.z = -s * .6
  for (let i = 0; i < 5; i++) add(w, new T.SphereGeometry(.006, 8, 6), finish('#d9d2bc', .4), [x, y - .1 - i * .085, z + .034])
}
// A cloth bag on its strings.
export function bag(w: T.Object3D, [x, y, z]: XYZ, colour: string) {
  const cloth = finish(colour, .95, 0, 'cloth')
  const shape = new T.SphereGeometry(.1, 20, 16), at = shape.attributes.position
  for (let i = 0; i < at.count; i++) {
    const u = at.getX(i), v = at.getY(i), d = at.getZ(i), top = Math.max(0, v / .1)
    at.setXYZ(i, u * (1 - .55 * top) * (1 + .1 * Math.sin(v * 90)), v * 1.25, d * .55 * (1 - .4 * top) + Math.sin(u * 80 + v * 50) * .006)
  }
  shape.computeVertexNormals()
  add(w, shape, cloth, [x, y - .26, z + .02])
  for (const s of [-1, 1]) cord(w, [[x, y, z], [x + s * .03, y - .08, z + .012], [x + s * .035, y - .15, z + .02]], .005, cloth)
}
// A woven bamboo hat on a nail.
export function hat(w: T.Object3D, x: number, y: number) {
  const straw = finish('#b08f55', .9, 0, 'braid')
  const brim = finish('#a8864c', .92, 0, 'braid')
  brim.side = T.DoubleSide
  add(w, new T.ConeGeometry(.2, .08, 40, 1, true).rotateX(Math.PI / 2), brim, [x, y, .045])
  for (const [radius, z] of [[.2, .006], [.13, .034], [.07, .058]]) add(w, new T.TorusGeometry(radius, .004, 6, 40), straw, [x, y, z])
  cord(w, [[x - .09, y - .1, .03], [x, y - .24, .02], [x + .09, y - .1, .03]], .003, finish('#8c3a2c', .9))
}

// A pair of plastic sandals left on the floor.
export function sandals(g: T.Object3D, x: number, z: number, turn: number, colour: string) {
  const sole = finish(colour, .5), strap = finish('#2a2622', .5), group = new T.Group()
  group.position.set(x, .004, z)
  group.rotation.y = turn
  g.add(group)
  for (const s of [-1, 1]) {
    const shape = new T.CylinderGeometry(.5, .5, 1, 20).scale(.095, .022, .24)
    add(group, shape, sole, [s * .065, .012, s * .015], s * .07)
    cord(group, [[s * .065 - .04, .022, .02], [s * .065, .062, .05 + s * .015], [s * .065 + .04, .022, .02]], .008, strap)
  }
}
// A vacuum flask with a painted body.
export function thermos(g: T.Object3D, x: number, y: number, z: number, colour: string) {
  const body = finish(colour, .35, .3, 'china'), tin = finish('#a8a89e', .3, .8)
  add(g, new T.CylinderGeometry(.062, .062, .28, 24), body, [x, y + .16, z])
  add(g, new T.CylinderGeometry(.064, .064, .025, 24), tin, [x, y + .013, z])
  add(g, new T.CylinderGeometry(.035, .06, .05, 24), tin, [x, y + .325, z])
  add(g, new T.CylinderGeometry(.03, .03, .04, 18), finish('#8a6a42', .9, 0, 'wood'), [x, y + .37, z])
  cord(g, [[x + .058, y + .26, z], [x + .11, y + .24, z], [x + .11, y + .12, z], [x + .06, y + .09, z]], .009, tin)
  for (const h of [.08, .22]) add(g, new T.TorusGeometry(.0625, .0035, 5, 28).rotateX(Math.PI / 2), tin, [x, y + h, z])
}
// A tin rice bin with a lid and a red paper label.
export function riceBin(g: T.Object3D, x: number, z: number) {
  const tin = finish('#8f948c', .45, .65, 'china')
  add(g, new T.CylinderGeometry(.17, .16, .42, 32), tin, [x, .21, z])
  for (const y of [.02, .2, .415]) add(g, new T.TorusGeometry(.17, .006, 6, 36).rotateX(Math.PI / 2), tin, [x, y, z])
  add(g, new T.CylinderGeometry(.176, .176, .03, 32), tin, [x, .435, z])
  add(g, new T.SphereGeometry(.022, 12, 8), iron(), [x, .46, z])
  const label = canvasMap(128, 128, c => {
    c.fillStyle = '#a82a20'; c.fillRect(0, 0, 128, 128)
    centred(c, '米', 64, 68, 86, '#1b1108')
  })
  const paper = add(g, new T.CylinderGeometry(.1725, .1685, .12, 16, 1, true, -.36, .72), new T.MeshStandardMaterial({ map: label, roughness: .9 }), [x, .23, z])
  paper.rotation.y = Math.PI
}
// A broom and a tin dustpan leaning into a corner of a face.
export function broomAt(w: T.Object3D, x: number) {
  const cane = finish('#a5854e', .7, 0, 'wood')
  bar(w, [x, .34, .2], [x - .03, 1.28, .025], .012, cane)
  for (let i = 0; i < 46; i++) {
    const s = (i % 23) / 22 - .5, row = i < 23 ? -.012 : .012
    bar(w, [x + s * .05, .35, .2 + row * .4], [x + s * .24, .012, .22 + row + Math.sin(i * 7) * .012], .0032, finish('#8f7340', .95), 4)
  }
  for (const y of [.27, .33]) block(w, [x, y, .2], [.09, .016, .045], finish('#8c3a2c', .8))
}
// A cardboard carton, its flaps taped.
export function carton(g: T.Object3D, at: XYZ, size: XYZ, yaw = 0) {
  const card = finish('#9a7a4c', .95, 0, 'china'), tape = finish('#b69a62', .4)
  const [x, y, z] = at, [w, h, d] = size
  block(g, [x, y + h / 2, z], size, card, yaw)
  block(g, [x, y + h + .001, z], [w + .002, .002, .05], tape, yaw)
  block(g, [x, y + h - .002, z], [.006, .006, d * .98], finish('#4e3a20', 1), yaw)
}
// Soft dark patches where furniture meets the floor.
let contact: T.MeshBasicMaterial | undefined
export function grounded(g: T.Object3D, x: number, z: number, wide: number, deep: number) {
  contact ??= new T.MeshBasicMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, map: canvasMap(64, 64, c => {
    c.filter = 'blur(7px)'
    c.fillStyle = '#000000a8'
    c.fillRect(11, 11, 42, 42)
  }) })
  add(g, new T.PlaneGeometry(wide * 1.45, deep * 1.45).rotateX(-Math.PI / 2), contact, [x, .007, z])
}
