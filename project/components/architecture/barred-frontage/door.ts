import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { random, rod } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

// The narrow framed and panelled door of the frontage: painted timber in a painted frame on a worn sill,
// raised panels, a tin kick sheet, a cockled welcome on red paper, butt hinges, a knob and keyplate, a hasp
// left open with its padlock hung on the staple, and a low iron-barred vent over the head.
// It faces +z, stands on y = 0 and is centred on x. All sizes are invented.
const han = '"DFKai-SB", "KaiTi", "STKaiti", "PMingLiU", "MingLiU_HKSCS", "SimSun", serif'

const LEAF = .31, FOOT = .034, TOP = 1.6
// Leaf-local edges: hinge stile, lock stile, and the bottom, lock and top rails.
const HINGE = -LEAF / 2 + .042, LOCK = LEAF / 2 - .056, BOTTOM = .15, RAIL = [.7, .805], HEAD = 1.53
// The kick sheet stops short of the lower panel's moulding and the lowest hinge.
const KICK = .136
const NAILS = [-.14, -.094, -.047, 0, .047, .094, .14].flatMap(u => [FOOT + .012, KICK - .012].map(v => [u, v] as const))
const PANELS = [[BOTTOM, RAIL[0]], [RAIL[1], HEAD]]
const KNOB = { x: LEAF / 2 - .03, y: .775 }

const STRIP = { w: .132, h: .6, x: (HINGE + LOCK) / 2, y: (RAIL[1] + HEAD) / 2, angle: -.012 }

type Ctx = CanvasRenderingContext2D

// Soft round stain or rubbed patch.
function blot(c: Ctx, x: number, y: number, rx: number, ry: number, rgb: string, alpha: number) {
  c.save(); c.translate(x, y); c.scale(rx, ry)
  const g = c.createRadialGradient(0, 0, 0, 0, 0, 1)
  g.addColorStop(0, `rgba(${rgb},${alpha})`); g.addColorStop(1, `rgba(${rgb},0)`)
  c.fillStyle = g; c.fillRect(-1, -1, 2, 2); c.restore()
}

// A flake: an older coat round the edge and bare wood within.
function chip(c: Ctx, x: number, y: number, size: number, q: () => number) {
  const edge = Array.from({ length: 13 }, () => .25 + q() * q() * 1.5)
  for (const [fill, k, dx] of [['#a39a7c', 1.25, 0], [q() < .5 ? '#4e3a2a' : '#6c563c', 1, size * .12]] as const) {
    c.fillStyle = fill; c.beginPath()
    edge.forEach((e, i) => { const a = i / edge.length * 6.283, R = size * k * e; c.lineTo(x + dx + Math.cos(a) * R * .5, y + Math.sin(a) * R * 2) })
    c.fill()
  }
}

