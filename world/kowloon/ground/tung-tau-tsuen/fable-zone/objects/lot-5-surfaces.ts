import * as T from 'three'
import { canvasMap } from '../../../../../../materials/canvas-map'
import { seeded, type Rect } from './lot-5-kit'
import { chips, crack, grid, mottle, noiseField, runs, specks, type Ctx } from './lot-5-paint'

// The five materials every Fable lot shares: cement render, the stains laid over it, an atlas of metals and other
// hard surfaces, window glass and washing. Each is painted once and tinted a part at a time by vertex colour.

// Old cement render, near white so a tint can make it any building's colour. One tile is 2 m.
export const RENDER_TILE = 2
function paintRender(c: Ctx) {
  const all: Rect = [0, 0, 1024, 1024], r = seeded(31), cloud = noiseField(5)
  c.fillStyle = '#d3cfc6'
  c.fillRect(0, 0, 1024, 1024)
  // Float marks: long shallow arcs left by the plasterer's trowel.
  for (let i = 0; i < 90; i++) {
    c.strokeStyle = i % 2 ? 'rgba(255,255,255,.028)' : 'rgba(60,55,45,.028)'
    c.lineWidth = 3 + r() * 9
    c.beginPath()
    const x = r() * 1024, y = r() * 1024
    c.ellipse(x, y, 120 + r() * 260, 40 + r() * 80, r() * 3, 0, 1.2 + r())
    c.stroke()
  }
  mottle(c, all, 11, 26, 20, 4, .12)
  // Sand pits and blown aggregate, then a few lighter scuffs.
  specks(c, all, 3, 2600, ['rgba(60,55,48,.35)', 'rgba(40,38,34,.3)', 'rgba(90,84,72,.3)'], .4, 1.8)
  specks(c, all, 4, 500, ['rgba(255,252,240,.22)'], .5, 2.4)
  // Damp shadow in broad patches.
  const image = c.getImageData(0, 0, 1024, 1024), d = image.data
  for (let j = 0; j < 1024; j++) for (let i = 0; i < 1024; i++) {
    const damp = Math.max(0, cloud(i / 1024, j / 1024, 3, 3) - .56) * 60, k = (j * 1024 + i) * 4
    d[k] -= damp; d[k + 1] -= damp * .96; d[k + 2] -= damp * .9
  }
  c.putImageData(image, 0, 0)
  for (let i = 0; i < 4; i++) crack(c, r() * 1024, r() * 1024, 120 + r() * 200, r() * 6, 50 + i, 'rgba(46,42,36,.2)')
}

