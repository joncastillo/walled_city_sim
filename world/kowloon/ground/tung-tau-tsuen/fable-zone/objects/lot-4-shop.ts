import * as T from 'three'
import { canvasMap } from '../../../../../../materials/canvas-map'
import { random, type Finish, type Parts, type V3 } from './lot-3-kit'
import doctorBoard from '../assets/lot-4/doctor-board.webp?url'
import { brass, cloth, grain, iron, plastic, px, render, runs, wood } from './lot-3-finishes'
import { awning, blob, cells, details, dim, drip, shopShell } from './lot-3-fittings'
import { kettle } from './lot-3-goods'

// The ground floor of lot 4: on the west a roller shutter stopped half way down over a store room, on the east a
// herbal tea counter with two brass urns. The tea shop's name (Kwong On) and its list of teas on hung tablets are
// invented; the teas themselves are the ordinary ones of a Hong Kong counter of the time.
const FONT = '"SignBrushEstate", "DFKai-SB", "KaiTi", serif'
const A = 1024
const cell = {
  fascia: px(A, 0, 0, 768, 192), doctor: px(A, 832, 0, 192, 1024),
  tablet: [0, 1, 2, 3, 4, 5].map(i => px(A, i * 64, 192, 64, 256)), tiles: px(A, 384, 192, 256, 256), shelf: px(A, 0, 448, 512, 320),
  cartons: [0, 1].map(k => px(A, 512, 448 + k * 128 + 1, 256, 126)), notice: px(A, 0, 768, 128, 256), licence: px(A, 128, 768, 128, 192), price: px(A, 256, 768, 192, 128),
  bowl: px(A, 448, 768, 128, 128), sack: px(A, 576, 768, 192, 256),
}
export const doctorCell = cell.doctor
function paintBoard(c: CanvasRenderingContext2D) {
  const r = random(1401)
  c.textAlign = 'center'; c.textBaseline = 'middle'
  // The tea shop's fascia: cream ground, dark green characters read from the right, a red line round it.
  c.fillStyle = '#e4dcc2'; c.fillRect(0, 0, 768, 192)
  c.strokeStyle = '#a3241c'; c.lineWidth = 6; c.strokeRect(10, 10, 748, 172)
  c.fillStyle = '#1f4a34'; c.font = '700 128px ' + FONT
  ;[...'\u5ee3\u5b89\u6dbc\u8336'].forEach((ch, i) => c.fillText(ch, 768 - 110 - i * 182, 98))
  c.save(); c.beginPath(); c.rect(0, 0, 768, 192); c.clip()
  runs(c, 768, 192, 90, 150, ['#5a4a3040', '#3a342a30', '#6e3a1c30'], 1402, false)
  c.restore()
  // The doctor's board, 0.95 m by 5 m: white enamel, the trade in red, the name in black, the floor at the foot.
  c.fillStyle = '#e9e6dc'; c.fillRect(832, 0, 192, 1024)
  c.strokeStyle = '#a3201a'; c.lineWidth = 5; c.strokeRect(839, 7, 178, 1010)
  ;[...'\u897f\u91ab\u912d\u5fb7\u660e\u91ab\u5e2b'].forEach((ch, i) => {
    const y = 78 + i * 118
    if (i < 2) { c.fillStyle = '#a3201a'; c.beginPath(); c.arc(928, y, 60, 0, 6.3); c.fill(); c.fillStyle = '#f2efe4' } else c.fillStyle = i > 4 ? '#a3201a' : '#17120e'
    c.font = '700 ' + (i < 2 ? 88 : 116) + 'px ' + FONT; c.fillText(ch, 928, y)
  })
  c.fillStyle = '#17120e'; c.font = '700 40px ' + FONT
  ;[...'\u5167\u5152\u79d1'].forEach((ch, i) => c.fillText(ch, 968, 888 + i * 42))
  ;[...'\u8acb\u4e0a\u4e09\u6a13'].forEach((ch, i) => c.fillText(ch, 888, 868 + i * 40))
  boardWear(c)
  // Six hung tablets naming the teas: red lacquer, yellow characters.
  const teas = ['\u5eff\u56db\u5473', '\u4e94\u82b1\u8336', '\u9280\u83ca\u9732', '\u9f9c\u82d3\u818f', '\u7af9\u8517\u6c34', '\u706b\u9ebb\u4ec1']
  teas.forEach((tea, i) => {
    const x = i * 64
    c.fillStyle = i % 2 ? '#8a1f18' : '#9a261c'; c.fillRect(x, 192, 64, 256)
    c.strokeStyle = '#d9b24a'; c.lineWidth = 2; c.strokeRect(x + 4, 196, 56, 248)
    c.fillStyle = '#ecd06a'; c.font = '700 50px ' + FONT
    ;[...tea].forEach((ch, k) => c.fillText(ch, x + 32, 192 + 52 + k * 74))
  })
  // Counter tiles: white squares, a green band along the top, dirt in the joints.
  c.fillStyle = '#d9d8cc'; c.fillRect(384, 192, 256, 256)
  for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) {
    c.fillStyle = j === 1 ? '#3f7a5a' : ['#e6e5da', '#deddd0', '#e9e8e0'][(i * 5 + j * 3) % 3]
    c.fillRect(384 + i * 32 + 1.5, 192 + j * 32 + 1.5, 29, 29)
    c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(384 + i * 32 + 3, 192 + j * 32 + 3, 20, 3)
  }
  c.save(); c.beginPath(); c.rect(384, 192, 256, 256); c.clip()
  runs(c, 1024, 448, 200, 120, ['#5a4a3030', '#3a342a28'], 1404, false)
  c.restore()
  // The wall behind the counter: shelves of jars and paper packets of herbs, a mirror with a painted greeting.
  c.fillStyle = '#b8c0a8'; c.fillRect(0, 448, 512, 320)
  // (The shelves and what stands on them are real parts, built in teaCounter; here only the limewashed wall, the
  // shadow each shelf throws on it and the grease that has crept up from the urns.)
  for (let j = 0; j < 3; j++) { const y = 448 + 100 + j * 80, shade = c.createLinearGradient(0, y, 0, y + 46); shade.addColorStop(0, 'rgba(30,34,26,.5)'); shade.addColorStop(1, 'rgba(30,34,26,0)'); c.fillStyle = shade; c.fillRect(0, y, 316, 46) }
  c.save(); c.beginPath(); c.rect(0, 448, 512, 320); c.clip()
  runs(c, 512, 768, 120, 200, ['#5a4a3026', '#3a342a22'], 1406, false)
  const soot = c.createLinearGradient(0, 600, 0, 768); soot.addColorStop(0, 'rgba(50,44,32,0)'); soot.addColorStop(1, 'rgba(50,44,32,.4)'); c.fillStyle = soot; c.fillRect(0, 600, 512, 168)
  c.restore()
  c.fillStyle = '#8fa0a4'; c.fillRect(330, 470, 164, 230)
  const sheen = c.createLinearGradient(330, 470, 494, 700); sheen.addColorStop(0, 'rgba(230,240,240,.6)'); sheen.addColorStop(.5, 'rgba(120,140,144,.1)'); sheen.addColorStop(1, 'rgba(60,70,72,.4)')
  c.fillStyle = sheen; c.fillRect(330, 470, 164, 230)
  c.strokeStyle = '#5a3a24'; c.lineWidth = 8; c.strokeRect(330, 470, 164, 230)
  c.fillStyle = '#a3201a'; c.font = '700 40px ' + FONT
  ;[...'\u751f\u610f\u8208\u9686'].forEach((ch, k) => c.fillText(ch, 412, 508 + k * 50))
  // Cartons in the store room, stencilled; a sack of dried herbs.
  // Two carton fronts, one over the other (each 256 by 128): brown board with its flutes showing faintly, a strip of
  // tape down from the lid, a small stencil and handling marks, scuffed corners.
  ;[['\u6dbc\u8336\u6750\u6599', '#7a2a20', '#b08c60'], ['\u5c0f\u5fc3\u8f15\u653e', '#2a3a6a', '#a98356']].forEach(([words, ink, ground], k) => {
    const x = 512, y = 448 + k * 128
    c.fillStyle = ground; c.fillRect(x, y, 256, 128)
    for (let i = 0; i < 64; i++) { c.fillStyle = i % 2 ? 'rgba(60,40,20,.07)' : 'rgba(255,240,210,.05)'; c.fillRect(x + i * 4, y, 2, 128) }
    c.fillStyle = 'rgba(60,40,20,.45)'; c.fillRect(x, y + 1, 256, 2); c.fillRect(x, y + 125, 256, 2)
    c.fillStyle = 'rgba(206,188,150,.75)'; c.fillRect(x + 108, y, 40, 30 + k * 8)
    c.fillStyle = 'rgba(255,255,255,.18)'; c.fillRect(x + 110, y, 4, 30 + k * 8)
    c.fillStyle = ink; c.globalAlpha = .78; c.font = '700 22px ' + FONT; c.fillText(words, x + 128, y + 62)
    c.font = '700 11px Arial, sans-serif'; c.fillText(k ? 'HANDLE WITH CARE' : 'NET 20 KG', x + 128, y + 84)
    c.strokeStyle = ink; c.lineWidth = 2; c.strokeRect(x + 16, y + 92, 22, 22)
    c.beginPath(); c.moveTo(x + 27, y + 96); c.lineTo(x + 27, y + 110); c.moveTo(x + 21, y + 102); c.lineTo(x + 27, y + 96); c.lineTo(x + 33, y + 102); c.stroke()
    c.globalAlpha = 1
    for (let i = 0; i < 26; i++) { const bx = x + r() * 256, by = y + r() * 128, rad = 6 + r() * 20, g = c.createRadialGradient(bx, by, 0, bx, by, rad); g.addColorStop(0, r() < .6 ? 'rgba(50,34,18,.2)' : 'rgba(230,210,170,.14)'); g.addColorStop(1, 'rgba(50,34,18,0)'); c.fillStyle = g; c.fillRect(Math.max(x, bx - rad), Math.max(y, by - rad), Math.min(rad * 2, x + 256 - bx + rad), Math.min(rad * 2, y + 128 - by + rad)) }
  })
  c.fillStyle = '#b8a888'; c.fillRect(576, 768, 192, 256)
  for (let i = 0; i < 48; i++) { c.fillStyle = 'rgba(90,70,40,.16)'; c.fillRect(576, 768 + i * 5.4, 192, 2) }
  c.fillStyle = '#7a2a20'; c.font = '700 44px ' + FONT; c.fillText('\u590f\u67af\u8349', 672, 880)
  c.strokeStyle = '#7a2a20'; c.lineWidth = 4; c.strokeRect(606, 840, 132, 84)
  // A paper notice for the shutter, a framed licence, the price card, a bowl of tea under its glass.
  c.fillStyle = '#d8cdac'; c.fillRect(0, 768, 128, 256)
  c.fillStyle = '#7a1c12'; c.font = '700 56px ' + FONT
  ;[...'\u6771\u4e3b\u6709\u4e8b'].forEach((ch, k) => c.fillText(ch, 64, 806 + k * 60))
  c.fillStyle = '#4a3222'; c.fillRect(128, 768, 128, 192); c.fillStyle = '#e4dcc8'; c.fillRect(140, 780, 104, 168)
  c.fillStyle = '#3a342c'; for (let l = 0; l < 14; l++) c.fillRect(150, 800 + l * 10, 60 + r() * 24, 2)
  c.fillStyle = '#a3201a'; c.beginPath(); c.arc(220, 926, 12, 0, 6.3); c.fill()
  c.fillStyle = '#e9e2cc'; c.fillRect(256, 768, 192, 128)
  c.fillStyle = '#a3241c'; c.font = '700 44px ' + FONT; c.fillText('\u6bcf\u7897\u4e00\u5143', 352, 812)
  c.fillStyle = '#17120e'; c.font = '700 30px ' + FONT; c.fillText('\u6e05\u71b1\u89e3\u6bd2', 352, 862)
  const tea = c.createRadialGradient(512, 832, 4, 512, 832, 62)
  tea.addColorStop(0, '#3a2414'); tea.addColorStop(.72, '#2a180c'); tea.addColorStop(.76, '#e4e2da'); tea.addColorStop(.9, '#c9c8c0'); tea.addColorStop(.93, '#2f4f8a'); tea.addColorStop(1, '#d8d6ce')
  c.fillStyle = tea; c.fillRect(448, 768, 128, 128)
  c.fillStyle = 'rgba(255,255,255,.4)'; c.beginPath(); c.ellipse(492, 812, 22, 8, -.6, 0, 6.3); c.fill()
  grain(c, A, A, 12, 1405)
}
// What weather has done to the doctor's board: rust and soot run down the enamel, rust round each fixing bolt.
function boardWear(c: CanvasRenderingContext2D) {
  c.save(); c.beginPath(); c.rect(832, 0, 192, 1024); c.clip()
  runs(c, 1024, 1024, 500, 260, ['#6e3a1c38', '#3a342a2c', '#2a26222c'], 1403, false)
  for (let i = 0; i < 14; i++) { c.fillStyle = 'rgba(110,56,26,.7)'; c.beginPath(); c.arc(840 + (i % 2) * 176, 30 + Math.floor(i / 2) * 160, 4, 0, 6.3); c.fill() }
  c.restore()
}
// The lot's sheet of lettered and pictured surfaces. The doctor's board is a picture file
// (../assets/lot-4/doctor-board.webp, drawn as a flat guide by doctor-board.mjs and to be painted on the owner's
// PC): it is laid over the board drawn here once it has loaded, and weathered again in code.
let sheet: Finish | undefined
export function board(): Finish {
  if (sheet) return sheet
  const map = canvasMap(A, A, paintBoard, true)
  map.wrapS = map.wrapT = T.ClampToEdgeWrapping; map.anisotropy = 8
  const picture = new Image()
  picture.onload = () => {
    const surface = map.image as HTMLCanvasElement, c = surface.getContext('2d')
    if (!c || surface.width !== A) return
    c.drawImage(picture, 832, 0, 192, 1024); boardWear(c); map.needsUpdate = true
  }
  picture.src = doctorBoard
  return sheet = { material: new T.MeshStandardMaterial({ name: 'lot-4-shop', map, vertexColors: true, roughness: .75 }), tile: [0, 0] }
}