// The whole leaf is painted as one sheet, so wear runs across rails, mouldings and panels.
function leafPaint(base: string, seed: number, paper: HTMLCanvasElement) {
  // Painted in units of 800 to the metre, at twice that in pixels, as it is read from arm's length.
  const S = 800, FINE = 2
  return canvasMap(Math.round(LEAF * S) * FINE, Math.round(TOP * S) * FINE, c => {
    c.scale(FINE, FINE)
    const q = random(seed), W = c.canvas.width / FINE, H = c.canvas.height / FINE
    const px = (x: number) => (x + LEAF / 2) * S, py = (y: number) => H - y * S
    c.fillStyle = base; c.fillRect(0, 0, W, H)
    for (let i = 0; i < 70; i++) blot(c, q() * W, q() * H, 8 + q() * 60, 14 + q() * 130, i % 3 ? '48,50,36' : '200,204,182', .16)
    // Brush marks and grain: upright on stiles and panels, level across the rails.
    const streaks = (x0: number, x1: number, y0: number, y1: number, level: boolean, n: number) => {
      c.save(); c.beginPath(); c.rect(px(x0), py(y1), (x1 - x0) * S, (y1 - y0) * S); c.clip()
      for (let i = 0; i < n; i++) {
        c.fillStyle = q() < .6 ? 'rgba(34,36,24,.12)' : 'rgba(214,218,196,.09)'
        const x = px(x0 + q() * (x1 - x0)), y = py(y0 + q() * (y1 - y0)), long = 12 + q() * 90, thick = .6 + q() * 1.6
        c.fillRect(level ? x - long / 2 : x, level ? y : y - long / 2, level ? long : thick, level ? thick : long)
      }
      c.restore()
    }
    streaks(-LEAF / 2, LEAF / 2, FOOT, TOP, false, 900)
    for (const [y0, y1] of [[FOOT, BOTTOM], RAIL, [HEAD, TOP]]) {
      c.fillStyle = base; c.globalAlpha = .55; c.fillRect(px(HINGE), py(y1), (LOCK - HINGE) * S, (y1 - y0) * S); c.globalAlpha = 1
      streaks(HINGE, LOCK, y0, y1, true, 90)
    }
    // Scraps of earlier years' strips stay pasted round this year's, bleached to pink and grey.
    for (let i = 0; i < 26; i++) {
      const top = i < 9, x = px((HINGE + LOCK) / 2 - .007 + (top ? (q() - .5) * .12 : (q() < .5 ? -1 : 1) * (.062 + q() * .01)))
      const y = py(top ? (RAIL[1] + HEAD) / 2 + .298 + q() * .018 : RAIL[1] + .05 + q() * .58)
      c.fillStyle = q() < .6 ? 'rgba(148,96,80,.42)' : 'rgba(174,168,142,.36)'; c.beginPath()
      for (let k = 0; k < 6; k++) c.lineTo(x + Math.cos(k) * (2 + q() * 6), y + Math.sin(k) * (3 + q() * 12))
      c.fill()
    }
    // Old gloss has crazed where the sun and the mop reach it.
    c.strokeStyle = 'rgba(30,28,18,.38)'; c.lineWidth = .7
    for (let i = 0; i < 260; i++) {
      let x = q() * W, y = i % 3 ? py(FOOT + q() * q() * .6) : q() * H
      c.beginPath(); c.moveTo(x, y)
      for (let k = 0; k < 3; k++) c.lineTo(x += (q() - .5) * 11, y += (q() - .3) * 9)
      c.stroke()
    }
    // Each moulding is shaded on all four sides, as the lane's flat light does not do it alone: a dark joint
    // against the framing, a rubbed crest, grime in the quirk and at its foot.
    for (const [y0, y1] of PANELS) {
      const line = (d: number, ink: string, thick: number) => {
        c.strokeStyle = ink; c.lineWidth = thick
        c.strokeRect(px(HINGE + d), py(y1 - d), (LOCK - HINGE - d * 2) * S, (y1 - y0 - d * 2) * S)
      }
      line(-.0012, 'rgba(24,22,14,.55)', 1.6)
      line(.007, 'rgba(206,208,184,.3)', 2.6)
      line(.0122, 'rgba(26,24,14,.6)', 2.2)
      line(.021, 'rgba(26,24,14,.34)', 6)
      line(.02, 'rgba(30,26,16,.55)', 1.8)
      // The mitres have opened.
      c.strokeStyle = 'rgba(24,20,12,.7)'; c.lineWidth = .9
      for (const [x, sx] of [[HINGE, 1], [LOCK, -1]]) for (const [y, sy] of [[y0, 1], [y1, -1]]) {
        c.beginPath(); c.moveTo(px(x), py(y)); c.lineTo(px(x + sx * .02), py(y + sy * .02)); c.stroke()
      }
      // Grey dust lies on the lower moulding, the only one that faces up.
      c.fillStyle = 'rgba(158,146,116,.42)'; c.fillRect(px(HINGE + .012), py(y0 + .017), (LOCK - HINGE - .024) * S, .011 * S)
    }
    // Hairline joints where each rail is tenoned into the stiles, cracked through the paint and lit on one lip.
    for (const [y0, y1] of [[FOOT, BOTTOM], RAIL, [HEAD, TOP]]) for (const x of [HINGE, LOCK]) {
      c.fillStyle = 'rgba(28,24,16,.45)'; c.fillRect(px(x) - .5, py(y1), 1, (y1 - y0) * S)
      c.fillStyle = 'rgba(214,218,196,.22)'; c.fillRect(px(x) + .5, py(y1), 1, (y1 - y0) * S)
    }
    // Dirt settles in the panel corners and on the lower moulding of each panel.
    for (const [y0, y1] of PANELS) {
      for (const x of [HINGE, LOCK]) for (const y of [y0, y1]) blot(c, px(x), py(y), 20, 28, '36,28,16', .28)
      blot(c, px((HINGE + LOCK) / 2), py(y0 + .012), (LOCK - HINGE) * S * .6, 16, '70,58,34', .6)
    }
    // Years of hands round the knob have darkened the paint, then worn it through.
    blot(c, px(KNOB.x - .012), py(KNOB.y + .02), 46, 100, '42,30,18', .75)
    blot(c, px(KNOB.x - .02), py(KNOB.y + .05), 16, 34, '132,104,70', .55)
    // Key scratches under the keyhole.
    c.strokeStyle = 'rgba(208,200,170,.55)'; c.lineWidth = 1
    for (let i = 0; i < 16; i++) { const x = px(KNOB.x - .02 + q() * .034), y = py(.7 - q() * .03); c.beginPath(); c.moveTo(x, y); c.lineTo(x + (q() - .5) * 16, y + 4 + q() * 14); c.stroke() }
    // Kicks, mop water and splash from the lane at the foot.
    const damp = c.createLinearGradient(0, py(.36), 0, H)
    damp.addColorStop(0, 'rgba(52,40,22,0)'); damp.addColorStop(1, 'rgba(36,28,16,.8)')
    c.fillStyle = damp; c.fillRect(0, py(.36), W, H - py(.36))
    for (let i = 0; i < 110; i++) {
      c.strokeStyle = i % 3 ? 'rgba(20,16,10,.4)' : 'rgba(178,168,138,.25)'; c.lineWidth = .5 + q()
      const x = q() * W, y = py(.04 + q() * q() * .2); c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + (q() - .5) * 14, y - q() * 6, x + (q() - .5) * 28, y + (q() - .5) * 12); c.stroke()
    }
    for (let i = 0; i < 60; i++) chip(c, q() * W, py(FOOT + q() * q() * q() * .15), .8 + q() * q() * q() * 7, q)
    for (let i = 0; i < 22; i++) chip(c, px(i % 2 ? -LEAF / 2 + q() * .012 : LEAF / 2 - q() * .012), py(FOOT + q() * 1.45), 1 + q() * 4.5, q)
    // The coat has worn off the arrises that get knocked: down the lock edge and along the lock rail, where the
    // grey primer and then the brown timber show in broken dashes along the grain.
    const rubbed = (x: number, y: number, long: number, level: boolean) => {
      for (const [ink, thick] of [['rgba(166,156,124,.8)', 3.6], ['rgba(92,66,42,.92)', 1.8]] as const) {
        c.strokeStyle = ink; c.lineWidth = thick * (.5 + q()); c.beginPath(); c.moveTo(x, y)
        for (let k = 1; k <= 4; k++) c.lineTo(x + (level ? long * k / 4 : (q() - .5) * 3), y + (level ? (q() - .5) * 3 : long * k / 4))
        c.stroke()
      }
    }
    for (let i = 0; i < 16; i++) rubbed(W - 2 - q() * 3, py(.2 + q() * q() * 1.1), 6 + q() * 34, false)
    for (let i = 0; i < 9; i++) rubbed(px(HINGE + q() * (LOCK - HINGE - .05)), py(RAIL[1]) + 1 + q() * 2, 8 + q() * 30, true)
    for (let i = 0; i < 7; i++) rubbed(px(HINGE + q() * (LOCK - HINGE - .05)), py(BOTTOM) + 1 + q() * 2, 8 + q() * 36, true)
    // Dirty water has run down from the ledges of the mouldings.
    for (const y of [HEAD, RAIL[0], RAIL[1]]) for (let i = 0; i < 7; i++) {
      const x = px(HINGE + q() * (LOCK - HINGE)), top = py(y), long = 20 + q() * q() * 130
      const g = c.createLinearGradient(0, top, 0, top + long)
      g.addColorStop(0, 'rgba(46,38,20,.4)'); g.addColorStop(1, 'rgba(46,38,20,0)')
      c.fillStyle = g; c.fillRect(x, top, 1 + q() * 3, long)
    }
    for (let i = 0; i < 900; i++) { c.fillStyle = 'rgba(28,24,14,' + q() * .4 + ')'; c.fillRect(q() * W, q() * H, 1.4, 1.4) }
    for (let i = 0; i < 5200; i++) { c.fillStyle = i % 3 ? 'rgba(28,24,14,.26)' : 'rgba(220,222,200,.2)'; c.fillRect(q() * W, q() * H, .6, .5 + q() * 1.6) }
    // Use the torn outline as a mask. The loose foot casts a softer shadow down the panel.
    c.save()
    c.translate(px(STRIP.x), py(STRIP.y))
    c.rotate(-STRIP.angle)
    const width = STRIP.w * S, height = STRIP.h * S
    const shadow = (blur: number, down: number, alpha: number) => {
      c.shadowColor = `rgba(28,18,10,${alpha})`
      c.shadowBlur = blur * FINE
      // Draw the source outside the leaf so only its shadow reaches the paint.
      c.shadowOffsetX = (W * 2 + down * .35) * FINE
      c.shadowOffsetY = down * FINE
      c.save()
      c.rotate(STRIP.angle)
      c.translate(-W * 2, 0)
      c.rotate(-STRIP.angle)
      c.drawImage(paper, -width / 2, -height / 2, width, height)
      c.restore()
    }
    shadow(2, 1, .52)
    c.beginPath()
    c.rect(-width, height / 2 - 46, width * 2, 80)
    c.clip()
    shadow(10, 9, .44)
    c.restore()
  })
}