// Stains with clear edges, laid a few millimetres over the render. Named places in the atlas.
export const STAIN = {
  streak: [[0, 0, 128, 512], [128, 0, 128, 512], [256, 0, 128, 512], [384, 0, 128, 512]] as Rect[],
  rust: [[512, 0, 128, 512], [640, 0, 128, 512]] as Rect[],
  lime: [[768, 0, 128, 512], [896, 0, 128, 512]] as Rect[],
  foot: [0, 512, 512, 192] as Rect,
  shade: [512, 512, 512, 64] as Rect,
  tide: [512, 576, 512, 128] as Rect,
  damp: [0, 704, 256, 256] as Rect,
  patch: [256, 704, 256, 256] as Rect,
  peel: [512, 704, 256, 256] as Rect,
  soot: [768, 704, 256, 256] as Rect,
  sheen: [0, 960, 256, 64] as Rect,
}
function paintStains(c: Ctx) {
  const r = seeded(77)
  c.clearRect(0, 0, 1024, 1024)
  // Rain streaks under sills and brackets: a dense head that thins into separate runs.
  const streaks = (rect: Rect, ink: string, seed: number, body: number) => {
    const [x, y, w, h] = rect, mid = x + w / 2
    const head = c.createRadialGradient(mid, y + 4, 2, mid, y + 4, w * .48)
    head.addColorStop(0, ink.replace('A', String(body))); head.addColorStop(1, ink.replace('A', '0'))
    c.save(); c.beginPath(); c.rect(x + 3, y + 3, w - 6, h - 6); c.clip()
    c.fillStyle = head; c.fillRect(x, y, w, w * .7)
    const q = seeded(seed)
    for (let i = 0; i < 26; i++) {
      const px = mid + (q() - .5) * (q() - .5) * w * 1.5, long = h * (.2 + q() * .75), wide = 1.5 + q() * q() * 11
      const fade = c.createLinearGradient(0, y, 0, y + long)
      fade.addColorStop(0, ink.replace('A', String(body * (.4 + q() * .5)))); fade.addColorStop(.5, ink.replace('A', String(body * .3))); fade.addColorStop(1, ink.replace('A', '0'))
      c.fillStyle = fade
      c.fillRect(px - wide / 2, y + 3, wide, long)
    }
    c.restore()
  }
  STAIN.streak.forEach((rect, i) => streaks(rect, 'rgba(34,31,26,A)', 20 + i, .5 + i * .08))
  STAIN.rust.forEach((rect, i) => streaks(rect, 'rgba(122,62,24,A)', 40 + i, .75))
  STAIN.lime.forEach((rect, i) => streaks(rect, 'rgba(236,232,220,A)', 60 + i, .7))
  // Grime at the foot of a wall: splashed dirt thinning upward, with a green tinge of algae at the bottom.
  {
    const [x, y, w, h] = STAIN.foot
    const rise = c.createLinearGradient(0, y, 0, y + h)
    rise.addColorStop(0, 'rgba(40,36,28,0)'); rise.addColorStop(.55, 'rgba(40,36,28,.3)'); rise.addColorStop(.9, 'rgba(34,34,24,.72)'); rise.addColorStop(1, 'rgba(30,32,22,.85)')
    c.fillStyle = rise; c.fillRect(x, y, w, h)
    c.save(); c.beginPath(); c.rect(x, y + 4, w, h - 4); c.clip()
    for (let i = 0; i < 900; i++) {
      const up = r() * r(), size = .6 + r() * 2.4
      c.fillStyle = i % 5 ? 'rgba(30,28,22,' + (.2 + r() * .4) + ')' : 'rgba(58,70,40,' + (.2 + r() * .3) + ')'
      c.beginPath(); c.ellipse(x + r() * w, y + h - up * h * .95, size, size * (1 + r() * 2), 0, 0, 7); c.fill()
    }
    c.restore()
  }
  // Soft shade for the underside of ledges and the back of recesses.
  {
    const [x, y, w, h] = STAIN.shade, fall = c.createLinearGradient(0, y, 0, y + h)
    fall.addColorStop(0, 'rgba(14,13,11,.8)'); fall.addColorStop(.4, 'rgba(14,13,11,.36)'); fall.addColorStop(1, 'rgba(14,13,11,0)')
    c.fillStyle = fall; c.fillRect(x, y, w, h)
  }
  // The tide mark under a slab edge: a dark band with a ragged lower edge of drips.
  {
    const [x, y, w, h] = STAIN.tide, fall = c.createLinearGradient(0, y, 0, y + h * .5)
    fall.addColorStop(0, 'rgba(36,33,27,.62)'); fall.addColorStop(1, 'rgba(36,33,27,0)')
    c.fillStyle = fall; c.fillRect(x, y, w, h * .5)
    runs(c, [x + 2, y, w - 4, h - 4], 9, 120, 'rgba(36,33,27,.8)', h * .95, 7)
  }
  const blot = (rect: Rect, ink: string, seed: number, hard: boolean) => {
    const [x, y, w, h] = rect, q = seeded(seed), cloud = noiseField(seed)
    const image = c.getImageData(x, y, w, h), d = image.data
    const [cr, cg, cb, ca] = ink.split(',').map(Number)
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const u = i / w - .5, v = j / h - .5, edge = 1 - Math.hypot(u, v) * 2.15
      const n = cloud(i / w, j / h, 3, 4) - .5 + edge * .55
      const a = hard ? (n > .08 ? 1 : n > .05 ? .5 : 0) : Math.max(0, Math.min(1, n * 2.6))
      const k = (j * w + i) * 4, g = (q() - .5) * 16
      d[k] = cr + g; d[k + 1] = cg + g; d[k + 2] = cb + g; d[k + 3] = a * ca * 255
    }
    c.putImageData(image, x, y)
  }
  blot(STAIN.damp, '44,42,34,.55', 5, false)
  blot(STAIN.patch, '168,165,156,.95', 9, true)
  blot(STAIN.peel, '120,112,98,.9', 14, true)
  blot(STAIN.soot, '18,17,15,.7', 21, false)
  // Daylight lying on a sheet of clean glass: a few soft slanting bars.
  {
    const [x, y, w, h] = STAIN.sheen
    c.save(); c.beginPath(); c.rect(x + 3, y + 3, w - 6, h - 6); c.clip()
    c.fillStyle = 'rgba(210,226,230,.1)'; c.fillRect(x, y, w, h)
    for (const [at, wide, a] of [[40, 26, .3], [84, 8, .22], [170, 40, .16]]) {
      c.fillStyle = 'rgba(236,244,246,' + a + ')'
      c.beginPath(); c.moveTo(x + at, y); c.lineTo(x + at + wide, y); c.lineTo(x + at + wide - 30, y + h); c.lineTo(x + at - 30, y + h); c.fill()
    }
    c.restore()
  }
}