const W = 3.1, L = .2, R = 2.9, MID = 1.8, CEIL = 2.75, DEEP = 2.4, FLOOR = .06, G = 3.2

// What polished brass has to reflect at this counter, as a picture of the whole surroundings (all round by all up
// and down): the bright street and sky beyond the awning to the north, the dim shop behind, the tube light
// overhead, the steel counter top below. It is a painted stand-in for the street, not a live reflection.
function surroundings() {
  const map = canvasMap(512, 256, c => {
    const r = random(1420)
    c.fillStyle = '#2c2a22'; c.fillRect(0, 0, 512, 256)
    // The open front fills half the turn (drawn in the middle); the awning cuts the sky off above it.
    const out = c.createLinearGradient(0, 70, 0, 190)
    out.addColorStop(0, '#f4f6f2'); out.addColorStop(.3, '#dfe6ea'); out.addColorStop(.42, '#b8b4a4'); out.addColorStop(.6, '#8c8a80'); out.addColorStop(1, '#5c5a52')
    c.fillStyle = out; c.fillRect(120, 70, 272, 120)
    // The estate block across the road with its rows of windows, a bus, people passing.
    for (let i = 0; i < 40; i++) for (let j = 0; j < 3; j++) { c.fillStyle = 'rgba(60,66,70,.5)'; c.fillRect(126 + i * 6.7, 112 + j * 7, 3.4, 4) }
    c.fillStyle = '#a3382c'; c.fillRect(200, 136, 60, 12); c.fillStyle = '#d8d0b4'; c.fillRect(200, 126, 60, 10)
    for (let i = 0; i < 9; i++) { c.fillStyle = ['#2c3440', '#6a3a30', '#d8d4c8'][i % 3]; c.fillRect(130 + r() * 250, 138, 4, 16) }
    for (const x of [120, 392]) { const edge = c.createLinearGradient(x - 18, 0, x + 18, 0); edge.addColorStop(0, x < 200 ? '#2c2a22' : 'rgba(44,42,34,0)'); edge.addColorStop(1, x < 200 ? 'rgba(44,42,34,0)' : '#2c2a22'); c.fillStyle = edge; c.fillRect(x - 18, 60, 36, 140) }
    // Overhead the rusty awning and ceiling with the tube burning; below, the pale steel of the counter.
    c.fillStyle = '#3a3228'; c.fillRect(0, 0, 512, 66)
    c.fillStyle = '#fbfff4'; c.fillRect(380, 22, 120, 7); c.fillRect(0, 22, 40, 7)
    const top = c.createLinearGradient(0, 196, 0, 256); top.addColorStop(0, '#6c6a62'); top.addColorStop(1, '#c4c4bc'); c.fillStyle = top; c.fillRect(0, 196, 512, 60)
    // The shop side: shelves, red tablets, the mirror catching the street.
    for (let i = 0; i < 12; i++) { c.fillStyle = ['#8a1f18', '#6a4a30', '#a88a4a', '#b8c0a8'][i % 4]; c.fillRect((400 + i * 19) % 512, 80 + (i % 3) * 30, 14, 24) }
    c.fillStyle = '#c8d4d6'; c.fillRect(40, 84, 30, 50)
  })
  map.mapping = T.EquirectangularReflectionMapping
  map.wrapS = map.wrapT = T.ClampToEdgeWrapping
  return map
}
// The urns' own brass: the shared brass, kept polished by daily rubbing, with the counter's surroundings to reflect.
// It takes the place of the shared brass in this lot, so the lot still has twelve materials.
let polish: Finish | undefined
function polished(): Finish {
  if (polish) return polish
  const base = brass(), material = (base.material as T.MeshStandardMaterial).clone()
  material.name = 'lot-4-polished-brass'
  material.envMap = surroundings(); material.envMapIntensity = 1.15; material.roughness = .2; material.metalness = 1
  return polish = { material, tile: base.tile }
}

