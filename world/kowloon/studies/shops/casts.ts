import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { box, place, random, canvasMap, type Shop } from './kit'

// A dentist's window of plaster jaw casts behind cards of false teeth, after P19. Laid out in the photograph's
// pixels, 900 to the metre.
const X = (x: number) => (x - 315) / 900
const Y = (y: number) => (203 - y) / 900

function plaster(color: string, seed: number) {
  const map = canvasMap(256, 256, c => {
    const r = random(seed)
    c.fillStyle = color
    c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 1500; i++) {
      c.fillStyle = ['rgba(24,40,36,.14)', 'rgba(232,240,232,.14)', 'rgba(110,90,60,.12)'][i % 3]
      c.beginPath()
      c.arc(r() * 256, r() * 256, .5 + r() * r() * 9, 0, 6.3)
      c.fill()
    }
  })
  return new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 2.6, roughness: .9 })
}
// Roughen a shape so nothing reads as moulded plastic.
function rough(geo: T.BufferGeometry, amount: number, seed: number) {
  const at = geo.attributes.position
  for (let i = 0; i < at.count; i++) {
    const x = at.getX(i), y = at.getY(i), z = at.getZ(i)
    const k = Math.sin(x * 310 + seed) * Math.sin(y * 270 + seed * 2) + Math.sin(z * 350 + x * 120 + seed)
    at.setXYZ(i, x + k * amount * .5, y + Math.sin(x * 190 + z * 230 + seed) * amount, z + k * amount * .5)
  }
  geo.computeVertexNormals()
  return geo
}

// One jaw, width 1 unit across, its arch bowing towards +z: a base slab, a gum ridge and unlike teeth.
function jaw(seed: number) {
  const r = random(seed * 71 + 3), parts: T.BufferGeometry[] = []
  const arc = (a: number, k = 1) => new T.Vector3(Math.cos(a) * .46 * k, 0, Math.sin(a) * .42 * k - .14)
  const shape = new T.Shape()
  for (let i = 0; i <= 14; i++) { const p = arc(i / 14 * Math.PI, 1.14 + r() * .12); i ? shape.lineTo(p.x, -p.z) : shape.moveTo(p.x, -p.z) }
  shape.lineTo(-.54 + r() * .1, .14 + r() * .24); shape.lineTo(-.2, .14 + r() * .3); shape.lineTo(.22, .12 + r() * .3); shape.lineTo(.54 - r() * .1, .12 + r() * .24)
  const base = new T.ExtrudeGeometry(shape, { depth: .06 + r() * .1, bevelEnabled: true, bevelSize: .04, bevelThickness: .035, bevelSegments: 2, curveSegments: 4 })
  parts.push(rough(base.rotateX(-Math.PI / 2).translate(0, -.2, 0), .012, seed))
  const ridge = new T.TubeGeometry(new T.CatmullRomCurve3(Array.from({ length: 9 }, (_, i) => arc(i / 8 * Math.PI, .93))), 30, .085, 8)
  parts.push(rough(ridge.translate(0, .01, 0), .012, seed))
  const count = 10 + Math.floor(r() * 3)
  for (let i = 0; i < count; i++) {
    if (r() < .12) continue
    // Narrow chisel fronts, pointed eye teeth and squat cusped molars, none quite straight.
    const a = (i + .5 + (r() - .5) * .3) / count * Math.PI, p = arc(a, .95 + (r() - .5) * .05), front = Math.sin(a)
    const eye = front > .55 && front < .82, wide = front > .82 ? .095 : eye ? .1 : .14, tall = .09 + front * .06 + r() * .05
    const tooth = new RoundedBoxGeometry(wide, eye ? tall * 1.1 : tall, front > .82 ? .06 : .12, 3, eye ? .045 : .032)
    tooth.rotateZ((r() - .5) * .45).rotateX((r() - .5) * .35).rotateY(Math.PI / 2 - a).translate(p.x, .07 + tall * .42, p.z)
    parts.push(rough(tooth, .007, seed + i))
    if (front < .5) for (const k of [-1, 1]) parts.push(new T.SphereGeometry(.03, 6, 5).translate(p.x + k * .025, .07 + tall * .86, p.z))
  }
  return mergeGeometries(parts.map(p => p.index ? p.toNonIndexed() : p))!
}

