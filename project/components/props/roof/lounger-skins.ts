import * as T from 'three'
import { random } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { tier } from '../../../../engine/quality'
import { stitches, repair, sheetWidth, sheetHeight } from './lounger-repair'

// The painted surfaces of the roof sunlounger: faded striped canvas, the towel on its head rail, weathered
// aluminium and the varnish of its arms.

type Ctx = CanvasRenderingContext2D

function blot(c: Ctx, x: number, y: number, far: number, tone: string) {
  const soft = c.createRadialGradient(x, y, 0, x, y, far)
  soft.addColorStop(0, `rgba(${tone})`); soft.addColorStop(1, `rgba(${tone.slice(0, tone.lastIndexOf(','))},0)`)
  c.fillStyle = soft; c.fillRect(x - far, y - far, far * 2, far * 2)
}

// A colour map and its relief from one painter.
function pair(w: number, h: number, paint: (c: Ctx, relief: boolean) => void) {
  const map = canvasMap(w, h, c => paint(c, false)), bump = canvasMap(w, h, c => paint(c, true))
  bump.colorSpace = T.NoColorSpace
  return { map, bump }
}

// u runs from the head to the foot, v from rail to rail. `sleeve` is the share of the width that turns round
// each rail and `hem` the share of the length that turns round each end bar.
export function canvasCloth(sleeve: number, hem: number) {
  const W = sheetWidth, H = sheetHeight
  return pair(W, H, (c, relief) => {
    const r = random(88)
    c.fillStyle = relief ? '#808080' : '#9d3a2a'; c.fillRect(0, 0, W, H)
    if (!relief) for (const [at, wide, tone] of [[84, 26, '#d8cfb4'], [118, 7, '#34485e'], [204, 14, '#cc9a42'], [236, 6, '#d8cfb4'], [270, 6, '#d8cfb4'], [294, 14, '#cc9a42'], [387, 7, '#34485e'], [402, 26, '#d8cfb4']] as const) { c.fillStyle = tone; c.fillRect(0, at, W, wide) }
    // Uneven yarn under the fine cloth shader. Keep the larger slubs in both maps.
    const yarn = random(731)
    for (let y = 0; y < H; y++) {
      const light = yarn() < .5
      c.fillStyle = relief ? (light ? '#909090' : '#707070') : light ? 'rgba(255,232,210,.045)' : 'rgba(40,12,8,.06)'
      c.fillRect(0, y, W, 1)
    }
    for (let x = 0; x < W; x++) {
      c.fillStyle = yarn() < .5 ? 'rgba(30,20,12,.06)' : 'rgba(240,218,204,.04)'
      c.fillRect(x, 0, 1, H)
    }
    for (let i = 0; i < 2600; i++) {
      const light = r() < .5
      c.fillStyle = relief ? (light ? 'rgba(230,230,230,.6)' : 'rgba(40,40,40,.5)') : (light ? 'rgba(255,238,214,.2)' : 'rgba(46,20,14,.22)')
      c.fillRect(r() * W, r() * H, 3 + r() * 16, 2)
    }
    if (!relief) {
      // Bleached in broad patches by the sun.
      for (let i = 0; i < 90; i++) blot(c, r() * W, r() * H, 30 + r() * 110, '226,196,170,.2')
      // Hair oil where the head lies, then the faint grime of shoulders, seat and heels.
      for (const [at, wide, high, dark] of [[.14, 90, 100, .28], [.34, 150, 130, .13], [.46, 130, 150, .2], [.87, 70, 90, .18]])
        for (let i = 0; i < 26; i++) blot(c, at * W + (r() - .5) * wide * 1.6, H / 2 + (r() - .5) * high * 1.6, 14 + r() * 46, `58,34,20,${(dark * (.3 + r() * .5)).toFixed(2)}`)
      // Rain tide marks: a soft brown edge round a paler middle, broken into specks.
      for (let i = 0; i < 9; i++) {
        const x = r() * W, y = r() * H, far = 18 + r() * 44
        blot(c, x, y, far * .9, '214,178,150,.14')
        for (let k = 0; k < 190; k++) {
          const a = r() * Math.PI * 2, d = far * (.86 + .12 * Math.sin(a * 3 + i) + .06 * Math.sin(a * 7 + i * 2) + (r() - .5) * .24)
          c.fillStyle = `rgba(78,48,24,${(.03 + r() * .07).toFixed(2)})`
          c.beginPath(); c.arc(x + Math.cos(a) * d * 1.3, y + Math.sin(a) * d, .8 + r() * 2.2, 0, 7); c.fill()
        }
      }
      // Mildew along the folds by the rails.
      for (let i = 0; i < 700; i++) {
        const y = r() * r() * 110
        c.fillStyle = `rgba(32,30,20,${.15 + r() * .4})`; c.beginPath(); c.arc(r() * r() * W + (r() < .5 ? 0 : W * .4), r() < .5 ? y : H - y, .5 + r() * r() * 3.2, 0, 7); c.fill()
      }
    }
    if (!relief) {
      // Years of sun have chalked the dye, unevenly, most where nobody's back shaded it.
      for (let i = 0; i < 60; i++) blot(c, W * (.45 + r() * .55), r() * H, 40 + r() * 90, '205,188,170,.17')
      // Sweat rings and drips, small and hard edged against the broad fading.
      for (let i = 0; i < 260; i++) {
        c.fillStyle = `rgba(54,34,22,${(.08 + r() * .2).toFixed(2)})`
        c.beginPath(); c.ellipse(r() * W, r() * H, 1 + r() * r() * 9, 1 + r() * r() * 5, r() * 3, 0, 7); c.fill()
      }
      // Black dirt ground into the turn of each sleeve, where hands take hold.
      for (const y of [sleeve * H, (1 - sleeve) * H]) for (let i = 0; i < 90; i++) blot(c, r() * W, y + (r() - .5) * 20, 6 + r() * 24, '30,22,16,.2')
    }
    // Pulled and broken threads, lying along the weft with the pale core showing.
    for (let i = 0; i < 70; i++) {
      const x = r() * W, y = r() * H, run = 8 + r() * r() * 70
      c.strokeStyle = relief ? '#d8d8d8' : `rgba(222,200,176,${(.3 + r() * .4).toFixed(2)})`; c.lineWidth = .8 + r()
      c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + run / 2, y + (r() - .5) * 9, x + run, y + (r() - .5) * 4); c.stroke()
    }
    // A hand-cut patch sewn over a split by the knee: no edge quite straight, a shadow under its lip and
    // loose ends of the weave all round.
    const { px, py, corners } = repair
    const trace = () => {
      c.beginPath()
      for (const [x, y] of corners) c.lineTo(x, y)
      c.closePath()
    }
    if (!relief) {
      c.save()
      c.shadowBlur = 3
      c.shadowColor = 'rgba(30,10,6,.8)'
      c.fillStyle = '#46251c'
      trace()
      c.fill()
      c.restore()
    }
    c.fillStyle = relief ? '#bcbcbc' : '#86503e'; trace(); c.fill()
    c.save(); trace(); c.clip()
    // Short worn fibres on a scrap with a different grain.
    for (let i = 0; i < 2400; i++) {
      const light = yarn() < .48
      c.fillStyle = relief ? (light ? '#d0d0d0' : '#969696') : light ? 'rgba(255,220,196,.11)' : 'rgba(46,18,10,.16)'
      const x = px - 9 + yarn() * 120, y = py + yarn() * 84
      c.fillRect(x, y, 1 + yarn() * 4, .8)
    }
    for (let i = 0; i < 14; i++) blot(c, px + r() * 104, py + r() * 80, 10 + r() * 26, relief ? '128,128,128,.15' : i % 3 ? '214,180,156,.22' : '48,26,16,.3')
    c.restore()
    // Frayed ends.
    c.lineWidth = 1
    c.strokeStyle = relief ? '#b0b0b0' : 'rgba(178,122,98,.8)'
    corners.forEach(([x, y], i) => {
      const [u, v] = corners[(i + 1) % corners.length]
      for (let k = 0; k < 14; k++) {
        const f = r(), sx = x + (u - x) * f, sy = y + (v - y) * f
        c.beginPath(); c.moveTo(sx, sy); c.lineTo(sx + (sx - px - 52) * .07 + (r() - .5) * 4, sy + (sy - py - 40) * .09 + (r() - .5) * 4); c.stroke()
      }
    })
    // Sewn by hand: stitches of uneven length that wander off the line.
    const sew = (x0: number, y0: number, x1: number, y1: number) => {
      const far = Math.hypot(x1 - x0, y1 - y0), dx = (x1 - x0) / far, dy = (y1 - y0) / far
      for (let d = 0; d < far; d += 9 + r() * 4) {
        const off = (r() - .5) * 2.2, long = Math.min(4 + r() * 3, far - d)
        const x = x0 + dx * d - dy * off, y = y0 + dy * d + dx * off
        c.beginPath(); c.moveTo(x, y); c.lineTo(x + dx * long + (r() - .5), y + dy * long + (r() - .5)); c.stroke()
      }
    }
    // Needle holes and contact under the thread. On low the map carries the thread too.
    for (const [a, b] of stitches) {
      for (const p of [a, b]) blot(c, p.x, p.y, 1.65, '32,18,12,.9')
      c.lineWidth = 1.4
      c.strokeStyle = tier === 'low' && !relief ? '#c4a57e' : 'rgba(48,24,18,.4)'
      c.beginPath()
      c.moveTo(a.x, a.y)
      c.lineTo(b.x, b.y)
      c.stroke()
    }
    c.lineWidth = 2
    // Two rows along each sleeve and across each end hem, in thread that has browned.
    c.strokeStyle = relief ? '#505050' : 'rgba(196,170,130,.75)'
    for (const d of [6, 14]) {
      for (const y of [sleeve * H + d, (1 - sleeve) * H - d]) sew(0, y, W, y)
      for (const x of [hem * W + d, (1 - hem) * W - d]) sew(x, 0, x, H)
    }
  })
}