// A brass tea urn: a gourd on a foot ring, a domed lid with a knob, two ring handles and a tap toward the road.
function urn(p: Parts, at: V3, size = 1) {
  const metal = polished(), tint: [string, string] = ['#9a742e', '#e0b450']
  p.place(at, 0, () => {
    p.turned(metal, [[0, 0], [.13, 0], [.14, .03], [.11, .05], [.135, .075], [.158, .11], [.174, .155], [.18, .2], [.178, .25], [.165, .3], [.143, .34], [.12, .37], [.1, .4], [.112, .425], [.125, .45], [.132, .485], [.128, .52], [.115, .555], [.1, .58], [.105, .6], [.08, .63], [.03, .66], [.025, .69], [.035, .71], [0, .72]], [0, 0, 0], { tint, sides: 28 })
    for (const y of [.1, .37, .58]) p.add(metal, new T.TorusGeometry(y === .1 ? .152 : y === .37 ? .118 : .102, .007, 4, 20).rotateX(Math.PI / 2).translate(0, y, 0), { tint: '#b8903a' })
    for (const s of [-1, 1]) p.add(metal, new T.TorusGeometry(.035, .006, 4, 10).rotateY(Math.PI / 2).translate(s * .18, .27, 0), { tint: '#8a6a2a' })
    p.rod(metal, [0, .11, -.15], [0, .1, -.24], .014, { tint: '#b8903a', sides: 8 })
    p.rod(metal, [0, .1, -.235], [0, .05, -.24], .012, { tint: '#b8903a', sides: 8 })
    p.box(metal, [0, .135, -.21], [.012, .04, .05], { tint: '#6a4a20' })
  }, size)
}
// A rice bowl of tea under a square of glass.
function bowl(p: Parts, at: V3, covered: boolean) {
  p.turned(plastic(), [[0, 0], [.03, 0], [.032, .012], [.06, .05], [.064, .055], [.058, .052], [.03, .016], [0, .016]], at, { tint: ['#c9c8c0', '#eeeee6'], sides: 12 })
  p.add(board(), new T.CircleGeometry(.064, 12).rotateX(-Math.PI / 2).translate(at[0], at[1] + .056, at[2]), { cell: cell.bowl, tint: covered ? '#ffffff' : '#c8c0b0' })
  if (covered) p.box(plastic(), [at[0], at[1] + .06, at[2]], [.11, .004, .11], { tint: '#b9c8c4' })
}

