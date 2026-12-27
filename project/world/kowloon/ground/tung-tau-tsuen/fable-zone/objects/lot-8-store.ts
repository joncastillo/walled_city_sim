import * as T from 'three'
import { glow, random } from '../../../../../../engine/objects'
import { canvasMap } from '../../../../../../materials/canvas-map'
import { drape, Kit, Rect } from './lot-7-kit'
import { boardGround, brushLine, clearGlass, cloth, iron, lettered, matte, mosaic, render, SHADE, shadeFilm, speckle, streaks } from './lot-7-paint'
import { corrugated, shadeOn, sheet, W } from './lot-7-floors'

// The provisions store on the ground floor of lot 8: an open front under a long white board, a vertical board on the
// pier by the way in, shelves of tins and bottles, rice in tubs, oil tins and drink crates at the pavement.
// The long board with four black characters and the vertical board come from the brief; the shop's name, its stock
// and its prices are invented. Goods stay within 1 m of the wall so people can pass.
export const DEEP = 2.9
const S = 1024, part = (x0: number, y0: number, x1: number, y1: number): Rect => [x0 / S, y0 / S, x1 / S, y1 / S]
export const regions = {
  fascia: part(0, 0, 1024, 180), upright: part(2, 186, 148, 1022), back: part(156, 186, 664, 566),
  carton: part(156, 706, 408, 830), tag: (i: number) => part(672 + i * 70, 186, 738 + i * 70, 298),
  label: (i: number) => part(156 + i * 64 + 1, 574, 156 + i * 64 + 63, 698),
}

let sheetOfSigns: T.MeshStandardMaterial | undefined
function signs() {
  return sheetOfSigns ??= new T.MeshStandardMaterial({ roughness: .7, map: lettered(S, S, c => {
    c.fillStyle = '#d8d2c2'; c.fillRect(0, 0, S, S)
    // Long board: Cheung Hing general goods (invented name), four black characters read right to left.
    boardGround(c, 0, 0, 1024, 180, 51, '#e8e3d4')
    brushLine(c, '\u{7965}\u{8208}\u{96dc}\u{8ca8}', 40, 94, 944, 142, '#181512')
    c.save(); streaks(c, 1024, 180, 52, 40, '44,40,32', 0, 6, 160, .28); speckle(c, 1024, 180, 53, 1600, .2, .25); c.restore()
    // Vertical board: foreign wines, tinned food, cigarettes (invented wording).
    boardGround(c, 0, 184, 150, 840, 61, '#e6e1d0')
    brushLine(c, '\u{6d0b}\u{9152}\u{7f50}\u{982d}\u{9999}\u{7159}', 75, 204, 800, 112, '#181512', true)
    c.save(); c.translate(0, 184); speckle(c, 150, 840, 62, 900, .2, .25); c.restore()
    backWall(c)
    // Tin and bottle labels, eight kinds: a ground, a band, a pale medal and rows of print too small to read.
    const grounds = [['#b3261e', '#e8c84a'], ['#2c4f8f', '#ece6d6'], ['#3f7a4c', '#e8d9a0'], ['#d98a2b', '#7a2a1c'], ['#e6c23c', '#b3261e'], ['#1e1b18', '#c9a24a'], ['#e9e2cf', '#b3261e'], ['#8a3a2a', '#e6d9b0']]
    grounds.forEach(([ground, band], i) => {
      const x = 156 + i * 64
      c.fillStyle = ground; c.fillRect(x, 572, 64, 128)
      c.fillStyle = band; c.fillRect(x, 590, 64, 14); c.fillRect(x, 672, 64, 8)
      c.beginPath(); c.ellipse(x + 32, 638, 20, 24, 0, 0, 6.3); c.fill()
      c.fillStyle = ground; for (let l = 0; l < 4; l++) c.fillRect(x + 20, 626 + l * 7, 24 - (l % 2) * 8, 3)
      c.fillStyle = 'rgba(40,30,20,.12)'; c.fillRect(x, 572, 5, 128)
    })
    // Carton print: brown board, a red brand block, tape down the middle.
    c.fillStyle = '#b08d5c'; c.fillRect(154, 704, 256, 128)
    c.fillStyle = '#9c2c22'; c.fillRect(184, 730, 96, 44); c.fillStyle = '#2a2520'; for (let l = 0; l < 3; l++) c.fillRect(300, 734 + l * 14, 80 - l * 14, 5)
    c.fillStyle = 'rgba(214,196,150,.8)'; c.fillRect(154, 760, 256, 0); c.fillRect(154, 800, 256, 12)
    c.save(); c.translate(154, 704); speckle(c, 256, 128, 71, 500, .2, .1); c.restore()
    // Price cards stuck in the rice: dollars a catty, brushed in red (prices invented).
    ;['2.4', '2.8', '3.2', '1.9', '6.5'].forEach((p, i) => {
      const x = 670 + i * 70
      c.fillStyle = '#eee6c8'; c.fillRect(x, 184, 70, 116)
      c.fillStyle = '#a5211b'; c.font = '700 34px Georgia, serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(p, x + 35, 226)
      brushLine(c, '\u{6bcf}\u{65a4}', x + 6, 270, 58, 26, '#1d1915')
      c.strokeStyle = 'rgba(60,50,40,.5)'; c.lineWidth = 2; c.strokeRect(x + 2, 186, 66, 112)
    })
  }) })
}

