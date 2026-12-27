import * as T from 'three'
import { mix, placed, random, type Parts, type V3 } from './lot-3-kit'
import { atlas, blobCell, cloth, grain, iron, leaf, leafCell, px, render, runs, screed, sheet, stain, stainCell, wood } from './lot-3-finishes'

// Facade fittings both Fable lots use: a wall with a door and a window in it, stains, pipes, plants in tins, washing
// and what stands on the roof. All invented in the manner of public/references/study-5.jpg and city4.jpg.
const FONT = '"SignBrushEstate", "DFKai-SB", "KaiTi", serif'
const A = 1024

// The shared atlas of panes, doors and small printed things.
export const cells = {
  glass: [0, 1, 2, 3].map(i => px(A, i * 256, 0, 256, 256)),
  door: [0, 1, 2, 3].map(i => px(A, i * 256, 256, 256, 512)),
  tin: [0, 1, 2, 3].map(i => px(A, i * 128, 768, 128, 128)),
  charm: px(A, 0, 896, 64, 128), charmWide: px(A, 64, 896, 192, 64), calendar: px(A, 256, 896, 96, 128),
  meter: px(A, 352, 896, 160, 128), slats: px(A, 512, 768, 256, 256), louvre: px(A, 768, 768, 256, 256),
}
export const details = () => atlas('details', A, c => {
  const r = random(301)
  // Panes: dark glass with a pale sky smear; a flowered curtain; newspaper pasted inside; an open leaf on a dim room.
  for (let i = 0; i < 4; i++) {
    const x = i * 256
    c.save(); c.beginPath(); c.rect(x, 0, 256, 256); c.clip()
    c.fillStyle = ['#1e2628', '#8a6f62', '#b9b096', '#14110e'][i]; c.fillRect(x, 0, 256, 256)
    if (i === 0) {
      const g = c.createLinearGradient(x, 0, x + 256, 256)
      g.addColorStop(0, 'rgba(150,170,180,.55)'); g.addColorStop(.45, 'rgba(60,76,84,.25)'); g.addColorStop(1, 'rgba(20,24,26,.1)')
      c.fillStyle = g; c.fillRect(x, 0, 256, 256)
    } else if (i === 1) {
      for (let k = 0; k < 9; k++) { c.fillStyle = k % 2 ? 'rgba(40,24,20,.3)' : 'rgba(255,230,210,.16)'; c.fillRect(x + k * 30 + r() * 8, 0, 12, 256) }
      for (let k = 0; k < 150; k++) { c.fillStyle = ['#a8564e90', '#d8c4a070', '#6d7e4c80'][k % 3]; c.beginPath(); c.arc(x + (k % 12) * 22 + r() * 6, Math.floor(k / 12) * 21 + r() * 6, 2 + r() * 2.5, 0, 6.3); c.fill() }
      c.fillStyle = 'rgba(30,36,40,.5)'; c.fillRect(x, 0, 256, 256)
      const g = c.createLinearGradient(x, 0, x + 256, 200)
      g.addColorStop(0, 'rgba(160,180,190,.4)'); g.addColorStop(.5, 'rgba(60,76,84,.05)')
      c.fillStyle = g; c.fillRect(x, 0, 256, 256)
    } else if (i === 2) {
      for (let k = 0; k < 6; k++) {
        const px0 = x + (k % 3) * 86, py = Math.floor(k / 3) * 128
        c.fillStyle = k % 2 ? '#c9c0a2' : '#aaa48c'; c.fillRect(px0 + 2, py + 2, 82, 124)
        c.fillStyle = 'rgba(40,36,30,.6)'
        for (let l = 0; l < 26; l++) c.fillRect(px0 + 6 + r() * 4, py + 8 + l * 4.4, 30 + r() * 44, 1.4)
        c.fillRect(px0 + 8, py + 10, 50, 9)
      }
      c.fillStyle = 'rgba(90,70,30,.25)'; c.fillRect(x, 0, 256, 256)
    } else {
      const g = c.createRadialGradient(x + 170, 90, 4, x + 170, 90, 150)
      g.addColorStop(0, 'rgba(226,190,120,.5)'); g.addColorStop(1, 'rgba(20,14,10,0)')
      c.fillStyle = g; c.fillRect(x, 0, 256, 256)
      c.fillStyle = '#2c2218'; c.fillRect(x + 20, 150, 120, 106); c.fillStyle = '#3c2c1c'; c.fillRect(x + 30, 120, 40, 30)
    }
    c.restore()
  }
  runs(c, 1024, 256, 90, 120, ['#d8d4c428', '#3a342c30'], 302, false)
  // Doors, each 256 by 512: green panelled timber; brown boarded with charms; an open doorway; a folding gate.
  const door = (x: number, base: string, dark: string) => {
    c.fillStyle = base; c.fillRect(x, 256, 256, 512)
    for (const [dx, dy, w, h] of [[26, 30, 86, 190], [144, 30, 86, 190], [26, 250, 86, 230], [144, 250, 86, 230]]) {
      c.fillStyle = dark; c.fillRect(x + dx, 256 + dy, w, h)
      c.fillStyle = base; c.fillRect(x + dx + 5, 256 + dy + 5, w - 7, h - 7)
      c.fillStyle = 'rgba(255,255,255,.1)'; c.fillRect(x + dx + 5, 256 + dy + h - 8, w - 7, 4)
    }
    c.fillStyle = '#b79a52'; c.beginPath(); c.arc(x + 226, 256 + 262, 9, 0, 6.3); c.fill()
    c.fillStyle = '#2a241c'; c.fillRect(x + 219, 256 + 284, 14, 22)
  }
  door(0, '#5f7d6a', '#3c5246')
  c.fillStyle = '#6b4b34'; c.fillRect(256, 256, 256, 512)
  for (let k = 0; k < 6; k++) { c.fillStyle = 'rgba(30,18,10,.5)'; c.fillRect(256 + k * 43, 256, 2, 512) }
  c.fillStyle = '#a8862f'; c.fillRect(256 + 214, 256 + 250, 12, 44)
  c.fillStyle = '#b3261c'; c.fillRect(256 + 84, 256 + 40, 88, 150)
  c.fillStyle = '#e8c860'; c.font = '700 60px ' + FONT; c.textAlign = 'center'; c.textBaseline = 'middle'
  c.fillText('\u798f', 256 + 128, 256 + 115)
  // The open doorway: a dim room, a lit bulb, a bead curtain's upper strands.
  c.fillStyle = '#17120e'; c.fillRect(512, 256, 256, 512)
  const lit = c.createRadialGradient(512 + 90, 256 + 120, 4, 512 + 90, 256 + 120, 230)
  lit.addColorStop(0, 'rgba(240,206,130,.75)'); lit.addColorStop(.2, 'rgba(160,120,70,.3)'); lit.addColorStop(1, 'rgba(20,14,10,0)')
  c.fillStyle = lit; c.fillRect(512, 256, 256, 512)
  c.fillStyle = '#3a2a1c'; c.fillRect(512 + 130, 256 + 280, 126, 232); c.fillStyle = '#4c3826'; c.fillRect(512 + 136, 256 + 220, 60, 60)
  c.fillStyle = '#a3241c'; c.fillRect(512 + 16, 256 + 180, 60, 84)
  for (let k = 0; k < 24; k++) { c.fillStyle = k % 2 ? 'rgba(190,150,90,.5)' : 'rgba(120,150,130,.45)'; c.fillRect(512 + 4 + k * 10.5, 256, 3, 120 + r() * 300) }
  // The folding gate: a lattice of flat bars over the dark.
  c.fillStyle = '#1a1612'; c.fillRect(768, 256, 256, 512)
  c.strokeStyle = '#6d7468'; c.lineWidth = 5
  for (let k = 0; k <= 8; k++) { c.beginPath(); c.moveTo(768 + k * 32, 256); c.lineTo(768 + k * 32, 768); c.stroke() }
  c.lineWidth = 3; c.strokeStyle = '#59604f'
  for (let k = 0; k < 8; k++) for (let l = 0; l < 6; l++) {
    c.beginPath(); c.moveTo(768 + k * 32, 256 + l * 86); c.lineTo(768 + k * 32 + 32, 256 + l * 86 + 86); c.moveTo(768 + k * 32 + 32, 256 + l * 86); c.lineTo(768 + k * 32, 256 + l * 86 + 86); c.stroke()
  }
  runs(c, 1024, 768, 120, 200, ['#2a221a30', '#e0d8c018', '#6e3a1c28'], 303, false)
  // Tins that plants grow in: a biscuit tin, a cooking oil tin, a paint tin, a kerosene tin. Brands are invented.
  const tins: [string, string, string][] = [['#b8322a', '#f0d890', '\u9905\u4e7e'], ['#d9a92e', '#2f6a3c', '\u751f\u6cb9'], ['#d8d4c8', '#31508a', '\u6f06'], ['#2f5f8a', '#e8e0c8', '\u706b\u6c34']]
  tins.forEach(([ground, ink, words], i) => {
    const x = i * 128
    c.fillStyle = ground; c.fillRect(x, 768, 128, 128)
    c.fillStyle = ink; c.fillRect(x + 14, 768 + 26, 100, 70)
    c.fillStyle = ground; c.font = '700 ' + (words.length > 1 ? 44 : 56) + 'px ' + FONT
    c.fillText(words, x + 64, 768 + 63)
    c.fillStyle = 'rgba(200,200,190,.8)'; c.fillRect(x, 768, 128, 7); c.fillRect(x, 889, 128, 7)
  })
  runs(c, 512, 896, 80, 90, ['#6e381a70', '#3a2a1c50'], 304, false)
  // Red paper charms, a calendar, an electricity meter.
  c.fillStyle = '#b3261c'; c.fillRect(0, 896, 64, 128); c.fillRect(64, 896, 192, 64)
  c.fillStyle = '#17120e'; c.font = '700 28px ' + FONT
  ;[...'\u51fa\u5165\u5e73\u5b89'].forEach((ch, k) => { c.fillText(ch, 32, 896 + 18 + k * 30); c.fillText(ch, 64 + 168 - k * 46, 896 + 32) })
  c.fillStyle = '#e6dfcc'; c.fillRect(256, 896, 96, 128)
  c.fillStyle = '#b3261c'; c.fillRect(256, 896, 96, 30); c.font = '700 54px Georgia, serif'; c.fillText('24', 304, 896 + 74)
  c.fillStyle = '#3a342c'; for (let l = 0; l < 3; l++) c.fillRect(256 + 14, 896 + 104 + l * 7, 68, 2)
  c.fillStyle = '#2b2a28'; c.fillRect(352, 896, 160, 128)
  c.fillStyle = '#8d8c84'; c.fillRect(364, 906, 62, 80); c.fillRect(436, 906, 62, 80)
  c.fillStyle = '#d8d4c4'; c.beginPath(); c.arc(395, 938, 22, 0, 6.3); c.arc(467, 938, 22, 0, 6.3); c.fill()
  c.fillStyle = '#1c1b1a'; c.fillRect(380, 934, 30, 8); c.fillRect(452, 934, 30, 8)
  // Roller shutter slats and a louvre, both drawn light so they can be tinted.
  for (let k = 0; k < 16; k++) {
    const y = 768 + k * 16, g = c.createLinearGradient(0, y, 0, y + 16)
    g.addColorStop(0, '#f2f0ea'); g.addColorStop(.55, '#c9c6bc'); g.addColorStop(.8, '#8c897e'); g.addColorStop(1, '#4a4840')
    c.fillStyle = g; c.fillRect(512, y, 256, 16)
  }
  c.save(); c.beginPath(); c.rect(512, 768, 256, 256); c.clip()
  runs(c, 1024, 1024, 500, 150, ['#6e381a50', '#2c282240', '#8a542a40'], 305, false)
  c.restore()
  for (let k = 0; k < 10; k++) {
    const y = 768 + k * 25.6, g = c.createLinearGradient(0, y, 0, y + 25.6)
    g.addColorStop(0, '#dcd9d0'); g.addColorStop(.6, '#a8a59a'); g.addColorStop(.62, '#1c1a16'); g.addColorStop(1, '#2a2620')
    c.fillStyle = g; c.fillRect(768, y, 256, 26)
  }
  grain(c, A, A, 14, 306)
})

