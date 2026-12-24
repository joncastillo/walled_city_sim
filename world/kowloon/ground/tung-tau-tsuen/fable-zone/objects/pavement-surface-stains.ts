import * as T from 'three'
import { blot, painted, random, speckle, type Rect } from './lot-9-kit'
import { clipped, feather, ink, outline, pick, spill, trace, type C, type R } from './pavement-surface-brush'

// The see-through layers of the pavement: soft stains, small crisp marks, and standing water.
// Rectangles are in pixels of each drawing. Each comment gives the size the piece is meant to be laid at.

// --- Soft stains, a metre or so across ---
export const soft = {
  grease: [0, 0, 340, 340] as Rect, tea: [340, 0, 340, 340] as Rect, wash: [680, 0, 344, 340] as Rect,
  oil: [0, 340, 340, 340] as Rect, soda: [340, 340, 340, 340] as Rect, doorway: [680, 340, 344, 340] as Rect,
  runoff: [0, 680, 512, 170] as Rect, drips: [512, 680, 512, 170] as Rect, kerbBand: [0, 850, 860, 174] as Rect, shade: [868, 858, 150, 150] as Rect,
}
function softStains(c: C) {
  const r = random(1989)
  c.clearRect(0, 0, 1024, 1024)
  const mid = ([x, y, w, h]: Rect) => [x + w / 2, y + h / 2] as const
  // Cooking grease carried out on shoes and slopped from pans: a dark heart, brown round it, spatter beyond.
  clipped(c, soft.grease, () => {
    const [cx, cy] = mid(soft.grease)
    for (let i = 0; i < 70; i++) { const a = r() * 6.3, d = r() * r() * 115; blot(c, 0, 0, cx + Math.cos(a) * d * 1.2, cy + Math.sin(a) * d * .8, 26 + r() * 60, r() < .6 ? 'rgba(22,18,12,.11)' : 'rgba(58,42,20,.1)', false) }
    for (let i = 0; i < 5; i++) spill(c, cx + (r() - .5) * 150, cy + (r() - .5) * 90, 22 + r() * 36, 14 + r() * 26, r, '18,14,10', .26)
    for (let i = 0; i < 160; i++) { const a = r() * 6.3, d = 30 + r() * 125; c.fillStyle = ink('16,13,10', .25 + r() * .45); c.beginPath(); c.ellipse(cx + Math.cos(a) * d, cy + Math.sin(a) * d * .8, 1 + r() * 3, 1 + r() * 2.4, r() * 3, 0, 7); c.fill() }
  })
  feather(c, soft.grease, 36)
  // Herbal tea and dregs tipped out: brown pools that dried from the edge in, each leaving its rim.
  clipped(c, soft.tea, () => {
    const [x, y, w, h] = soft.tea
    for (let i = 0; i < 7; i++) spill(c, x + w * (.25 + r() * .5), y + h * (.25 + r() * .5), 26 + r() * 64, 20 + r() * 46, r, pick(r, ['84,52,24', '66,40,20', '98,70,34']), .34 + r() * .2, .32)
    for (let i = 0; i < 90; i++) { c.fillStyle = ink('70,44,22', .2 + r() * .4); c.beginPath(); c.arc(x + w * (.1 + r() * .8), y + h * (.1 + r() * .8), .8 + r() * 3, 0, 7); c.fill() }
  })
  feather(c, soft.tea, 22)
  // A bucket of wash water thrown out of a shop: it starts at the bottom of the drawing and fans toward the top,
  // leaving grey soap scum where each tongue of it stopped.
  clipped(c, soft.wash, () => {
    const [x, y, w, h] = soft.wash, ox = x + w / 2, oy = y + h - 26
    for (let i = 0; i < 46; i++) {
      const a = -Math.PI / 2 + (r() - .5) * 1.5, reach = h * (.45 + r() * .42)
      for (let k = 2; k < 14; k++) { const d = reach * k / 13; blot(c, 0, 0, ox + Math.cos(a) * d, oy + Math.sin(a) * d, 12 + d * .09 + r() * 8, ink('20,21,20', .012 * k * (1 - k / 20)), false) }
      const ex = ox + Math.cos(a) * reach, ey = oy + Math.sin(a) * reach
      for (let k = 0; k < 5; k++) blot(c, 0, 0, ex + (r() - .5) * 26, ey + (r() - .5) * 12, 3 + r() * 9, 'rgba(196,196,184,.09)', false)
    }
  })
  feather(c, soft.wash, 20)
  // Oil from drums and tins: black where it soaked in, a wide brown halo, single drops along the way it was carried.
  clipped(c, soft.oil, () => {
    const [x, y, w, h] = soft.oil
    for (let i = 0; i < 6; i++) {
      const cx = x + w * (.28 + r() * .44), cy = y + h * (.28 + r() * .44), rad = 16 + r() * 34
      blot(c, 0, 0, cx, cy, rad * 2.3, 'rgba(50,40,26,.3)', false)
      for (let j = 0; j < 8; j++) blot(c, 0, 0, cx + (r() - .5) * rad, cy + (r() - .5) * rad, rad * (.3 + r() * .5), 'rgba(14,12,10,.55)', false)
    }
    for (let i = 0; i < 50; i++) blot(c, 0, 0, x + w * (.14 + r() * .72), y + h * (.14 + r() * .72), 2 + r() * 5, 'rgba(16,13,10,.65)', false)
  })
  // A dropped bottle of soft drink: a sticky pool gone black with dust, and the run it made toward the kerb (up).
  clipped(c, soft.soda, () => {
    const [x, y, w, h] = soft.soda, cx = x + w * .5, cy = y + h * .66
    spill(c, cx, cy, 70, 46, r, '34,24,18', .55, .4)
    spill(c, cx + 14, cy - 8, 36, 22, r, '20,14,12', .5, .3)
    let px = cx - 10, wide = 15
    for (let k = 0; k < 60; k++) { px += Math.sin(k * .3) * 1.6 + (r() - .5) * 2; wide *= .972; blot(c, 0, 0, px, cy - 30 - k * 3.1, wide, 'rgba(30,22,16,.22)', false) }
    for (let i = 0; i < 70; i++) { const a = r() * 6.3, d = 50 + r() * 70; c.fillStyle = ink('30,22,16', .3 + r() * .4); c.beginPath(); c.arc(cx + Math.cos(a) * d, cy + Math.sin(a) * d * .7, .8 + r() * 2.6, 0, 7); c.fill() }
  })
  feather(c, soft.soda, 16)
  // A doorway: the slabs blackened by every foot that turns in, heaviest at the threshold (bottom) and down the middle.
  clipped(c, soft.doorway, () => {
    const [x, y, w, h] = soft.doorway
    for (let i = 0; i < 150; i++) { const v = r() * r(), u = (r() + r() + r()) / 3; blot(c, 0, 0, x + w * (.5 + (u - .5) * (.7 + v * .9)), y + h * (1 - v * .9), 22 + r() * 40, ink('24,22,18', .1 * (1 - v * .7)), false) }
    for (let i = 0; i < 40; i++) { c.strokeStyle = ink('14,13,12', .1 + r() * .16); c.lineWidth = 1 + r() * 3; const sx = x + w * (.3 + r() * .4), sy = y + h * (.35 + r() * .6); c.beginPath(); c.moveTo(sx, sy); c.lineTo(sx + (r() - .5) * 30, sy - 8 - r() * 26); c.stroke() }
  })
  feather(c, soft.doorway, 40)
  // Dirty water that ran across the slabs for years, along the length of the drawing: tide lines, a trace of green.
  clipped(c, soft.runoff, () => {
    const [x, y, w, h] = soft.runoff, line = (t: number) => y + h / 2 + Math.sin(t * 5.1) * 16 + Math.sin(t * 13.7) * 6
    for (let i = 0; i < 260; i++) { const t = r(); blot(c, 0, 0, x + t * w, line(t) + (r() - .5) * 26, 9 + r() * 16, r() < .2 ? 'rgba(50,66,34,.14)' : 'rgba(22,22,20,.13)', false) }
    for (const off of [-19, 21]) { c.strokeStyle = ink('18,18,16', .26); c.lineWidth = 1.2; c.beginPath(); for (let i = 0; i <= 80; i++) c.lineTo(x + w * i / 80, line(i / 80) + off + Math.sin(i * 1.3) * 2.5 + (r() - .5) * 2); c.stroke() }
  })
  feather(c, soft.runoff, 30)
  // Under a cooler or the edge of an awning: a row of spots where the drip lands, each ringed with lime and algae.
  clipped(c, soft.drips, () => {
    const [x, y, w, h] = soft.drips
    for (let i = 0; i < 9; i++) {
      const cx = x + 40 + i * (w - 80) / 8 + (r() - .5) * 44, cy = y + h / 2 + (r() - .5) * 40, rad = 6 + r() * 12
      blot(c, 0, 0, cx, cy, rad * 2.6, 'rgba(20,22,20,.3)', false)
      if (r() < .6) blot(c, 0, 0, cx, cy, rad * 1.7, 'rgba(46,70,36,.3)', false)
      for (let k = 0; k < 9; k++) { const a = r() * 6.3; blot(c, 0, 0, cx + Math.cos(a) * rad, cy + Math.sin(a) * rad * .9, 3 + r() * 5, 'rgba(204,200,184,.16)', false) }
      for (let k = 0; k < 12; k++) { const a = r() * 6.3, d = rad * (1.1 + r() * 2.2); c.fillStyle = ink('16,17,16', .22 + r() * .3); c.beginPath(); c.arc(cx + Math.cos(a) * d, cy + Math.sin(a) * d, .7 + r() * 1.8, 0, 7); c.fill() }
    }
  })
  // The soft dark under anything that stands on the slabs, for a scene with no cast shadows.
  { const [x, y, w, h] = soft.shade; for (let i = 0; i < 3; i++) blot(c, 0, 0, x + w / 2, y + h / 2, w * (.5 - i * .1), 'rgba(8,8,9,.3)', false) }
  // Along the kerb stones: silt and soot thickest at the top of the drawing, moss in the joint. Repeats end to end.
  clipped(c, soft.kerbBand, () => {
    const [x, y, w, h] = soft.kerbBand
    const fade = c.createLinearGradient(0, y, 0, y + h); fade.addColorStop(0, 'rgba(30,27,22,.5)'); fade.addColorStop(.3, 'rgba(34,30,24,.2)'); fade.addColorStop(.75, 'rgba(34,30,24,0)')
    c.fillStyle = fade; c.fillRect(x, y, w, h)
    for (let i = 0; i < 110; i++) { const bx = x + r() * w, by = y + r() * r() * h * .6, rad = 8 + r() * 26; for (const dx of [-w, 0, w]) blot(c, 0, 0, bx + dx, by, rad, r() < .5 ? 'rgba(20,18,15,.26)' : 'rgba(74,64,46,.18)', false) }
    speckle(c, x, y, w, 14, r, 500, ['rgba(54,74,36,.5)', 'rgba(40,58,30,.45)', 'rgba(20,18,14,.5)'], 3)
    speckle(c, x, y, w, h * .5, r, 900, ['rgba(20,18,14,.3)', 'rgba(110,100,80,.22)'], 2)
  })
}