// A thin cotton towel, washed pale, with two woven bands near each end.
export function towelCloth() {
  return pair(256, 640, (c, relief) => {
    const r = random(12)
    c.fillStyle = relief ? '#808080' : '#a8483c'; c.fillRect(0, 0, 256, 640)
    if (!relief) {
      for (let i = 0; i < 46; i++) blot(c, r() * 256, r() * 640, 24 + r() * 70, i % 3 ? '222,176,156,.22' : '80,30,22,.16')
      for (const y of [34, 582]) {
        c.fillStyle = '#d9c9ae'; c.fillRect(0, y, 256, 9); c.fillRect(0, y + 17, 256, 4)
        c.fillStyle = '#7d2c26'; c.fillRect(0, y + 9, 256, 8)
      }
    }
    // Terry loops.
    for (let i = 0; i < 9000; i++) {
      const light = r() < .5
      c.fillStyle = relief ? (light ? '#d0d0d0' : '#404040') : (light ? 'rgba(255,214,196,.12)' : 'rgba(58,12,8,.13)')
      c.beginPath(); c.arc(r() * 256, r() * 640, .8 + r() * 1.2, 0, 7); c.fill()
    }
    if (!relief) {
      // Faded along the crease where it lies over the rail, and dingy toward the hems.
      blot(c, 128, 200, 120, '230,190,170,.28')
      for (let i = 0; i < 24; i++) blot(c, r() * 256, r() < .5 ? r() * 70 : 640 - r() * 70, 14 + r() * 34, '60,34,22,.22')
    }
    c.strokeStyle = relief ? '#303030' : 'rgba(70,16,12,.55)'; c.lineWidth = 2; c.setLineDash([5, 3])
    c.strokeRect(6, 6, 244, 628)
    c.setLineDash([])
  })
}

