import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { canvasMap } from '../../../materials/canvas-map'

// The bench and floor goods of a bicycle repair shop. Metres; each stands on y = 0 about its own middle.
let seed = 4241
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
const chrome = new T.MeshStandardMaterial({ color: '#a9adae', roughness: .38, metalness: .8 })
const rubber = new T.MeshStandardMaterial({ color: '#161618', roughness: .88 })
const mesh = (geometry: T.BufferGeometry, material: T.Material, x = 0, y = 0, z = 0) => {
  const m = new T.Mesh(geometry, material)
  m.position.set(x, y, z)
  m.castShadow = m.receiveShadow = true
  return m
}
const turned = (profile: number[][], material: T.Material, sides = 28) =>
  mesh(new T.LatheGeometry(profile.map(([x, y]) => new T.Vector2(x, y)), sides), material)

function speckle(c: CanvasRenderingContext2D, w: number, h: number, n: number, ink: string) {
  for (let i = 0; i < n; i++) {
    c.fillStyle = `rgba(${ink},${.03 + rnd() * .12})`
    c.fillRect(rnd() * w, h * Math.sqrt(rnd()), 1 + rnd() * rnd() * 14, 1 + rnd() * rnd() * 6)
  }
}
const printed = (w: number, h: number, draw: (c: CanvasRenderingContext2D) => void, roughness = .85) =>
  new T.MeshStandardMaterial({ map: canvasMap(w, h, draw), roughness })

// A taped cardboard carton of spares with a stencilled front and back.
export function carton(w: number, h: number, d: number, words: string, small: string) {
  const face = (kind: 'print' | 'top' | 'side') => printed(256, 192, c => {
    c.fillStyle = '#a8875a'; c.fillRect(0, 0, 256, 192)
    speckle(c, 256, 192, 500, '70,45,20')
    c.strokeStyle = 'rgba(60,38,16,.5)'; c.lineWidth = 5; c.strokeRect(0, 0, 256, 192)
    if (kind === 'top') {
      c.fillStyle = 'rgba(120,92,48,.75)'; c.fillRect(0, 76, 256, 40)
      c.fillStyle = 'rgba(40,26,10,.6)'; c.fillRect(0, 95, 256, 2)
    } else if (kind === 'print') {
      c.fillStyle = '#3b2a1c'; c.textAlign = 'center'
      c.font = 'bold 58px "Noto Serif TC", serif'; c.fillText(words, 128, 92)
      c.font = 'bold 22px sans-serif'; c.fillText(small, 128, 132)
      c.font = '17px sans-serif'; c.fillText('MADE IN HONG KONG', 128, 166)
      c.strokeStyle = '#3b2a1c'; c.lineWidth = 3; c.strokeRect(22, 30, 212, 148)
    }
  })
  // One material to a mesh: the room's static merge cannot keep a material per face.
  const g = new T.Group(), print = face('print')
  g.add(mesh(new RoundedBoxGeometry(w, h, d, 2, .008), face('side')))
  const lid = mesh(new T.PlaneGeometry(w - .014, d - .014), face('top'), 0, h / 2 + .0008)
  lid.rotation.x = -Math.PI / 2
  g.add(lid)
  for (const s of [-1, 1]) {
    const label = mesh(new T.PlaneGeometry(w - .014, h - .014), print, 0, 0, s * (d / 2 + .0008))
    label.rotation.y = s > 0 ? 0 : Math.PI
    g.add(label)
  }
  return g
}

// A squat grease tin with a printed band and a pressed lid.
export function greaseTin() {
  const g = new T.Group()
  const band = printed(512, 96, c => {
    c.fillStyle = '#b8901f'; c.fillRect(0, 0, 512, 96)
    c.fillStyle = '#4a2410'; c.fillRect(0, 8, 512, 6); c.fillRect(0, 82, 512, 6)
    c.font = 'bold 40px "Noto Serif TC", serif'; c.textAlign = 'center'
    for (const x of [128, 384]) c.fillText('\u{9EC3}\u{6CB9} GREASE', x, 62)
    speckle(c, 512, 96, 260, '30,20,8')
  }, .5)
  g.add(mesh(new T.CylinderGeometry(.045, .045, .05, 28, 1, true), band, 0, .025))
  g.add(turned([[0, .056], [.02, .056], [.023, .053], [.042, .053], [.044, .058], [.047, .057], [.047, .049], [.045, .049]], chrome))
  g.add(turned([[0, .001], [.046, .001], [.046, .005], [.045, .006]], chrome))
  return g
}