// Shade a colour: 1 leaves it, 0 is black. Used to fake the shadow in recesses, since the lots cast none.
export const dim = (color: string, k: number) => mix('#000000', color, k)

// A wall 0.18 m thick from x0 to x1 standing on y0, its outer face on z, with a door and a steel window in real
// reveals. The door hangs left or right by the seed. Returns where the door is, so callers can leave it clear.
export function wallWithOpenings(p: Parts, x0: number, x1: number, y0: number, high: number, z: number, seed: number, tint: string, dado?: string) {
  const r = random(seed), wall = render(), metal = iron(), bits = details()
  const left = r() < .5, dw = .82, dh = 2.04, ww = Math.min(1.08, x1 - x0 - dw - .5), wh = 1.12, sill = .98
  const dx = left ? x0 + .16 : x1 - .16 - dw, wx = left ? x1 - .2 - ww : x0 + .2
  const t = .18, top = y0 + high, foot = dado ?? dim(tint, .82)
  const piece = (a: number, b: number, c: number, d: number) => {
    if (b - a < .001 || d - c < .001) return
    // The lower metre is dirtier or dado painted; split there so the gradient stays true.
    if (c < y0 + 1.05 && d > y0 + 1.05) { p.span(wall, [a, c, z], [b, y0 + 1.05, z + t], { tint: [dim(foot, .8), foot] }); p.span(wall, [a, y0 + 1.05, z], [b, d, z + t], { tint: [tint, dim(tint, .78)] }) }
    else p.span(wall, [a, c, z], [b, d, z + t], { tint: c < y0 + 1 ? [dim(foot, .8), foot] : [tint, dim(tint, .78)] })
  }
  const xs = [x0, Math.min(dx, wx), Math.min(dx, wx) + (left ? dw : ww), Math.max(dx, wx), Math.max(dx, wx) + (left ? ww : dw), x1]
  piece(xs[0], xs[1], y0, top); piece(xs[2], xs[3], y0, top); piece(xs[4], xs[5], y0, top)
  piece(dx, dx + dw, y0 + dh, top)
  piece(wx, wx + ww, y0, y0 + sill); piece(wx, wx + ww, y0 + sill + wh, top)
  // The door: a leaf set 9 cm back in a timber frame, or an open doorway behind a folding gate.
  const kind = Math.floor(r() * 4), frame = ['#4d6657', '#5a3f2c', '#6a6f66', '#565c52'][kind]
  p.card(bits, [dx + dw / 2, y0 + dh / 2, z + (kind === 2 ? .17 : .09)], dw - .08, dh - .04, cells.door[kind], { tint: [dim('#ffffff', .7), '#ffffff'] })
  for (const s of [0, 1]) p.span(wood(), [dx + s * (dw - .045), y0, z + .02], [dx + s * (dw - .045) + .045, y0 + dh, z + .12], { tint: frame })
  p.span(wood(), [dx, y0 + dh - .045, z + .02], [dx + dw, y0 + dh, z + .12], { tint: frame })
  p.span(render(), [dx - .02, y0, z - .03], [dx + dw + .02, y0 + .035, z + .1], { tint: '#8a857a' })
  if (r() < .6) p.card(bits, [dx + dw / 2, y0 + dh + .16, z - .004], .5, .17, cells.charmWide, { tint: '#d8c8b8' })
  // The window: glass 10 cm back, a steel frame with glazing bars, a sloped sill standing out with a drip stain.
  const pane = Math.floor(r() * 4), bar = dim(['#6f7f72', '#7a6a58', '#8c8c84', '#5b6d78'][Math.floor(r() * 4)], .9), wy = y0 + sill
  p.card(bits, [wx + ww / 2, wy + wh / 2, z + .1], ww, wh, cells.glass[pane], { tint: [dim('#ffffff', .75), '#ffffff'] })
  const fz = z + .085
  for (const s of [0, 1]) p.span(metal, [wx + s * (ww - .035), wy, fz - .02], [wx + s * (ww - .035) + .035, wy + wh, fz + .012], { tint: bar })
  for (const s of [0, 1]) p.span(metal, [wx, wy + s * (wh - .035), fz - .02], [wx + ww, wy + s * (wh - .035) + .035, fz + .012], { tint: bar })
  for (let i = 1; i < 3; i++) p.span(metal, [wx + ww * i / 3 - .012, wy, fz - .014], [wx + ww * i / 3 + .012, wy + wh, fz + .008], { tint: bar })
  for (let i = 1; i < 3; i++) p.span(metal, [wx, wy + wh * i / 3 - .01, fz - .012], [wx + ww, wy + wh * i / 3 + .01, fz + .006], { tint: bar })
  p.span(wall, [wx - .05, wy - .06, z - .06], [wx + ww + .05, wy, z + .09], { tint: dim(tint, .9) })
  p.card(stain(), [wx + ww / 2, wy - .06 - .38, z - .004], ww + .1, .76, stainCell([0, 2, 4, 7][seed % 4]), { tint: '#b0a898' })
  // An open leaf swung out on some windows.
  if (pane === 3 || r() < .3) p.place([wx + .035, wy + .035, fz - .02], -1.1 - r() * .6, () => {
    p.span(metal, [0, 0, -.012], [ww / 3 - .02, wh - .07, .012], { tint: bar })
    p.card(bits, [ww / 6, wh / 2, -.016], ww / 3 - .08, wh - .14, cells.glass[0])
  })
  return { door: dx + dw / 2, window: wx + ww / 2, left }
}