// --- Small crisp marks, well under a metre across ---
export const fine = {
  gumA: [0, 0, 256, 256] as Rect, gumB: [256, 0, 256, 256] as Rect, paint: [512, 0, 256, 256] as Rect, rust: [768, 0, 256, 256] as Rect,
  rice: [0, 256, 256, 256] as Rect, hair: [256, 256, 256, 256] as Rect, ends: [512, 256, 256, 256] as Rect, caps: [768, 256, 256, 256] as Rect,
  chalk: [0, 512, 512, 256] as Rect, wheels: [512, 512, 512, 128] as Rect, scrapes: [512, 640, 512, 128] as Rect,
  birds: [0, 768, 256, 256] as Rect, husks: [256, 768, 256, 256] as Rect, scraps: [512, 768, 256, 256] as Rect, sauce: [768, 768, 256, 256] as Rect,
}
// A shaky chalk line: many short strokes that do not quite join.
function chalkLine(c: C, r: R, x0: number, y0: number, x1: number, y1: number) {
  const steps = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 7)
  for (let i = 0; i < steps; i++) {
    const a = i / steps, b = (i + 1) / steps
    c.strokeStyle = ink('226,224,214', .45 + r() * .4); c.lineWidth = 2.2 + r() * 1.8
    c.beginPath(); c.moveTo(x0 + (x1 - x0) * a + (r() - .5) * 2, y0 + (y1 - y0) * a + (r() - .5) * 2); c.lineTo(x0 + (x1 - x0) * b + (r() - .5) * 2, y0 + (y1 - y0) * b + (r() - .5) * 2); c.stroke()
  }
}
function fineMarks(c: C) {
  const r = random(424)
  c.clearRect(0, 0, 1024, 1024)
  // Chewing gum trodden flat (0.8 m): old pieces black, a few grey, one or two still pale.
  for (const rect of [fine.gumA, fine.gumB]) {
    const [x, y, w, h] = rect, n = rect === fine.gumA ? 30 : 15
    for (let i = 0; i < n; i++) {
      const cx = x + 14 + r() * (w - 28), cy = y + 14 + r() * (h - 28), rad = 1.6 + r() * r() * 4.4, age = r()
      trace(c, cx, cy, rad, rad * (.7 + r() * .3), outline(r, .3, 14))
      c.fillStyle = age < .6 ? ink('30,29,27', .5 + r() * .3) : age < .93 ? ink('74,72,66', .6 + r() * .2) : ink('176,168,150', .85); c.fill()
    }
  }
  // Paint from the hardware shop (0.8 m): a white spill with its spatter, a line of red oxide drips, the ring of a tin.
  clipped(c, fine.paint, () => {
    const [x, y] = fine.paint
    const splash = (cx: number, cy: number, rad: number, rgb: string) => {
      trace(c, cx, cy, rad, rad * .8, outline(r, .5)); c.fillStyle = ink(rgb, .92); c.fill()
      for (let i = 0; i < 40; i++) { const a = r() * 6.3, d = rad * (1 + r() * r() * 2.6); c.fillStyle = ink(rgb, .9); c.beginPath(); c.ellipse(cx + Math.cos(a) * d, cy + Math.sin(a) * d, .8 + r() * 3.4, .6 + r() * 1.6, a, 0, 7); c.fill() }
    }
    splash(x + 92, y + 150, 26, '168,165,154'); splash(x + 190, y + 78, 11, '168,165,154')
    for (let i = 0; i < 16; i++) { const t = r(); c.fillStyle = ink('104,42,30', .8); c.beginPath(); c.ellipse(x + 36 + t * 180 + r() * 10, y + 40 + t * 46 + (r() - .5) * 26, .8 + r() * r() * 4.5, .7 + r() * 2, r() * 3, 0, 7); c.fill() }
    for (let k = 0; k < 30; k++) { c.strokeStyle = ink('44,80,58', .15 + r() * .6); c.lineWidth = 1 + r() * 1.8; c.beginPath(); c.arc(x + 186, y + 184, 30 + (r() - .5), k * .21, k * .21 + .23); c.stroke() }
    // Feet have dragged the white a little way and worn its crown through.
    for (let i = 0; i < 5; i++) { c.strokeStyle = ink('168,165,154', .1); c.lineWidth = 5 + r() * 6; c.beginPath(); c.moveTo(x + 96, y + 150 + (r() - .5) * 20); c.lineTo(x + 150 + r() * 40, y + 190 + r() * 30); c.stroke() }
    c.globalCompositeOperation = 'destination-out'; speckle(c, x + 60, y + 118, 70, 64, r, 240, ['rgba(0,0,0,.8)'], 3)
  })
  // Rust (0.9 m): rings where drums and tins stood through the rain, and the wash that ran from them.
  clipped(c, fine.rust, () => {
    const [x, y] = fine.rust
    for (const [cx, cy, rad] of [[86, 96, 44], [176, 150, 36], [112, 190, 22]]) {
      blot(c, 0, 0, x + cx, y + cy, rad * 1.5, 'rgba(104,60,30,.13)', false)
      for (let k = 0; k < 40; k++) { const a = k / 40 * 6.283; c.strokeStyle = ink(pick(r, ['104,58,28', '84,46,24', '120,72,36']), .1 + r() * .34); c.lineWidth = 1.4 + r() * 2.4; c.beginPath(); c.arc(x + cx, y + cy, rad + (r() - .5) * 2, a, a + .2); c.stroke() }
      for (let k = 0; k < 16; k++) blot(c, 0, 0, x + cx + (r() - .5) * rad, y + cy - rad - k * 4, 5 + r() * 7, 'rgba(120,66,30,.12)', false)
    }
  })
  // Rice from a split sack (0.7 m): grains thick at the spill and scattered wide, on a breath of flour dust.
  clipped(c, fine.rice, () => {
    const [x, y, w, h] = fine.rice
    blot(c, 0, 0, x + w * .45, y + h * .5, 100, 'rgba(214,208,192,.2)', false)
    for (let i = 0; i < 620; i++) {
      const a = r() * 6.3, d = r() < .6 ? r() * r() * 46 : r() * 112
      c.save(); c.translate(x + w * .45 + Math.cos(a) * d, y + h * .5 + Math.sin(a) * d * .8); c.rotate(r() * 3.2)
      c.fillStyle = ink(pick(r, ['232,228,212', '214,208,188', '240,238,226']), .92); c.fillRect(-1.4, -.6, 2.8, 1.2); c.restore()
    }
  })
  // Hair swept out of the barber's door (0.6 m): tufts of clippings and single hairs.
  clipped(c, fine.hair, () => {
    const [x, y, w, h] = fine.hair
    const hairs = (cx: number, cy: number, spread: number, n: number) => {
      for (let i = 0; i < n; i++) {
        const a = r() * 6.3, d = r() * spread, px = cx + Math.cos(a) * d, py = cy + Math.sin(a) * d, t = r() * 6.3, long = 4 + r() * 9
        c.strokeStyle = ink(pick(r, ['16,14,12', '26,22,18', '88,86,82']), .55 + r() * .4); c.lineWidth = .7 + r() * .5
        c.beginPath(); c.moveTo(px, py); c.quadraticCurveTo(px + Math.cos(t) * long * .5 + (r() - .5) * 5, py + Math.sin(t) * long * .5 + (r() - .5) * 5, px + Math.cos(t) * long, py + Math.sin(t) * long); c.stroke()
      }
    }
    for (let i = 0; i < 9; i++) hairs(x + 30 + r() * (w - 60), y + 30 + r() * (h - 60), 8 + r() * 14, 90)
    hairs(x + w / 2, y + h / 2, 110, 260)
  })
  // Trodden cigarette ends, spent matches and ash (0.6 m).
  clipped(c, fine.ends, () => {
    const [x, y, w, h] = fine.ends
    for (let i = 0; i < 14; i++) blot(c, 0, 0, x + 20 + r() * (w - 40), y + 20 + r() * (h - 40), 5 + r() * 9, 'rgba(120,118,112,.3)', false)
    for (let i = 0; i < 17; i++) {
      c.save(); c.translate(x + 18 + r() * (w - 36), y + 18 + r() * (h - 36)); c.rotate(r() * 6.3)
      const long = 8 + r() * 5, filter = r() < .7
      c.fillStyle = 'rgba(10,10,10,.3)'; c.fillRect(-long / 2 - .5, -1.6, long + 1.5, 4.6)
      c.fillStyle = '#bdb7a6'; c.fillRect(-long / 2, -2, long, 4)
      if (filter) { c.fillStyle = '#a3783e'; c.fillRect(-long / 2, -2, long * .45, 4) }
      c.fillStyle = '#2a2826'; c.fillRect(long / 2 - 1.5, -2, 2, 4)
      c.restore()
    }
    for (let i = 0; i < 12; i++) {
      c.save(); c.translate(x + 14 + r() * (w - 28), y + 14 + r() * (h - 28)); c.rotate(r() * 6.3)
      c.fillStyle = '#b79a66'; c.fillRect(-8, -.6, 16, 1.2); c.fillStyle = '#1b1a18'; c.fillRect(6, -1, 3.4, 2); c.restore()
    }
  })
  // Outside the drinks shop (0.6 m): crown caps pressed into the dirt, straws, the pull rings of cans.
  clipped(c, fine.caps, () => {
    const [x, y, w, h] = fine.caps
    for (let i = 0; i < 9; i++) {
      const cx = x + 20 + r() * (w - 40), cy = y + 20 + r() * (h - 40), tone = pick(r, ['#9b978c', '#a08a44', '#8e2f26', '#9b978c'])
      c.fillStyle = 'rgba(12,11,10,.4)'; c.beginPath(); c.arc(cx + .8, cy + 1, 6.6, 0, 7); c.fill()
      c.fillStyle = '#5c5850'; c.beginPath(); for (let k = 0; k < 21; k++) { const a = k / 21 * 6.283; c.lineTo(cx + Math.cos(a) * 6.4, cy + Math.sin(a) * 6.4); c.lineTo(cx + Math.cos(a + .15) * 5.4, cy + Math.sin(a + .15) * 5.4) } c.fill()
      c.fillStyle = tone; c.beginPath(); c.arc(cx, cy, 4.9, 0, 7); c.fill()
      c.fillStyle = 'rgba(90,50,24,.4)'; c.beginPath(); c.arc(cx + (r() - .5) * 4, cy + (r() - .5) * 4, 1 + r() * 2.4, 0, 7); c.fill()
    }
    for (let i = 0; i < 4; i++) {
      c.save(); c.translate(x + 50 + r() * (w - 100), y + 50 + r() * (h - 100)); c.rotate(r() * 6.3)
      c.fillStyle = 'rgba(10,10,10,.3)'; c.fillRect(-40, -1, 80, 3.6); c.fillStyle = '#cfcbbd'; c.fillRect(-40, -1.6, 80, 3)
      for (let k = 0; k < 13; k++) { c.fillStyle = '#a8433a'; c.fillRect(-39 + k * 6, -1.6, 1.6, 3) }
      c.restore()
    }
    for (let i = 0; i < 4; i++) { const cx = x + 20 + r() * (w - 40), cy = y + 20 + r() * (h - 40); c.strokeStyle = '#a5a299'; c.lineWidth = 1.3; c.beginPath(); c.arc(cx, cy, 3.6, 0, 7); c.stroke(); c.fillStyle = '#a5a299'; c.fillRect(cx + 3, cy - 1.2, 5, 2.4) }
  })
  // Children's chalk (2 m by 1 m): a hopscotch court numbered 1 to 8 with a rounded head, scuffed by a day's feet.
  // Invented: nobody recorded a game drawn here.
  clipped(c, fine.chalk, () => {
    const [x, y] = fine.chalk, cell = 76, top = y + 128 - cell / 2, x0 = x + 22
    const boxAt = (i: number, row: number) => { const bx = x0 + i * cell, by = top + row * cell; chalkLine(c, r, bx, by, bx + cell, by); chalkLine(c, r, bx + cell, by, bx + cell, by + cell); chalkLine(c, r, bx + cell, by + cell, bx, by + cell); chalkLine(c, r, bx, by + cell, bx, by) }
    const cells: [number, number][] = [[0, 0], [1, 0], [2, 0], [3, -.5], [3, .5], [4, 0], [5, -.5], [5, .5]]
    c.font = '46px "Comic Sans MS", "Segoe Print", cursive'; c.textAlign = 'center'; c.textBaseline = 'middle'
    cells.forEach(([i, row], n) => {
      boxAt(i, row)
      c.save(); c.translate(x0 + (i + .5) * cell, top + (row + .5) * cell); c.rotate(Math.PI / 2 + (r() - .5) * .2)
      c.strokeStyle = ink('226,224,214', .7); c.lineWidth = 2.6; c.strokeText(String(n + 1), 0, 0); c.restore()
    })
    for (let k = 0; k < 14; k++) { const a = -Math.PI / 2 + k / 14 * Math.PI, b = a + Math.PI / 14; chalkLine(c, r, x0 + 6 * cell + Math.cos(a) * 30, y + 128 + Math.sin(a) * 74, x0 + 6 * cell + Math.cos(b) * 30, y + 128 + Math.sin(b) * 74) }
    c.globalCompositeOperation = 'destination-out'
    speckle(c, x, y, 512, 256, r, 9000, ['rgba(0,0,0,.7)', 'rgba(0,0,0,.4)'], 3)
    for (let i = 0; i < 26; i++) blot(c, 0, 0, x + r() * 512, y + 60 + r() * 136, 12 + r() * 26, 'rgba(0,0,0,.6)', false)
  })
  // The two wheels of a handcart through something wet (2.4 m by 0.6 m), and pale scrapes where crates were dragged.
  clipped(c, fine.wheels, () => {
    const [x, y, w] = fine.wheels
    for (const ty of [16, 112]) for (let i = 0; i < 150; i++) { if (r() < .2) continue; c.fillStyle = ink('18,18,17', .12 + r() * .22); c.fillRect(x + 40 + i * (w - 80) / 150, y + ty - 3 + Math.sin(i * .11) * 3, (w - 80) / 150 + 1, 5 + r() * 2) }
  })
  feather(c, fine.wheels, 60)
  clipped(c, fine.scrapes, () => {
    const [x, y, w, h] = fine.scrapes
    for (let i = 0; i < 34; i++) {
      const sx = x + 20 + r() * (w - 200), sy = y + 14 + r() * (h - 28), long = 40 + r() * 150, bow = (r() - .5) * 12
      c.strokeStyle = ink('176,172,160', .05 + r() * .12); c.lineWidth = .7 + r() * 1.4; c.beginPath(); c.moveTo(sx, sy); c.quadraticCurveTo(sx + long / 2, sy + bow, Math.min(sx + long, x + w - 12), sy + bow * .3); c.stroke()
    }
  })
  // Under the pigeons and the cables (0.7 m): white splashes with a dark heart.
  clipped(c, fine.birds, () => {
    const [x, y, w, h] = fine.birds
    for (let i = 0; i < 11; i++) {
      const cx = x + 26 + r() * (w - 52), cy = y + 26 + r() * (h - 52), rad = 4 + r() * 7
      trace(c, cx, cy, rad, rad * .85, outline(r, .5, 18)); c.fillStyle = ink('222,220,208', .8 + r() * .15); c.fill()
      for (let k = 0; k < 16; k++) { const a = r() * 6.3, d = rad * (1 + r() * 1.6); c.fillStyle = ink('222,220,208', .75); c.beginPath(); c.ellipse(cx + Math.cos(a) * d, cy + Math.sin(a) * d, .7 + r() * 2, .5 + r(), a, 0, 7); c.fill() }
      c.fillStyle = ink('52,56,40', .75); c.beginPath(); c.arc(cx + (r() - .5) * 3, cy + (r() - .5) * 3, rad * .3, 0, 7); c.fill()
    }
  })
  // Black melon seed husks and peanut shells (0.6 m), where somebody sat and talked.
  clipped(c, fine.husks, () => {
    const [x, y, w, h] = fine.husks
    for (let i = 0; i < 170; i++) {
      const a = r() * 6.3, d = r() * r() * 110
      c.save(); c.translate(x + w / 2 + Math.cos(a) * d, y + h / 2 + Math.sin(a) * d); c.rotate(r() * 6.3)
      c.fillStyle = pick(r, ['#1c1a18', '#1c1a18', '#d2c8a8', '#5a2a22']); c.beginPath(); c.moveTo(-3.6, 0); c.quadraticCurveTo(0, -2.6, 3.6, 0); c.quadraticCurveTo(0, 2.6, -3.6, 0); c.fill(); c.restore()
    }
    for (let i = 0; i < 9; i++) {
      c.save(); c.translate(x + 30 + r() * (w - 60), y + 30 + r() * (h - 60)); c.rotate(r() * 6.3)
      c.fillStyle = 'rgba(10,10,10,.3)'; c.beginPath(); c.ellipse(.8, 1, 8, 4.6, 0, 0, 7); c.fill()
      c.fillStyle = '#b89a66'; c.beginPath(); c.ellipse(0, 0, 7.6, 4.2, 0, 0, 7); c.fill()
      c.strokeStyle = 'rgba(90,64,34,.6)'; c.lineWidth = .7; for (let k = -2; k <= 2; k++) { c.beginPath(); c.moveTo(k * 2.6, -3.4); c.lineTo(k * 2.6, 3.4); c.stroke() }
      c.restore()
    }
  })
  // Scraps (0.7 m): the red paper of firecrackers still lodged in the joints, torn tickets, a length of pink
  // plastic string of the kind every parcel was tied with.
  clipped(c, fine.scraps, () => {
    const [x, y, w, h] = fine.scraps
    for (let i = 0; i < 190; i++) {
      c.save(); c.translate(x + 10 + r() * (w - 20), y + 10 + r() * (h - 20)); c.rotate(r() * 6.3)
      c.fillStyle = ink(pick(r, ['168,44,34', '150,60,52', '178,84,74', '192,186,168']), .7 + r() * .25); c.fillRect(0, 0, 1.5 + r() * 4.5, 1 + r() * 3); c.restore()
    }
    for (let i = 0; i < 2; i++) {
      c.strokeStyle = '#cf6a88'; c.lineWidth = 1.7; c.beginPath()
      let px = x + 50 + r() * 140, py = y + 50 + r() * 140, a = r() * 6.3
      c.moveTo(px, py); for (let k = 0; k < 16; k++) { a += (r() - .4) * 1.1; px += Math.cos(a) * 9; py += Math.sin(a) * 9; c.lineTo(px, py) } c.stroke()
    }
  })
  // Round the hawker (0.7 m): curry sauce in drops and dribbles, grease, and bamboo skewers trodden flat.
  clipped(c, fine.sauce, () => {
    const [x, y, w, h] = fine.sauce
    for (let i = 0; i < 60; i++) {
      const cx = x + 16 + r() * (w - 32), cy = y + 16 + r() * (h - 32), rad = 1.4 + r() * r() * 7
      trace(c, cx, cy, rad, rad * .85, outline(r, .35, 12)); c.fillStyle = ink(pick(r, ['150,92,26', '118,66,22', '74,40,18']), .7 + r() * .2); c.fill()
      if (r() < .25) { c.strokeStyle = ink('132,80,24', .6); c.lineWidth = 1.4; c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + (r() - .5) * 8, cy - 8 - r() * 18); c.stroke() }
    }
    for (let i = 0; i < 26; i++) blot(c, 0, 0, x + 20 + r() * (w - 40), y + 20 + r() * (h - 40), 4 + r() * 10, 'rgba(28,22,14,.3)', false)
  })
}