// The far wall: shelves of stock painted in, a calendar, the licence in a frame, stained plaster above.
function backWall(c: CanvasRenderingContext2D) {
  c.save(); c.translate(154, 184)
  const w = 512, h = 384, r = random(81)
  c.fillStyle = '#b9b29a'; c.fillRect(0, 0, w, h)
  for (let y = 96; y < 370; y += 62) {
    for (let x = 8; x < w - 10;) {
      const bw = 12 + r() * 22, bh = 26 + r() * 26
      c.fillStyle = ['#a8442f', '#c9a24a', '#4f7868', '#d8cfb4', '#56708a', '#7a3a2c', '#e0c060'][Math.floor(r() * 7)]; c.fillRect(x, y - bh, bw, bh)
      c.fillStyle = 'rgba(236,228,204,.8)'; c.fillRect(x + 2, y - bh * .7, bw - 4, bh * .3)
      x += bw + 2 + r() * 3
    }
    c.fillStyle = '#4a3a28'; c.fillRect(0, y, w, 7); c.fillStyle = 'rgba(20,16,10,.35)'; c.fillRect(0, y + 7, w, 10)
  }
  c.fillStyle = '#b9342a'; c.fillRect(40, 8, 44, 16); c.fillStyle = '#efe8d2'; c.fillRect(40, 24, 44, 34)
  c.fillStyle = '#3a2e22'; c.fillRect(380, 6, 70, 50); c.fillStyle = '#d9d2ba'; c.fillRect(386, 12, 58, 38)
  const dark = c.createLinearGradient(0, 0, 0, h); dark.addColorStop(0, 'rgba(20,16,10,.15)'); dark.addColorStop(1, 'rgba(20,16,10,.5)')
  c.fillStyle = dark; c.fillRect(0, 0, w, h)
  speckle(c, w, h, 82, 1500, .2, .08)
  c.restore()
}

// A labelled tin or jar: the label wraps the side, the lid is plain metal.
function tin(k: Kit, x: number, y: number, z: number, radius: number, h: number, kind: number, turn = 0) {
  k.solid(signs(), labelled(new T.CylinderGeometry(radius, radius, h, 8, 1, true), kind).rotateY(turn).translate(x, y + h / 2, z))
  k.solid(iron(), new T.CircleGeometry(radius, 8).rotateX(-Math.PI / 2).translate(x, y + h, z), '#b9bbb4')
}

// Dark bottle glass: smooth, with the light of the shop front caught down one side and dust on the shoulders.
// Pale, so the tint on each bottle gives the colour of its glass.
let glassOfBottles: T.MeshStandardMaterial | undefined
function bottleGlass() {
  return glassOfBottles ??= new T.MeshStandardMaterial({ roughness: .2, metalness: .1, vertexColors: true, map: canvasMap(64, 128, c => {
    c.fillStyle = '#c9c9c4'; c.fillRect(0, 0, 64, 128)
    for (const [x, w, a] of [[10, 5, .8], [17, 2, .45], [44, 3, .3]]) { c.fillStyle = 'rgba(255,255,255,' + a + ')'; c.fillRect(x, 0, w, 128) }
    const dust = c.createLinearGradient(0, 0, 0, 128); dust.addColorStop(0, 'rgba(226,220,200,.55)'); dust.addColorStop(.3, 'rgba(226,220,200,.1)'); dust.addColorStop(1, 'rgba(226,220,200,0)')
    c.fillStyle = dust; c.fillRect(0, 0, 64, 128)
    speckle(c, 64, 128, 91, 260, .12, .2)
  }) })
}