// A stain film on a wall face looking to the road, hanging down from y.
export function drip(p: Parts, x0: number, x1: number, y: number, z: number, long: number, kind: number, tint = '#ffffff') {
  p.card(stain(), [(x0 + x1) / 2, y - long / 2, z], x1 - x0, long, stainCell(kind), { tint })
}

// An iron railing from x0 to x1 standing on y, its bars shared as one repeated shape. Style 0 has plain bars under
// a row of rings, 1 has a crossed panel in the middle, 2 has bars in pairs with a wavy flat between.
export function railing(p: Parts, bars: T.Matrix4[], x0: number, x1: number, y: number, z: number, style: number, tint: string, high = .96) {
  const metal = iron(), w = x1 - x0
  p.span(metal, [x0, y + high - .028, z - .028], [x1, y + high, z + .028], { tint })
  p.span(metal, [x0, y + .07, z - .012], [x1, y + .095, z + .012], { tint: dim(tint, .85) })
  const frieze = style === 0 ? .14 : 0
  if (frieze) {
    p.span(metal, [x0, y + high - frieze - .02, z - .01], [x1, y + high - frieze, z + .01], { tint })
    const n = Math.floor(w / .13)
    for (let i = 0; i < n; i++) p.add(metal, new T.TorusGeometry(.048, .007, 3, 9).translate(x0 + (i + .5) * w / n, y + high - frieze / 2 - .014, z), { tint })
  }
  const n = Math.round(w / (style === 2 ? .2 : .115))
  for (let i = 0; i <= n; i++) {
    const x = x0 + .01 + (w - .02) * i / n
    if (style === 1 && Math.abs(x - (x0 + x1) / 2) < .34) continue
    bars.push(placed([x, y + .08, z], [0, 0, 0], [1, high - .1 - frieze, 1]))
    if (style === 2 && i < n) bars.push(placed([x + .035, y + .08, z], [0, 0, 0], [1, high - .1, 1]))
  }
  if (style === 1) {
    const c = (x0 + x1) / 2, a = y + .095, b = y + high - .03
    for (const s of [-1, 1]) {
      p.span(metal, [c + s * .34 - .008, a, z - .008], [c + s * .34 + .008, b, z + .008], { tint })
      p.rod(metal, [c - s * .34, a, z], [c + s * .34, b, z], .007, { tint, sides: 5 })
    }
    p.add(metal, new T.TorusGeometry(.13, .008, 4, 16).translate(c, (a + b) / 2, z), { tint })
  }
}
// The one bar every railing repeats: a square rod 1 m high, scaled to length.
export function barShape() {
  return new T.BoxGeometry(.014, 1, .014).translate(0, .5, 0)
}

