// The roof line of the city front, seen from the road (P-roofline). From public/references:
//   blue0.png, study-12.jpg: parapets of unequal height along the whole top, the thicket of thin masts, roof huts,
//     a green bush on one roof, washing, two red characters high on one tower, a white board with red characters;
//   blue2.png: rusty and painted tin roofs on huts, striped cloth, sheets on lines, tanks and pipes;
//   moma93.jpg, study-13.jpg: masts on bamboo and steel with several arrays, stays and cables between them.
// Which bay carries what, all sizes, the parapet wording beyond the two red characters and the dentist's name are
// invented. Frontage already puts one tin shed, one small aerial and a rail on each roof; this adds the rest.
import * as T from 'three'
import { box, random, type XYZ } from '../../../../engine/objects'
import { about } from '../../../../engine/tag'
import { canvasMap } from '../../../materials/canvas-map'
import { wallFinish } from '../../../materials/wall-finish'
import { cageFronts } from '../../../components/architecture/cage-balcony'
import { bayCenter, bayWidth, gateHalfWidth, roofTop } from '../ground/tung-tau-tsuen/shops/plan'
import { studyKept } from '../ground/kwong-ming/roof-study-plan'
import { passageReach, passageTop } from '../ground/tung-tau-tsuen/approach/upper-faces'
import { points } from '../ground/tung-tau-tsuen/approach/plan'
import { occupancy, parts, type Parts, type Room } from './road-roof-kit'
import { mast } from './road-roof-aerials'
import { parapet, hut, tank, bush } from './road-roof-huts'

// Parapet height, finish and what stands behind it, bay by bay from the west end.
const bays = [
  { high: .62, finish: 1, hut: 'tin', tank: true },
  { high: .22, finish: 0, hut: '', tank: false, board: true },
  { high: 1.12, finish: 2, hut: 'brick', tank: false, bush: true },
  { high: .4, finish: 3, hut: 'tin', tank: true },
  { high: .9, finish: 0, hut: '', tank: true },
  { high: .5, finish: 4, hut: 'brick', tank: false, words: true },
  // Its tank is the cast one studied from the rooftop photograph (kwong-ming/roof-clutter.ts).
  { high: .3, finish: 3, hut: 'tin', tank: false },
  { high: .78, finish: 2, hut: 'brick', tank: false },
  { high: .2, finish: 1, hut: 'tin', tank: true },
  { high: .95, finish: 0, hut: 'brick', tank: false },
]

export function roofline(g: T.Group, cells: { z: number, bay: number, level: number }[], low: boolean) {
  // The passage's side buildings run to the front beside the gate and stand above those two bays' roofs, so
  // whatever those bays carry goes on top of them, flush with their end walls (z 0).
  const passage = [-1, 1].map(side => passageTop(points.length - 1, side))
  const beside = (i: number) => i % 5 === 0 ? passage[i / 5] : 0
  const tops = bays.map((_, i) => Math.max(roofTop(i), beside(i)))
  const front = bays.map((_, i) => beside(i) > roofTop(i) ? 0 : cells.filter(c => c.bay === i).reduce((a, c) => c.level > a.level ? c : a).z)
  const room = occupancy(g, Math.min(...bays.map((_, i) => roofTop(i))) - .02)
  const kit = parts()
  for (const [k, side] of [-1, 1].entries()) {
    const [a, b] = [side * gateHalfWidth, side * passageReach].sort((p, q) => p - q)
    room.take(room.box(a, 0, 0, b, passage[k], 6.4))
  }
  // Keep the studied things' ground on bay 6 free, to above head height.
  for (const [x0, x1, z0, z1] of studyKept)
    room.take(room.box(bayCenter(6) + x0, roofTop(6) - .02, z0, bayCenter(6) + x1, roofTop(6) + 1.3, z1))
  const renders = ['#a39e8c', '#8e9a8c', '#b7a68a', '#97938a', '#c4bba4'].map((tint, i) => wallFinish(i % 2 ? 'cement' : 'exterior', 140 + i * 9, tint))
  const lines = cageFronts({ low })
  const lugs: XYZ[] = []

  for (const [i, bay] of bays.entries()) {
    const r = random(5200 + i * 97), x = bayCenter(i), roof = tops[i], z = front[i]
    const left = x - bayWidth / 2 + .06, right = x + bayWidth / 2 - .06
    about(g, 'road-walled-city-block', () => { parapet(g, room, r, { left, right, roof, z, high: bay.high, render: renders[bay.finish], brick: i % 4 === 1, low }) })
    if ('words' in bay) about(g, 'road-walled-city-block', () => { painted(g, x, roof - 1.05, z - .02, 1.7, .82, '\u6771\u767c', false) })
    if ('board' in bay) roofBoard(g, room, x + .1, roof + bay.high, z - .03)
    // Structures go in before the masts, so that the masts stand clear of them.
    if (bay.hut) about(g, 'road-roof-shed', () => { hut(g, kit, room, r, bay.hut as 'tin' | 'brick', left, right, roof, z, renders[(bay.finish + 2) % 5], low) })
    if (bay.tank) about(g, 'road-walled-city-block', () => { tank(g, kit, room, r, left, right, roof, z, low) })
    if ('bush' in bay) bush(kit, room, r, left, right, roof, z, low)

    // Washing on a line between two bamboo props, high enough to show over the parapet.
    for (let line = 0, tries = 0; line < (low ? 1 : 2) && tries < 24; tries++) {
      const wide = 1.3 + r() * 1.4, a = left + .1 + r() * Math.max(0, right - left - wide - .2)
      const back = z + .2 + r() * (line ? 3 : 1.6), y = roof + Math.max(1.55, bay.high + .7) + r() * .8
      const space = room.box(a - .04, y - 1.12, back - .09, a + wide + .04, y + .04, back + .09)
      if (!room.clear(space)) continue
      room.take(space)
      for (const px of [a, a + wide]) {
        kit.rod('road-walled-city-block', [px, roof, back], [px, y + .12, back], .022, '#8c7646')
        room.take(room.box(px - .03, roof, back - .03, px + .03, y + .12, back + .03))
      }
      lines.strung([a, y, back], [a + wide, y, back], i * 31 + line)
      line++
    }

    // The forest of masts, thickest near the front where the street sees them against the sky.
    const want = low ? 3 : 7 + Math.floor(r() * 4)
    for (let n = 0, tries = 0; n < want && tries < want * 7; tries++) {
      // From the far kerb the sightline rises about two metres per metre of setback.
      // Give the first array a chance to clear the rail and the projecting cages.
      const frontRow = n === 0 && tries < 12
      const deep = frontRow ? .23 + r() * .52 : r() < .65 ? .23 + r() * 1.45 : 1.7 + r() * 2.6
      const tall = frontRow ? 4.5 + r() * 1.5 : 1.9 + r() * 2.2 + (deep > 1.7 ? 1.6 : 0) + (r() < .12 ? 1.5 : 0)
      const lug = mast(kit, room, r, left + .12 + r() * (right - left - .24), roof, z + deep, tall, low, left, right)
      if (lug) { lugs.push(lug); n++ }
    }
    pipesOver(kit, r, left, right, roof, z, bay.high, low)
  }

  // Cables run from mast to mast, along the front and across the passage.
  const r = random(6011)
  lugs.sort((a, b) => a[0] - b[0])
  if (!low) for (let i = 1; i < lugs.length; i++) {
    const a = lugs[i - 1], b = lugs[i]
    const distance = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2])
    if (distance > 5 || distance < .7 || r() < .35) continue
    const sag = .12 + r() * .3
    // Reserve the full drop, including the wire thickness and the room's contact tolerance.
    const space = new T.Box3().setFromPoints([new T.Vector3(...a), new T.Vector3(...b)]).expandByScalar(.014)
    space.min.y -= sag
    if (!room.clear(space)) continue
    room.take(space)
    kit.cable('road-roof-aerial', a, b, sag, .006, r() < .7 ? '#1d1c19' : '#4a4034')
    i++
  }
  const washing = lines.build()
  g.add(washing, kit.build(low))
}