// A box or a round side that shows one label of the sheet on every face.
function labelled<G extends T.BufferGeometry>(geo: G, kind: number) {
  const uv = geo.getAttribute('uv'), p = regions.label(kind % 8)
  for (let i = 0; i < uv.count; i++) uv.setXY(i, p[0] + uv.getX(i) * (p[2] - p[0]), 1 - p[3] + uv.getY(i) * (p[3] - p[1]))
  return geo
}

// A bottle: body, shoulder and neck in one turned shape. With `face` (the way its front looks: 0 is +z, PI the
// street) it also has a paper label round its front and a crown cap.
function bottle(k: Kit, x: number, y: number, z: number, tint: string, h = .27, face?: number, kind = 0, sides = 8) {
  const pts = [[.001, 0], [.034, 0], [.034, h * .55], [.014, h * .78], [.013, h * .97], [.016, h], [.001, h]].map(([a, b]) => new T.Vector2(a, b))
  k.solid(bottleGlass(), new T.LatheGeometry(pts, sides).translate(x, y, z), tint)
  if (face === undefined) return
  k.solid(signs(), labelled(new T.CylinderGeometry(.0348, .0348, h * .26, 4, 1, true, face - .85, 1.7), kind).translate(x, y + h * .32, z))
  k.drum(iron(), x, y + h + .004, z, .0165, .0165, .012, ['#c9a23c', '#a8281e', '#b9bbb4'][kind % 3], 5)
}

// A packet of dried goods: a printed pillow of cellophane, fat in the middle and pressed flat where it is sealed
// at the top and the bottom. Stands upright about its middle, then turned.
function packet(k: Kit, x: number, y: number, z: number, w: number, h: number, kind: number, turn: [number, number, number] = [0, 0, 0], fat = .03) {
  const geo = new T.BoxGeometry(w, h, fat, 2, 4, 1), at = geo.getAttribute('position')
  for (let i = 0; i < at.count; i++) {
    const v = at.getY(i) / h + .5, u = at.getX(i) / w * 2
    at.setZ(i, at.getZ(i) * Math.max(.06, Math.max(0, Math.sin(v * Math.PI)) ** .7) * (1 - u * u * .55))
  }
  geo.computeVertexNormals()
  k.solid(signs(), labelled(geo, kind).applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(...turn))).translate(x, y, z))
}

// A sweet jar of the counter: clear glass with a shoulder, a red tin lid, and what it holds heaped inside.
// Kinds: preserved plums, white milk sweets, dried orange peel (all invented stock).
function jar(k: Kit, x: number, y: number, z: number, kind: number) {
  const r = random(700 + kind), fill = .1 + r() * .04
  const heap = new T.CylinderGeometry(.062, .062, fill, 12, 3), at = heap.getAttribute('position')
  // Lumps: every point of the heap is pushed a little its own way, so the side reads as sweets against the glass.
  for (let i = 0; i < at.count; i++) { const push = 1 - r() * .16; at.setXYZ(i, at.getX(i) * push, at.getY(i) + (at.getY(i) > 0 ? r() * .005 : 0), at.getZ(i) * push) }
  heap.computeVertexNormals()
  k.solid(matte(), heap.translate(x, y + .008 + fill / 2, z), [['#4a231c', '#7a3a2a'], ['#cfc8b4', '#f0ece0'], ['#a8641e', '#d99a3a']][kind % 3] as [string, string])
  k.solid(clearGlass(), new T.LatheGeometry([[.001, .004], [.066, .004], [.07, .014], [.07, .15], [.064, .172], [.052, .182], [.052, .196]].map(([a, b]) => new T.Vector2(a, b)), 16).translate(x, y, z))
  k.drum(iron(), x, y + .205, z, .056, .056, .028, ['#8a1f18', '#a8281e'], 14)
  k.drum(iron(), x, y + .221, z, .05, .056, .006, '#b03026', 14)
}

