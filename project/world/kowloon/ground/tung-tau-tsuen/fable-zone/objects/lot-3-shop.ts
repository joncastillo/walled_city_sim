import * as T from 'three'
import { random, type Parts } from './lot-3-kit'
import { atlas, cloth, grain, iron, lamp, plastic, px, runs, wood } from './lot-3-finishes'
import { blob, cells, details, dim, drip, shopShell } from './lot-3-fittings'
import { basins, broom, buckets, carton, drum, duster, FAR, flask, hose, kettle, ladder, NEAR, stools, stove } from './lot-3-goods'

// The ground floor of lot 3: a hardware and household goods shop open to the pavement. The shop, its name (Hop Hing
// Hardware) and its stock are invented; the brief only asks for brooms, buckets and coils of hose hung out.
const FONT = '"SignBrushEstate", "DFKai-SB", "KaiTi", serif'
const A = 1024
const cell = {
  sign: px(A, 0, 0, 1024, 232), drawers: px(A, 0, 256, 512, 512), tools: px(A, 512, 256, 512, 512),
  shelf: px(A, 0, 768, 512, 256), carton: [0, 1, 2].map(i => px(A, 512 + i * 128, 768, 128, 128)),
  hanger: px(A, 896, 768, 128, 256), prices: px(A, 512, 896, 256, 128), shrine: px(A, 768, 896, 128, 128),
}
const board = () => atlas('lot-3-shop', A, c => {
  const r = random(401)
  c.textAlign = 'center'; c.textBaseline = 'middle'
  // The name board: deep red ground, yellow brush characters read from the right, a small line of trades below.
  c.fillStyle = '#7e1f18'; c.fillRect(0, 0, 1024, 232)
  c.strokeStyle = '#d9b24a'; c.lineWidth = 5; c.strokeRect(12, 12, 1000, 208)
  c.fillStyle = '#e6c458'; c.font = '700 132px ' + FONT
  ;[...'\u5408\u8208\u4e94\u91d1'].forEach((ch, i) => c.fillText(ch, 1024 - 150 - i * 240, 96))
  c.font = '700 34px ' + FONT; c.fillStyle = '#eadfc0'
  ;[...'\u5bb6\u5ead\u7528\u54c1\u3000\u6c34\u5589\u6750\u6599\u3000\u6cb9\u6f06\u96dc\u8ca8'].forEach((ch, i) => c.fillText(ch, 1024 - 190 - i * 46, 192))
  c.save(); c.beginPath(); c.rect(0, 0, 1024, 232); c.clip()
  runs(c, 1024, 232, 120, 160, ['#2a1a1440', '#e8d8c020', '#1c141038'], 402, false)
  c.restore()
  // A wall of small timber drawers, each with a paper label and a brass pull.
  c.fillStyle = '#5a4026'; c.fillRect(0, 256, 512, 512)
  for (let i = 0; i < 8; i++) for (let j = 0; j < 10; j++) {
    const x = i * 64, y = 256 + j * 51.2
    c.fillStyle = ['#8a6a42', '#7c5e3a', '#94744a'][(i * 3 + j * 5) % 3]; c.fillRect(x + 3, y + 3, 58, 45)
    c.fillStyle = 'rgba(30,20,10,.35)'; c.fillRect(x + 3, y + 44, 58, 4)
    c.fillStyle = '#d8ceb0'; c.fillRect(x + 14, y + 9, 36, 15)
    c.fillStyle = '#3a3026'; c.fillRect(x + 18 + r() * 4, y + 14, 14 + r() * 12, 2); c.fillRect(x + 18, y + 19, 10 + r() * 14, 2)
    c.fillStyle = '#b89a4e'; c.beginPath(); c.arc(x + 32, y + 35, 4, 0, 6.3); c.fill()
  }
  // Tools hung on a painted wall: saws, hammers, spanners, cards of padlocks.
  c.fillStyle = '#9fa894'; c.fillRect(512, 256, 512, 512)
  for (let i = 0; i < 26; i++) {
    const x = 540 + (i % 7) * 70 + r() * 12, y = 290 + Math.floor(i / 7) * 122 + r() * 14, k = i % 5
    c.save(); c.translate(x, y)
    c.fillStyle = '#2a2622'; c.fillRect(-1, -14, 3, 8)
    if (k === 0) { c.fillStyle = '#b8b8b0'; c.beginPath(); c.moveTo(0, 0); c.lineTo(26, 6); c.lineTo(22, 86); c.lineTo(4, 86); c.fill(); c.fillStyle = '#8a5a30'; c.fillRect(-4, -8, 34, 24) }
    else if (k === 1) { c.fillStyle = '#a07848'; c.fillRect(6, 0, 8, 84); c.fillStyle = '#4a4844'; c.fillRect(-8, -6, 38, 18) }
    else if (k === 2) { c.fillStyle = '#c4c4bc'; c.fillRect(6, 0, 9, 80); c.beginPath(); c.arc(10, -2, 13, 0, 6.3); c.arc(10, 84, 10, 0, 6.3); c.fill(); c.fillStyle = '#9fa894'; c.fillRect(6, -12, 8, 12) }
    else if (k === 3) { c.fillStyle = '#e4dcc0'; c.fillRect(-6, 0, 44, 70); c.fillStyle = '#b89a4e'; c.fillRect(6, 28, 20, 24); c.strokeStyle = '#b8b8b0'; c.lineWidth = 3; c.beginPath(); c.arc(16, 26, 8, 3.14, 0); c.stroke() }
    else { c.fillStyle = '#b8322a'; c.fillRect(2, 0, 7, 40); c.fillRect(16, 0, 7, 40); c.fillStyle = '#b8b8b0'; c.beginPath(); c.moveTo(4, 40); c.lineTo(20, 90); c.lineTo(22, 40); c.moveTo(20, 40); c.lineTo(6, 90); c.lineTo(4, 40); c.fill() }
    c.restore()
  }
  runs(c, 1024, 768, 60, 200, ['#3a342c30'], 403, false)
  // A shelf seen end on: rows of cartons and tins, used deep in the shop where no one can reach.
  c.fillStyle = '#2c241c'; c.fillRect(0, 768, 512, 256)
  for (let j = 0; j < 3; j++) {
    c.fillStyle = '#7a6040'; c.fillRect(0, 768 + j * 85 + 78, 512, 7)
    for (let x = 4; x < 500;) {
      const w = 22 + r() * 44, h = 34 + r() * 40
      c.fillStyle = ['#b89468', '#c8b48a', '#3f6a8a', '#b8322a', '#d9a92e', '#6d8a6a', '#d8d4c8'][Math.floor(r() * 7)]
      c.fillRect(x, 768 + j * 85 + 78 - h, w, h)
      c.fillStyle = 'rgba(240,232,210,.7)'; c.fillRect(x + 4, 768 + j * 85 + 78 - h + 8, w - 8, h * .3)
      c.fillStyle = 'rgba(20,14,10,.3)'; c.fillRect(x + w - 2, 768 + j * 85 + 78 - h, 2, h)
      x += w + 1 + r() * 6
    }
  }
  // Carton labels: nails, light bulbs, mosquito coils. Brands invented.
  const words = ['\u9435\u91d8', '\u71c8\u6ce1', '\u868a\u9999']
  words.forEach((w, i) => {
    const x = 512 + i * 128
    c.fillStyle = ['#c8ae82', '#d9d2bc', '#3f7a52'][i]; c.fillRect(x, 768, 128, 128)
    c.fillStyle = ['#8a2a20', '#2f4f8a', '#f0e6b8'][i]; c.font = '700 50px ' + FONT; c.fillText(w, x + 64, 768 + 52)
    c.fillRect(x + 14, 768 + 92, 100, 5); c.font = '700 16px Georgia, serif'; c.fillText(['2 INCH', '60W 220V', 'COILS'][i], x + 64, 768 + 112)
  })
  // Hand written prices on card, a hanging strip for key cutting, the earth god's shrine board.
  c.fillStyle = '#e4dcc0'; c.fillRect(512, 896, 256, 128)
  c.fillStyle = '#a3241c'; c.font = '700 40px ' + FONT
  c.fillText('\u6bcf\u500b', 560, 930); c.fillText('\u4e09\u5143', 560, 986); c.fillText('\u5927\u6e1b\u50f9', 680, 958)
  c.strokeStyle = '#3a342c'; c.lineWidth = 2; c.strokeRect(516, 900, 100, 120); c.strokeRect(620, 900, 144, 120)
  c.fillStyle = '#e9e2cc'; c.fillRect(896, 768, 128, 256)
  c.strokeStyle = '#a3241c'; c.lineWidth = 6; c.strokeRect(902, 774, 116, 244)
  c.fillStyle = '#17120e'; c.font = '700 76px ' + FONT
  ;[...'\u914d\u5319'].forEach((ch, i) => c.fillText(ch, 960, 840 + i * 110))
  c.fillStyle = '#a3201a'; c.fillRect(768, 896, 128, 128)
  c.fillStyle = '#e6c458'; c.font = '700 20px ' + FONT
  ;[...'\u9580\u53e3\u571f\u5730\u8ca1\u795e'].forEach((ch, i) => c.fillText(ch, 832, 908 + i * 19.5))
  c.strokeStyle = '#e6c458'; c.lineWidth = 2; c.strokeRect(814, 898, 36, 124)
  grain(c, A, A, 14, 404)
})