// The welcome, brushed down a strip of red paper that has faded, cockled and torn at the foot.
function couplet(text: string, w: number, h: number, seed: number) {
  return canvasMap(Math.round(w * 1400), Math.round(h * 1400), c => {
    const q = random(seed), W = c.canvas.width, H = c.canvas.height
    c.beginPath(); c.moveTo(2, 4)
    for (let x = 9; x < W - 6; x += 7) c.lineTo(x, 1 + q() * 4)
    c.lineTo(W - 3, 2)
    // Cut by hand, so the long edges wander; a piece has been picked out of one.
    for (let y = 40; y < H - 40; y += 24) c.lineTo(W - 1 - q() * 3 - (Math.abs(y - H * .63) < 14 ? 11 : 0), y)
    // The foot has torn away on a slant, in long and short fibres.
    let edge = H - 40
    c.lineTo(W - 2, edge)
    for (let x = W - 4; x > 2; x -= 3) {
      edge = Math.max(H - 44, Math.min(H - 3, edge + 1.1 + (q() - .5) * 9))
      c.lineTo(x, edge + (q() - .5) * 3)
    }
    for (let y = H - 40; y > 20; y -= 24) c.lineTo(1 + q() * 3, y)
    c.closePath(); c.save(); c.clip()
    c.fillStyle = '#b0483c'; c.fillRect(0, 0, W, H)
    for (let i = 0; i < 60; i++) blot(c, q() * W, q() * H, 8 + q() * 50, 10 + q() * 80, i % 2 ? '222,190,150' : '92,30,22', .3)
    for (let i = 0; i < 1400; i++) { c.fillStyle = i % 2 ? 'rgba(246,214,176,.25)' : 'rgba(70,22,14,.25)'; c.fillRect(q() * W, q() * H, 1 + q() * 2, 1) }
    const step = (H - 66) / text.length, size = Math.min(W * .72, step * .92)
    c.fillStyle = 'rgba(26,16,12,.93)'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = 'bold ' + size + 'px ' + han
    ;[...text].forEach((t, i) => {
      c.save(); c.translate(W / 2 + (q() - .5) * W * .08, 22 + step * (i + .5) + (q() - .5) * 8)
      c.rotate((q() - .5) * .09); c.scale(.93 + q() * .14, .93 + q() * .12)
      c.fillText(t, 0, 0)
      // A loaded brush laps the edges unevenly.
      c.globalAlpha = .45; c.fillText(t, q() * 3 - 1.5, q() * 3 - 1.5); c.restore()
    })
    // The dry brush and years of weather have broken up the black.
    for (let i = 0; i < 520; i++) { c.fillStyle = i % 3 ? 'rgba(170,68,52,.55)' : 'rgba(214,160,128,.35)'; c.fillRect(W * .12 + q() * W * .76, q() * H, .8 + q(), 2 + q() * 9) }
    // The top has bleached where daylight falls down the lane.
    const bleach = c.createLinearGradient(0, 0, 0, H * .55); bleach.addColorStop(0, 'rgba(226,176,150,.42)'); bleach.addColorStop(1, 'rgba(226,176,150,0)')
    c.fillStyle = bleach; c.fillRect(0, 0, W, H * .55)
    // The dye has gone to a dusty pink where rain reaches, and the paste shows dark through the thin paper.
    for (let i = 0; i < 9; i++) blot(c, q() * W, q() * H * .7, 16 + q() * 60, 30 + q() * 120, '204,166,142', .34)
    for (const y of [.04, .34, .66, .9]) for (const x of [.12, .88]) blot(c, W * x, H * y, 15 + q() * 10, 18 + q() * 16, '74,30,18', .34)
    const wet = c.createLinearGradient(0, H * .82, 0, H); wet.addColorStop(0, 'rgba(70,40,22,0)'); wet.addColorStop(1, 'rgba(62,36,20,.6)')
    c.fillStyle = wet; c.fillRect(0, H * .82, W, H * .18)
    // Short broken creases where the paper took the paste badly.
    for (let i = 0; i < 16; i++) {
      let x = q() * W, y = q() * H
      const pts = [[x, y], ...[0, 1, 2].map(() => [x += 8 + q() * 16, y += (q() - .5) * 14])]
      for (const [ink, d] of [['rgba(248,206,180,.22)', 0], ['rgba(50,12,8,.2)', 2]] as const) { c.strokeStyle = ink; c.lineWidth = 1.5; c.beginPath(); for (const [px, py] of pts) c.lineTo(px, py + d); c.stroke() }
    }
    // Paste has browned the corners and water has run down from the top edge.
    for (const [x, y] of [[0, 0], [W, 0], [0, H - 30], [W, H - 30]]) blot(c, x, y, 34, 34, '96,66,34', .7)
    for (let i = 0; i < 7; i++) { c.fillStyle = 'rgba(232,206,170,.07)'; c.fillRect(q() * W, 0, 3 + q() * 9, 60 + q() * H * .6) }
    c.restore()
  })
}