// Planks on brackets along a wall with a row of stock on each: tins, bottles, packets.
function shelves(k: Kit, x0: number, x1: number, z: number, deep: number, levels: number[], seed: number, alongZ = false) {
  const M = matte(), r = random(seed), wood = '#6f5638'
  // The way the stock looks: out from its wall, toward the middle of the shop or the street.
  const face = alongZ ? (z < W / 2 ? Math.PI / 2 : -Math.PI / 2) : Math.PI
  const at = (t: number, off: number): [number, number] => alongZ ? [z + off, x0 + t] : [x0 + t, z + off]
  for (const y of levels) {
    const [cx, cz] = at((x1 - x0) / 2, 0)
    k.block(M, cx, y - .015, cz, alongZ ? deep : x1 - x0, .03, alongZ ? x1 - x0 : deep, wood, [.5, .5])
    const kind = Math.floor(r() * 3)
    for (let t = .08; t < x1 - x0 - .08;) {
      const [px, pz] = at(t, (r() - .5) * .04)
      if (kind === 0) { const rad = .04 + r() * .012; tin(k, px, y, pz, rad, .09 + r() * .05, Math.floor(r() * 8), r() * 6); if (r() < .5) tin(k, px, y + .14, pz, rad, .09, Math.floor(r() * 8), r() * 6); t += rad * 2 + .012 }
      else if (kind === 1) { bottle(k, px, y, pz, ['#3d5a34', '#6a3a22', '#2c3a30', '#b9a14a', '#7a2a22'][Math.floor(r() * 5)], .24 + r() * .06, face + (r() - .5) * .9, Math.floor(r() * 8)); t += .078 }
      else { const w = .07 + r() * .08, h = .12 + r() * .1; k.solid(signs(), labelled(new T.BoxGeometry(alongZ ? .12 : w, h, alongZ ? w : .12), Math.floor(r() * 8)).translate(px, y + h / 2, pz)); t += w + .01 }
    }
  }
  const n = Math.max(2, Math.round((x1 - x0) / .9))
  for (let i = 0; i <= n; i++) { const [px, pz] = at((x1 - x0) * i / n, -deep / 2 + .01); k.bar(M, px, (levels[0] + levels[levels.length - 1]) / 2, pz, .03, levels[levels.length - 1] - levels[0] + .1, .03, wood) }
}

// A wooden tub of rice heaped up, with its price on a card pushed into the grain.
function riceTub(k: Kit, x: number, z: number, i: number) {
  const M = matte(), I = iron()
  k.drum(M, x, .21, z, .22, .19, .42, ['#7a5c3a', '#6c5234'][i % 2], 20)
  for (const y of [.08, .34]) k.drum(I, x, y, z, .228 - (y < .2 ? .022 : 0), .226 - (y < .2 ? .022 : 0), .025, '#55483a', 20, true)
  k.solid(M, new T.SphereGeometry(.21, 20, 6, 0, 6.283, 0, Math.PI / 2).scale(1, .45, 1).translate(x, .41, z), ['#ebe6d6', '#e6dfc6', '#d9c9a0'][i % 3])
  k.card(signs(), x + .04, .6, z + .02, .1, .16, regions.tag(i), Math.PI, '#ffffff', .15)
  k.bar(M, x + .04, .5, z + .024, .008, .12, .004, '#b59a5e')
}

// A wooden drinks crate with two dozen bottles, their crown caps showing in the top one.
function crate(k: Kit, x: number, y: number, z: number, tint: string, full: boolean) {
  const M = matte(), w = .44, d = .3, h = .26
  for (const e of [-1, 1]) {
    for (const yy of [.04, .2]) { k.bar(M, x, y + yy, z + e * d / 2, w, .07, .012, tint); k.bar(M, x + e * w / 2, y + yy, z, .012, .07, d, tint) }
    for (const s of [-1, 1]) k.bar(M, x + e * (w / 2 - .01), y + h / 2, z + s * (d / 2 - .01), .02, h, .02, tint)
  }
  k.block(M, x, y + .012, z, w - .02, .012, d - .02, '#5c4a36', [.4, .4])
  if (!full) return k.block(M, x, y + .13, z, w - .04, .2, d - .04, '#2a3328', [.2, .2])
  for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) { bottle(k, x - .175 + i * .07, y + .02, z - .105 + j * .07, ['#3a3226', '#2f4a36'][(i + j) % 2], .24, undefined, 0, 6); k.drum(iron(), x - .175 + i * .07, y + .264, z - .105 + j * .07, .0165, .0165, .012, '#c9a23c', 5) }
}