const W = 3.1, L = .2, R = 2.9, CEIL = 2.8, DEEP = 3.0, FLOOR = .06

// The name board, hung on the front of the first floor verandah: timber frame, sheet face, two angle brackets.
export function nameBoard(p: Parts, y: number, z: number) {
  p.box(wood(), [W / 2, y, z + .02], [2.78, .66, .035], { tint: '#3a241a' })
  p.card(board(), [W / 2, y, z - .001], 2.7, .6, cell.sign)
  for (const s of [-1, 1]) p.box(wood(), [W / 2, y + s * .315, z - .01], [2.8, .035, .05], { tint: '#4a2c1e' })
  for (const s of [-1, 1]) p.box(wood(), [W / 2 + s * 1.385, y, z - .01], [.035, .66, .05], { tint: '#4a2c1e' })
  drip(p, .3, 2.8, y - .33, z - .004, .25, 4)
}

export function hardwareShop(p: Parts, wallTint: string) {
  const sign = board(), bits = details(), r = random(410)
  const inside = dim('#aab59c', .62), dado = '#566b58'
  shopShell(p, { tint: wallTint, dado, inside, ceil: CEIL, deep: DEEP })
  // The shutter rolled up in its box, three slats showing, and the guides down each pier.
  p.span(iron(), [L, 2.58, .03], [R, CEIL, .27], { tint: '#6a6e64' })
  p.card(bits, [W / 2, 2.52, .15], R - L - .1, .12, [cells.slats[0], cells.slats[3] - .047, cells.slats[2], cells.slats[3]], { tint: '#8c9086' })
  for (const x of [L + .02, R - .02]) p.box(iron(), [x, 1.3, .15], [.04, 2.56, .06], { tint: '#5a5e54' })
  // Two fluorescent tubes on the ceiling and a bare bulb over the counter.
  for (const z of [.9, 2.1]) {
    p.box(iron(), [W / 2, CEIL - .035, z], [1.26, .045, .07], { tint: '#c8c8c0' })
    p.add(lamp(), new T.CylinderGeometry(.016, .016, 1.2, 8).rotateZ(Math.PI / 2).translate(W / 2, CEIL - .075, z))
  }
  // Left wall: plank shelves on brackets, loaded. Deep shelves show a painted run of stock behind the real things.
  const shelfX = L + .012
  for (let j = 0; j < 5; j++) {
    const y = .5 + j * .45
    p.span(wood(), [shelfX, y - .025, .45], [shelfX + .34, y, 2.95], { tint: dim('#9a7a50', .8) })
    p.place([shelfX + .02, y + .2, 1.7], -Math.PI / 2, () => p.card(sign, [0, 0, 0], 2.5, .4, cell.shelf, { tint: dim('#ffffff', .55) }))
    for (let k = 0; k < 7; k++) {
      const z = .6 + k * .34 + r() * .05, x = shelfX + .2
      const pick = Math.floor(r() * 5)
      if (pick === 0) kettle(p, [x, y, z], 1.2 + r(), .8, FAR)
      else if (pick === 1) flask(p, [x, y, z], ['#b8322a', '#2f6a8a', '#d9a92e', '#4a7a52'][k % 4])
      else if (pick === 2) p.place([x, y, z], Math.PI / 2, () => carton(p, sign, [0, .1, 0], [.26, .2, .2], cell.carton[k % 3]))
      else if (pick === 3) for (let n = 0; n < 2; n++) p.turned(iron(), [[0, 0], [.055, 0], [.055, .12], [0, .12]], [x, y + n * .122, z], { tint: ['#d8d4c8', '#31508a', '#b8322a'][(k + n) % 3], sides: FAR })
      else buckets(p, [x, y, z], ['#3f6a9a', '#b8322a', '#d8d4c8'][k % 3], 2, .6, FAR)
    }
  }
  for (const z of [.47, 1.7, 2.93]) p.span(wood(), [shelfX, FLOOR, z - .02], [shelfX + .04, 2.55, z + .02], { tint: dim('#8a6a44', .7) })
  // Right wall: tools hung on the paint over a bench of paint tins and rope.
  p.place([R - .014, 1.75, 1.75], Math.PI / 2, () => p.card(sign, [0, 0, 0], 2.3, 1.7, cell.tools, { tint: dim('#ffffff', .72) }))
  p.span(wood(), [R - .45, FLOOR, .5], [R - .012, .8, 2.9], { tint: dim('#7a5c3a', .8) })
  // Two plank shelves on brackets cross the tool wall, with tins of paint and boxed fittings.
  for (const y of [1.32, 1.86]) {
    p.span(wood(), [R - .3, y - .022, .55], [R - .012, y, 2.85], { tint: dim('#9a7a50', .8) })
    for (const z of [.7, 1.7, 2.7]) p.rod(iron(), [R - .28, y - .022, z], [R - .014, y - .24, z], .006, { tint: '#3a3028', sides: 4 })
    for (let k = 0; k < 8; k++) {
      const z = .7 + k * .28 + r() * .04
      if ((k + (y > 1.5 ? 1 : 0)) % 3) p.turned(iron(), [[0, 0], [.07, 0], [.07, .15], [0, .15]], [R - .16, y, z], { tint: ['#d8d4c8', '#31508a', '#b8322a', '#4a7a52'][Math.floor(r() * 4)], sides: FAR })
      else p.place([R - .16, y, z], Math.PI / 2, () => carton(p, sign, [0, .09, 0], [.24, .18, .2], cell.carton[k % 3]))
    }
  }
  for (let k = 0; k < 9; k++) {
    const z = .65 + k * .25, x = R - .25
    if (k % 3 === 2) hose(p, [x, .86, z], [Math.PI / 2, 0, 0], ['#b8a070', '#8a8478'][k % 2], 5, .11, 12)
    else for (let n = 0; n < 2 + k % 2; n++) p.turned(iron(), [[0, 0], [.085, 0], [.085, .17], [.08, .175], [0, .175]], [x + (n % 2) * .02, .8 + n * .177, z], { tint: ['#d8d4c8', '#4a7a52', '#b8322a', '#d9a92e'][(k + n) % 4], sides: FAR + 1 })
  }
  // Back: the wall of drawers behind a timber counter with a glass top, a calendar, a balance for nails.
  p.card(sign, [W / 2, 1.72, DEEP - .004], 2.6, 2.1, cell.drawers, { tint: dim('#ffffff', .6) })
  p.span(wood(), [1.0, FLOOR, 2.25], [2.45, .92, 2.7], { tint: [dim('#6a4a30', .6), '#6a4a30'] })
  p.span(plastic(), [.98, .92, 2.22], [2.47, .94, 2.72], { tint: '#5a6a62' })
  p.card(bits, [.72, 2.0, DEEP - .01], .26, .36, cells.calendar, { tint: '#b8b0a0' })
  carton(p, sign, [1.3, 1.05, 2.45], [.3, .22, .24], cell.carton[0]); carton(p, sign, [2.1, 1.03, 2.45], [.26, .18, .22], cell.carton[1])
  p.card(sign, [1.72, 1.06, 2.4], .3, .16, cell.prices)
  // The earth god's shrine at the foot of the west pier, with its incense tin.
  p.box(wood(), [L + .19, .2, .16], [.3, .3, .1], { tint: '#8a1f18' })
  p.card(sign, [L + .19, .2, .108], .24, .26, cell.shrine)
  p.turned(iron(), [[0, 0], [.04, 0], [.045, .07], [0, .07]], [L + .19, FLOOR, .04], { tint: '#b8322a', sides: 10 })
  for (let i = 0; i < 3; i++) p.rod(wood(), [L + .18 + i * .01, .13, .04], [L + .17 + i * .02, .32, .03], .0025, { tint: '#b85a3a', sides: 4 })
}