// Frame, sill and ironwork finishes.
function timberPaint(base: string, seed: number) {
  return canvasMap(64, 512, c => {
    const q = random(seed)
    c.fillStyle = base; c.fillRect(0, 0, 64, 512)
    for (let i = 0; i < 260; i++) { c.fillStyle = q() < .6 ? 'rgba(36,34,22,.22)' : 'rgba(222,222,200,.18)'; c.fillRect(q() * 64, q() * 512, .8 + q(), 8 + q() * 60) }
    for (let i = 0; i < 30; i++) blot(c, q() * 64, q() * 512, 4 + q() * 20, 8 + q() * 50, '40,30,16', .28)
    for (let i = 0; i < 20; i++) chip(c, q() < .5 ? q() * 8 : 64 - q() * 8, 512 - q() * q() * 512, 1 + q() * 4, q)
    const foot = c.createLinearGradient(0, 400, 0, 512); foot.addColorStop(0, 'rgba(32,24,12,0)'); foot.addColorStop(1, 'rgba(26,20,10,.85)')
    c.fillStyle = foot; c.fillRect(0, 400, 64, 112)
  })
}

// One strip per length of timber. Run the grain along the head and keep mop stains on the uprights.
function framePaint(seed: number) {
  return canvasMap(400, 1536, c => {
    const q = random(seed)
    for (let i = 0; i < 5; i++) {
      const bead = i % 2 === 1, head = i === 4
      c.save()
      c.translate(i * 80, 0)
      c.beginPath()
      c.rect(0, 0, 80, 1536)
      c.clip()
      c.fillStyle = bead ? '#93917d' : '#858571'
      c.fillRect(0, 0, 80, 1536)
      for (let k = 0; k < 80; k++) {
        blot(c, q() * 80, q() * 1536, 5 + q() * 30, 15 + q() * 94, k % 3 ? '44,32,17' : '225,216,186', .23)
      }
      for (let k = 0; k < 1300; k++) {
        c.fillStyle = q() < .55 ? 'rgba(42,35,23,.14)' : 'rgba(231,224,199,.12)'
        c.fillRect(q() * 80, q() * 1536, .4 + q() * 1.4, 3 + q() ** 2 * 105)
      }
      if (!head) {
        const foot = c.createLinearGradient(0, 1300, 0, 1536)
        foot.addColorStop(0, 'rgba(44,32,18,0)')
        foot.addColorStop(1, 'rgba(24,19,12,.85)')
        c.fillStyle = foot
        c.fillRect(0, 1300, 80, 236)
        for (let k = 0; k < 140; k++) {
          blot(c, q() * 80, 1536 - q() ** 2 * 160, 2 + q() * 6, 3 + q() * 18, '52,39,20', .36)
        }
      }
      // Hands rub the inner edge beside the lock.
      const inner = i < 2 ? 72 : 8
      if (i === 2) blot(c, inner, 770, 36, 136, '65,43,23', .66)
      for (let k = 0; k < 65; k++) {
        const y = i === 2 && k < 24 ? 660 + q() * 190 : 1536 - q() ** 2 * 1536
        chip(c, (q() < .6 ? inner : 80 - inner) + (q() - .5) * 14, y, 1 + q() ** 2 * 6, q)
      }
      c.restore()
    }
  })
}

function brassPaint(seed: number) {
  return canvasMap(128, 128, c => {
    const q = random(seed)
    c.fillStyle = '#9c7c42'; c.fillRect(0, 0, 128, 128)
    for (let i = 0; i < 46; i++) blot(c, q() * 128, q() * 128, 5 + q() * 24, 5 + q() * 24, i % 3 ? '54,44,22' : '226,194,120', .55)
    for (let i = 0; i < 300; i++) { c.fillStyle = i % 2 ? 'rgba(40,34,18,.35)' : 'rgba(250,226,160,.25)'; c.fillRect(q() * 128, q() * 128, 1 + q(), 1 + q()) }
  })
}