// The half-shut shutter of the west bay and the store room behind it.
function shutterBay(p: Parts) {
  const metal = iron(), sign = board(), stop = 1.32, tint = '#7c8a84'
  // Real slats, each a flattened bar 75 mm deep, from the stop up into the box.
  for (let y = stop + .06; y < 2.58; y += .075)
    p.add(metal, new T.CylinderGeometry(.04, .04, MID - L - .1, 6, 1, false).rotateZ(Math.PI / 2).scale(1, 1, .3).translate((L + MID) / 2, y, .15), { tint: [dim(tint, .7), tint] })
  p.span(metal, [L + .04, stop - .02, .125], [MID - .04, stop + .07, .175], { tint: '#5a5e54' })
  p.span(plastic(), [L + .06, stop - .045, .135], [MID - .06, stop - .02, .165], { tint: '#1c1c1a' })
  for (const x of [L + .5, MID - .5]) p.tube(metal, [[x - .06, stop + .03, .125], [x - .04, stop + .03, .09], [x + .04, stop + .03, .09], [x + .06, stop + .03, .125]], .006, { tint: '#4a4a44', sides: 4 })
  for (const x of [L + .025, MID - .025]) p.box(metal, [x, 1.3, .15], [.05, 2.6, .07], { tint: '#5a5e54' })
  p.span(metal, [L, 2.56, .03], [MID, CEIL, .27], { tint: '#6a6e64' })
  drip(p, L + .05, MID - .05, 2.56, .118, 1.2, 5, '#6a6258')
  p.place([L + .55, 1.9, .104], [0, 0, .03], () => p.card(sign, [0, 0, 0], .2, .4, cell.notice))
  // Behind: a dim room of stacked cartons, a sack, a gas bottle, seen under the shutter.
  // The stack against the back: nine real cartons in three courses, none quite square to the next, the upper ones
  // set back a little as they were thrown up; each front carries its stencil.
  const rc = random(1431)
  for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) {
    const w = .4 + rc() * .03, h = .4, d = .32 + rc() * .04, gloom = .5 + j * .14
    p.place([.33 + i * .425 + w / 2 + (rc() - .5) * .02, FLOOR + j * (h + .004), 1.33 + j * .025 + (rc() - .5) * .03], [0, (rc() - .5) * .09, 0], () => {
      p.box(cloth(), [0, h / 2, 0], [w, h, d], { tint: [dim('#8a6a48', gloom), dim('#b89468', gloom)] })
      p.card(sign, [0, h / 2, -d / 2 - .0015], w - .004, h - .004, cell.cartons[(i + j * 2) % 2], { tint: [dim('#ffffff', gloom - .08), dim('#ffffff', gloom + .12)] })
      // The lid flaps do not quite close: a dark slit along the top front edge.
      p.box(plastic(), [0, h - .006, -d / 2 - .001], [w - .03, .004, .002], { tint: '#1c1612' })
    })
  }
  p.span(cloth(), [.3, FLOOR, 1.51], [1.6, 1.38, 2.2], { tint: dim('#8a6a48', .5) })
  // Two real cartons and a sack trolley stand in front of the stack.
  p.place([1.2, FLOOR, 1.05], [0, -.25, 0], () => { p.box(cloth(), [0, .17, 0], [.5, .34, .36], { tint: ['#8a6a48', '#b89468'] }); p.box(cloth(), [.03, .49, .02], [.44, .3, .32], { tint: ['#a08058', '#c2a074'] }); p.box(plastic(), [0, .34, -.181], [.06, .68, .002], { tint: '#b8a070' }) })
  for (const x of [.34, .62]) p.rod(iron(), [x, FLOOR, 1.42], [x, 1.2, 1.47], .012, { tint: '#3f5a7a', sides: 5 })
  p.rod(iron(), [.34, 1.2, 1.47], [.62, 1.2, 1.47], .012, { tint: '#3f5a7a', sides: 5 })
  p.span(iron(), [.32, FLOOR + .03, 1.2], [.64, FLOOR + .045, 1.44], { tint: '#3f5a7a' })
  for (const x of [.31, .65]) p.add(plastic(), new T.CylinderGeometry(.07, .07, .03, 10).rotateZ(Math.PI / 2).translate(x, FLOOR + .07, 1.44), { tint: '#1c1c1a' })
  p.place([.62, FLOOR, .75], [0, .3, 0], () => { p.box(cloth(), [0, .2, 0], [.5, .4, .34], { tint: ['#6a5a40', '#a89878'] }); p.card(sign, [0, .2, -.172], .44, .38, cell.sack, { tint: dim('#ffffff', .8) }) })
  p.turned(iron(), [[0, 0], [.14, 0], [.15, .03], [.15, .5], [.11, .6], [.05, .63], [.05, .68], [.09, .68], [.09, .7], [0, .7]], [1.42, FLOOR, .8], { tint: ['#5a2a20', '#a8463a'], sides: 14 })
  blob(p, 1, FLOOR, .5, 1.6, 1.2, 1)
}