// A pump oil can: round body, cone shoulder and a long curved spout.
export function oilCan() {
  const g = new T.Group()
  const red = new T.MeshStandardMaterial({ color: '#8d241b', roughness: .38, metalness: .35 })
  g.add(turned([[0, 0], [.033, 0], [.036, .006], [.034, .01], [.034, .068], [.037, .073], [.033, .078], [.012, .098], [.009, .104], [0, .104]], red))
  const spout = new T.CatmullRomCurve3([[0, .1, 0], [.012, .135, 0], [.045, .158, 0], [.1, .162, 0]].map(p => new T.Vector3(...p)))
  g.add(mesh(new T.TubeGeometry(spout, 24, .0038, 8), chrome))
  g.add(mesh(new T.TorusGeometry(.028, .004, 8, 20, Math.PI * 1.2), red, -.034, .05))
  return g
}

// A dropped, oil-blotted rag with soft folds.
export function rag(colour: string) {
  const geometry = new T.PlaneGeometry(.21, .17, 28, 24).rotateX(-Math.PI / 2), at = geometry.getAttribute('position')
  const a = rnd() * 6, b = rnd() * 6
  for (let i = 0; i < at.count; i++) {
    const x = at.getX(i), z = at.getZ(i), edge = Math.max(0, 1 - Math.hypot(x / .11, z / .09) ** 2)
    const fold = Math.abs(Math.sin(x * 46 + Math.sin(z * 30 + a) * 1.6)) * .6 + Math.abs(Math.sin(z * 52 + x * 22 + b)) * .4
    at.setXYZ(i, x * (1 - .18 * Math.abs(Math.sin(z * 25 + b))), .003 + fold * (.012 + edge * .024), z * (1 - .2 * Math.abs(Math.sin(x * 21 + a))))
  }
  geometry.computeVertexNormals()
  const cloth = printed(128, 128, c => {
    c.fillStyle = colour; c.fillRect(0, 0, 128, 128)
    for (let i = 0; i < 128; i += 3) { c.fillStyle = 'rgba(0,0,0,.09)'; c.fillRect(i, 0, 1, 128); c.fillRect(0, i, 128, 1) }
    for (let i = 0; i < 14; i++) {
      const x = rnd() * 128, y = rnd() * 128, r = 4 + rnd() * 20, g = c.createRadialGradient(x, y, 0, x, y, r)
      g.addColorStop(0, 'rgba(25,18,10,.6)'); g.addColorStop(1, 'rgba(25,18,10,0)')
      c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2)
    }
  }, 1)
  cloth.side = T.DoubleSide
  return mesh(geometry, cloth)
}

// A rimmed steel tray of loose ball bearings, nuts, washers and a chain wheel. 0.3 by 0.2 m.
export function partsTray() {
  const g = new T.Group()
  const tray = new T.MeshStandardMaterial({ color: '#4b4f4c', roughness: .55, metalness: .5 })
  g.add(mesh(new RoundedBoxGeometry(.3, .006, .2, 1, .002), tray, 0, .003))
  for (const s of [-1, 1]) {
    g.add(mesh(new RoundedBoxGeometry(.3, .026, .006, 2, .0025), tray, 0, .016, s * .1))
    g.add(mesh(new RoundedBoxGeometry(.006, .026, .2, 2, .0025), tray, s * .15, .016, 0))
  }
  const ball = new T.SphereGeometry(.0065, 10, 8), nut = new T.TorusGeometry(.0085, .0038, 4, 6), washer = new T.TorusGeometry(.011, .0022, 5, 16)
  for (let i = 0; i < 70; i++) {
    const kind = i % 3, x = kind === 0 ? -.11 + rnd() * .07 : -.02 + rnd() * .09, z = -.078 + rnd() * .156
    const part = mesh(kind === 0 ? ball : kind === 1 ? nut : washer, chrome, x, kind === 0 ? .012 : .0095 + rnd() * .004, z)
    if (kind) part.rotation.set(Math.PI / 2 + (rnd() - .5) * .5, 0, rnd() * 6)
    g.add(part)
  }
  const wheel = new T.Shape()
  for (let i = 0; i <= 72; i++) {
    const a = i / 72 * Math.PI * 2, r = i % 4 < 2 ? .048 : .041
    wheel[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r)
  }
  for (let i = 0; i < 5; i++) wheel.holes.push(new T.Path().absarc(Math.cos(i * 1.2566) * .022, Math.sin(i * 1.2566) * .022, .01, 0, 7, true))
  g.add(mesh(new T.ExtrudeGeometry(wheel, { depth: .003, bevelEnabled: false }).rotateX(-Math.PI / 2), chrome, .097, .007, .01))
  return g
}