// What hangs from the hooks under the verandah's edge and stands on the pavement, all within z -1.0.
export function hungOut(p: Parts, under: number) {
  const sign = board(), z = -.62, r = random(420)
  // An iron rail on drop rods carries the hooks.
  p.rod(iron(), [.25, under - .16, z], [2.85, under - .16, z], .012, { tint: '#4a3a2c', sides: 6 })
  for (const x of [.3, 1.55, 2.8]) p.rod(iron(), [x, under, z], [x, under - .16, z], .008, { tint: '#4a3a2c', sides: 5 })
  const string = (x: number, y: number, zz = z) => p.rod(cloth(), [x, under - .16, zz], [x, y, zz], .003, { tint: '#c8bc98', sides: 4 })
  // Brooms hung head up in a bunch, a string mop, two dusters.
  for (let i = 0; i < 4; i++) { const x = .42 + i * .13; string(x, under - .32); broom(p, [x, under - .34, z + (i % 2) * .05], [Math.PI + (r() - .5) * .12, r() * 3, (r() - .5) * .1], i === 3 ? 2 : i % 2, 421 + i) }
  for (let i = 0; i < 3; i++) { const x = 1.02 + i * .1; string(x, under - .3); duster(p, [x, under - .3, z], 430 + i) }
  // Coils of hose in green, orange and clear blue, hung flat to the road.
  hose(p, [1.52, under - .5, z], [0, 0, 0], '#3f7a4a', 5, .21, 30); string(1.52, under - .3)
  hose(p, [1.98, under - .46, z - .02], [0, .25, 0], '#c8742a', 5, .19, 30); string(1.98, under - .28, z - .02)
  hose(p, [1.75, under - .78, z + .03], [0, -.2, 0], '#6a9ab0', 4, .17, 28); string(1.75, under - .62, z + .03)
  // Buckets nested and hung by a cord through their handles, kettles strung in a chain, a strip sign for key cutting.
  p.place([2.38, under - .98, z], [.08, .4, .06], () => buckets(p, [0, 0, 0], '#b8322a', 4, 1, NEAR)); string(2.38, under - .5)
  p.place([2.68, under - .82, z + .04], [-.06, 1, 0], () => buckets(p, [0, 0, 0], '#3f6a9a', 3, .9, NEAR)); string(2.68, under - .4, z + .04)
  for (let i = 0; i < 3; i++) kettle(p, [2.16 - i * .02, under - .56 - i * .27, z + .1], i * 1.3, .85, 16)
  string(2.16, under - .4, z + .1)
  p.box(wood(), [.3, under - .52, z - .12], [.012, .5, .25], { tint: '#d8d0b8' })
  for (const s of [-1, 1]) p.place([.3 + s * .007, under - .52, z - .12], -s * Math.PI / 2, () => p.card(sign, [0, 0, 0], .24, .48, cell.hanger))
  // West of the door: a drum of brooms and mops, stacks of buckets and basins.
  drum(p, [.42, 0, -.42], '#3f5a6a')
  for (let i = 0; i < 6; i++) broom(p, [.42 + Math.cos(i) * .09, .28, -.42 + Math.sin(i) * .09], [(r() - .5) * .3, i * 1.1, (r() - .5) * .3], i % 3, 440 + i)
  buckets(p, [.86, 0, -.3], '#b8322a', 6, 1, NEAR); buckets(p, [.8, 0, -.68], '#3f6a9a', 4, 1, NEAR); buckets(p, [1.12, 0, -.52], '#d9a92e', 3, .85, NEAR)
  basins(p, [.4, 0, -.86], ['#b8322a', '#4a8a6a', '#3f6a9a', '#d8d4c8'], 7, 1, 28)
  // East of the door: a trestle table of basins, flasks and kettles, stools, clay stoves, a ladder, hose on the pier.
  p.span(wood(), [1.98, .46, -.96], [2.86, .49, -.26], { tint: '#8a7452' })
  for (const [x, zz] of [[2.02, -.92], [2.82, -.92], [2.02, -.3], [2.82, -.3]]) p.span(wood(), [x - .025, 0, zz - .025], [x + .025, .46, zz + .025], { tint: '#6a583e' })
  basins(p, [2.22, .49, -.74], ['#d8d4c8', '#b8322a'], 4, .8, 24); kettle(p, [2.62, .49, -.8], .7, 1, 16); kettle(p, [2.66, .49, -.5], 2.2, 1.15, 16)
  for (let i = 0; i < 4; i++) flask(p, [2.12 + i * .13, .49, -.4 - (i % 2) * .08], ['#b8322a', '#2f6a8a', '#d9a92e', '#4a7a52'][i])
  p.place([2.42, .57, -.955], [-.25, 0, 0], () => p.card(sign, [0, 0, 0], .3, .16, cell.prices))
  stove(p, [2.2, 0, -.6]); stove(p, [2.5, 0, -.66]); stools(p, [2.72, 0, -.1], '#b8322a', 5)
  ladder(p, [2.99, 0, -.46], 2.5, .16)
  hose(p, [3.0, 1.75, -.03], [0, 0, 0], '#2a2a28', 6, .2, 28)
  p.rod(iron(), [3.0, 1.95, 0], [3.0, 1.95, -.07], .006, { tint: '#4a3a2c', sides: 5 })
  // Dirt and shade where each thing meets the pavement, and along the foot of the piers and the step.
  for (const [x, zz, w] of [[.42, -.42, .95], [.86, -.3, .72], [.8, -.68, .72], [1.12, -.52, .6], [.4, -.86, 1.05], [2.2, -.6, .74], [2.5, -.66, .74], [2.72, -.1, .8]])
  // Twice: a wide soft one, and a tight dark one right at the foot, where no sky reaches.
  { blob(p, x, 0, zz, w, w, 0); blob(p, x, .001, zz, w * .62, w * .62, 0) }
  blob(p, 2.42, 0, -.61, 1.7, 1.5, 1)
  blob(p, W / 2, 0, -.05, 3.8, .8, 1); blob(p, .1, 0, -.1, .9, .8, 0); blob(p, 3.0, 0, -.1, .9, .8, 0)
  blob(p, W / 2, FLOOR, .5, 2.9, 1.6, 2)
}