// Three plank shelves on iron brackets against the back wall, crowded with what a herbal tea seller keeps: glass
// jars of dried herbs under red tin lids, paper packets tied in bundles, a few tins. Every one is a real thing with
// its own size, so the row has depth and gaps. What each jar holds is not labelled: the contents are invented.
function herbShelves(p: Parts, x0: number, x1: number) {
  const r = random(1440), back = 1.195, deep = .17
  const herbs = ['#6a4a26', '#4a3a1e', '#8a6a34', '#3a2c1a', '#7a5a3a', '#59512c'], paper = ['#d8ceb0', '#c9b890', '#cdbf9c']
  for (const y of [1.3, 1.7, 2.1]) {
    p.span(wood(), [x0, y - .022, back - deep], [x1, y, back], { tint: ['#4a3422', '#6a4a30'] })
    for (const x of [x0 + .06, x1 - .06]) { p.span(iron(), [x - .012, y - .15, back - .012], [x + .012, y - .022, back], { tint: '#3a3632' }); p.rod(iron(), [x, y - .14, back - .01], [x, y - .026, back - deep + .02], .006, { tint: '#3a3632', sides: 4 }) }
    for (let x = x0 + .02; x < x1 - .05;) {
      const kind = r(), z = back - deep / 2 - .02 + (r() - .5) * .03
      if (kind < .55) {
        // A jar: straight sides, a shoulder, a screw lid; the herbs settle below the shoulder and the glass above
        // them shows paler.
        const rad = .042 + r() * .022, high = .13 + r() * .1, full = high * (.55 + r() * .35), herb = herbs[Math.floor(r() * herbs.length)]
        x += rad
        p.turned(plastic(), [[0, 0], [rad * .92, 0], [rad, .006], [rad, full]], [x, y, z], { tint: [dim(herb, .6), herb], sides: 10 })
        p.turned(plastic(), [[rad, full], [rad, high - .012], [rad * .8, high]], [x, y, z], { tint: ['#7f8474', '#a9b0a2'], sides: 10 })
        p.turned(plastic(), [[rad * .84, high], [rad * .84, high + .016], [rad * .8, high + .019], [0, high + .019]], [x, y, z], { tint: r() < .7 ? ['#7a1c16', '#b8322a'] : ['#8a7a3a', '#c2aa52'], sides: 10 })
        x += rad + .008 + r() * .014
      } else if (kind < .85) {
        // A bundle of paper packets standing on edge, a string round it.
        const w = .06 + r() * .05, high = .11 + r() * .07, d = .1 + r() * .03, tint = paper[Math.floor(r() * paper.length)]
        x += w / 2
        p.place([x, y, z], [0, (r() - .5) * .3, (r() - .5) * .06], () => {
          const n = Math.max(2, Math.round(w / .014))
          for (let i = 0; i < n; i++) p.box(cloth(), [(i - (n - 1) / 2) * w / n, high / 2 + (i % 2) * .004, 0], [w / n - .002, high, d], { tint: [dim(tint, .7), tint] })
          p.box(plastic(), [0, high * .55, 0], [w + .003, .004, d + .003], { tint: '#a8463a' })
        })
        x += w / 2 + .012 + r() * .014
      } else {
        // A square tea tin with a pressed lid.
        const w = .08 + r() * .03, high = .12 + r() * .08
        x += w / 2
        p.place([x, y, z], [0, (r() - .5) * .25, 0], () => { p.box(iron(), [0, high / 2, 0], [w, high, w], { tint: [['#3f5a4a', '#6a8a70'], ['#6a2a20', '#a8463a'], ['#8a7a3a', '#c2aa52']][Math.floor(r() * 3)] as [string, string] }); p.box(iron(), [0, high + .005, 0], [w * .6, .01, w * .6], { tint: '#9a9a90' }) })
        x += w / 2 + .012 + r() * .012
      }
    }
  }
}