// A spoked wheel with its tyre, upright in the x-y plane about its middle.
export function spokedWheel(radius = .32, tyre = true) {
  const g = new T.Group()
  if (tyre) g.add(mesh(new T.TorusGeometry(radius, .019, 10, 56), rubber))
  g.add(mesh(new T.TorusGeometry(radius - .022, .009, 6, 56), chrome))
  g.add(mesh(new T.CylinderGeometry(.022, .022, .075, 14).rotateX(Math.PI / 2), chrome))
  const spoke = new T.CylinderGeometry(.0016, .0016, radius - .03, 4).translate(0, (radius - .03) / 2, 0)
  for (let i = 0; i < 28; i++) {
    const s = mesh(spoke, chrome, 0, 0, i % 2 ? .02 : -.02)
    s.rotation.set((i % 2 ? -1 : 1) * .06, 0, i / 28 * Math.PI * 2)
    g.add(s)
  }
  return g
}

// A trade calendar: picture header, shop greeting and the month of March 1989. Faces +z, centred.
export function wallCalendar() {
  const art = printed(360, 520, c => {
    c.fillStyle = '#eee7d2'; c.fillRect(0, 0, 360, 520)
    c.fillStyle = '#a3251c'; c.fillRect(0, 0, 360, 190)
    c.textAlign = 'center'; c.fillStyle = '#f4d98c'
    c.font = 'bold 40px "Noto Serif TC", serif'; c.fillText('\u{5408}\u{8A18}\u{55AE}\u{8ECA}', 180, 48)
    // A roadster in the header.
    c.strokeStyle = '#f4ead0'; c.lineWidth = 5
    for (const x of [110, 250]) { c.beginPath(); c.arc(x, 134, 40, 0, 7); c.stroke() }
    c.beginPath(); c.moveTo(110, 134); c.lineTo(150, 88); c.lineTo(226, 88); c.lineTo(180, 134); c.lineTo(110, 134)
    c.moveTo(150, 88); c.lineTo(180, 134); c.moveTo(144, 76); c.lineTo(150, 88); c.moveTo(134, 76); c.lineTo(160, 76)
    c.moveTo(250, 134); c.lineTo(222, 74); c.lineTo(244, 68); c.stroke()
    c.fillStyle = '#22314a'; c.font = 'bold 34px "Noto Serif TC", serif'; c.fillText('1989  \u{4E09}\u{6708}  MARCH', 180, 232)
    c.font = 'bold 26px sans-serif'
    for (const [i, day] of ['\u{65E5}', '\u{4E00}', '\u{4E8C}', '\u{4E09}', '\u{56DB}', '\u{4E94}', '\u{516D}'].entries()) {
      c.fillStyle = i ? '#22314a' : '#a3251c'; c.fillText(day, 36 + i * 48, 274)
    }
    // 1 March 1989 was a Wednesday.
    for (let d = 1; d <= 31; d++) {
      const cell = d + 2, x = 36 + (cell % 7) * 48, y = 310 + Math.floor(cell / 7) * 37
      if (d === 10) { c.strokeStyle = '#a3251c'; c.lineWidth = 3; c.beginPath(); c.arc(x, y - 9, 19, 0, 7); c.stroke() }
      c.fillStyle = cell % 7 ? '#22314a' : '#a3251c'; c.fillText(String(d), x, y)
    }
    c.fillStyle = '#6b1c14'; c.font = '22px "Noto Serif TC", serif'; c.fillText('\u{4FEE}\u{7406}\u{55AE}\u{8ECA}  \u{51FA}\u{8CC3}\u{96F6}\u{4EF6}', 180, 505)
    speckle(c, 360, 520, 300, '110,80,35')
  })
  const g = new T.Group()
  const page = new T.PlaneGeometry(.36, .52, 1, 12), at = page.getAttribute('position')
  for (let i = 0; i < at.count; i++) at.setZ(i, Math.max(0, -at.getY(i) - .17) ** 2 * 3)
  page.computeVertexNormals()
  g.add(mesh(page, art, 0, 0, .006))
  g.add(mesh(new T.BoxGeometry(.37, .018, .012), chrome, 0, .262, .006))
  return g
}