// A plant in a tin: the tin shows its label, the leaves are bent cards. Size is the height of the plant in metres.
export function plant(p: Parts, at: V3, size: number, seed: number) {
  const r = random(seed), kind = Math.floor(r() * 4), bits = details(), tinR = .075 + r() * .04, tinH = .13 + r() * .1
  const square = kind % 2 === 1
  p.place(at, r() * 6.28, () => {
    const body = square ? new T.BoxGeometry(tinR * 1.7, tinH, tinR * 1.7) : new T.CylinderGeometry(tinR, tinR, tinH, 10, 1, true)
    const uv = body.attributes.uv as T.BufferAttribute
    // The label repeats round a drum and on each side of a square tin.
    if (!square) for (let i = 0; i < uv.count; i++) uv.setX(i, (uv.getX(i) * 2) % 1.0001)
    p.add(bits, body.translate(0, tinH / 2, 0), { cell: cells.tin[kind], tint: dim('#ffffff', .6 + r() * .4) })
    p.add(render(), new T.CircleGeometry(tinR * (square ? 1.15 : .98), square ? 4 : 12).rotateX(-Math.PI / 2).rotateY(Math.PI / 4).translate(0, tinH - .015, 0), { tint: '#3a2e22' })
    const shape = Math.floor(r() * 4), n = shape === 1 ? 12 : shape === 3 ? 8 : 9
    const green = ['#56733e', '#3f6a3a', '#6d8a45', '#4a6e4f'][Math.floor(r() * 4)]
    for (let i = 0; i < n; i++) {
      const lean = shape === 1 ? .15 + r() * .5 : .3 + r() * .9, long = size * (.55 + r() * .5), wide = long * (shape === 1 ? .16 : shape === 3 ? .34 : .42)
      const g = new T.PlaneGeometry(wide, long, 1, 2).translate(0, long / 2, 0), at2 = g.attributes.position as T.BufferAttribute
      // Each blade droops toward its tip.
      for (let k = 0; k < at2.count; k++) { const t = at2.getY(k) / long; at2.setZ(k, -t * t * long * .35) }
      g.computeVertexNormals()
      p.place([0, tinH - .02 + (shape === 3 ? r() * size * .4 : 0), 0], [lean, i / n * 6.28 + r(), 0], () =>
        p.add(leaf(), g, { cell: leafCell(shape), tint: [dim(green, .7), mix(green, '#c8d890', r() * .4)] }))
    }
  })
}