// The tea counter of the east bay.
function teaCounter(p: Parts) {
  const sign = board(), x0 = MID + .1, x1 = R, front = -.3
  // A tiled block with a steel top, standing 0.3 m out onto the pavement.
  p.span(render(), [x0, 0, front], [x1 - .02, .9, .24], { tint: '#a8a698' })
  p.card(sign, [(x0 + x1) / 2 - .01, .45, front - .003], x1 - x0 - .02, .9, cell.tiles, { tint: [dim('#ffffff', .62), '#ffffff'] })
  p.place([x0 - .003, .45, (front + .24) / 2], Math.PI / 2, () => p.card(sign, [0, 0, 0], .54, .9, cell.tiles, { tint: [dim('#ffffff', .6), '#f0f0f0'] }))
  p.span(iron(), [x0 - .02, .9, front - .03], [x1 - .02, .93, .26], { tint: '#c4c4be' })
  urn(p, [x0 + .27, .93, .0]); urn(p, [x0 + .68, .93, .04], .88)
  for (let i = 0; i < 6; i++) bowl(p, [x0 + .1 + i * .145, .93, front + .1 + (i % 2) * .012], i !== 3)
  for (let i = 0; i < 5; i++) p.turned(plastic(), [[.032, 0], [.06, .04], [.064, .045]], [x1 - .14, .93 + i * .018, .1], { tint: '#e6e6de', sides: 12 })
  kettle(p, [x1 - .16, .93, -.08], 2.4, .9)
  p.place([x0 + .47, 1.0, front + .02], [-.2, 0, 0], () => p.card(sign, [0, 0, 0], .3, .2, cell.price))
  // The tablets hang in a row from a rail over the counter, each on two wire hooks.
  p.rod(iron(), [x0, 2.52, -.12], [x1, 2.52, -.12], .008, { tint: '#3a3028', sides: 5 })
  for (let i = 0; i < 6; i++) {
    const x = x0 + .1 + i * .165
    p.place([x, 2.28, -.12], [0, (i % 3 - 1) * .06, 0], () => { p.box(wood(), [0, 0, .008], [.118, .45, .012], { tint: '#5a1a14' }); p.card(sign, [0, 0, 0], .11, .44, cell.tablet[i]) })
    p.rod(iron(), [x, 2.5, -.12], [x, 2.52, -.12], .003, { tint: '#3a3028', sides: 4 })
  }
  // Behind the counter: the shelf wall, a framed licence, a calendar, a tube light.
  p.card(sign, [(x0 + x1) / 2, 1.75, 1.197], x1 - x0, 1.6, cell.shelf, { tint: dim('#ffffff', .68) })
  herbShelves(p, x0 + .39, x1 - .03)
  p.span(render(), [MID + .02, FLOOR, 1.2], [R, CEIL, 1.3], { tint: dim('#a8b098', .5) })
  p.place([R - .016, 1.9, .7], Math.PI / 2, () => { p.card(sign, [-.2, 0, 0], .28, .42, cell.licence); p.card(details(), [.25, -.1, 0], .24, .32, cells.calendar) })
  p.box(iron(), [(x0 + x1) / 2, CEIL - .035, .6], [.66, .045, .07], { tint: '#c8c8c0' })
  // The tube is plain white plastic painted four times over white, so that it burns out bright without a
  // material of its own (the lot is at its limit of twelve).
  const tube = new T.CylinderGeometry(.016, .016, .6, 8).rotateZ(Math.PI / 2).translate((x0 + x1) / 2, CEIL - .075, .6)
  tube.setAttribute('color', new T.BufferAttribute(new Float32Array(tube.attributes.position.count * 3).fill(4), 3))
  p.add(plastic(), tube)
  // Two round wooden stools on the pavement for those who drink at the counter.
  for (const [x, z] of [[x0 + .25, -.72], [x0 + .72, -.8]]) {
    p.add(wood(), new T.CylinderGeometry(.15, .15, .03, 14).translate(x, .44, z), { tint: '#7a5a38' })
    for (let k = 0; k < 4; k++) { const a = k * 1.571 + .5; p.rod(wood(), [x + Math.cos(a) * .1, .43, z + Math.sin(a) * .1], [x + Math.cos(a) * .15, 0, z + Math.sin(a) * .15], .016, { tint: '#6a4a2c', sides: 5 }) }
    blob(p, x, 0, z, .6, .6, 1)
  }
  blob(p, (x0 + x1) / 2, 0, front - .05, 1.5, .7, 0)
}