// Aluminium that has stood out: chalky oxide blooms, grime and small dark pits.
export function weatheredAlloy() {
  const skin = pair(256, 256, (c, relief) => {
    const r = random(47)
    // Relief doubles as roughness: paler is duller.
    c.fillStyle = relief ? '#707070' : '#c6c9c8'; c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 110; i++) blot(c, r() * 256, r() * 256, 4 + r() * 26, relief ? '235,235,235,.5' : i % 3 ? '228,228,220,.4' : '92,84,70,.25')
    for (let i = 0; i < 1400; i++) {
      c.fillStyle = relief ? '#e0e0e0' : `rgba(52,48,40,${.15 + r() * .35})`
      c.fillRect(r() * 256, r() * 256, 1 + r() * 1.6, 1 + r() * 1.6)
    }
  })
  // A tube's u runs its whole length: repeat, so the pits stay round.
  skin.map.repeat.x = skin.bump.repeat.x = 7
  return skin
}

// Varnished hardwood, the grain running the length of the arm (the capsule's v), rubbed pale where forearms rest.
export function armWood() {
  return pair(128, 512, (c, relief) => {
    const r = random(63)
    c.fillStyle = relief ? '#808080' : '#5c3820'; c.fillRect(0, 0, 128, 512)
    for (let i = 0; i < 110; i++) {
      let x = r() * 128
      c.strokeStyle = relief ? (i % 2 ? 'rgba(30,30,30,.45)' : 'rgba(220,220,220,.35)') : (i % 3 ? 'rgba(32,16,6,.42)' : 'rgba(168,112,66,.3)')
      c.lineWidth = .5 + r() * 1.4
      c.beginPath(); c.moveTo(x, 0)
      for (let y = 32; y <= 512; y += 32) c.lineTo(x += (r() - .5) * 2.4, y)
      c.stroke()
    }
    if (!relief) for (let i = 0; i < 14; i++) blot(c, r() * 128, 150 + r() * 220, 16 + r() * 30, '186,140,96,.16')
  })
}