// Metals and other hard surfaces, 16 swatches of 256 pixels. Pale ones are meant to be tinted.
export const HARD = grid(['paint', 'rust', 'galv', 'steel', 'corrugated', 'louvre', 'mesh', 'shutter', 'brass', 'alloy', 'bamboo', 'wood', 'concrete', 'terrazzo', 'tile', 'tarp'], 4)
function paintHard(c: Ctx) {
  const r = seeded(404)
  const fill = (rect: Rect, colour: string) => { c.fillStyle = colour; c.fillRect(...rect) }
  // Old gloss paint: brush drag, grime, and chips down to rust.
  fill(HARD.paint, '#d9d6cc')
  mottle(c, HARD.paint, 1, 14, 16, 5, .1, 3)
  runs(c, HARD.paint, 2, 26, 'rgba(70,58,40,.5)', 150, 4)
  chips(c, HARD.paint, 3, 46, '#5a3320', 'rgba(240,236,224,.7)', 9)
  specks(c, HARD.paint, 4, 260, ['rgba(40,32,24,.5)', 'rgba(110,60,30,.5)'], .4, 1.6)
  // Deep rust: scale in oranges and browns.
  fill(HARD.rust, '#6e3b20')
  mottle(c, HARD.rust, 5, 40, 34, 6, .5)
  specks(c, HARD.rust, 6, 900, ['rgba(160,84,34,.6)', 'rgba(50,26,16,.6)', 'rgba(196,120,52,.4)', 'rgba(30,18,12,.5)'], .6, 3.5)
  // Galvanised sheet gone dull, with white bloom.
  fill(HARD.galv, '#9b9f9c')
  mottle(c, HARD.galv, 7, 18, 26, 9, -.08)
  specks(c, HARD.galv, 8, 240, ['rgba(232,234,230,.35)', 'rgba(60,62,60,.3)'], 1, 5)
  runs(c, HARD.galv, 9, 14, 'rgba(120,70,36,.6)', 120, 3)
  // Dark bare steel and black rubber: little to see but a dull sheen and dust.
  fill(HARD.steel, '#34332f')
  mottle(c, HARD.steel, 10, 18, 14, 6)
  specks(c, HARD.steel, 11, 200, ['rgba(150,140,120,.25)', 'rgba(110,60,30,.4)'], .5, 2.5)
  // Corrugated sheet seen flat: ribs every 32 pixels, rust creeping from the ends and the nail rows.
  {
    const [x, y, w, h] = HARD.corrugated
    for (let i = 0; i < w; i++) {
      const wave = Math.cos(i / 32 * Math.PI * 2), tone = 178 + wave * 44
      c.fillStyle = 'rgb(' + tone + ',' + (tone + 1) + ',' + (tone - 3) + ')'
      c.fillRect(x + i, y, 1, h)
    }
    mottle(c, HARD.corrugated, 12, 16, 18, 5, .2)
    runs(c, HARD.corrugated, 13, 60, 'rgba(120,62,26,.75)', 120, 5)
    runs(c, HARD.corrugated, 14, 40, 'rgba(110,56,24,.7)', 90, 4, 150)
    for (let i = 0; i < 8; i++) for (const row of [10, 154]) { c.fillStyle = '#3a2a20'; c.beginPath(); c.arc(x + 16 + i * 32, y + row, 2.6, 0, 7); c.fill() }
  }
  // Pressed louvres of a cooler or vent: each slat lit on top and dark beneath.
  {
    const [x, y, w, h] = HARD.louvre
    fill(HARD.louvre, '#c9c7bd')
    for (let j = 0; j < h; j += 12) {
      const slat = c.createLinearGradient(0, y + j, 0, y + j + 12)
      slat.addColorStop(0, 'rgba(255,255,250,.5)'); slat.addColorStop(.45, 'rgba(120,118,110,.2)'); slat.addColorStop(.7, 'rgba(12,12,12,.92)'); slat.addColorStop(1, 'rgba(30,30,28,.6)')
      c.fillStyle = slat; c.fillRect(x, y + j, w, 12)
    }
    mottle(c, HARD.louvre, 15, 12, 14, 5, .2)
    runs(c, HARD.louvre, 16, 20, 'rgba(110,60,28,.6)', 110, 4)
  }
  // Expanded metal mesh over a dark opening.
  {
    const [x, y, w, h] = HARD.mesh
    fill(HARD.mesh, '#161512')
    c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip()
    c.lineWidth = 2.2
    for (let i = -h; i < w + h; i += 16) {
      c.strokeStyle = '#a8a69a'; c.beginPath(); c.moveTo(x + i, y); c.lineTo(x + i + h * .6, y + h); c.stroke()
      c.strokeStyle = '#8e8c80'; c.beginPath(); c.moveTo(x + i + h * .6, y); c.lineTo(x + i, y + h); c.stroke()
    }
    c.restore()
    mottle(c, HARD.mesh, 17, 16, 12, 6, .4)
  }
  // Roller shutter: curved slats, hand grime at the foot, scrapes.
  {
    const [x, y, w, h] = HARD.shutter
    for (let j = 0; j < h; j += 16) {
      const slat = c.createLinearGradient(0, y + j, 0, y + j + 16)
      slat.addColorStop(0, '#70716c'); slat.addColorStop(.3, '#c4c5bf'); slat.addColorStop(.75, '#8c8d87'); slat.addColorStop(1, '#3c3c38')
      c.fillStyle = slat; c.fillRect(x, y + j, w, 16)
    }
    mottle(c, HARD.shutter, 18, 14, 22, 4, .15)
    runs(c, HARD.shutter, 19, 30, 'rgba(96,56,28,.5)', 160, 4)
    specks(c, HARD.shutter, 20, 60, ['rgba(40,38,34,.35)'], 2, 9)
  }
  // Brass gone brown in the hollows, and brushed alloy.
  fill(HARD.brass, '#a9853c')
  mottle(c, HARD.brass, 21, 18, 34, 7, .3)
  specks(c, HARD.brass, 22, 160, ['rgba(60,42,18,.4)', 'rgba(236,210,130,.35)'], .5, 3)
  fill(HARD.alloy, '#b5b7b4')
  mottle(c, HARD.alloy, 23, 22, 12, 3, 0, 12)
  specks(c, HARD.alloy, 24, 120, ['rgba(70,70,68,.3)', 'rgba(240,240,236,.3)'], .4, 2)
  // Bamboo: lengthwise fibres (the pole runs up the swatch), a node ring now and then, weathered grey-gold.
  {
    const [x, y, w, h] = HARD.bamboo
    fill(HARD.bamboo, '#b99f62')
    for (let i = 0; i < 220; i++) { c.fillStyle = i % 3 ? 'rgba(90,70,36,.16)' : 'rgba(236,220,170,.16)'; c.fillRect(x + r() * w, y, 1 + r() * 2, h) }
    for (let j = 34; j < h; j += 62) {
      c.fillStyle = 'rgba(70,52,28,.75)'; c.fillRect(x, y + j, w, 3)
      c.fillStyle = 'rgba(226,208,160,.6)'; c.fillRect(x, y + j + 3, w, 2)
    }
    mottle(c, HARD.bamboo, 25, 14, 26, 4, .2)
  }
  // Planks: grain along the swatch, joints every 64 pixels, nail heads.
  {
    const [x, y, w, h] = HARD.wood
    fill(HARD.wood, '#8a6a48')
    for (let i = 0; i < 520; i++) { c.fillStyle = i % 2 ? 'rgba(50,34,20,.14)' : 'rgba(200,170,130,.1)'; c.fillRect(x, y + r() * h, w, 1 + r() * 1.5) }
    mottle(c, HARD.wood, 26, 14, 26, 4, .25, 6)
    for (let j = 0; j < h; j += 64) { c.fillStyle = 'rgba(24,16,10,.8)'; c.fillRect(x, y + j, w, 2); c.fillStyle = 'rgba(220,200,160,.25)'; c.fillRect(x, y + j + 2, w, 1) }
    specks(c, HARD.wood, 27, 26, ['rgba(26,18,12,.7)'], 1, 2.2)
  }
  // Floated concrete with trodden dirt, and grey-green terrazzo with marble chips.
  fill(HARD.concrete, '#8d8a82')
  mottle(c, HARD.concrete, 28, 30, 30, 5, .1)
  specks(c, HARD.concrete, 29, 500, ['rgba(40,38,34,.35)', 'rgba(200,196,186,.3)'], .5, 3)
  specks(c, HARD.concrete, 30, 10, ['rgba(26,24,20,.1)'], 8, 22)
  fill(HARD.terrazzo, '#7f8a80')
  specks(c, HARD.terrazzo, 31, 1500, ['#d9d6cb', '#b9b4a6', '#4c4f4a', '#9aa39a', '#c9b8a0'], .8, 3.4)
  mottle(c, HARD.terrazzo, 32, 10, 22, 4)
  // Small square mosaic tiles, as on the dado of a Hong Kong stair hall: white with odd green ones, dirty joints.
  {
    const [x, y, w, h] = HARD.tile
    fill(HARD.tile, '#5d5a50')
    for (let j = 0; j < 16; j++) for (let i = 0; i < 16; i++) {
      const pick = r()
      c.fillStyle = pick < .08 ? '#5f8f76' : pick < .12 ? '#b9b39f' : pick < .14 ? '#6a665c' : '#d7d5c9'
      c.fillRect(x + i * 16 + 1.5, y + j * 16 + 1.5, 13.5, 13.5)
      c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(x + i * 16 + 2, y + j * 16 + 2, 12, 2)
    }
    mottle(c, HARD.tile, 33, 8, 26, 3, .15)
    runs(c, HARD.tile, 34, 18, 'rgba(50,44,30,.5)', 200, 6)
  }
  // Woven plastic sheet in red, white and blue stripes, sun bleached.
  {
    const [x, y, w, h] = HARD.tarp
    for (let i = 0; i < w; i += 4) {
      const band = Math.floor(i / 32) % 4
      c.fillStyle = band === 0 ? '#b3423a' : band === 2 ? '#3f5f9e' : '#dedbd0'
      c.fillRect(x + i, y, 4, h)
    }
    for (let j = 0; j < h; j += 3) { c.fillStyle = 'rgba(0,0,0,.08)'; c.fillRect(x, y + j, w, 1) }
    mottle(c, HARD.tarp, 35, 14, 30, 4, .1)
  }
}