// A garment's body as a flattened sleeve of cloth, front and back with air between them: closed where it lies over
// the pole at the top, fullest a third of the way down, its hem hanging open and uneven. `thick` is the gap.
function hollow(wide: number, long: number, thick: number, around: number, rows: number, phase: number, taper = 0) {
  const g = new T.CylinderGeometry(1, 1, 1, around, rows, true), v = g.attributes.position as T.BufferAttribute
  const shade = new Float32Array(v.count * 3)
  for (let i = 0; i < v.count; i++) {
    const t = .5 - v.getY(i), a = Math.atan2(v.getZ(i), v.getX(i)), across = Math.cos(a), face = Math.sin(a)
    const x = across * wide / 2 * (1 - taper * t), wave = Math.sin(x * 23 + phase + face) + .5 * Math.sin(x * 51 + phase * 2)
    const gap = thick * (.25 + .75 * Math.sin(Math.min(1, t * 1.6) * Math.PI / 2))
    v.setXYZ(i, x * (1 - .05 * t) + Math.sin(t * 4 + phase) * .012 * t, -t * long * (1 + .035 * Math.sin(x * 13 + phase * 3)) - Math.abs(across) ** 3 * .03 * t + face * .008 * t, face * gap / 2 + wave * .026 * (.12 + t) + Math.sin(t * 5 + phase) * .014 * t)
    shade[i * 3] = shade[i * 3 + 1] = shade[i * 3 + 2] = (face < 0 ? .8 : 1) * (.76 + .24 * wave / 1.5 * Math.min(1, .3 + t) - .06 * t)
  }
  g.setAttribute('color', new T.BufferAttribute(shade, 3))
  g.computeVertexNormals()
  return g
}
// A towel or sheet thrown over the pole: one piece down both sides, the two hems at different heights.
// With a `band` (a shade from 0 to 1) the piece is a towel: a woven stripe crosses it near each hem.
function draped(wide: number, front: number, back: number, cols: number, phase: number, band = 1) {
  const total = front + back, pole = front / total
  // Rows are not even: two close pairs near the hems carry the stripe, two hug the pole.
  const at = [0, .035, .085, .12, pole * .55, pole - .03, pole + .03, pole + (1 - pole) * .45, .88, .915, .965, 1]
  const g = new T.PlaneGeometry(wide, 1, cols, at.length - 1), v = g.attributes.position as T.BufferAttribute
  const shade = new Float32Array(v.count * 3)
  for (let i = 0; i < v.count; i++) {
    // s runs along the cloth from the front hem, over the pole, to the back hem.
    const row = Math.floor(i / (cols + 1)), stripe = row === 1 || row === 2 || row === 9 || row === 10 ? band : 1
    const s = at[row] * total - front, x = v.getX(i), side = s < 0 ? 1 : -1, down = Math.max(0, Math.abs(s) - .03), t = down / Math.max(front, back)
    const over = Math.min(1, Math.abs(s) / .03), wave = Math.sin(x * 19 + phase + side) + .5 * Math.sin(x * 43 + phase * 2)
    v.setXYZ(i, x * (1 - .05 * t) + Math.sin(t * 4 + phase) * .01 * t, .02 * Math.cos(over * Math.PI / 2) - down * (1 + .03 * Math.sin(x * 11 + phase * 3)), side * (.02 * Math.sin(over * Math.PI / 2) + wave * .028 * t + .006))
    shade[i * 3] = shade[i * 3 + 1] = shade[i * 3 + 2] = stripe * (side < 0 ? .78 : 1) * (.78 + .22 * wave / 1.5 * Math.min(1, .3 + t * 2) - .06 * t)
  }
  g.setAttribute('color', new T.BufferAttribute(shade, 3))
  g.computeVertexNormals()
  return g
}
// Lay the cloth's threads over a piece, from where each point hangs: `size` is how many times larger than life the
// weave is drawn, `bias` turns it (denim), `rib` draws it out downward (a knitted vest).
function woven(g: T.BufferGeometry, size: number, bias = 0, rib = 1) {
  const v = g.attributes.position as T.BufferAttribute, uv = g.attributes.uv as T.BufferAttribute, cos = Math.cos(bias), sin = Math.sin(bias)
  for (let i = 0; i < v.count; i++) {
    // Front and back of a hollow piece are a few centimetres apart: z shifts the threads so the two do not match.
    const x = v.getX(i) + v.getZ(i) * .5, y = v.getY(i)
    uv.setXY(i, (x * cos - y * sin) / (.25 * size), (x * sin + y * cos) / (.25 * size * rib))
  }
  return g
}
// One garment on a pole or line: 0 shirt, 1 trousers, 2 towel or sheet, 3 vest. Hung from the point given, which
// is on the pole. Washing here goes on the bamboo itself, the Hong Kong way: the pole is run through both sleeves
// of a shirt and through the arm holes of a vest, and towels are thrown over it.
export function garment(p: Parts, at: V3, kind: number, tint: string, seed: number, turn = 0) {
  const r = random(seed), ph = r() * 6, c = cloth(), o = { tint, keep: true }
  p.place(at, [(r() - .5) * .06, turn + (r() - .5) * .2, (r() - .5) * .05], () => {
    if (kind === 0) {
      // A shirt with the pole through its sleeves: the sleeves lie along the pole, the body hangs from the yoke.
      // Thin poplin, the weave at true size.
      p.add(c, woven(hollow(.46, .66, .07, 10, 4, ph), 1).translate(0, .03, 0), o)
      for (const s of [-1, 1]) p.add(c, woven(hollow(.15, .2 + r() * .1, .05, 6, 2, ph + s, .1), 1).rotateZ(s * (Math.PI / 2 - .12)).translate(s * .2, .012, 0), o)
      // The open neck, darker inside.
      p.add(c, new T.CircleGeometry(.05, 6).rotateX(-Math.PI / 2).translate(0, .034, 0), { tint: dim(tint, .5) })
    } else if (kind === 1) {
      // Trousers pegged by the waist, the legs hanging round and apart. Drill or denim: a heavy twill on the bias.
      p.add(c, woven(hollow(.4, .24, .08, 8, 1, ph), 2.2, .9), o)
      for (const s of [-1, 1]) p.add(c, woven(hollow(.19, .7, .07, 6, 3, ph + s * 2, .2), 2.2, .9).translate(s * .1, -.23, s * .006), o)
    } else if (kind === 2) {
      // A towel (short, looped pile, a stripe woven in near each end) or a bed sheet (long, fine and plain).
      const long = .5 + r() * .45, towel = long < .78
      p.add(c, woven(draped(.5 + r() * .45, long, long * (.5 + r() * .45), 6, ph, towel ? .5 + r() * .25 : 1), towel ? 4 : .8), o)
    } else {
      // A vest: the pole through both arm holes, so the straps go over it. Knitted, so the weave is drawn into ribs.
      for (const s of [-1, 1]) p.add(c, woven(draped(.06, .15, .15, 1, ph), 1.5, 0, 5).translate(s * .12, 0, 0), o)
      p.add(c, woven(hollow(.4, .46, .06, 8, 3, ph), 1.5, 0, 5).translate(0, -.1, 0), o)
    }
  })
}
// The dirt and shade where something stands: a soft dark blob lying just over the ground.
export function blob(p: Parts, x: number, y: number, z: number, wide: number, deep: number, kind = 0) {
  p.add(stain(), new T.PlaneGeometry(wide, deep).rotateX(-Math.PI / 2).translate(x, y + .012, z), { cell: blobCell(kind) })
}
const washTints = ['#e6e2d8', '#d9dde4', '#8fa3b8', '#c7b08c', '#b85a50', '#e4d3a8', '#6f7f96', '#dcdcd6', '#a3b59a', '#3f4a5c', '#d8a8a0']
// A bamboo pole between two points with washing along it.
export function washingPole(p: Parts, from: V3, to: V3, seed: number, count = 4) {
  const r = random(seed), a = new T.Vector3(...from), b = new T.Vector3(...to), turn = Math.atan2(-(b.z - a.z), b.x - a.x)
  p.rod(wood(), from, to, .017, { tint: '#b89c5e', sides: 6 })
  for (let i = 0; i < count; i++) {
    if (r() < .2) continue
    const at = a.clone().lerp(b, (i + .5 + (r() - .5) * .3) / count)
    garment(p, [at.x, at.y - .012, at.z], Math.floor(r() * 4), washTints[Math.floor(r() * washTints.length)], seed * 7 + i, turn)
  }
}

