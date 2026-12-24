import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { box, place, random, canvasMap, type Shop } from './kit'
import { castHeap, castMaterial, castTones, jawCast, toothCard } from '../../../../components/props/dental-casts'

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

export function castsStudy(): Shop {
  const g = new T.Group(), r = random(190), hung = place(g, new T.Group(), 0, 1.2, 0)
  const finishes = castTones.map((c, i) => plaster(c, 700 + i))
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
    const m = place(hung, new T.Mesh(jawCast(i + 1, castTones[i % 9 === 4 ? 6 : f]), castMaterial()), X(x), Y(y + 6), z)
    m.scale.setScalar(w / 900 * .98)
    // Heaped as they were put down: each at its own angle, the fronts not all facing the glass.
    // Every few casts one lies on its back or side, showing the palate or the flat base.
    const flip = i % 7 === 3 ? Math.PI * .8 : 0, side = i % 5 === 2 ? 1.1 : 0
    m.rotation.set(pitch + (r() - .35) * .45 + flip, yaw * 1.7 + (r() - .5) * .9 + side, roll * 1.8 + (r() - .5) * .25, 'ZXY')
    m.scale.y *= .7 + r() * .7
  }
  // More of the pile behind, so no bare backing shows between them.
  place(hung, castHeap({ width: .68, depth: .1, height: .2, seed: 190 }), X(330), Y(228), -.2)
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
  const slope = -Math.atan(165 / 600)
  for (const [i, [x, y, w, h, teeth]] of ([[18, 178, 100, 66, 4], [138, 204, 140, 72, 6], [309, 252, 188, 78, 8], [490, 311, 192, 80, 8]] as const).entries()) {
    const card = place(hung, toothCard({ width: w / 900, height: h / 900, teeth, seed: i, upsideDown: i === 2, label: i === 3 ? 'TOM · DIATORICS' : undefined }), X(x), Y(y), .14 + i * .004)
    card.rotation.z = slope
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