// Window glass seen from the street by day: sky reflected high, the dark room low, and whatever hangs behind.
export const GLASS = grid(['dark', 'curtain', 'floral', 'paper', 'lit', 'wired', 'board', 'washing', 'blind', 'painted', 'net', 'shelf', 'dark2', 'cloth', 'lit2', 'green'], 4)
function paintGlass(c: Ctx) {
  const r = seeded(909), names = Object.keys(GLASS) as (keyof typeof GLASS)[]
  for (const name of names) {
    const rect = GLASS[name], [x, y, w, h] = rect
    const room = c.createLinearGradient(0, y, 0, y + h)
    const lit = name === 'lit' || name === 'lit2'
    room.addColorStop(0, lit ? '#8c7a4c' : '#5d6c74'); room.addColorStop(.35, lit ? '#6e5a34' : '#2c3438'); room.addColorStop(1, lit ? '#3a2e1c' : '#14181a')
    c.fillStyle = room; c.fillRect(x, y, w, h)
    c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip()
    const folds = (x0: number, x1: number, y1: number, base: string) => {
      c.fillStyle = base; c.fillRect(x0, y, x1 - x0, y1 - y)
      for (let i = x0; i < x1; i += 9 + r() * 9) {
        const fold = c.createLinearGradient(i, 0, i + 12, 0)
        fold.addColorStop(0, 'rgba(0,0,0,.28)'); fold.addColorStop(.5, 'rgba(255,255,255,.16)'); fold.addColorStop(1, 'rgba(0,0,0,.2)')
        c.fillStyle = fold; c.fillRect(i, y, 12, y1 - y)
      }
    }
    if (name === 'curtain') folds(x, x + w * .62, y + h, '#9c8a66')
    if (name === 'cloth') folds(x + w * .3, x + w, y + h * .8, '#6f7f8c')
    if (name === 'floral') {
      folds(x, x + w, y + h, '#b9a38c')
      for (let i = 0; i < 90; i++) { c.fillStyle = ['rgba(150,60,60,.6)', 'rgba(80,110,70,.6)', 'rgba(190,150,70,.5)'][i % 3]; c.beginPath(); c.arc(x + r() * w, y + r() * h, 3 + r() * 5, 0, 7); c.fill() }
    }
    if (name === 'net') { folds(x, x + w, y + h, 'rgba(214,210,196,.55)') }
    if (name === 'paper') {
      // Newspaper pasted inside against the sun, yellowed, some sheets gone.
      for (let j = 0; j < 3; j++) for (let i = 0; i < 2; i++) if ((i + j * 2) % 5 !== 3) {
        const px = x + i * w / 2 + 4, py = y + j * h / 3 + 3
        c.fillStyle = '#b9ac86'; c.fillRect(px, py, w / 2 - 8, h / 3 - 6)
        for (let k = 0; k < 16; k++) { c.fillStyle = 'rgba(40,36,28,.45)'; c.fillRect(px + 6 + (k % 3) * 36, py + 8 + Math.floor(k / 3) * 12, 30, k % 4 ? 2 : 6) }
      }
    }
    if (name === 'wired') {
      // Obscured bathroom glass with wire in it.
      c.fillStyle = 'rgba(170,180,176,.55)'; c.fillRect(x, y, w, h)
      c.strokeStyle = 'rgba(60,66,64,.4)'; c.lineWidth = 1
      for (let i = 0; i < w; i += 13) { c.beginPath(); c.moveTo(x + i, y); c.lineTo(x + i, y + h); c.stroke(); c.beginPath(); c.moveTo(x, y + i); c.lineTo(x + w, y + i); c.stroke() }
    }
    if (name === 'board') {
      // A broken light made good with a carton side.
      c.fillStyle = '#9a7c52'; c.fillRect(x + w * .1, y + h * .4, w * .5, h * .6)
      for (let i = 0; i < 12; i++) { c.fillStyle = 'rgba(60,42,22,.3)'; c.fillRect(x + w * .1 + i * 11, y + h * .4, 2, h * .6) }
      c.fillStyle = 'rgba(190,60,50,.7)'; c.fillRect(x + w * .2, y + h * .62, w * .3, h * .08)
    }
    if (name === 'washing') {
      for (let i = 0; i < 4; i++) { c.fillStyle = ['#c9c5b8', '#7e8ea0', '#b98a8a', '#d6d2c2'][i]; c.fillRect(x + 14 + i * 60, y + 30 + (i % 2) * 12, 44, 110 + i * 14) }
      c.fillStyle = '#b89a5a'; c.fillRect(x, y + 26, w, 4)
    }
    if (name === 'blind') for (let j = 0; j < h * .8; j += 7) { c.fillStyle = j % 14 ? '#b9b5a4' : '#a29e8e'; c.fillRect(x, y + j, w, 5) }
    if (name === 'painted' || name === 'green') {
      // Lights painted over inside, the brush marks showing.
      c.fillStyle = name === 'green' ? 'rgba(86,120,100,.85)' : 'rgba(176,170,150,.85)'; c.fillRect(x, y, w, h)
      for (let i = 0; i < 80; i++) { c.fillStyle = 'rgba(255,255,255,.06)'; c.fillRect(x + r() * w, y, 2 + r() * 5, h) }
    }
    if (name === 'shelf' || lit) {
      // A shelf of jars and a calendar on the far wall.
      c.fillStyle = 'rgba(20,16,12,.7)'; c.fillRect(x, y + h * .5, w, 5)
      for (let i = 0; i < 9; i++) { c.fillStyle = ['#6c5a3c', '#7c3c34', '#44584c', '#8c8470'][i % 4]; c.fillRect(x + 10 + i * 27, y + h * .5 - 18 - (i % 3) * 8, 18, 18 + (i % 3) * 8) }
      c.fillStyle = '#a23a30'; c.fillRect(x + w * .62, y + h * .12, 46, 60); c.fillStyle = '#d8d0b8'; c.fillRect(x + w * .62 + 4, y + h * .12 + 22, 38, 34)
    }
    // Sky and the estate across the road reflected in the top of the pane, then the dirt film and rain marks.
    const sky = c.createLinearGradient(0, y, 0, y + h)
    sky.addColorStop(0, 'rgba(190,206,214,.42)'); sky.addColorStop(.3, 'rgba(160,176,184,.14)'); sky.addColorStop(1, 'rgba(120,130,130,.04)')
    c.fillStyle = sky; c.fillRect(x, y, w, h)
    c.fillStyle = 'rgba(214,224,228,.1)'
    c.beginPath(); c.moveTo(x + w * .15, y); c.lineTo(x + w * .5, y); c.lineTo(x + w * .2, y + h); c.lineTo(x - w * .15, y + h); c.fill()
    c.restore()
    mottle(c, rect, 60 + x + y, 10, 20, 3)
    runs(c, rect, 70 + x, 22, 'rgba(150,146,130,.35)', h * .8, 4)
    specks(c, rect, 80 + y, 120, ['rgba(170,166,150,.3)'], .5, 2.5)
  }
}

