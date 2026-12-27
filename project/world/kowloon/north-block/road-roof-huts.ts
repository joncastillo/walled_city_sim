import * as T from 'three'
import { box } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import type { Parts, Room } from './road-roof-kit'

// Parapets, roof huts, water tanks and the roof garden of the front, after public/references/blue2.png (tin roofs
// held down with bricks, striped cloth, tanks) and blue0.png (unequal parapets, the green bush). Sizes are invented.
type Random = () => number
let brickwork: T.MeshLambertMaterial | undefined
function bricks() {
  if (brickwork) return brickwork
  brickwork = new T.MeshLambertMaterial({ map: canvasMap(256, 256, c => {
    let s = 17; const r = () => (s = (Math.imul(1664525, s) + 1013904223) >>> 0) / 4294967296
    c.fillStyle = '#726d62'; c.fillRect(0, 0, 256, 256)
    for (let row = 0; row < 16; row++) for (let col = -1; col < 5; col++) {
      c.fillStyle = ['#74483a', '#825442', '#5e3c32', '#7d5e50', '#584c44'][Math.floor(r() * 5)]
      c.fillRect(col * 56 + (row % 2) * 28 + 2, row * 16 + 2, 52, 12)
    }
    for (let i = 0; i < 120; i++) { c.fillStyle = i % 3 ? 'rgba(40,34,26,.25)' : 'rgba(200,192,170,.3)'; c.fillRect(r() * 256, r() * 256, 4 + r() * 30, 4 + r() * 24) }
  }) })
  brickwork.map!.wrapS = brickwork.map!.wrapT = T.RepeatWrapping
  brickwork.userData.grain = 1.2
  return brickwork
}

export function parapet(g: T.Group, room: Room, r: Random, p: { left: number, right: number, roof: number, z: number, high: number, render: T.Material, brick: boolean, low: boolean }) {
  const { left, right, roof, z, high, render, low } = p
  // Built in lengths, patched at different times, some left in bare brick or broken down.
  const n = low ? 2 : 4, w = (right - left) / n
  for (let i = 0; i < n; i++) {
    const x = left + (i + .5) * w, h = high - (r() < .25 ? Math.min(.14, high * .4) : 0)
    const bare = p.brick ? r() < .65 : r() < .12
    box(g, [x, roof + h / 2, z - .005], [w, h, .09], bare ? bricks() : render)
    if (!bare || r() < .4) box(g, [x, roof + h + .03, z - .02], [w, .06, .15], '#77736a')
    else for (let k = 0; k < w / .24 - 1; k++) if (r() < .6) box(g, [x - w / 2 + .12 + k * .24, roof + h + .03, z - .005], [.2, .06, .095], bricks())
    // Black damp running from the coping.
    for (let k = 0; k < (low ? 0 : 3); k++) {
      const long = Math.min(h - .03, .08 + r() * h)
      box(g, [x + (r() - .5) * (w - .1), roof + h - long / 2, z - .0505 - r() * .001], [.02 + r() * .09, long, .001], r() < .7 ? '#4a473c' : '#3b4232')
    }
  }
  room.take(room.box(left, roof, z - .095, right, roof + high + .06, z + .055))
}

// Find a free spot for a footprint behind the front, or null.
function place(room: Room, r: Random, left: number, right: number, roof: number, z: number, w: number, high: number, d: number, from = .9) {
  for (let t = 0; t < 40; t++) {
    const x = left + w / 2 + r() * Math.max(0, right - left - w), at = z + from + d / 2 + r() * (t < 20 ? 1.2 : 2.4)
    const b = room.box(x - w / 2, roof + .01, at - d / 2, x + w / 2, roof + high, at + d / 2)
    if (room.clear(b)) { room.take(b); return [x, at] }
  }
  return null
}