// A cast iron soil pipe down the front with a collar and a wall clip at each joint, and rust below every collar.
export function soilPipe(p: Parts, x: number, z: number, y0: number, y1: number, tint = '#5a564e', radius = .052) {
  const metal = iron()
  p.rod(metal, [x, y0, z], [x, y1, z], radius, { tint: [dim(tint, .8), tint], sides: 10 })
  for (let y = y0 + 1.3; y < y1; y += 2.72) {
    p.rod(metal, [x, y, z], [x, y + .11, z], radius + .012, { tint: dim(tint, .8), sides: 10 })
    p.span(metal, [x - radius - .03, y + .3, z - .01], [x + radius + .03, y + .33, z + radius + .06], { tint: '#4a3020' })
    p.add(stain(), new T.CylinderGeometry(radius + .003, radius + .003, .7, 10, 1, true).translate(x, y - .35, z), { cell: stainCell(1 + Math.floor(y) % 2 * 4) })
  }
}
// Thin water pipes and cables wandering up a face: each a tube through jittered points.
export function risers(p: Parts, x: number, z: number, y0: number, y1: number, n: number, seed: number) {
  const r = random(seed), metal = iron()
  for (let i = 0; i < n; i++) {
    const px0 = x + i * .045, pts: V3[] = []
    for (let y = y0; y <= y1 + .01; y += (y1 - y0) / Math.ceil((y1 - y0) / 1.4)) pts.push([px0 + (r() - .5) * .025, y, z + (r() - .5) * .012])
    const cable = i % 3 === 2
    p.tube(metal, pts, cable ? .008 : .013, { tint: cable ? '#1e1c1a' : ['#7a7468', '#6a4a32', '#8a8a82'][i % 3], sides: 5, steps: pts.length * 2 })
  }
}