export function castsStudy(): Shop {
  const g = new T.Group(), r = random(190), hung = place(g, new T.Group(), 0, 1.2, 0)
  const finishes = ['#96c4b6', '#b4dacc', '#72a096', '#e6e2d0', '#96a294', '#cee6da', '#d0bcae'].map((c, i) => plaster(c, 700 + i))
  // [x, y, width, finish, pitch, yaw, roll, depth]
  const casts: number[][] = [
    [40, 62, 100, 1, .5, .5, .1, -.16], [118, 42, 140, 0, .35, .15, -.05, -.18], [182, 52, 110, 2, .4, -.4, .1, -.2], [28, 118, 115, 5, .25, .9, .05, -.1],
    [88, 112, 130, 0, .3, -.15, -.08, -.06], [150, 66, 115, 4, .7, .2, .2, -.1], [188, 108, 100, 2, .15, .3, -.15, -.13], [322, 38, 128, 0, .28, .05, -.04, -.12],
    [272, 88, 120, 5, .5, .9, -.5, -.1], [320, 100, 100, 1, .2, -.1, .05, -.06], [362, 112, 105, 0, .45, .3, .28, -.05], [262, 142, 130, 2, .2, -.2, -.12, -.03],
    [140, 150, 110, 2, .25, .2, .02, -.05], [235, 172, 115, 4, .5, -.5, -.3, .0], [330, 152, 120, 0, .22, -.25, .1, .0], [388, 155, 125, 1, .12, .1, .03, .02],
    [372, 196, 160, 3, .28, -.12, -.14, .07], [462, 90, 115, 4, .55, .25, .12, -.14], [478, 128, 110, 0, .3, -.3, .14, -.08], [528, 140, 128, 5, .2, .15, -.05, -.02],
    [572, 140, 120, 1, .4, -.15, .22, -.06], [545, 180, 162, 0, .22, -.1, .04, .03], [516, 232, 150, 5, .42, .06, -.02, .08], [612, 214, 80, 2, .3, -.8, .1, .02],
    [606, 132, 90, 0, .6, -.4, .3, -.1], [465, 190, 80, 2, .4, .7, -.2, -.06], [200, 140, 70, 1, .6, 1.2, .2, -.08], [70, 80, 90, 3, .9, -.6, .3, -.14],
  ]
  for (const [i, [x, y, w, f, pitch, yaw, roll, z]] of casts.entries()) {
    const m = place(hung, new T.Mesh(jaw(i + 1), finishes[i % 9 === 4 ? 6 : f]), X(x), Y(y + 6), z)
    m.scale.setScalar(w / 900 * .98)
    // Heaped as they were put down: each at its own angle, the fronts not all facing the glass.
    // Every few casts one lies on its back or side, showing the palate or the flat base.
    const flip = i % 7 === 3 ? Math.PI * .8 : 0, side = i % 5 === 2 ? 1.1 : 0
    m.rotation.set(pitch + (r() - .35) * .45 + flip, yaw * 1.7 + (r() - .5) * .9 + side, roll * 1.8 + (r() - .5) * .25, 'ZXY')
    m.scale.y *= .7 + r() * .7
  }
  // Offcuts, sprues and grit in the gaps.
  for (let i = 0; i < 90; i++) {
    const chip = new T.Mesh(rough(new T.IcosahedronGeometry(.012 + r() * .022, 1), .004, i), finishes[[0, 2, 4, 5][i % 4]])
    chip.scale.set(1.4, .6, 1)
    chip.rotation.set(r() * 3, r() * 3, r() * 3)
    place(hung, chip, X(r() * 630), Y(70 + r() * 150), -.14 - r() * .06)
  }
  // Broken edges of pink wax and white plaster caught between the casts.
  const wax = plaster('#c89a94', 731), white = plaster('#e8e4d6', 732)
  for (let i = 0; i < 26; i++) {
    const bit = new T.Mesh(rough(new RoundedBoxGeometry(.014 + r() * .024, .008 + r() * .008, .018, 2, .003), .004, i + 40), i % 3 ? white : wax)
    bit.rotation.set(r() * .8, r() * 3, (r() - .5) * 1.2)
    place(hung, bit, X(40 + r() * 570), Y(90 + r() * 130), -.04 + r() * .08)
  }
  const dark = new T.MeshStandardMaterial({ color: '#0e0c0a', roughness: 1 })
  place(hung, new T.Mesh(new T.PlaneGeometry(1.2, .7), dark), 0, 0, -.3)
  // The crumpled white bag and the strip of wax behind.
  const bagGeo = rough(new T.IcosahedronGeometry(.052, 9), .008, 7)
  place(hung, new T.Mesh(bagGeo, new T.MeshStandardMaterial({ color: '#d8d0cc', roughness: .3 })), X(562), Y(66), -.12).scale.set(1.1, .8, .7)
  const strip = place(hung, new T.Mesh(rough(new RoundedBoxGeometry(.03, .1, .02, 2, .01), .004, 9), new T.MeshStandardMaterial({ color: '#c8b8ac', roughness: .7 })), X(441), Y(55), -.1)
  strip.rotation.z = -.7
  // Four black cards of artificial teeth leaning against the sill, falling away to the right.
  const tooth = new T.MeshStandardMaterial({ color: '#b8a070', roughness: .28 })
  const slope = -Math.atan(165 / 600)
  for (const [i, [x, y, w, h, teeth]] of ([[18, 178, 100, 66, 4], [138, 204, 140, 72, 6], [309, 252, 188, 78, 8], [490, 311, 192, 80, 8]] as const).entries()) {
    const card = place(hung, new T.Group(), X(x), Y(y), .14 + i * .004)
    card.rotation.z = slope
    const face = canvasMap(512, 200, c => {
      const s = random(880 + i)
      c.fillStyle = '#15130f'
      c.fillRect(0, 0, 512, 200)
      c.strokeStyle = '#8a8674'
      c.lineWidth = 2
      c.strokeRect(10, 8, 492, 184)
      c.fillStyle = '#c8c4b0'
      c.font = 'bold 27px Arial'
      c.textAlign = 'center'
      c.save()
      c.translate(256, 180)
      if (i === 2) c.rotate(Math.PI)
      c.fillText(i === 3 ? 'TOM · DIATORICS' : 'PANATOM · DIATORICS', 0, i === 2 ? 9 : 8, 420)
      c.restore()
      c.font = '17px Arial'
      c.fillText('MOULD', 56, 30); c.fillText('SHADE', 456, 184)
      for (let k = 0; k < 700; k++) { c.fillStyle = k % 2 ? '#d8d0b81c' : '#00000040'; c.fillRect(s() * 512, s() * 200, 1 + s() * 5, 1) }
    })
    box(card, [0, 0, -.006], [w / 900, h / 900, .01], '#100e0c')
    place(card, new T.Mesh(new T.PlaneGeometry(w / 900, h / 900), new T.MeshStandardMaterial({ map: face, roughness: .35 })), 0, 0, 0)
    for (let row = 0; row < 2; row++) for (let k = 0; k < teeth; k++) {
      const big = k >= teeth / 2 - 1
      const t = new T.Mesh(rough(new RoundedBoxGeometry((big ? 19 : 14) / 900, (row ? 21 : 19) / 900, 12 / 900, 3, 6.5 / 900), .0006, k + row * 9), tooth)
      t.rotation.z = (random(k + row * 31 + i * 7)() - .5) * .3
      place(card, t, (k - (teeth - 1) / 2) * 20 / 900, (row ? -9 : 12) / 900, .008)
    }
  }
  // The worn aluminium sill running down to the right, and the painted wall under it.
  const alloy = canvasMap(1024, 128, c => {
    const s = random(890)
    c.fillStyle = '#4c4a46'
    c.fillRect(0, 0, 1024, 128)
    c.fillStyle = '#8a8880'; c.fillRect(0, 0, 1024, 16)
    c.fillStyle = '#1c1a18'; c.fillRect(0, 16, 1024, 14)
    c.fillStyle = '#6a6862'; c.fillRect(0, 112, 1024, 8)
    for (let i = 0; i < 2600; i++) { c.fillStyle = i % 2 ? '#d8d4c422' : '#1008042e'; c.fillRect(s() * 1024, s() * 128, 2 + s() * 30, 1 + s()) }
  })
  const sill = place(hung, new T.Mesh(new T.PlaneGeometry(.92, 68 / 900), new T.MeshStandardMaterial({ map: alloy, roughness: .35, metalness: .4 })), X(315), Y(333), .17)
  sill.rotation.z = slope
  // Bright worn lips on the sill, and the grey veined dado stone below it.
  for (const [dy, t, color] of [[-33, 3, '#c8c6bc'], [-12, 2, '#a8a69c'], [27, 4, '#9a988e']] as const) box(hung, [X(315), Y(333 + dy), .176], [.92, t / 900, .006], new T.MeshStandardMaterial({ color, metalness: .5, roughness: .3 })).rotation.z = slope
  const veined = canvasMap(512, 256, c => {
    const s = random(895)
    c.fillStyle = '#4a4e52'; c.fillRect(0, 0, 512, 256)
    c.lineCap = 'round'
    for (let i = 0; i < 60; i++) {
      let x = s() * 512, y = s() * 256
      c.strokeStyle = i % 3 ? 'rgba(190,196,200,.2)' : 'rgba(16,18,20,.3)'
      c.lineWidth = 1 + s() * s() * 12
      c.beginPath(); c.moveTo(x, y)
      for (let k = 0; k < 6; k++) { x += 10 + s() * 30; y += (s() - .3) * 40; c.lineTo(x, y) }
      c.stroke()
    }
  })
  const under = place(hung, new T.Mesh(new T.PlaneGeometry(1, .34), new T.MeshStandardMaterial({ map: veined, roughness: .5 })), X(250), Y(488), .16)
  under.rotation.z = slope
  return { group: g, footprint: { width: .8, depth: .5 }, solids: [] }
}