// --- Standing water: a puddle and three wet patches ---
export const water = { puddle: [0, 0, 512, 256] as Rect, wet: [[0, 256, 170, 256], [170, 256, 170, 256], [340, 256, 172, 256]] as Rect[] }
function standingWater(c: C) {
  const r = random(77)
  c.clearRect(0, 0, 512, 512)
  // The puddle (1.3 m by 0.65 m) lies in sunk slabs at the kerb. Only the dark of the water and its silt is painted:
  // what it mirrors comes from the surroundings map below, so the picture in it moves as the viewer does.
  clipped(c, water.puddle, () => {
    const cx = 256, cy = 128, edge = outline(r, .3, 48)
    // Damp slab round the water, fading outward with no line to it.
    for (let pass = 0; pass < 5; pass++) { trace(c, cx, cy, 236, 108, edge, 1 - pass * .025); c.fillStyle = 'rgba(16,17,18,.07)'; c.fill() }
    c.save(); trace(c, cx, cy, 236, 108, edge, .9); c.clip()
    c.globalAlpha = .9; c.fillStyle = '#23272a'; c.fillRect(0, 0, 512, 256); c.globalAlpha = 1
    // Silt lying on the bottom, seen through the shallows.
    for (let i = 0; i < 40; i++) blot(c, 0, 0, 20 + r() * 472, 20 + r() * 216, 14 + r() * 34, r() < .5 ? 'rgba(70,62,48,.12)' : 'rgba(10,12,14,.16)', false)
    // A film of oil in one corner, and what floats: a cigarette end, a matchstick, a scrap of paper.
    for (let k = 0; k < 5; k++) { c.strokeStyle = ink(['170,110,160', '100,160,176', '180,172,110', '120,172,130'][k % 4], .1); c.lineWidth = 2.4; trace(c, 150 + k * 2, 96, 14 + k * 6, 8 + k * 3.4, outline(r, .3, 20)); c.stroke() }
    c.fillStyle = '#b9b4a4'; c.save(); c.translate(330, 110); c.rotate(.5); c.fillRect(-7, -1.8, 14, 3.6); c.fillStyle = '#93703c'; c.fillRect(-7, -1.8, 6, 3.6); c.restore()
    c.fillStyle = '#9a835a'; c.save(); c.translate(250, 170); c.rotate(-.3); c.fillRect(-9, -.8, 18, 1.6); c.restore()
    c.fillStyle = 'rgba(176,170,152,.8)'; c.save(); c.translate(390, 150); c.rotate(.9); c.fillRect(-8, -5, 16, 10); c.restore()
    c.restore()
    // The water thins to nothing over a hand's breadth at its margin, where the silt on the bottom shows through.
    for (let pass = 0; pass < 4; pass++) { trace(c, cx, cy, 236, 108, edge, .9 - pass * .012); c.strokeStyle = ink('30,28,24', .12); c.lineWidth = 14 - pass * 3; c.stroke() }
    c.globalCompositeOperation = 'destination-out'
    for (let pass = 0; pass < 8; pass++) { trace(c, cx, cy, 236, 108, edge, .8 + pass * .028); c.strokeStyle = 'rgba(0,0,0,' + (.1 + pass * .035) + ')'; c.lineWidth = 16; c.stroke() }
    c.globalCompositeOperation = 'source-over'
  })
  // Wet slabs (about 1 m): darkened, with a clean edge on the low side and splashes beyond it.
  for (const rect of water.wet) clipped(c, rect, () => {
    const [x, y, w, h] = rect, cx = x + w / 2, cy = y + h / 2, edge = outline(r, .34, 40)
    trace(c, cx, cy, w * .4, h * .4, edge); c.fillStyle = 'rgba(14,15,16,.22)'; c.fill()
    for (let i = 0; i < 30; i++) blot(c, 0, 0, cx + (r() - .5) * w * .5, cy + (r() - .5) * h * .5, 10 + r() * 30, 'rgba(12,13,14,.07)', false)
    for (let i = 0; i < 9; i++) { const a = r() * 6.3, d = .4 + r() * .08; c.fillStyle = 'rgba(14,15,16,.36)'; c.beginPath(); c.arc(cx + Math.cos(a) * w * d, cy + Math.sin(a) * h * d, 1 + r() * 4, 0, 7); c.fill() }
  })
}