// A fishbone television aerial on a pole, as crowded every roof in city4.jpg.
export function aerial(p: Parts, at: V3, high: number, seed: number) {
  const r = random(seed), metal = iron(), tint = '#9a988c'
  p.place(at, r() * 6.28, () => {
    p.rod(wood(), [0, 0, 0], [(r() - .5) * .1, high, (r() - .5) * .1], .016, { tint: '#9c8454', sides: 5 })
    p.rod(metal, [-.55, high - .1, 0], [.55, high - .1, 0], .009, { tint, sides: 4 })
    for (let i = 0; i < 9; i++) { const x = -.5 + i * .125, l = .34 - i * .022; p.rod(metal, [x, high - .1, -l], [x, high - .1, l], .005, { tint, sides: 4 }) }
    if (r() < .6) { p.rod(metal, [-.3, high - .5, 0], [.3, high - .5, 0], .008, { tint, sides: 4 }); for (let i = 0; i < 5; i++) p.rod(metal, [-.25 + i * .125, high - .5, -.3], [-.25 + i * .125, high - .5, .3], .005, { tint, sides: 4 }) }
  })
}

// What stands on a roof 3.1 m wide and 8 m deep at height y: a parapet, a tin shack, a water tank on a stand, a
// forest of aerials, a washing line. The roof surface itself is laid by the caller.
export function roofTop(p: Parts, y: number, seed: number, tint: string) {
  const r = random(seed), wall = render(), tin = sheet(), metal = iron()
  // Parapet on all four sides, the front one capped and stained.
  for (const [a, b] of [[[0.004, y, 0], [3.096, y + .95, .16]], [[0.004, y, 7.84], [3.096, y + .95, 7.996]], [[0.004, y, .16], [.14, y + .95, 7.84]], [[2.96, y, .16], [3.096, y + .95, 7.84]]] as [V3, V3][])
    p.span(wall, a, b, { tint: [dim(tint, .7), tint] })
  p.span(wall, [0, y + .95, -.03], [3.1, y + 1.01, .2], { tint: dim(tint, .8) })
  // The shack: a timber frame clad in corrugated sheet, its roof pitched to the back.
  const sx = .3 + r() * .5, sz = 1.4 + r(), sw = 1.7, sd = 2.3, sh = 2.1
  p.span(tin, [sx, y, sz], [sx + sw, y + sh, sz + sd], { tint: ['#6e5a48', '#a39d90'] })
  p.place([sx + sw / 2, y + sh + .12, sz + sd / 2], [.1, 0, 0], () => p.box(tin, [0, 0, 0], [sw + .3, .03, sd + .4], { tint: '#8a7a68' }))
  p.card(details(), [sx + sw * .35, y + .95, sz - .004], .7, 1.8, cells.door[1], { tint: '#b8b0a0' })
  // The tank: a riveted steel drum on a welded stand, fed by a pipe from the parapet.
  const tx = 2.1 + r() * .3, tz = 4.6 + r() * 1.6
  for (const [dx, dz] of [[-.4, -.4], [.4, -.4], [-.4, .4], [.4, .4]]) p.span(metal, [tx + dx - .025, y, tz + dz - .025], [tx + dx + .025, y + .9, tz + dz + .025], { tint: '#5a3a26' })
  p.box(metal, [tx, y + .9, tz], [.95, .05, .95], { tint: '#5a3a26' })
  p.add(metal, new T.CylinderGeometry(.5, .5, 1.1, 18).translate(tx, y + 1.48, tz), { tint: ['#6a4a34', '#8c8a80'] })
  p.add(metal, new T.CylinderGeometry(.52, .52, .04, 18).translate(tx, y + 2.04, tz), { tint: '#5c5a52' })
  p.tube(metal, [[tx - .5, y + 1.1, tz], [tx - .8, y + 1.05, tz - .3], [tx - .9, y + .4, tz - 2], [2.9, y + .2, .4], [2.9, y - .4, -.02]], .016, { tint: '#6a6458', sides: 5 })
  for (let i = 0; i < 5; i++) aerial(p, [.3 + r() * 2.5, y + (r() < .4 ? .95 : 0), .2 + r() * 6.5], 2.2 + r() * 2.4, seed + i * 17)
  washingPole(p, [.2, y + 1.7, .6], [2.9, y + 1.75, .9], seed + 3, 5)
  for (const x of [.2, 2.9]) p.rod(wood(), [x, y, x < 1 ? .6 : .9], [x, y + 1.8, x < 1 ? .6 : .9], .02, { tint: '#a08a58', sides: 5 })
}