// A square 18 litre tin of cooking oil, printed on its faces.
function oilTin(k: Kit, x: number, y: number, z: number, turn: number, kind: number) {
  k.solid(signs(), labelled(new T.BoxGeometry(.235, .35, .235), kind).rotateY(turn).translate(x, y + .175, z))
  k.solid(iron(), new T.BoxGeometry(.24, .012, .24).rotateY(turn).translate(x, y + .354, z), '#b4b6ae')
  k.drum(iron(), x + .07, y + .368, z + .05, .018, .018, .016, '#8a8c86', 8)
}

// The shade of the room. Daylight comes in low through the open front and the two tubes are weak, so the room
// darkens toward the ceiling and the back, every shelf shades the stock under it, and things standing on the floor
// or the pavement have dark at their feet. Painted on films, as the lot has no cast shadows of its own.
function shopShade(k: Kit, x0: number, x1: number, ceil: number, floor: number, levels: { west: number[], east: number[], back: number[] }) {
  const F = shadeFilm(), mid = (x0 + x1) / 2, wide = x1 - x0
  // The lintel's shade just inside the opening, then three veils further in, each darker toward the ceiling.
  k.card(F, mid, ceil - .55, .34, wide, 1.1, SHADE.fall)
  for (const z of [.7, 1.2, 1.7, 2.3]) k.card(F, mid, (ceil + floor) / 2, z, wide + .2, ceil - floor, SHADE.soft)
  shadeOn(k, 'fall', x0, x1, ceil, 1.5, DEEP - .004)
  // Under each shelf, on the wall behind it. PI / 2 turns a film to face east, -PI / 2 west.
  for (const y of levels.west) k.card(F, x0 + .006, y - .12, (.55 + DEEP - .3) / 2, DEEP - .85, .2, SHADE.fall, Math.PI / 2)
  for (const y of levels.east) k.card(F, x1 - .006, y - .12, (1.3 + DEEP - .3) / 2, DEEP - 1.6, .2, SHADE.fall, -Math.PI / 2)
  for (const y of levels.back) shadeOn(k, 'fall', x0 + .3, x1 - .3, y - .03, .2, DEEP - .006)
  // Dark at the feet of things: [x, z, width, depth], inside on the screed and outside on the pavement.
  const pool = (x: number, y: number, z: number, w: number, d: number) => k.card(F, x, y, z, w, d, SHADE.pool, 0, '#ffffff', -Math.PI / 2)
  for (const [x, z, w, d] of [[2.3, .74, 1.3, 1.0], [.95, 1.2, 1.3, 1.5], [1.6, 2.5, 2.4, .8], [.6, 1.9, .7, 1.9], [2.7, 2.0, .6, 1.9]]) pool(x, floor + .004, z, w, d)
  for (const [x, z, w, d] of [[.75, -.34, 1.25, 1.2], [1.24, -.37, 1.25, 1.2], [1.72, -.34, 1.25, 1.2], [.42, -.22, 1.5, 1.1], [2.42, -.5, 1.5, 1.9], [1.5, -.02, 3.4, .9]]) { pool(x, .008, z, w, d); pool(x, .009, z, w * .68, d * .68) }
}