// Iron hinges painted over with the door, the coat worn off the edges and rust breaking through.
function hingePaint(base: string, seed: number) {
  return canvasMap(64, 128, c => {
    const q = random(seed)
    c.fillStyle = base; c.fillRect(0, 0, 64, 128)
    for (let i = 0; i < 24; i++) blot(c, q() * 64, q() * 128, 4 + q() * 14, 5 + q() * 20, '40,36,24', .4)
    for (let i = 0; i < 16; i++) blot(c, q() < .5 ? q() * 8 : 64 - q() * 8, q() * 128, 2 + q() * 6, 3 + q() * 12, i % 3 ? '104,60,32' : '58,36,22', .9)
    for (let i = 0; i < 260; i++) { c.fillStyle = i % 3 ? 'rgba(52,34,20,.45)' : 'rgba(214,214,190,.25)'; c.fillRect(q() * 64, q() * 128, 1 + q(), 1 + q() * 2) }
  })
}

// Soot and dust in an unlit gap.
function dark(seed: number) {
  const map = canvasMap(128, 128, c => {
    const q = random(seed)
    c.fillStyle = '#17140f'; c.fillRect(0, 0, 128, 128)
    for (let i = 0; i < 500; i++) { c.fillStyle = i % 4 ? 'rgba(0,0,0,.5)' : 'rgba(120,108,86,.2)'; c.fillRect(q() * 128, q() * 128, 1 + q(), 1 + q()) }
  })
  return new T.MeshStandardMaterial({ map, roughness: 1 })
}

// A box given by its edges.
function block(x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) {
  return new T.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)
}

// A mitred moulding: it stands a little proud of the framing, rounds over, drops into a quirk and runs down to
// the panel. `face` is the face of the framing.
function moulding(x0: number, x1: number, y0: number, y1: number, wide: number, back: number, face: number) {
  const ring = (d: number, z: number) => [[x0 + d, y0 + d, z], [x1 - d, y0 + d, z], [x1 - d, y1 - d, z], [x0 + d, y1 - d, z]]
  // Its outer side closes down on the framing, so no gap opens under it from the side.
  const steps = [ring(0, face), ring(wide * .06, face + .0032), ring(wide * .2, face + .0054), ring(wide * .42, face + .0052),
    ring(wide * .56, face + .0022), ring(wide * .64, face - .0032), ring(wide * .8, face - .0042), ring(wide, back)]
  const at: number[] = [], index: number[] = []
  for (let s = 0; s < steps.length - 1; s++) for (let i = 0; i < 4; i++) {
    const n = at.length / 3, j = (i + 1) % 4
    at.push(...steps[s][i], ...steps[s][j], ...steps[s + 1][j], ...steps[s + 1][i])
    index.push(n, n + 1, n + 2, n, n + 2, n + 3)
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(at, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(new Array(at.length / 3 * 2).fill(0), 2))
  g.setIndex(index)
  g.computeVertexNormals()
  return g
}

// A raised and fielded panel: a flat centre with four bevels falling to the thin edge.
function field(x0: number, x1: number, y0: number, y1: number) {
  const bevel = .018, back = .0022, front = .0085
  const ring = (d: number, z: number) => [[x0 + d, y0 + d, z], [x1 - d, y0 + d, z], [x1 - d, y1 - d, z], [x0 + d, y1 - d, z]]
  const out = ring(0, back), top = ring(bevel, front)
  const faces = [...[0, 1, 2, 3].map(i => [out[i], out[(i + 1) % 4], top[(i + 1) % 4], top[i]]), top]
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(faces.flat(2), 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(new Array(faces.length * 8).fill(0), 2))
  g.setIndex(faces.flatMap((_, i) => [0, 1, 2, 0, 2, 3].map(n => i * 4 + n)))
  g.computeVertexNormals()
  return g
}

// Pasted paper: it ripples between the dabs of paste, and one lower corner has let go and curled out.
function cockled(w: number, h: number, seed: number) {
  const g = new T.PlaneGeometry(w, h, 16, 72), at = g.attributes.position
  const phase = random(seed)() * Math.PI
  for (let i = 0; i < at.count; i++) {
    const u = at.getX(i) / w + .5, v = at.getY(i) / h + .5
    // Bend the lower right edge around a diagonal fold, preserving its length.
    const loose = Math.max(0, .061 - ((1 - u) * w * .6 + v * h * .8))
    const radius = .037, angle = loose / radius
    const retreat = loose - radius * Math.sin(angle)
    const ripple = .00055 * Math.sin(v * 54 + u * 4 + phase) + .0003 * Math.cos(u * 16 - v * 29)
    const crease = .002 * Math.exp(-(((v - .338 + .024 * u) / .012) ** 2))
    at.setXYZ(i, at.getX(i) - retreat * .6, at.getY(i) + retreat * .8,
      .0009 + ripple + crease + radius * (1 - Math.cos(angle)))
  }
  g.computeVertexNormals()
  return g
}

// Zinc sheet nailed over the foot against mop water: dull grey spangle, scuffed by shoes, a tide line of dirt
// and rust only where the water stands and round the nails.
function tin(seed: number) {
  return canvasMap(512, 192, c => {
    const q = random(seed)
    c.fillStyle = '#83867e'; c.fillRect(0, 0, 512, 192)
    for (let i = 0; i < 420; i++) {
      const x = q() * 512, y = q() * 192, R = 3 + q() * 11
      c.fillStyle = i % 2 ? 'rgba(186,190,180,.09)' : 'rgba(46,50,44,.09)'; c.beginPath()
      for (let k = 0; k < 5; k++) { const a = k * 1.257 + q() * .8; c.lineTo(x + Math.cos(a) * R, y + Math.sin(a) * R) }
      c.fill()
    }
    for (let i = 0; i < 26; i++) blot(c, q() * 512, q() * 192, 20 + q() * 60, 10 + q() * 36, i % 3 ? '58,52,38' : '170,174,164', .28)
    const foot = c.createLinearGradient(0, 100, 0, 192); foot.addColorStop(0, 'rgba(62,48,28,0)'); foot.addColorStop(1, 'rgba(48,34,18,.85)')
    c.fillStyle = foot; c.fillRect(0, 100, 512, 92)
    for (let i = 0; i < 90; i++) blot(c, q() * 512, 192 - q() * q() * q() * 56, 2 + q() * 9, 1.5 + q() * 5, i % 2 ? '116,66,32' : '66,38,20', .8)
    for (const [u, v] of NAILS) {
      const x = (u / (LEAF - .006) + .5) * 512, y = (1 - (v - FOOT - .003) / (KICK - FOOT - .006)) * 192, long = 12 + q() * 46
      const run = c.createLinearGradient(0, y, 0, y + long)
      run.addColorStop(0, 'rgba(104,56,24,.75)'); run.addColorStop(1, 'rgba(104,56,24,0)')
      c.fillStyle = run; c.fillRect(x - 2 - q() * 2, y, 4 + q() * 4, long)
      blot(c, x, y, 9 + q() * 6, 8 + q() * 5, '70,40,22', .8)
    }
    c.lineWidth = .8
    for (let i = 0; i < 130; i++) { const x = q() * 512, y = 60 + q() * 120; c.strokeStyle = i % 3 ? 'rgba(214,216,206,.3)' : 'rgba(30,28,20,.4)'; c.beginPath(); c.moveTo(x, y); c.lineTo(x + (q() - .5) * 36, y + (q() - .3) * 14); c.stroke() }
  })
}

// The tread and riser share a rounded nose. Keep the underside flat and the back
// below the leaf, even where the stone has lost a chip along the front.
function sillGeometry(seed: number) {
  const width = LEAF + .004, base = .0005, height = FOOT - .003 - base
  const stone = new T.BoxGeometry(width, height, .06, 48, 4, 6)
  stone.translate(0, base + height / 2, .012)
  const { position, uv } = stone.attributes
  const q = random(seed)
  const chips = Array.from({ length: 5 }, () => ({
    x: (q() - .5) * width, radius: .007 + q() * .012, depth: .001 + q() * .002
  }))
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i), y = position.getY(i), z = position.getZ(i)
    const front = T.MathUtils.clamp((z - .012) / .03, 0, 1)
    const up = (y - base) / height
    const traffic = Math.exp(-(((x - .012) / .085) ** 2))
    let loss = .003
    for (const chip of chips) loss = Math.max(loss, .003 + chip.depth * (1 - Math.abs(x - chip.x) / chip.radius))
    const bevel = loss * front ** 6 * up ** 8
    position.setXYZ(i, x, y - bevel - .0035 * traffic * front * up, z - bevel)
    // Unfold over the edge so flecks continue down the riser.
    uv.setXY(i, .5 + .98 * x / width, .02 + .96 * (y - base + .042 - z) / (height + .06))
  }
  stone.computeVertexNormals()
  return stone
}