// Washing, cut out by alpha: garments 256 pixels square, drawn as they hang with the pole through the sleeves.
export const WASH = { vest: [0, 0, 256, 256], shirt: [256, 0, 256, 256], trousers: [512, 0, 256, 256], towel: [768, 0, 256, 256], blouse: [0, 256, 256, 256], frock: [256, 256, 256, 256], shorts: [512, 256, 256, 256], sheet: [768, 256, 256, 256] } satisfies Record<string, Rect>
// A pot plant's leaves, on the same cut-out map.
export const PLANT: Rect[] = [[0, 512, 256, 256], [256, 512, 256, 256]]
// Single leaves for plants built leaf by leaf, each growing up from the foot of its swatch: a long plain blade, a
// long blade with a pale edge, a heart-shaped leaf and an oval one.
export const LEAF: Rect[] = [[512, 512, 64, 256], [576, 512, 64, 256], [640, 512, 96, 128], [640, 640, 96, 128]]
function paintWashing(c: Ctx) {
  c.clearRect(0, 0, 1024, 1024)
  const r = seeded(55)
  const shape = (rect: Rect, colour: string, outline: [number, number][], after?: (x: number, y: number) => void) => {
    const [x, y] = rect
    c.save()
    c.beginPath()
    outline.forEach(([px, py], i) => i ? c.lineTo(x + px, y + py) : c.moveTo(x + px, y + py))
    c.closePath(); c.clip()
    c.fillStyle = colour; c.fillRect(x, y, 256, 256)
    after?.(x, y)
    // Hanging folds and the weave.
    for (let i = 0; i < 256; i += 26 + r() * 44) {
      const fold = c.createLinearGradient(x + i, 0, x + i + 26, 0)
      fold.addColorStop(0, 'rgba(0,0,0,0)'); fold.addColorStop(.35, 'rgba(0,0,0,.1)'); fold.addColorStop(.6, 'rgba(255,255,255,.08)'); fold.addColorStop(1, 'rgba(0,0,0,0)')
      c.fillStyle = fold; c.fillRect(x + i, y, 26, 256)
    }
    for (let j = 0; j < 256; j += 2) { c.fillStyle = 'rgba(0,0,0,.035)'; c.fillRect(x, y + j, 256, 1) }
    c.restore()
  }
  const tee: [number, number][] = [[6, 14], [100, 8], [128, 22], [156, 8], [250, 14], [250, 70], [196, 76], [200, 246], [56, 246], [60, 76], [6, 70]]
  shape(WASH.vest, '#e4e1d6', [[70, 8], [100, 8], [108, 60], [148, 60], [156, 8], [186, 8], [192, 96], [198, 246], [58, 246], [64, 96]])
  shape(WASH.shirt, '#a9b9c6', tee, (x, y) => { for (let i = 0; i < 256; i += 12) { c.fillStyle = 'rgba(255,255,255,.5)'; c.fillRect(x + i, y, 3, 256) } })
  shape(WASH.trousers, '#3d4250', [[60, 6], [196, 6], [204, 250], [140, 250], [128, 70], [116, 250], [52, 250]])
  shape(WASH.towel, '#d9cfa8', [[40, 6], [216, 6], [216, 236], [40, 236]], (x, y) => { for (const j of [30, 44, 190, 204]) { c.fillStyle = '#b0524a'; c.fillRect(x, y + j, 256, 8) } })
  shape(WASH.blouse, '#c98f8f', tee, (x, y) => { for (let i = 0; i < 140; i++) { c.fillStyle = i % 2 ? 'rgba(250,240,220,.7)' : 'rgba(120,50,70,.6)'; c.beginPath(); c.arc(x + r() * 256, y + r() * 256, 3 + r() * 3, 0, 7); c.fill() } })
  shape(WASH.frock, '#e3c36a', [[84, 8], [112, 8], [128, 26], [144, 8], [172, 8], [180, 80], [226, 244], [30, 244], [76, 80]])
  shape(WASH.shorts, '#5a7a8c', [[50, 8], [206, 8], [214, 150], [138, 150], [128, 70], [118, 150], [42, 150]])
  // Two pot plants: a spray of long leaves, and a bushy herb. Leaf by leaf, darker ones behind.
  PLANT.forEach(([x, y], kind) => {
    for (let i = 0; i < (kind ? 150 : 44); i++) {
      const lean = (r() - .5) * (kind ? 2.6 : 2), long = kind ? 14 + r() * 26 : 90 + r() * 140, wide = kind ? 7 + r() * 9 : 9 + r() * 9
      const bx = x + 128 + (r() - .5) * (kind ? 150 : 30), by = y + 250 - (kind ? r() * 170 : 0)
      const green = 70 + r() * 80
      c.fillStyle = 'rgb(' + Math.round(green * .5) + ',' + Math.round(green) + ',' + Math.round(green * .42) + ')'
      c.save(); c.translate(bx, by); c.rotate(lean)
      c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(wide, -long * .5, 0, -long); c.quadraticCurveTo(-wide, -long * .5, 0, 0); c.fill()
      c.strokeStyle = 'rgba(20,40,16,.35)'; c.lineWidth = 1; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -long); c.stroke()
      c.restore()
    }
  })
  LEAF.forEach(([x, y, w, h], kind) => {
    const mx = x + w / 2, foot = y + h - 3, tip = y + 4, long = kind < 2, half = w / 2 - 5
    c.save()
    c.beginPath(); c.moveTo(mx, foot)
    if (long) { c.bezierCurveTo(mx - half * 1.3, foot - h * .3, mx - half, foot - h * .75, mx, tip); c.bezierCurveTo(mx + half, foot - h * .75, mx + half * 1.3, foot - h * .3, mx, foot) }
    else if (kind === 2) { c.bezierCurveTo(mx - half * 1.9, foot - h * .1, mx - half * 1.3, foot - h * .8, mx, tip); c.bezierCurveTo(mx + half * 1.3, foot - h * .8, mx + half * 1.9, foot - h * .1, mx, foot) }
    else { c.bezierCurveTo(mx - half * 1.5, foot - h * .3, mx - half * 1.2, foot - h * .85, mx, tip); c.bezierCurveTo(mx + half * 1.2, foot - h * .85, mx + half * 1.5, foot - h * .3, mx, foot) }
    c.closePath(); c.clip()
    // Darker at the foot and along one side; a pale edge on the second blade; the midrib and side veins.
    const body = c.createLinearGradient(x, foot, x + w, tip)
    body.addColorStop(0, '#3f6a34'); body.addColorStop(.5, '#5f8f48'); body.addColorStop(1, '#86aa5c')
    c.fillStyle = body; c.fillRect(x, y, w, h)
    if (kind === 1) { c.strokeStyle = 'rgba(226,222,150,.85)'; c.lineWidth = 7; c.beginPath(); c.moveTo(mx, foot); c.bezierCurveTo(mx - half * 1.3, foot - h * .3, mx - half, foot - h * .75, mx, tip); c.bezierCurveTo(mx + half, foot - h * .75, mx + half * 1.3, foot - h * .3, mx, foot); c.stroke() }
    c.fillStyle = 'rgba(20,40,16,.22)'; c.fillRect(mx, y, w / 2, h)
    c.strokeStyle = 'rgba(214,226,170,.55)'; c.lineWidth = long ? 2 : 1.6; c.beginPath(); c.moveTo(mx, foot); c.lineTo(mx, tip); c.stroke()
    c.strokeStyle = 'rgba(30,54,24,.3)'; c.lineWidth = 1
    if (long) for (const dx of [-half * .45, half * .45]) { c.beginPath(); c.moveTo(mx + dx * .3, foot); c.quadraticCurveTo(mx + dx * 1.3, foot - h * .5, mx + dx * .2, tip + 12); c.stroke() }
    else for (let v = .15; v < .9; v += .14) for (const side of [-1, 1]) { c.beginPath(); c.moveTo(mx, foot - h * v); c.quadraticCurveTo(mx + side * half * .7, foot - h * (v + .08), mx + side * half * 1.2, foot - h * (v + .2)); c.stroke() }
    // Dry brown at the tip and a nibbled spot or two.
    const dry = c.createRadialGradient(mx, tip, 0, mx, tip, long ? 26 : 14); dry.addColorStop(0, 'rgba(140,110,60,.85)'); dry.addColorStop(1, 'rgba(140,110,60,0)')
    c.fillStyle = dry; c.fillRect(x, y, w, 40)
    for (let i = 0; i < 3; i++) { c.fillStyle = 'rgba(120,100,50,.5)'; c.beginPath(); c.arc(x + 8 + r() * (w - 16), y + 20 + r() * (h - 40), 1.5 + r() * 2.5, 0, 7); c.fill() }
    c.restore()
  })
  shape(WASH.sheet, '#d6d9d2', [[6, 6], [250, 6], [250, 250], [6, 250]], (x, y) => { for (let j = 0; j < 256; j += 32) for (let i = 0; i < 256; i += 32) { c.fillStyle = (i + j) % 64 ? 'rgba(110,140,170,.5)' : 'rgba(170,110,120,.4)'; c.fillRect(x + i + 6, y + j + 6, 20, 20) } })
}