// The shell of a ground floor shop in a lot 3.1 m wide: two piers with a painted dado, the beam and ceiling, the
// solid back of the building, a screed floor one step up and thin inner linings in the shop's own colour.
// The opening runs from x 0.2 to 2.9 and up to ceil; the room goes back to deep.
export function shopShell(p: Parts, o: { tint: string, dado: string, inside: string, ceil: number, deep: number, high?: number }) {
  const wall = render(), high = o.high ?? 3.04
  for (const [a, b] of [[0, .2], [2.9, 3.1]]) {
    p.span(wall, [a, 0, 0], [b, 1.25, 8], { tint: [dim(o.dado, .55), o.dado] })
    p.span(wall, [a, 1.25, 0], [b, high, 8], { tint: [o.tint, dim(o.tint, .8)] })
    p.span(wall, [a - .012, 0, -.012], [b + .012, .14, .3], { tint: '#4a4a44' })
  }
  p.span(wall, [.2, o.ceil, 0], [2.9, high, o.deep], { tint: dim(o.tint, .7) })
  p.span(wall, [.2, 0, o.deep], [2.9, high, 8], { tint: o.inside })
  p.span(screed(), [.2, 0, -.02], [2.9, .06, o.deep], { tint: '#9a968a' })
  p.span(wall, [.2, .06, .31], [.212, o.ceil, o.deep], { tint: [dim(o.inside, .8), o.inside] })
  p.span(wall, [2.888, .06, .31], [2.9, o.ceil, o.deep], { tint: [dim(o.inside, .8), o.inside] })
  p.span(wall, [.2, o.ceil - .012, .3], [2.9, o.ceil, o.deep], { tint: dim('#c8c4b4', .5) })
}

// A corrugated sheet awning from x0 to x1, fixed to the wall at height y and sloping down toward the road: real
// ridges every 76 mm, a ragged drip edge, an angle iron frame and two stays back to the wall.
export function awning(p: Parts, x0: number, x1: number, y: number, z: number, out: number, drop: number, tint: string, seed: number) {
  const r = random(seed), w = x1 - x0, cols = Math.round(w / .076) * 4, pos: number[] = [], uv: number[] = [], idx: number[] = [], shade: number[] = []
  for (let j = 0; j <= cols; j++) {
    const x = x0 + w * j / cols, rib = Math.cos(j * Math.PI / 2) * .011, ragged = (r() - .5) * .012, k = .85 + r() * .15
    for (const [t, lip] of [[0, 0], [.5, 0], [1, 0], [1.02, -.05]]) {
      pos.push(x, y + rib - drop * Math.min(t, 1) + lip + (t >= 1 ? ragged : 0), z - out * t)
      uv.push((x - x0) / .76, 1 - t * .95)
      shade.push(k, k, k)
    }
    if (j) { const a = (j - 1) * 4; for (let q = 0; q < 3; q++) idx.push(a + q, a + q + 4, a + q + 1, a + q + 1, a + q + 4, a + q + 5) }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setAttribute('color', new T.Float32BufferAttribute(shade, 3)); g.setIndex(idx); g.computeVertexNormals()
  p.add(sheet(), g, { tint, keep: true })
  const metal = iron(), rust = '#5a4030'
  p.span(metal, [x0, y - .04, z - .03], [x1, y - .012, z], { tint: rust })
  p.span(metal, [x0, y - drop - .04, z - out + .02], [x1, y - drop - .015, z - out + .045], { tint: rust })
  for (const x of [x0 + .06, (x0 + x1) / 2, x1 - .06]) p.rod(metal, [x, y - .03, z], [x, y - drop - .03, z - out + .03], .011, { tint: rust, sides: 5 })
  for (const x of [x0 + .06, x1 - .06]) p.rod(metal, [x, y - .55, z], [x, y - drop * .8 - .03, z - out * .8], .009, { tint: rust, sides: 5 })
}

// Aerial leads dropped from the roof down the front, each swinging in at the floor it serves.
export function aerialLeads(p: Parts, o: { z: number, top: number, ground: number, storey: number, floors: number, seed: number }) {
  const r = random(o.seed)
  for (let i = 0; i < 5; i++) {
    const x = .4 + r() * 2.3, floor = 1 + Math.floor(r() * (o.floors - 2)), y = o.ground + floor * o.storey + 1.6 + r() * .6
    const pts: V3[] = [[x, o.top, o.z + .1], [x, o.top - .2, o.z - .02]]
    for (let k = o.floors - 1; k > floor; k--) pts.push([x + (r() - .5) * .07, o.ground + k * o.storey + .3, o.z - .012 - r() * .02])
    pts.push([x + .02, y + .5, o.z - .01], [x + .05, y, o.z + .2], [x + .1, y - .1, Math.min(-.02, o.z + .5)])
    p.tube(iron(), pts, .005, { tint: i % 2 ? '#1c1a18' : '#3a3630', sides: 3, steps: pts.length * 3 })
  }
}

// A window cooler set in the wall: a steel case standing 0.4 m out on two brackets, louvred face, a drip below.
export function cooler(p: Parts, at: V3, seed: number) {
  const metal = iron(), tint = ['#b8b4a4', '#a8aca0', '#c4bca4'][seed % 3]
  p.place(at, 0, () => {
    p.span(metal, [-.31, 0, -.4], [.31, .38, 0], { tint: [dim(tint, .7), tint] })
    p.card(details(), [0, .19, -.403], .56, .32, cells.louvre, { tint })
    p.span(metal, [-.33, .36, -.42], [.33, .385, 0], { tint: dim(tint, .8) })
    for (const x of [-.26, .26]) p.rod(metal, [x, 0, -.36], [x, -.3, 0], .009, { tint: '#4a3426', sides: 4 })
    drip(p, -.3, .3, 0, -.004, 1.3, 2 + seed % 2 * 2)
    p.rod(metal, [.2, .02, -.3], [.24, -.5, -.3], .006, { tint: '#8a8a80', sides: 4 })
  })
}