// Overflow and vent pipes that come up from the roof, hook over the coping and end clear of the wall, each with
// the stain it has left.
function pipesOver(kit: Parts, r: () => number, left: number, right: number, roof: number, z: number, high: number, low: boolean) {
  for (let i = 0, n = low ? 1 : 2 + Math.floor(r() * 2); i < n; i++) {
    const x = left + .25 + r() * (right - left - .5), over = roof + high + .14, out = z - .15
    const tone = ['#6a5446', '#52605a', '#8d8a7e', '#4a4438'][Math.floor(r() * 4)], end = roof + .03 + r() * high * .5
    const doc = 'road-drainpipe'
    kit.rod(doc, [x, over - .06, z + .03], [x, over, z - .03], .032, tone)
    kit.rod(doc, [x, over, z - .03], [x, over, out + .03], .032, tone)
    kit.rod(doc, [x, over, out + .03], [x, over - .06, out], .032, tone)
    kit.rod(doc, [x, over - .06, out], [x, end, out], .032, tone)
    kit.rod(doc, [x, end, out], [x, end + .05, out], .042, '#2e2a24')
    kit.solid('cube', doc, [x, end - .2, z - .0555], [.05 + r() * .06, .34, .002], '#3a3a2c')
  }
}

// Lettering brushed straight on the wall, weathered.
function painted(g: T.Group, x: number, y: number, z: number, w: number, h: number, words: string, ground: boolean) {
  const count = [...words].length
  const map = canvasMap(160 * count, 160, c => {
    const r = random(83 + count)
    if (ground) { c.fillStyle = '#ddd7c4'; c.fillRect(0, 0, 160 * count, 160) }
    c.fillStyle = '#a8261c'; c.textAlign = 'center'; c.textBaseline = 'middle'
    c.font = 'bold 136px "Noto Serif CJK TC", "Microsoft JhengHei", serif'
    ;[...words].forEach((ch, i) => c.fillText(ch, 80 + i * 160, 86))
    if (ground) for (let i = 0; i < 90; i++) { c.fillStyle = 'rgba(70,56,34,' + r() * .3 + ')'; c.fillRect(r() * 160 * count, r() * 160, 1 + r() * 4, 6 + r() * 50) }
    c.globalCompositeOperation = 'destination-out'
    for (let i = 0; i < 260 * count; i++) { c.fillStyle = 'rgba(0,0,0,' + r() * (ground ? .12 : .8) + ')'; c.fillRect(r() * 160 * count, r() * 160, 1 + r() * 5, 1 + r() * 5) }
  })
  const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshLambertMaterial({ map, transparent: true, depthWrite: ground, alphaTest: .05 }))
  m.position.set(x, y, z)
  m.rotation.y = Math.PI
  g.add(m)
}

// The long white board stood on a parapet, on two braced legs behind it.
function roofBoard(g: T.Group, room: Room, x: number, y: number, z: number) {
  about(g, 'road-walled-city-block', () => {
    box(g, [x, y + .36, z], [2.34, .5, .035], '#6c6456')
    painted(g, x, y + .36, z - .019, 2.26, .44, '\u9673\u5fd7\u5049\u7259\u91ab', true)
    for (const s of [-.95, .95]) box(g, [x + s, y + .055, z], [.05, .11, .035], '#3d372e')
  })
  room.take(room.box(x - 1.18, y, z - .03, x + 1.18, y + .62, z + .03))
}