export function hut(g: T.Group, kit: Parts, room: Room, r: Random, kind: 'tin' | 'brick', left: number, right: number, roof: number, z: number, render: T.Material, low: boolean) {
  const doc = 'road-roof-shed'
  const w = 1.5 + r() * .9, high = 2.3 + r() * .9, d = 1.2 + r() * .5
  const spot = place(room, r, left, right, roof, z, w + .3, high + .3, d + .4, .5)
  if (!spot) return
  const [x, at] = spot, face = at - d / 2
  const paint = ['#b5923e', '#5d7d78', '#7c8288', '#8c5a3e', '#6f8a6a'][Math.floor(r() * 5)]
  // Bedded a little into the roof, so its foot is not in one plane with the foot of the other roof pieces.
  if (kind === 'brick') box(g, [x, roof + high / 2 - .013, at], [w, high, d], r() < .45 ? bricks() : render)
  else {
    kit.solid('cube', doc, [x, roof + high / 2, at], [w - .04, high - .04, d - .04], paint)
    // Upright ribs of the sheeting, and rust along the foot and in odd sheets.
    for (let dx = -w / 2 + .06; dx < w / 2; dx += low ? .3 : .12) {
      kit.rod(doc, [x + dx, roof, face], [x + dx, roof + high - .02, face], .016, r() < .18 ? '#7a4a2e' : paint)
      if (r() < .45) kit.solid('cube', doc, [x + dx, roof + .18, face - .014], [.09, .1 + r() * .3, .004], '#6a3c22')
    }
  }
  // Window with its frame and bars, and a plank door.
  const wx = x + w * .2, dx = x - w * .24
  kit.solid('cube', doc, [wx, roof + high * .62, face - .022], [.56, .5, .02], '#57706a')
  kit.solid('cube', doc, [wx, roof + high * .62, face - .034], [.47, .41, .01], '#1f2a2c')
  for (let k = -2; k <= 2; k++) kit.rod(doc, [wx + k * .09, roof + high * .62 - .22, face - .045], [wx + k * .09, roof + high * .62 + .22, face - .045], .007, '#55483a')
  kit.solid('cube', doc, [dx, roof + .86, face - .024], [.54, 1.72, .02], ['#4a6a62', '#7a4636', '#8c6a46'][Math.floor(r() * 3)])
  // A pitched tin lid oversailing the walls, weighed with bricks; sometimes a striped cloth hung off its eave.
  const rust = ['#63382a', '#6e4230', '#6e6a62', '#6d7874', '#744a38'][Math.floor(r() * 5)]
  // Three sheets of different age, lapped, each a little out of line.
  for (let k = -1; k <= 1; k++) kit.solid('sheet', doc, [x + k * (w + .26) / 3, roof + high + .12 + (k & 1) * .012, at - .06 - r() * .07], [(w + .26) / 3 + .05, .045, d + .34],
    k && r() < .7 ? ['#6e6a62', '#5f4436', '#868a82', '#744430'][Math.floor(r() * 4)] : rust, [-.09, (r() - .5) * .05, 0])
  for (let k = 0; k < 4; k++) kit.solid('cube', doc, [x + (k - 1.5) * w * .26, roof + high + .17 + (k % 2) * .025, at + (k % 2 - .5) * d * .5], [.2, .065, .1], k % 2 ? '#8c5642' : '#a19c8e', [-.09, r() * 3, 0])
  if (r() < .6) for (let k = 0; k < 8; k++) kit.solid('cube', doc, [x - w * .4 + k * w * .8 / 8, roof + high - .15, face - .13], [w * .1, .34, .006], k % 2 ? '#d8d4c8' : '#5874a0', [.5, 0, 0])
}