// What still water mirrors: open sky, the wall of the city close and high on the shop side (south), and the low
// blocks of the estate far across the road. Across the picture is the compass, up is up.
function surroundings() {
  const map = painted(256, 128, (c, w, h) => {
    const r = random(53), sky = c.createLinearGradient(0, 0, 0, h / 2)
    sky.addColorStop(0, '#93a6b6'); sky.addColorStop(1, '#d8dedf'); c.fillStyle = sky; c.fillRect(0, 0, w, h / 2)
    c.fillStyle = '#55534e'; c.fillRect(0, h / 2, w, h / 2)
    for (let x = 0; x < w; x += 2) {
      // South is three quarters of the way across, north one quarter.
      const south = Math.max(0, -Math.sin(x / w * Math.PI * 2)), north = Math.max(0, Math.sin(x / w * Math.PI * 2))
      const tall = 3 + south ** .6 * (46 + r() * 5) + north ** 2 * (9 + r() * 4)
      c.fillStyle = ['#5c574e', '#665f55', '#4e4a44', '#6f675a'][Math.floor(r() * 4)]; c.fillRect(x, h / 2 - tall, 2, tall + 1)
      // Lit windows, washing and signs on the city wall.
      if (south > .3) for (let k = 0; k < 5; k++) { c.fillStyle = ['#c9b98a', '#9fb0b4', '#b06a4a', '#d8d2c0'][Math.floor(r() * 4)]; c.fillRect(x, h / 2 - r() * tall, 1, 1) }
    }
  }).map!
  map.mapping = T.EquirectangularReflectionMapping
  return map
}

export function stainPaints() {
  const named = <M extends { name: string, userData: Record<string, unknown> }>(m: M, name: string, order: number) => { m.name = 'pavement-' + name; m.userData.order = order; return m }
  return {
    soft: named(painted(1024, 1024, softStains, { clear: true, rough: .92 }), 'stains', 2),
    fine: named(painted(1024, 1024, fineMarks, { clear: true, rough: .88 }), 'marks', 3),
    water: named(Object.assign(painted(512, 512, standingWater, { clear: true, rough: .05 }), { envMap: surroundings(), envMapIntensity: 3.2 }), 'water', 4),
  }
}