export function teaShop(p: Parts, wallTint: string) {
  const wall = render(), sign = board()
  shopShell(p, { tint: wallTint, dado: '#7c8478', inside: dim('#a8b098', .6), ceil: CEIL, deep: DEEP, high: G })
  // The pier between the two bays, and the fascia over the tea counter in a timber frame.
  p.span(wall, [MID, 0, 0], [MID + .1, CEIL, .3], { tint: [dim(wallTint, .6), wallTint] })
  p.span(wall, [MID, FLOOR, .3], [MID + .02, CEIL, DEEP], { tint: dim('#a8b098', .5) })
  p.box(wood(), [(MID + R) / 2 + .05, 2.97, -.02], [1.2, .34, .03], { tint: '#3a2a1e' })
  p.card(sign, [(MID + R) / 2 + .05, 2.97, -.037], 1.16, .29, cell.fascia)
  drip(p, MID + .1, R, 2.82, -.04, .1, 0)
  shutterBay(p)
  teaCounter(p)
  // A rusted sheet awning over the whole front, low enough to shade the counter.
  awning(p, .08, W - .08, 3.16, -.01, 1.12, .34, '#a39a8a', 1410)
  blob(p, W / 2, 0, -.05, 3.8, .8, 1); blob(p, .1, 0, -.1, .9, .8, 0); blob(p, 3.0, 0, -.1, .9, .8, 0)
}
