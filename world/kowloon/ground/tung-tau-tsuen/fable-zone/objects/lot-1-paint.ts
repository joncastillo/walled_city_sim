import * as T from 'three'
import { canvasMap } from '../../../../../../materials/canvas-map'
import { rng, type Rect } from './lot-1-kit'

// Painted maps and the few materials this worker's lots share. Every map is drawn in code; none is a photograph.
type C2 = CanvasRenderingContext2D
export type Draw = (c: C2, w: number, h: number) => void

// Brush lettering. The project's sign fonts are cut down to the characters already on its boards. The estate and
// shop files are one face, so they are stacked; wording here is chosen from the characters those two hold.
export const BRUSH = '"SignBrushEstate", "SignBrushShop", "DFKai-SB", "KaiTi", serif'
const files = [['SignBrushEstate', 'signs-brush-estate'], ['SignBrushShop', 'signs-brush-shop']]
let fonts: Promise<void> | undefined
// Resolves when the brush faces are in; null when they were loaded before the build (the game does that itself).
function brushLoading() {
  const have = new Set([...document.fonts].filter(f => f.status === 'loaded').map(f => f.family.replace(/["']/g, '')))
  const missing = files.filter(([family]) => !have.has(family))
  if (!missing.length) return null
  return fonts ??= Promise.all(missing.map(async ([family, file]) => {
    try { document.fonts.add(await new FontFace(family, 'url(/fonts/' + file + '.woff2)').load()) } catch { /* a system kai or serif face stands in */ }
  })).then(() => {})
}

// A map with lettering on it: painted at once, and painted again when the brush faces arrive.
export function letteredMap(w: number, h: number, draw: (c: C2) => void) {
  const map = canvasMap(w, h, draw)
  brushLoading()?.then(() => {
    const image = map.image as HTMLCanvasElement, c = image.getContext('2d')!
    c.save(); c.scale(image.width / w, image.height / h); draw(c); c.restore()
    map.needsUpdate = true
  })
  return map
}

// Several pictures on one sheet. rect(name) gives the texture rectangle of one, a little inside its edge.
export function atlas(size: number, cells: Record<string, [number, number, number, number, Draw]>, lettered = false) {
  const draw = (c: C2) => {
    for (const [x, y, w, h, paint] of Object.values(cells)) {
      c.save(); c.translate(x, y); c.beginPath(); c.rect(0, 0, w, h); c.clip(); paint(c, w, h); c.restore()
    }
  }
  const map = lettered ? letteredMap(size, size, draw) : canvasMap(size, size, draw)
  const rect = (name: string, pad = 2): Rect => {
    const [x, y, w, h] = cells[name]
    return [(x + pad) / size, 1 - (y + h - pad) / size, (x + w - pad) / size, 1 - (y + pad) / size]
  }
  return { map, rect }
}

// Fine specks of light and dark: sand in render, dust on paint.
export function speckle(c: C2, w: number, h: number, count: number, seed: number, strength = .1, size = 2) {
  const r = rng(seed)
  for (let i = 0; i < count; i++) {
    c.fillStyle = r() < .5 ? 'rgba(255,250,238,' + strength * r() + ')' : 'rgba(28,22,14,' + strength * 1.3 * r() + ')'
    c.fillRect(r() * w, r() * h, .6 + r() * size, .6 + r() * size)
  }
}

// Soft cloudy blotches, drawn twice across the side edges so the map tiles sideways.
export function blotches(c: C2, w: number, h: number, count: number, seed: number, tones: string[], reach = .18) {
  const r = rng(seed)
  for (let i = 0; i < count; i++) {
    const x = r() * w, y = r() * h, rad = (.03 + r() * reach) * w, tone = tones[i % tones.length]
    for (const dx of [0, -w, w]) {
      const g = c.createRadialGradient(x + dx, y, 0, x + dx, y, rad)
      g.addColorStop(0, tone); g.addColorStop(1, tone.replace(/[\d.]+\)$/, '0)'))
      c.fillStyle = g; c.fillRect(x + dx - rad, y - rad, rad * 2, rad * 2)
    }
  }
}

// Rain runs: thin stains that start at a line and fade downward.
export function runs(c: C2, w: number, y0: number, count: number, seed: number, long: number, tone = '54,44,32', strength = .3) {
  const r = rng(seed)
  for (let i = 0; i < count; i++) {
    const x = r() * w, len = long * (.15 + r() * r()), wide = 1 + r() * r() * 16, a = strength * (.3 + r() * .7)
    const g = c.createLinearGradient(0, y0, 0, y0 + len)
    g.addColorStop(0, 'rgba(' + tone + ',' + a + ')'); g.addColorStop(.35, 'rgba(' + tone + ',' + a * .55 + ')'); g.addColorStop(1, 'rgba(' + tone + ',0)')
    c.fillStyle = g
    for (const dx of [0, -w, w]) c.fillRect(x + dx - wide / 2, y0, wide, len)
  }
}

// A wandering hairline crack with a light lip, as in old cement render.
export function crack(c: C2, x: number, y: number, long: number, seed: number, lean = 0) {
  for (const [dx, tone, wide] of [[1, 'rgba(255,250,240,.25)', 1.2], [0, 'rgba(30,24,18,.6)', 1]] as [number, string, number][]) {
    const q = rng(seed)
    let px = x + dx, py = y
    c.strokeStyle = tone; c.lineWidth = wide; c.beginPath(); c.moveTo(px, py)
    for (let t = 0; t < long; t += 9) { px += (q() - .5 + lean) * 9; py += 9; c.lineTo(px, py) }
    c.stroke()
  }
}

// Cement render, 3.1 m square on 1024 pixels: sand grain, cloudy patches, soot under the top edge and rain runs
// below it, a few cracks and a patch of newer cement. Pale, so a vertex tint gives each floor its own paint.
function renderDraw(c: C2) {
  const s = 1024
  c.fillStyle = '#d6d1c4'; c.fillRect(0, 0, s, s)
  blotches(c, s, s, 46, 11, ['rgba(120,110,92,.16)', 'rgba(250,244,230,.14)', 'rgba(96,100,88,.12)', 'rgba(150,124,96,.1)'])
  // A patch of newer, greyer cement and a lime-washed square, as repairs were made floor by floor.
  c.fillStyle = 'rgba(168,170,166,.3)'; c.fillRect(610, 420, 190, 240)
  c.fillStyle = 'rgba(236,232,220,.22)'; c.fillRect(120, 560, 260, 170)
  speckle(c, s, s, 52000, 5, .16, 1.6)
  // Trowel sweeps.
  const r = rng(77)
  for (let i = 0; i < 160; i++) {
    c.strokeStyle = 'rgba(60,52,40,' + (.02 + r() * .05) + ')'; c.lineWidth = 1 + r() * 3
    const x = r() * s, y = r() * s
    c.beginPath(); c.arc(x, y + 200, 200 + r() * 200, -1.9 + r() * .3, -1.2 + r() * .3); c.stroke()
  }
  // Soot and algae held under the ledge above, then the runs.
  const top = c.createLinearGradient(0, 0, 0, 90)
  top.addColorStop(0, 'rgba(34,32,26,.55)'); top.addColorStop(.4, 'rgba(48,46,36,.22)'); top.addColorStop(1, 'rgba(48,46,36,0)')
  c.fillStyle = top; c.fillRect(0, 0, s, 90)
  runs(c, s, 0, 120, 31, 760, '50,42,30', .34)
  runs(c, s, 0, 40, 32, 420, '28,34,24', .3)
  runs(c, s, 0, 26, 33, 900, '236,230,214', .22)
  runs(c, s, 0, 14, 34, 520, '120,62,26', .3)
  crack(c, 330, 120, 520, 3, .12); crack(c, 760, 0, 380, 9, -.1); crack(c, 90, 400, 300, 14)
  // Small spalls where the render has blown: dark hole, light rim.
  for (let i = 0; i < 26; i++) {
    const x = r() * s, y = r() * s, a = 2 + r() * 7
    c.fillStyle = 'rgba(70,62,50,.55)'; c.beginPath(); c.ellipse(x, y, a, a * (.5 + r() * .6), r() * 3, 0, 7); c.fill()
    c.strokeStyle = 'rgba(245,240,228,.4)'; c.lineWidth = 1; c.beginPath(); c.ellipse(x, y + 1, a, a * .7, 0, .3, 2.8); c.stroke()
  }
}

// Painted flat iron, half a metre square: brush marks, chips to bare metal, rust blooming and running.
function ironDraw(c: C2) {
  const s = 256, r = rng(19)
  c.fillStyle = '#cfcdc4'; c.fillRect(0, 0, s, s)
  for (let i = 0; i < 90; i++) { c.fillStyle = 'rgba(40,36,30,' + (.03 + r() * .06) + ')'; c.fillRect(0, r() * s, s, 1 + r() * 2) }
  blotches(c, s, s, 30, 23, ['rgba(126,62,24,.5)', 'rgba(88,44,20,.42)', 'rgba(160,92,40,.34)', 'rgba(40,34,28,.3)'], .1)
  for (let i = 0; i < 240; i++) {
    c.fillStyle = r() < .6 ? 'rgba(92,44,18,' + (.3 + r() * .5) + ')' : 'rgba(34,30,26,.6)'
    c.fillRect(r() * s, r() * s, 1 + r() * 4, 1 + r() * 3)
  }
  runs(c, s, 0, 22, 29, 200, '110,54,22', .3)
  speckle(c, s, s, 5000, 41, .14, 1.4)
}

// A pale grained sheet for everything painted, plastered or moulded; the vertex tint gives the colour.
function plainDraw(c: C2) {
  const s = 256
  c.fillStyle = '#e6e3da'; c.fillRect(0, 0, s, s)
  blotches(c, s, s, 22, 51, ['rgba(110,100,84,.12)', 'rgba(255,252,244,.14)'], .16)
  speckle(c, s, s, 7000, 53, .12, 1.8)
  const r = rng(57)
  for (let i = 0; i < 40; i++) { c.fillStyle = 'rgba(50,42,30,' + (.04 + r() * .07) + ')'; c.fillRect(r() * s, r() * s, 2 + r() * 30, 1) }
}

// A white painted board that has hung in the rain for years.
export function whiteBoard(c: C2, w: number, h: number, seed: number) {
  c.fillStyle = '#e9e5d8'; c.fillRect(0, 0, w, h)
  blotches(c, w, h, 14, seed, ['rgba(120,110,90,.12)', 'rgba(255,255,250,.2)'], .2)
}
export function weatherBoard(c: C2, w: number, h: number, seed: number) {
  runs(c, w, 0, Math.round(w / 9), seed + 1, h * 1.1, '84,74,58', .3)
  runs(c, w, 0, Math.round(w / 40), seed + 2, h * .8, '128,66,28', .4)
  speckle(c, w, h, w * h / 60, seed + 3, .14, 2)
  c.strokeStyle = 'rgba(60,52,40,.5)'; c.lineWidth = 3; c.strokeRect(1.5, 1.5, w - 3, h - 3)
}
// Characters set out across (right to left, as boards of the time read) or down a board.
export function letters(c: C2, text: string, x0: number, y0: number, x1: number, y1: number, ink: string, down = false, size = .82) {
  const all = [...text], n = all.length, cell = down ? (y1 - y0) / n : (x1 - x0) / n, px = Math.min(cell, down ? x1 - x0 : y1 - y0) * size
  c.fillStyle = ink; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '700 ' + px + 'px ' + BRUSH
  all.forEach((sign, i) => down ? c.fillText(sign, (x0 + x1) / 2, y0 + cell * (i + .5) + px * .04) : c.fillText(sign, x1 - cell * (i + .5), (y0 + y1) / 2 + px * .04))
}


export type Finishes = ReturnType<typeof make>
let made: Finishes | undefined
// The shared materials: one of each for every lot this worker builds.
export function finishes() { return made ??= make() }

function make() {
  const render = canvasMap(1024, 1024, renderDraw)
  // The same sheet at a finer repeat gives the sand its relief.
  const grit = canvasMap(256, 256, c => { c.fillStyle = '#808080'; c.fillRect(0, 0, 256, 256); speckle(c, 256, 256, 9000, 7, .5, 2.2) })
  grit.repeat.set(9, 9)
  const iron = canvasMap(256, 256, ironDraw), plain = canvasMap(256, 256, plainDraw)
  return {
    render: new T.MeshStandardMaterial({ map: render, bumpMap: grit, bumpScale: .6, roughness: .94, vertexColors: true }),
    iron: new T.MeshStandardMaterial({ map: iron, roughness: .7, metalness: .25, vertexColors: true }),
    plain: new T.MeshStandardMaterial({ map: plain, roughness: .82, vertexColors: true }),
    // Shop glass: clear enough to show the goods, with a grey bloom of street dust.
    glass: new T.MeshStandardMaterial({ color: '#c9d6d2', roughness: .08, metalness: .1, transparent: true, opacity: .2, depthWrite: false }),
  }
}