export function tank(g: T.Group, kit: Parts, room: Room, r: Random, left: number, right: number, roof: number, z: number, low: boolean) {
  const doc = 'road-walled-city-block'
  const radius = .46 + r() * .18, tall = .85 + r() * .45, legs = 1.1 + r() * .9
  const spot = place(room, r, left, right, roof, z, radius * 2 + .2, legs + tall + .35, radius * 2 + .2, 1.1)
  if (!spot) return
  const [x, at] = spot, base = roof + legs
  // Angle-iron stand with cross braces.
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) kit.solid('cube', doc, [x + sx * radius * .7, roof + legs / 2, at + sz * radius * .7], [.06, legs, .06], '#5a4434')
  for (const sz of [-1, 1]) for (const s of [-1, 1]) kit.rod(doc, [x - radius * .7 * s, roof + .1, at + sz * radius * .7], [x + radius * .7 * s, base - .1, at + sz * radius * .7], .012, '#4c3a2c')
  kit.solid('cube', doc, [x, base - .03, at], [radius * 1.8, .06, radius * 1.8], '#4a3c30')
  const paint = ['#8d9690', '#a9aaa2', '#6f7f86', '#86604c'][Math.floor(r() * 4)]
  if (r() < .5) {
    kit.rod(doc, [x, base, at], [x, base + tall, at], radius, paint, 'drum')
    for (const h of [.04, tall * .5, tall - .04]) kit.rod(doc, [x, base + h - .015, at], [x, base + h + .015, at], radius + .012, '#55524a', 'drum')
    kit.rod(doc, [x, base + tall, at], [x, base + tall + .07, at], radius * .4, '#5f625a', 'drum')
  } else {
    box(g, [x, base + tall / 2, at], [radius * 1.7, tall, radius * 1.6], paint)
    for (let k = -1; k <= 1; k++) kit.solid('cube', doc, [x + k * radius * .55, base + tall / 2, at - radius * .81], [.035, tall, .02], '#55524a')
    kit.solid('cube', doc, [x, base + tall + .025, at], [radius * 1.8, .05, radius * 1.7], '#64625a')
  }
  // Rust weeping down the face, and the down pipe with its valve.
  for (let k = 0; k < (low ? 2 : 7); k++) { const long = .15 + r() * tall * .6; kit.solid('cube', doc, [x + (r() - .5) * radius, base + tall - .06 - long / 2, at - radius * (r() < .5 ? 1 : .99) - .002], [.015 + r() * .035, long, .003], '#6e4024') }
  kit.rod(doc, [x + radius * .35, base - .03, at - radius * .5], [x + radius * .35, roof + .06, at - radius * .5], .028, '#55584f')
  kit.rod(doc, [x + radius * .35 - .07, roof + .5, at - radius * .5 - .03], [x + radius * .35 + .07, roof + .5, at - radius * .5 - .03], .012, '#8a3a2a')
}

export function bush(kit: Parts, room: Room, r: Random, left: number, right: number, roof: number, z: number, low: boolean) {
  const spot = place(room, r, left, right, roof, z, 1.5, 2.7, .9, .25)
  if (!spot) return
  const [x, at] = spot, doc = 'road-walled-city-block'
  kit.solid('cube', doc, [x, roof + .2, at], [.8, .4, .5], '#7a5642')
  for (let s = 0; s < 6; s++) {
    const tx = x + (r() - .5) * 1, ty = roof + 1.1 + r() * 1.25, tz = at + (r() - .5) * .45
    kit.rod(doc, [x + (r() - .5) * .5, roof + .38, at], [tx, ty, tz], .018, '#5a4a32')
    for (let k = 0; k < (low ? 14 : 55); k++) {
      const a = r() * 6.3, b = Math.acos(2 * r() - 1), R = .3 * Math.cbrt(r())
      kit.solid('leaf', doc, [tx + Math.cos(a) * Math.sin(b) * R, ty + Math.cos(b) * R * .7, tz + Math.sin(a) * Math.sin(b) * R * .6],
        [.13 + r() * .08, .07 + r() * .04, 1], ['#4f6b3a', '#5c7a40', '#3f5b34', '#728a45'][k % 4], [r() * 2 - 1, r() * 2 - 1, r() * 3])
    }
  }
}