function sillMap(seed: number) {
  return canvasMap(512, 144, c => {
    const q = random(seed)
    c.fillStyle = '#918c80'
    c.fillRect(0, 0, 512, 144)
    for (let i = 0; i < 90; i++) {
      blot(c, q() * 512, q() * 144, 6 + q() * 32, 3 + q() * 14, i % 3 ? '66,60,49' : '204,198,176', .18)
    }
    // The shelter of the door, damp ends and a rubbed path over the lip.
    blot(c, 256, 0, 480, 82, '27,24,18', .85)
    for (const end of [0, 512]) blot(c, end, 92, 97, 136, '38,32,21', .85)
    blot(c, 276, 89, 148, 34, '192,186,168', .42)
    for (let i = 0; i < 4700; i++) {
      const size = .5 + q() ** 4 * 2.3
      c.fillStyle = q() < .56 ? 'rgba(34,29,22,.36)' : 'rgba(225,218,201,.32)'
      c.fillRect(q() * 512, q() * 144, size, size * (.4 + q()))
    }
    for (let i = 0; i < 240; i++) {
      blot(c, q() * 512, 144 - q() ** 2 * 22, 4 + q() * 17, 2 + q() * 8, '42,33,21', .21)
    }
  })
}

export function frontageDoor(o: T.Object3D, { x, text, seed, paint, iron }: { x: number, text: string, seed: number, paint: string, iron: T.Material }) {
  const painted = (map: T.Texture, rough = .55) => new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 1.2, roughness: rough })
  const add = (geometry: T.BufferGeometry, material: T.Material) => {
    const mesh = new T.Mesh(geometry, material)
    mesh.position.x = x
    o.add(mesh)
    return mesh
  }
  const join = (parts: T.BufferGeometry[], material: T.Material) => {
    const merged = mergeGeometries(parts)!
    parts.forEach(p => p.dispose())
    return add(merged, material)
  }
  const bar = (from: [number, number, number], to: [number, number, number], radius: number, material: T.Material, sides = 10) => {
    rod(o, [x + from[0], from[1], from[2]], [x + to[0], to[1], to[2]], radius, material, sides)
  }

  // Dark in the joint between leaf and frame.
  add(block(-.16, .16, 0, TOP + .008, -.0195, -.0185), dark(seed + 1))

  // The leaf: thin panels set back in stiles and rails, each bordered by a moulding.
  const woodwork = [
    block(-LEAF / 2, LEAF / 2, FOOT, TOP, -.018, .002),
    block(-LEAF / 2, HINGE, FOOT, TOP, .002, .012),
    block(LOCK, LEAF / 2, FOOT, TOP, .002, .012),
    ...[[FOOT, BOTTOM], RAIL, [HEAD, TOP]].map(([y0, y1]) => block(HINGE, LOCK, y0, y1, .002, .012)),
    ...PANELS.map(([y0, y1]) => moulding(HINGE, LOCK, y0, y1, .02, .0025, .012)),
    ...PANELS.map(([y0, y1]) => field(HINGE + .024, LOCK - .024, y0 + .024, y1 - .024)),
  ]
  // One projection over the whole leaf.
  for (const g of woodwork) {
    const at = g.attributes.position, uv = g.attributes.uv
    for (let i = 0; i < at.count; i++) uv.setXY(i, at.getX(i) / LEAF + .5, at.getY(i) / TOP)
  }
  const paper = couplet(text, STRIP.w, STRIP.h, seed + 2)
  join(woodwork, painted(leafPaint(paint, seed, paper.image)))
  const sheet = add(cockled(STRIP.w, STRIP.h, seed + 9),
    new T.MeshStandardMaterial({ map: paper, alphaTest: .5, roughness: .9, side: T.DoubleSide }))
  sheet.position.set(x + STRIP.x, STRIP.y, .0092)
  sheet.rotation.z = STRIP.angle

  // Jambs and head, with a stop bead standing proud of each. Their edges are rounded by years of repainting.
  // The jambs stop under the head, and no two of the pieces share a face.
  const frame: T.BufferGeometry[] = []
  const member = (cx: number, cy: number, z: number, w: number, h: number, d: number) => {
    const part = new RoundedBoxGeometry(w, h, d, 2, Math.min(.0045, d * .45))
    const uv = part.attributes.uv
    for (let i = 0; i < uv.count; i++) {
      const u = uv.getX(i), v = uv.getY(i)
      const across = w > h ? v : u
      const along = w > h ? .38 + u * w / TOP : v
      uv.setXY(i, (frame.length + .04 + across * .92) / 5, .002 + along * .996)
    }
    frame.push(part.translate(cx, cy, z))
  }
  const height = TOP + .0025
  for (const side of [-1, 1]) {
    member(side * .18, height / 2, .0075, .045, height, .045)
    member(side * .188, height / 2, .0343, .024, height, .008)
  }
  member(0, TOP + .0255, .01015, .41, .045, .0497)
  const frameFinish = painted(framePaint(seed + 3), .62)
  frameFinish.bumpScale = .32
  join(frame, frameFinish)

  const stone = painted(sillMap(seed + 4), .86)
  stone.bumpScale = .22
  stone.roughnessMap = canvasMap(128, 36, c => {
    c.fillStyle = '#ffffff'
    c.fillRect(0, 0, 128, 36)
    blot(c, 69, 22, 42, 10, '80,80,80', .8)
  })
  stone.roughnessMap.colorSpace = T.NoColorSpace
  add(sillGeometry(seed + 4), stone)

  // Three butt hinges: a screwed leaf on the stile, and a five-part knuckle with its pin ends standing in the
  // joint, clear of the jamb.
  const plates: T.BufferGeometry[] = [], slots: T.BufferGeometry[] = []
  const hinge = painted(hingePaint(paint, seed + 15), .48)
  hinge.metalness = .3
  const turned = random(seed + 16), axis = -LEAF / 2 + .0045
  for (const y of [.2, .752, 1.4]) {
    plates.push(block(axis, -LEAF / 2 + .029, y - .045, y + .045, .0122, .0138))
    for (const [u, v] of [[.015, -.03], [.022, 0], [.015, .03]]) {
      const at = [-LEAF / 2 + u, y + v] as const
      plates.push(new T.SphereGeometry(.0036, 10, 8).scale(1, 1, .5).toNonIndexed().translate(at[0], at[1], .0138))
      slots.push(new T.BoxGeometry(.0056, .0011, .0006).rotateZ(turned() * 3.14).translate(at[0], at[1], .0158))
    }
    for (let k = -2; k <= 2; k++) bar([axis, y + k * .018 - .0084, .0178], [axis, y + k * .018 + .0084, .0178], .0056, hinge)
    for (const s of [-1, 1]) bar([axis, y + s * .045, .0178], [axis, y + s * .051, .0178], .0033, hinge)
  }
  // Screw domes and leaves are merged apart, as their geometries are laid out differently.
  join(plates.filter(g => g.index), hinge)
  join(plates.filter(g => !g.index), hinge)
  join(slots, dark(seed + 17))

  // Keyplate, rose and knob in tarnished brass.
  const brass = new T.MeshStandardMaterial({ map: brassPaint(seed + 5), metalness: .65, roughness: .36 })
  add(block(KNOB.x - .017, KNOB.x + .017, KNOB.y - .085, KNOB.y + .028, .012, .0155), brass)
  bar([KNOB.x, KNOB.y, .015], [KNOB.x, KNOB.y, .021], .018, brass, 18)
  bar([KNOB.x, KNOB.y, .021], [KNOB.x, KNOB.y, .05], .0085, brass, 14)
  // The knob is drawn long in depth, as the frontage is pressed shallow against its wall.
  const knob = add(new T.SphereGeometry(.023, 24, 16).scale(1, 1, 1.2), brass)
  knob.position.set(x + KNOB.x, KNOB.y, .056)
  join([
    new T.CircleGeometry(.0045, 10).translate(KNOB.x, KNOB.y - .058, .0158),
    new T.PlaneGeometry(.0042, .014).translate(KNOB.x, KNOB.y - .067, .0158),
  ], dark(seed + 6))

  // The vent over the head stays clear of the name painted above it.
  add(block(-.15, .15, 1.654, 1.712, -.02, -.008), dark(seed + 7))
  for (let k = 0; k < 6; k++) bar([-.125 + k * .05, 1.656, .004], [-.125 + k * .05, 1.71, .004], .006, iron, 8)
  join([
    block(-.17, .17, 1.65, 1.661, -.015, .016), block(-.17, .17, 1.706, 1.717, -.015, .016),
    block(-.17, -.148, 1.661, 1.706, -.015, .012), block(.148, .17, 1.661, 1.706, -.015, .012),
  ], painted(timberPaint('#6e6e5e', seed + 8), .6))

  // The kick sheet: a dented skin just proud of the bottom rail, held by a row of nails.
  const skin = new T.PlaneGeometry(LEAF - .006, KICK - FOOT - .006, 24, 8), dent = random(seed + 10)
  for (let k = 0; k < skin.attributes.position.count; k++) skin.attributes.position.setZ(k, dent() * .0014)
  skin.computeVertexNormals()
  const zinc = tin(seed + 11)
  const sheetZinc = new T.MeshStandardMaterial({ map: zinc, bumpMap: zinc, bumpScale: .8, metalness: .45, roughness: .5 })
  add(skin, sheetZinc).position.set(x, (FOOT + KICK) / 2 + .001, .0128)
  // Its top edge is folded over, so it throws a line of light and shadow.
  bar([-LEAF / 2 + .003, KICK - .001, .0146], [LEAF / 2 - .003, KICK - .002, .0146], .0022, sheetZinc, 8)
  join(NAILS.map(([u, v]) => new T.SphereGeometry(.0036 + dent() * .0008, 10, 8).scale(1, 1, .45)
    .translate(u + (dent() - .5) * .003, v + (dent() - .5) * .003, .0146)),
    new T.MeshStandardMaterial({ map: hingePaint('#4a3526', seed + 18), metalness: .35, roughness: .7 }))

  // The room is open, as the welcome says: the hasp is swung back on the door and its padlock hangs unlocked from
  // the staple on the jamb.
  const at = .94
  // The staple's place, its eye's radius and wire, and how far the eye stands out. The shackle's radius and wire.
  const lockX = .167, EYE = .0085, WIRE = .0022, OUT = .047, BOW = .011, ROD = .003
  join([
    // The fixed leaf on the stile, the knuckle it turns on and the strap folded back from it.
    block(.1345, .15, at - .016, at + .016, .0123, .0143),
    new T.CylinderGeometry(.0024, .0024, .032, 10).translate(.132, at, .0149),
    block(.101, .1296, at - .012, at + .012, .0125, .0145),
    ...[-.009, .009].map(v => new T.SphereGeometry(.0032, 8, 6).scale(1, 1, .6).translate(.1425, at + v, .0145)),
    // The staple's plate on the jamb.
    block(lockX - .005, lockX + .0055, at - .019, at + .019, .0304, .0322),
  ], iron)
  // The slot in the strap that drops over the staple.
  add(block(.106, .119, at - .0035, at + .0035, .0149, .0152), dark(seed + 19))
  // The staple stands edge on, so the shackle can pass through it from side to side.
  add(new T.TorusGeometry(EYE, WIRE, 8, 16, Math.PI).rotateZ(Math.PI / 2).rotateY(Math.PI / 2), iron).position.set(x + lockX, at, OUT)
  for (const s of [-1, 1]) bar([lockX, at + s * EYE, .032], [lockX, at + s * EYE, OUT], WIRE, iron, 8)
  const steel = new T.MeshStandardMaterial({ map: tin(seed + 13), metalness: .75, roughness: .35 })
  // Its weight rests the shackle on the lower wire of the eye. Unlocked, one leg is drawn out of the body, which
  // then hangs from the other and so tips until it is under the eye.
  const rest = at - EYE + WIRE + ROD + .0001, bow = -BOW, top = bow - .011, drop = .011
  const hung = (g: T.BufferGeometry) => g.rotateZ(-.23).translate(lockX, rest, OUT)
  const leg = (u: number, from: number) => new T.CylinderGeometry(ROD, ROD, bow - from, 8).translate(u, (from + bow) / 2, 0)
  join([
    new T.TorusGeometry(BOW, ROD, 8, 20, Math.PI).translate(0, bow, 0),
    leg(-BOW, top - .002), leg(BOW, top - drop - .002),
  ].map(hung), steel)
  const body = BOW - .0015, under = top - drop
  add(hung(new RoundedBoxGeometry(.034, .034, .01, 2, .003).translate(body, under - .017, 0)), brass)
  // The keyway and the two rivets that close the body.
  add(hung(new T.CircleGeometry(.003, 8).translate(body, under - .023, .0053)), dark(seed + 14))
  join([-.01, .01].map(u => hung(new T.SphereGeometry(.0022, 8, 6).scale(1, 1, .5).translate(body + u, under - .008, .005))), steel)

  // Grit and black damp gather on the paving before the sill, thickest in the corners by the jambs.
  const grit = canvasMap(256, 64, c => {
    const q = random(seed + 20)
    // Ragged patches and loose grit, with no edge of their own, so it never reads as a strip laid down.
    for (let i = 0; i < 46; i++) blot(c, 30 + q() * 196, q() * 10, 8 + q() * 20, 6 + q() * q() * 30, '18,14,9', .3 + q() * .3)
    for (const at of [30, 226]) blot(c, at, 4, 28, 40, '14,10,6', .75)
    for (let i = 0; i < 420; i++) {
      const x = 6 + q() * 244, far = q() * q() * (x > 30 && x < 226 ? 54 : 30)
      c.fillStyle = i % 4 ? `rgba(30,23,14,${.4 + q() * .5})` : `rgba(150,138,112,${.25 + q() * .35})`
      c.beginPath(); c.ellipse(x, 2 + far, .5 + q() * q() * 2.6, .5 + q() * q() * 2, q() * 3, 0, 7); c.fill()
    }
  })
  grit.wrapT = T.ClampToEdgeWrapping
  // It starts just in front of the sill's nosing and lies just clear of the paving.
  add(new T.PlaneGeometry(.42, .036).rotateX(-Math.PI / 2).translate(0, .005, .061),
    new T.MeshStandardMaterial({ map: grit, transparent: true, depthWrite: false, roughness: .9 }))
}
