import * as T from 'three'
import { random } from '../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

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
  const W = 1536, H = 512
  return pair(W, H, (c, relief) => {
    const r = random(88)
    c.fillStyle = relief ? '#808080' : '#9d3a2a'; c.fillRect(0, 0, W, H)
    if (!relief) for (const [at, wide, tone] of [[84, 26, '#d8cfb4'], [118, 7, '#34485e'], [204, 14, '#cc9a42'], [236, 6, '#d8cfb4'], [270, 6, '#d8cfb4'], [294, 14, '#cc9a42'], [387, 7, '#34485e'], [402, 26, '#d8cfb4']] as const) { c.fillStyle = tone; c.fillRect(0, at, W, wide) }
    // Plain weave: each thread dips under the next, and no two are spun alike.
    for (let y = 0; y < H; y += 4) {
      c.fillStyle = relief ? '#b4b4b4' : `rgba(255,232,210,${.04 + r() * .09})`; c.fillRect(0, y, W, 2)
    }
    for (let x = 0; x < W; x += 4) {
      c.fillStyle = relief ? 'rgba(30,30,30,.5)' : `rgba(40,12,8,${.05 + r() * .14})`; c.fillRect(x, 0, 2, H)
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
    // A square patch sewn over a split by the knee.
    const px = W * .63, py = H * .6
    c.save(); c.translate(px, py); c.rotate(.07); c.translate(-px, -py)
    c.fillStyle = relief ? '#c8c8c8' : 'rgba(126,66,50,.9)'; c.fillRect(px, py, 104, 78)
    if (!relief) for (let i = 0; i < 104; i += 4) { c.fillStyle = 'rgba(255,225,200,.13)'; c.fillRect(px + i, py, 2, 78) }
    // Double stitching round the patch, along the two sleeves and across the two end hems.
    c.strokeStyle = relief ? '#303030' : 'rgba(238,226,196,.85)'; c.lineWidth = 2.5; c.setLineDash([8, 5])
    c.strokeRect(px + 6, py + 6, 92, 66)
    c.setLineDash([])
    if (!relief) for (let i = 0; i < 90; i++) { const side = i % 2, x = side ? px + (i % 4 < 2 ? 0 : 104) : px + r() * 104, y = side ? py + r() * 78 : py + (i % 4 < 2 ? 0 : 78); c.fillStyle = 'rgba(150,104,88,.7)'; c.fillRect(x - 1, y - 1, 1 + r() * (side ? 6 : 2), 1 + r() * (side ? 2 : 6)) }
    if (!relief) blot(c, px + 30, py + 50, 60, '50,30,20,.25')
    c.restore(); c.setLineDash([8, 5])
    for (const d of [6, 14]) {
      for (const y of [sleeve * H + d, (1 - sleeve) * H - d]) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke() }
      for (const x of [hem * W + d, (1 - hem) * W - d]) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, H); c.stroke() }
    }
    c.setLineDash([])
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
      c.fillStyle = relief ? (light ? '#d0d0d0' : '#404040') : (light ? 'rgba(255,214,196,.2)' : 'rgba(58,12,8,.2)')
      c.beginPath(); c.arc(r() * 256, r() * 640, .8 + r() * 1.2, 0, 7); c.fill()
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