export type Surfaces = ReturnType<typeof surfaces>
let made: ReturnType<typeof make> | undefined
// The shared materials, painted the first time any lot asks for them.
export function surfaces() { return made ??= make() }

function make() {
  const named = <M extends T.Material>(name: string, material: M) => { material.name = name; return material }
  const renderMap = canvasMap(1024, 1024, paintRender)
  renderMap.anisotropy = 8
  const hardMap = canvasMap(1024, 1024, paintHard), glassMap = canvasMap(1024, 1024, paintGlass)
  const stainMap = canvasMap(1024, 1024, paintStains), washMap = canvasMap(1024, 1024, paintWashing)
  for (const map of [hardMap, glassMap, stainMap, washMap]) { map.wrapS = map.wrapT = T.ClampToEdgeWrapping; map.anisotropy = 8 }
  return {
    render: named('render', new T.MeshStandardMaterial({ map: renderMap, bumpMap: renderMap, bumpScale: 1.2, roughness: .95, vertexColors: true })),
    // Stains never write depth and are pulled toward the eye, so they sit on the wall without fighting it.
    stain: named('stain', new T.MeshStandardMaterial({ map: stainMap, transparent: true, depthWrite: false, roughness: 1, vertexColors: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })),
    hard: named('hard', new T.MeshStandardMaterial({ map: hardMap, bumpMap: hardMap, bumpScale: .8, roughness: .62, metalness: .12, vertexColors: true })),
    glass: named('glass', new T.MeshStandardMaterial({ map: glassMap, roughness: .22, metalness: .1, vertexColors: true })),
    wash: named('wash', new T.MeshStandardMaterial({ map: washMap, alphaTest: .5, side: T.DoubleSide, roughness: .95, vertexColors: true })),
    // Lit tubes and bulbs. They go dull in daylight with the game's other lamps.
    lamp: named('lamp', new T.MeshBasicMaterial({ color: '#f4f6ea', vertexColors: true, userData: { lamp: true } })),
  }
}