export function store(k: Kit) {
  const R = render(), M = matte(), I = iron(), Mo = mosaic(), A = signs(), C = cloth(), lamp = glow('#f3fff2', 1)
  const tile: [number, number] = [.32, .32], floor = .06, cream = '#d9d2b4', wide = .34
  // Piers: the west one is wide enough to carry the upright board. Cream tile, grimed at the foot.
  for (const [x, w] of [[wide / 2, wide], [W - .1, .2]]) {
    k.block(Mo, x, .3, .147, w, .6, .306, ['#77705c', cream], tile)
    k.block(Mo, x, 1.6, .147, w, 2.0, .306, cream, tile)
    k.block(R, x, 1.6, DEEP / 2 + .155, w - .004, 3.2, DEEP - .29, '#bdb8a9', [W, 2.72])
  }
  k.block(R, W / 2, 2.9, .16, W, .6, .32, '#c9c4b4', [W, 2.72], [.3, .2])
  k.block(R, W / 2, 2.92, DEEP / 2 + .17, W - .56, .56, DEEP - .32, '#bdb8a9', [W, 2.72])
  // The long white board, and under it the box of the rolled shutter with a few slats showing.
  k.block(M, W / 2, 2.93, -.04, W - .1, .5, .05, '#6a5a44', [.6, .6])
  k.card(A, W / 2, 2.93, -.067, W - .14, .46, regions.fascia)
  k.block(I, W / 2 + .07, 2.5, .12, W - .56, .24, .26, ['#7b8078', '#8b8f86'], [.6, .3])
  k.solid(sheet(), corrugated(.3, W - .58).rotateZ(Math.PI / 2).rotateY(Math.PI / 2).translate(W / 2 + .07, 2.26, .1), '#9a9e96')
  for (const x of [wide + .02, W - .22]) k.bar(I, x, 1.25, .1, .035, 2.5, .05, '#6f736c')
  // The upright board on the west pier, held off the tile by two battens.
  k.block(M, wide / 2, 1.62, -.025, .27, 1.56, .022, ['#b9b3a2', '#cfc9b8'], [.6, .6])
  k.card(A, wide / 2, 1.62, -.0375, .25, 1.54, regions.upright)
  for (const y of [.95, 2.3]) k.bar(M, wide / 2, y, -.008, .29, .04, .016, '#5c4a36')
  // A red shrine to the earth god at the foot of the east pier, with a tin of incense sticks.
  k.block(M, W - .1, .16, -.07, .2, .3, .12, ['#7a1f18', '#a8281e'], [.3, .3])
  k.block(M, W - .1, .19, -.132, .14, .18, .004, '#c9a23c', [.3, .3])
  k.drum(I, W - .1, .05, -.17, .035, .03, .07, '#9a8a5a', 8)
  for (const e of [-.012, 0, .014]) k.bar(M, W - .1 + e, .15, -.17, .003, .14, .003, '#a8452e')
  // Floor, ceiling, far wall and tube lights.
  k.block(M, W / 2 + .07, floor / 2, DEEP / 2, W - .56, floor, DEEP + .1, ['#6f6a5e', '#8a8578'], [.8, .8])
  k.block(M, W / 2 + .07, 2.63, DEEP / 2 + .2, W - .56, .03, DEEP - .4, '#b5ae98', [.9, .9])
  k.card(A, W / 2 + .07, 1.34, DEEP - .002, W - .56, 2.56, regions.back)
  for (const z of [.9, 2.0]) { k.bar(lamp, W / 2, 2.57, z, 1.2, .03, .03); k.bar(M, W / 2, 2.595, z, 1.26, .025, .07, '#d9d6cc') }
  // Shelves down both walls and across the back.
  shelves(k, .55, DEEP - .3, wide + .14, .26, [.5, .92, 1.34, 1.76, 2.14], 11, true)
  shelves(k, 1.3, DEEP - .3, W - .2 - .14, .26, [.92, 1.34, 1.76, 2.14], 12, true)
  shelves(k, wide + .32, W - .5, DEEP - .16, .26, [.6, 1.02, 1.44], 13)
  // The counter by the east wall: boarded front, a glass jar or two, the abacus and the tin for the takings.
  k.block(M, 2.3, .5, .72, .78, .88, .5, ['#5a4632', '#7c6242'], [.5, .5])
  k.block(M, 2.3, .955, .7, .84, .03, .58, '#8a6c48', [.5, .5])
  for (const [x, kind] of [[2.08, 0], [2.28, 2], [2.5, 1]]) jar(k, x, .97, .62 + (kind - 1) * .015, kind)
  k.block(M, 2.4, .985, .86, .3, .025, .13, '#4a3626', [.3, .3])
  // The hanging balance with its brass pan, and bunches of red carrier bags on a nail.
  k.bar(I, 1.2, 2.3, .5, .004, .5, .004, '#3a3630')
  k.pipe(M, [[.95, 2.04, .5], [1.5, 2.06, .5]], .008, '#8a6c48', 5)
  for (const e of [-1, 0, 1]) k.strut(I, [1.02, 2.04, .5], [1.02 + e * .1, 1.68, .5 + (e ? .06 : -.1)], .003, .003, '#3a3630')
  k.drum(I, 1.02, 1.67, .5, .13, .1, .03, '#b9963c', 14)
  k.drum(I, 1.44, 1.96, .5, .03, .035, .1, '#6a5a3a', 8)
  for (let i = 0; i < 3; i++) k.solid(C, drape(.22, .34, 3, .03, i).translate(W - .36, 2.2, .4 + i * .02), '#b3261e')
  // At the pavement: three tubs of rice, oil tins stacked by the west pier, drink crates by the east.
  ;[.75, 1.24, 1.72].forEach((x, i) => riceTub(k, x, -.32 - (i % 2) * .05, i))
  const r = random(8)
  for (let i = 0; i < 5; i++) oilTin(k, .18 + (i % 3) * .25 - (i > 2 ? -.12 : 0), i > 2 ? .355 : 0, -.2 - (i % 2) * .02, (r() - .5) * .3, 4 + (i % 2) * 3)
  crate(k, 2.42, 0, -.3, '#a03328', false)
  crate(k, 2.42, .27, -.3, '#a03328', false)
  crate(k, 2.43, .54, -.29, '#c9a13c', true)
  crate(k, 2.4, 0, -.68, '#c9a13c', false)
  crate(k, 2.41, .27, -.69, '#a03328', true)
  // Cartons of stock just inside, the top one cut open.
  for (const [x, y, z] of [[1.3, floor, .5], [1.32, floor + .3, .52], [1.75, floor, .6]]) {
    k.block(M, x, y + .15, z, .44, .3, .32, '#a98a5c', [.5, .5])
    k.card(A, x, y + .15, z - .162, .42, .2, regions.carton)
  }
  // Hung along the front under the shutter: strings of packets, a wire basket of eggs, a bundle of straw brushes.
  k.pipe(I, [[wide + .1, 2.1, .05], [W - .3, 2.1, .05]], .008, '#4a4640', 5)
  for (let i = 0; i < 4; i++) {
    const x = .7 + i * .34, long = .5 + (i % 2) * .16
    k.bar(M, x, 2.1 - long / 2, .05, .003, long, .003, '#c9c2a8')
    // Packets stapled down a string by their top seals, each hanging a little its own way.
    for (let j = 0; j < 7; j++) packet(k, x + (j % 2 ? .008 : -.008), 2.05 - j * long / 7.4 - .025, .05 + (j % 2 ? .012 : -.012), .075, .1, i * 3 + j, [.1 + (j % 3) * .04, Math.PI + (j % 2 ? .3 : -.25), (j % 3 - 1) * .09])
  }
  for (const e of [-1, 0, 1]) k.strut(I, [2.02, 2.1, .05], [2.02 + e * .1, 1.78, .05 + (e ? .05 : -.1)], .003, .003, '#4a4640')
  k.drum(I, 2.02, 1.72, .05, .15, .11, .13, '#7a7c76', 12, true)
  k.solid(M, new T.SphereGeometry(.13, 10, 5, 0, 6.283, 0, 1.2).scale(1, .5, 1).translate(2.02, 1.745, .05), '#d9b48a')
  // Two sacks of rice lying inside by the west wall, one slumped on the other.
  for (const [x, y, z, turn] of [[.95, floor + .13, 1.15, .2], [1.0, floor + .36, 1.2, -.3]]) k.solid(M, new T.SphereGeometry(.3, 12, 8).scale(1.25, .45, .8).rotateY(turn).translate(x, y, z), ['#a8946a', '#c2ae80'])
  // The keeper's stool behind the counter.
  k.drum(M, 2.35, .52, 1.25, .15, .15, .03, '#7b5c3a', 12)
  for (const [ex, ez] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) k.strut(M, [2.35 + ex * .14, floor, 1.25 + ez * .14], [2.35 + ex * .09, .51, 1.25 + ez * .09], .028, .028, '#6f5234')
  // A canvas blind rolled up on its pole under the board.
  k.solid(M, new T.CylinderGeometry(.06, .06, W - .5, 10).rotateZ(Math.PI / 2).translate(W / 2 + .05, 2.62, -.12), '#8a8f7a')
  for (const x of [.6, W - .5]) k.strut(I, [x, 2.66, 0], [x, 2.62, -.12], .012, .012, '#4a4038')
  shopShade(k, wide, W - .2, 2.615, floor, { west: [.5, .92, 1.34, 1.76, 2.14], east: [.92, 1.34, 1.76, 2.14], back: [.6, 1.02, 1.44] })
}
