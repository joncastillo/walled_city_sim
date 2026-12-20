import { tag, about } from '../../../../engine/tag'
import * as T from 'three'
import { box, random, rod, wire } from '../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'
import { gateHalfWidth } from '../../tung-tau-tsuen/shops/plan'
import { centerAt, points } from '../../tung-tau-tsuen/approach/plan'
import { northExit } from './map'

// Doors, gates and windows studied from reference cutouts (studies-surfaces.json, surfaces-4 to 14).
// Each is a shallow relief flush to a wall. Names and positions are invented.
const han = '"DFKai-SB", "KaiTi", "STKaiti", "PMingLiU", "MingLiU_HKSCS", "SimSun", serif'

type Paint = (c: CanvasRenderingContext2D, w: number, h: number, r: () => number) => void

// Mottled paint: broad stains, fine grit, runs and a damp foot.
function grime(base: string, seed: number, spots = 'rgba(40,30,20,.35)', pale = 'rgba(210,205,190,.16)'): Paint {
  return (c, w, h) => {
    const r = random(seed)
    c.fillStyle = base; c.fillRect(0, 0, w, h)
    for (let i = 0; i < 150; i++) {
      const x = r() * w, y = r() * h, R = 6 + r() * r() * w * .4, g = c.createRadialGradient(x, y, 0, x, y, R)
      g.addColorStop(0, i % 3 ? spots : pale); g.addColorStop(1, 'rgba(90,80,70,0)')
      c.fillStyle = g; c.fillRect(x - R, y - R, R * 2, R * 2)
    }
    for (let i = 0; i < w * h / 90; i++) { c.fillStyle = i % 2 ? spots : pale; c.fillRect(r() * w, r() * h, 1 + r() * 2.5, 1 + r() * 2.5) }
    for (let i = 0; i < 40; i++) { c.fillStyle = 'rgba(30,22,14,.16)'; c.fillRect(r() * w, r() * h, 1 + r() * 3, 20 + r() * h * .25) }
    const foot = c.createLinearGradient(0, h * .72, 0, h); foot.addColorStop(0, 'rgba(20,18,12,0)'); foot.addColorStop(1, 'rgba(20,18,12,.55)')
    c.fillStyle = foot; c.fillRect(0, h * .72, w, h * .28)
  }
}

function plate(o: T.Group, w: number, h: number, x: number, y: number, z: number, paint: Paint, seed = 1, rough = .85) {
  const map = canvasMap(Math.max(64, Math.round(w * 420)), Math.max(64, Math.round(h * 420)), c =>
    paint(c, c.canvas.width, c.canvas.height, random(seed)))
  const m = new T.Mesh(new T.PlaneGeometry(w, h),
    new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 1.4, roughness: rough, alphaTest: .4 }))
  m.position.set(x, y, z)
  o.add(m)
  return m
}

// A block with the painted texture on its front.
function slab(o: T.Group, w: number, h: number, d: number, x: number, y: number, z: number, side: string, paint: Paint, seed = 1) {
  box(o, [x, y, z], [w, h, d], side)
  plate(o, w, h, x, y, z + d / 2 + .0015, paint, seed)
}

// Narrow vertical ribs of a pressed sheet.
function ribs(o: T.Group, w: number, h: number, x: number, y: number, z: number, pitch: number, a: string, b: string) {
  const n = Math.round(w / pitch)
  for (let i = 0; i < n; i++) {
    const px = x - w / 2 + (i + .5) * w / n
    box(o, [px, y, z], [w / n * .9, h, .012], a)
    rod(o, [px, y - h / 2, z + .007], [px, y + h / 2, z + .007], w / n * .22, b)
  }
}

const words = (c: CanvasRenderingContext2D, text: string, x: number, y: number, size: number, color: string, step = size * 1.05, down = true) => {
  c.fillStyle = color; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = 'bold ' + size + 'px ' + han
  ;[...text].forEach((t, i) => c.fillText(t, down ? x : x + i * step, down ? y + i * step : y))
}

function sheetDoor(o: T.Group) {
  // Dim, streaked paint: the photo's door is nearly black beside one bright ribbed edge.
  plate(o, .56, 2.16, 0, 1.08, .004, grime('#2b2b27', 401), 1)
  box(o, [-.23, 1.08, .03], [.085, 2.16, .055], '#10110f')
  box(o, [-.16, 1.08, .02], [.025, 2.14, .035], '#24251f')
  plate(o, .18, 2.1, -.06, 1.06, .014, (c, w, h, r) => {
    grime('#3a3933', 402, 'rgba(8,8,6,.5)', 'rgba(150,148,132,.2)')(c, w, h, r)
    for (let y = 0; y < h; y += 5) for (let x = (y / 5 % 2) * 3; x < w; x += 6) {
      c.fillStyle = r() < .5 ? 'rgba(6,6,4,.7)' : 'rgba(140,138,122,.28)'; c.fillRect(x, y, 3, 2 + r() * 2)
    }
    for (let i = 0; i < 9; i++) { c.fillStyle = 'rgba(10,9,6,.3)'; c.fillRect(r() * w, r() * h * .7, 2 + r() * 10, h * (.1 + r() * .4)) }
  })
  box(o, [.035, 1.08, .03], [.022, 2.14, .05], '#171815')
  ribs(o, .2, 2.1, .148, 1.06, .02, .022, '#2f312d', '#666861')
  // Uneven tone down the ribs: rubbed pale in places, rusted and dirty toward the foot.
  const stain = plate(o, .2, 2.1, .148, 1.06, .04, (c, w, h, r) => {
    for (let i = 0; i < 70; i++) {
      c.fillStyle = i % 4 ? 'rgba(14,11,8,' + (.15 + r() * .35) + ')' : 'rgba(190,190,176,.22)'
      c.fillRect(Math.floor(r() * 9) * w / 9, r() * h, w / 14, 20 + r() * h * .2)
    }
    const g = c.createLinearGradient(0, h * .6, 0, h); g.addColorStop(0, 'rgba(30,18,8,0)'); g.addColorStop(1, 'rgba(30,18,8,.7)')
    c.fillStyle = g; c.fillRect(0, h * .6, w, h * .4)
  })
  stain.material.alphaTest = 0; stain.material.transparent = true; stain.material.bumpScale = 0
  box(o, [.26, 1.08, .025], [.022, 2.14, .045], '#24251f')
  box(o, [0, 2.17, .03], [.57, .04, .065], '#1b1c18')
}

function panelDoor(o: T.Group) {
  const tile: Paint = (c, w, h, r) => {
    grime('#b4b1a4', 411)(c, w, h, r)
    c.strokeStyle = 'rgba(45,40,30,.55)'; c.lineWidth = 2
    for (let y = 0; y < h; y += 44) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke() }
    c.beginPath(); c.moveTo(w / 2, 0); c.lineTo(w / 2, h); c.stroke()
  }
  plate(o, .95, 2.34, 0, 1.17, .004, grime('#817d70', 412))
  for (const x of [-.38, .12]) slab(o, .11, 1.92, .045, x, .96, .025, '#8d897c', tile, x < 0 ? 413 : 414)
  about(o, 'lane-sign-lee-man', () => slab(o, .72, .32, .05, -.08, 2.1, .03, '#77736a', (c, w, h, r) => {
    grime('#cfcbbb', 415)(c, w, h, r)
    words(c, '\u{5229}\u{6c11}\u{5f71}\u{8863}\u{793e}', w * .16, h * .52, h * .55, '#1d1b18', w * .17, false)
  }))
  slab(o, .39, 1.88, .018, -.13, .94, .016, '#55534b', grime('#77746a', 416))
  plate(o, .27, .92, -.13, 1.34, .028, (c, w, h, r) => {
    const g = c.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#e7e8e0'); g.addColorStop(.55, '#a9ada5'); g.addColorStop(1, '#5d625c')
    c.fillStyle = g; c.fillRect(0, 0, w, h)
    for (let i = 0; i < 500; i++) { c.fillStyle = 'rgba(60,60,50,.18)'; c.fillRect(r() * w, r() * h, 3, 3) }
    c.strokeStyle = '#4a4a42'; c.lineWidth = 9; c.strokeRect(0, 0, w, h); c.fillStyle = '#4a4a42'; c.fillRect(0, h * .62, w, 6)
  }, 1, .25)
  plate(o, .27, .68, -.13, .44, .028, (c, w, h, r) => {
    grime('#b9b8ae', 417)(c, w, h, r)
    c.strokeStyle = 'rgba(70,70,60,.45)'; c.lineWidth = 1.5
    for (let i = 0; i < w; i += 8) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i, h); c.stroke() }
    for (let i = 0; i < h; i += 8) { c.beginPath(); c.moveTo(0, i); c.lineTo(w, i); c.stroke() }
  })
  box(o, [-.29, .98, .045], [.025, .12, .03], '#9a9788')
  // The iron leaf, folded open against the wall.
  plate(o, .27, 1.98, .32, .99, .012, grime('#1c1c19', 418))
  for (let i = 0; i < 7; i++) rod(o, [.2 + i * .042, .03, .05], [.2 + i * .042, 1.98, .05], .009, i % 2 ? '#2b2b26' : '#46453d')
  for (const y of [.05, .7, 1.4, 1.97]) box(o, [.325, y, .055], [.29, .03, .02], '#24241f')
  slab(o, .9, .07, .1, 0, .035, .05, '#4e4a40', grime('#6a665c', 419))
}

function lattice(o: T.Group) {
  plate(o, .96, 1.72, 0, .86, .004, grime('#10100e', 421, 'rgba(0,0,0,.4)', 'rgba(120,115,100,.12)'))
  const r = random(422), iron = ['#1b1c19', '#2c2d27', '#46453c']
  // Close upright bars, each pair wound together with wire at staggered heights.
  for (let i = 0; i < 19; i++) {
    const x = -.43 + i * .046, top = 1.38 + i * .012
    rod(o, [x, .04, .045], [x + (r() - .5) * .008, top, .045], .0075, iron[i % 3])
    for (let y = .16 + (i % 2) * .11; y < top - .08; y += .22) {
      for (const s of [-1, 1]) rod(o, [x - .024, y - .028 * s, .058], [x + .024, y + .028 * s, .058], .0048, s > 0 ? '#8a877a' : '#5e5c52')
      box(o, [x, y, .06], [.016, .022, .012], '#34352e')
    }
  }
  // Heavy frame: posts, raked head and two rails.
  for (const x of [-.465, .44]) box(o, [x, x < 0 ? .7 : .81, .055], [.06, x < 0 ? 1.4 : 1.62, .045], '#24241e')
  rod(o, [-.49, 1.4, .065], [.47, 1.65, .065], .032, '#35342c')
  for (const y of [.06, .72]) box(o, [0, y, .062], [.95, .045, .022], '#22231d')
  // Split bamboo tied against the right side.
  for (let i = 0; i < 6; i++) rod(o, [.33 + i * .022, .7 + r() * .2, .07], [.29 + i * .028 + r() * .03, 1.72 + r() * .06, .06], .0065, i % 2 ? '#56544a' : '#7a776a')
}

function shutter(o: T.Group) {
  plate(o, 1.16, 2.5, 0, 1.25, .004, grime('#8c897e', 431))
  for (let y = .09; y < 1.8; y += .055) {
    box(o, [.02, y, .018], [.66, .05, .016], '#8f928e')
    rod(o, [-.31, y + .006, .026], [.35, y + .006, .026], .013, '#b9bcb6')
  }
  box(o, [.02, .045, .035], [.68, .06, .03], '#55564f')
  for (const x of [-.32, .36]) box(o, [x, .93, .03], [.035, 1.86, .045], '#3f403a')
  slab(o, .72, .09, .08, .02, 1.89, .04, '#6b6c64', grime('#9a9b92', 432))
  about(o, 'lane-sign-world-dental', () => slab(o, .92, .38, .04, .06, 2.14, .025, '#b9b4a4', (c, w, h, r) => {
    grime('#e6e1cf', 433, 'rgba(60,40,20,.18)')(c, w, h, r)
    words(c, '\u{4e16}\u{754c}\u{7259}\u{79d1}', w * .18, h * .53, h * .62, '#a5211a', w * .22, false)
  }))
  about(o, 'lane-sign-chan-dentist', () => slab(o, .14, 1.36, .035, .48, 1.2, .025, '#aaa595', (c, w, h, r) => {
    grime('#ddd8c6', 434)(c, w, h, r)
    words(c, '\u{9673}\u{767c}\u{7259}\u{91ab}', w / 2, h * .15, w * .72, '#171512', h * .22)
  }))
  // Expanding gate drawn back to the left: crossed flats between uprights.
  for (let i = 0; i < 6; i++) {
    const x = -.56 + i * .045
    rod(o, [x, .03, .06], [x, 1.82, .06], .0065, i % 2 ? '#c7c4b8' : '#6d6c64')
    if (i < 5) for (let y = .1; y < 1.7; y += .17) {
      rod(o, [x, y, .066], [x + .045, y + .15, .066], .0035, '#b3b0a4')
      rod(o, [x, y + .15, .066], [x + .045, y, .066], .0035, '#87857b')
    }
  }
}

function barredWindow(o: T.Group) {
  plate(o, 1.2, 2.3, 0, 1.15, .004, (c, w, h, r) => {
    grime('#cdc7b5', 441, 'rgba(90,70,40,.16)')(c, w, h, r)
    c.strokeStyle = 'rgba(110,98,76,.4)'; c.lineWidth = 1.5
    for (let y = 0; y < h; y += 27) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke() }
    for (let x = 0; x < w; x += 27) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke() }
    words(c, '\u{5927}\u{4eba}\u{8857}', w * .45, h * .13, h * .085, '#6d2018', w * .23, false)
    for (let i = 0; i < 9; i++) {
      const x = w * (.05 + r() * .6), y = h * (.66 + r() * .12)
      c.fillStyle = 'rgba(232,226,208,.9)'; c.fillRect(x, y, 30 + r() * 30, 34 + r() * 30)
      c.fillStyle = 'rgba(80,40,30,.6)'; for (let k = 0; k < 7; k++) c.fillRect(x + 4, y + 5 + k * 5, 14 + r() * 24, 2)
    }
  })
  slab(o, .76, .66, .012, -.17, 1.5, .012, '#38362e', (c, w, h, r) => {
    c.fillStyle = '#35342c'; c.fillRect(0, 0, w, h)
    for (let i = 0; i < 26; i++) { c.fillStyle = 'rgba(' + (150 + r() * 90 | 0) + ',' + (140 + r() * 80 | 0) + ',120,.25)'; c.fillRect(r() * w, r() * h * .8, 20 + r() * 50, 12 + r() * 50) }
  })
  for (let i = 0; i < 15; i++) rod(o, [-.53 + i * .051, 1.16, .055], [-.53 + i * .051, 1.84, .055], .0075, i % 4 ? '#8d7b66' : '#a3947f')
  for (const y of [1.16, 1.57, 1.84]) box(o, [-.17, y, .05], [.8, .028, .03], '#9c8d77')
  box(o, [-.17, 1.135, .04], [.83, .032, .07], '#8a8270')
  // The door at the right edge.
  about(o, 'lane-sign-neighbours-door', () => slab(o, .27, 1.86, .022, .43, .93, .016, '#77705c', (c, w, h, r) => {
    grime('#a39c83', 442)(c, w, h, r)
    c.strokeStyle = 'rgba(50,45,30,.6)'; c.lineWidth = 3; c.strokeRect(10, 14, w - 20, h * .42); c.strokeRect(10, h * .52, w - 20, h * .42)
    words(c, '\u{8857}\u{574a}\u{4eba}\u{58eb}', w / 2, h * .2, w * .26, '#3a231c')
  }))
  for (const x of [.28, .58]) box(o, [x, .95, .03], [.035, 1.9, .045], '#8d8571')
}

function metalGate(o: T.Group) {
  plate(o, .8, 2.2, 0, 1.1, .004, grime('#8d7c6e', 451))
  slab(o, .34, 2.14, .02, -.22, 1.07, .016, '#4a4c52', (c, w, h, r) => {
    grime('#878a93', 452)(c, w, h, r)
    for (let x = 14; x < w - 8; x += 26) {
      c.fillStyle = 'rgba(30,30,36,.5)'; c.fillRect(x + 11, 0, 3, h)
      for (let y = 30; y < h * .34; y += 22) { c.fillStyle = '#17171c'; c.beginPath(); c.arc(x, y, 7, 0, 7); c.fill(); c.fillStyle = '#878a93'; c.fillRect(x - 7, y - 1.5, 14, 3); c.fillRect(x - 1.5, y - 7, 3, 14) }
    }
    c.fillStyle = '#9a2a1c'; c.fillRect(2, h * .34, 12, 34)
  })
  slab(o, .15, 2.2, .06, .03, 1.1, .03, '#4d3b30', grime('#795a48', 453, 'rgba(30,14,8,.45)', 'rgba(200,170,140,.2)'))
  rod(o, [.135, .28, .06], [.13, 2.2, .06], .024, '#1b1b1e')
  rod(o, [.135, .26, .06], [.135, .46, .06], .033, '#242428')
  wire(o, [[.14, .3, .07], [.19, .1, .075], [.27, .04, .07]], .018, '#1b1b1e')
  wire(o, [[.38, 2.2, .05], [.34, 1.3, .06], [.31, .7, .07], [.22, .3, .075], [.1, .12, .07]], .033, '#141316')
  wire(o, [[.42, 2.2, .03], [.39, 1.1, .05], [.33, .45, .06], [.24, .1, .065]], .022, '#201a20')
  plate(o, .16, .34, .235, .98, .008, (c, w, h) => {
    c.strokeStyle = 'rgba(160,28,20,.92)'; c.lineWidth = w * .17; c.lineCap = 'round'
    c.beginPath(); c.moveTo(w * .14, h * .22); c.lineTo(w * .82, h * .16); c.quadraticCurveTo(w * .4, h * .5, w * .4, h * .9); c.stroke()
  })
  const r = random(454)
  for (let i = 0; i < 34; i++) {
    const b = box(o, [-.34 + r() * .7, .02 + r() * r() * .09, .035 + r() * .05], [.04 + r() * .1, .025 + r() * .05, .03 + r() * .04], ['#2d2a28', '#46403a', '#605a50'][i % 3])
    b.rotation.set(r() * .5, r() * 3, r() * .5)
  }
}

function ironFrames(o: T.Group) {
  plate(o, 1.0, 2.3, 0, 1.15, .004, grime('#14181c', 461, 'rgba(0,0,0,.4)', 'rgba(90,120,140,.2)'))
  const iron = '#1d2a33', edge = '#31434e'
  for (const x of [-.47, -.2, .05, .47]) box(o, [x, 1.08, .045], [.045, 2.16, .05], x === -.2 ? edge : iron)
  for (const y of [.05, .62, 1.72, 2.16]) box(o, [-.2, y, .05], [.55, .05, .04], iron)
  for (let i = 0; i < 9; i++) rod(o, [-.44 + i * .058, .08, .035], [-.44 + i * .058, 2.12, .035], .007, i % 3 ? iron : '#5a3a30')
  about(o, 'lane-sign-keep-clear', () => slab(o, .37, 1.78, .025, .26, .89, .018, '#1b252c', (c, w, h, r) => {
    grime('#3b4a52', 462, 'rgba(10,10,14,.45)', 'rgba(150,80,60,.25)')(c, w, h, r)
    words(c, 'TC2188', w * .53, h * .5, w * .24, '#d5d8d2', 0, false)
    words(c, '\u{8acb}\u{52ff}\u{963b}\u{585e}', w * .2, h * .72, w * .15, '#b9bdb6', w * .2, false)
  }))
  plate(o, .31, 1.74, .26, .9, .033, (c, w, h, r) => {
    for (let i = 0; i < 90; i++) { const x = r() * w, y = r() * h; c.fillStyle = 'rgba(' + (105 + r() * 50 | 0) + ',' + (48 + r() * 24 | 0) + ',24,' + (.35 + r() * .45) + ')'; c.fillRect(x, y, 1 + r() * 4, 6 + r() * r() * 90) }
  })
  for (const x of [.11, .41]) box(o, [x, .9, .05], [.022, 1.76, .03], '#27353d')
  for (const [low, n] of [[1.22, 8], [.12, 6]]) for (let i = 0; i < n; i++) {
    const s = box(o, [.26, low + i * .062, .045], [.29, .022, .03], '#435660'); s.rotation.x = .6
  }
  box(o, [.12, 1.05, .05], [.02, .1, .025], '#7b8287')
  // Rafters and slack cables over the frames.
  const r = random(463)
  for (let i = 0; i < 7; i++) rod(o, [-.5 + r() * .3, 2.14 + r() * .25, .05 + r() * .03], [.2 + r() * .3, 2.2 + r() * .3, .04], .012 + r() * .012, i % 2 ? '#2a3238' : '#52474a')
  for (let i = 0; i < 6; i++) wire(o, [[-.5, 2.2 + r() * .2, .08], [-.1 + r() * .3, 1.95 + r() * .2, .09], [.5, 2.25 + r() * .2, .07]], .005, '#0e1114')
}

function threshold(o: T.Group) {
  // Painted, since the relief is only a few centimetres deep: worn treads climbing into the dark between two walls (P09).
  plate(o, .92, 2.2, 0, 1.1, .004, (c, w, h, r) => {
    grime('#48352a', 472, 'rgba(14,10,6,.5)', 'rgba(170,135,90,.2)')(c, w, h, r)
    const shape = (fill: string, p: number[]) => {
      c.fillStyle = fill; c.beginPath(); c.moveTo(p[0] * w, p[1] * h)
      for (let i = 2; i < p.length; i += 2) c.lineTo(p[i] * w, p[i + 1] * h)
      c.fill()
    }
    const dark = c.createLinearGradient(0, 0, 0, h * .55); dark.addColorStop(0, '#0d0907'); dark.addColorStop(1, 'rgba(40,28,20,0)')
    c.fillStyle = dark; c.fillRect(w * .22, 0, w * .78, h * .55)
    // Each tread is uneven, hollowed in the middle and darker on its riser.
    for (let i = 0; i < 6; i++) {
      const y = .3 + i * .115 + i * i * .004, l = .34 - i * .03, lean = .035 + r() * .02
      shape('#2c2117', [l, y, 1, y - lean, 1, y + .09, l - .02, y + .12])
      shape('rgb(' + [58 + i * 9, 46 + i * 7, 34 + i * 5] + ')', [l, y, l + .2, y - .018 + r() * .014, .72, y - lean * .5 + .014, 1, y - lean, 1, y - lean + .035, .66, y + .038, l - .01, y + .042])
      c.strokeStyle = 'rgba(190,168,132,.4)'; c.lineWidth = 3; c.beginPath(); c.moveTo(l * w, (y + .04) * h)
      for (let k = 1; k <= 8; k++) c.lineTo((l + k * (1 - l) / 8) * w, (y + .038 - lean * k / 8 + r() * .008) * h)
      c.stroke()
      for (let k = 0; k < 90; k++) { c.fillStyle = k % 3 ? 'rgba(28,18,10,.35)' : 'rgba(225,200,155,.22)'; c.fillRect((l + r() * (1 - l)) * w, (y - .02 + r() * .11) * h, 2 + r() * 8, 1 + r() * 4) }
    }
    c.strokeStyle = 'rgba(15,9,5,.85)'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(w * .62, h)
    for (const [x, y] of [[.57, .94], [.6, .9], [.52, .86], [.55, .82]]) c.lineTo(x * w, y * h)
    c.stroke()
    c.fillStyle = 'rgba(190,150,60,.5)'; c.beginPath(); c.ellipse(w * .5, h * .64, w * .06, h * .012, .2, 0, 7); c.fill()
  })
  // The leaning side wall, pale green and rubbed bare.
  plate(o, .34, 2.2, -.3, 1.1, .03, (c, w, h, r) => {
    c.beginPath(); c.moveTo(0, 0); c.lineTo(w * .42, 0); c.lineTo(w * .99, h); c.lineTo(0, h); c.clip()
    grime('#6c6f52', 481, 'rgba(62,48,26,.5)', 'rgba(214,214,180,.3)')(c, w, h, r)
    c.strokeStyle = 'rgba(190,186,150,.55)'; c.lineWidth = 7; c.beginPath(); c.moveTo(w * .41, 0); c.lineTo(w * .98, h); c.stroke()
  })
  slab(o, .9, .075, .05, .01, .04, .03, '#4a3f30', grime('#776650', 473, 'rgba(20,12,6,.5)', 'rgba(215,195,160,.25)'))
  rod(o, [-.46, 1.84, .06], [.1, 1.99, .05], .024, '#8b8472')
  wire(o, [[-.3, 2.1, .05], [-.24, 1.86, .06], [-.3, 1.7, .055], [-.22, 1.55, .05]], .004, '#17130f')
  const r = random(482)
  for (let i = 0; i < 40; i++) box(o, [-.2 + r() * .6, .082, .02 + r() * .035], [.008 + r() * .03, .006, .008 + r() * .02], ['#a2905c', '#b7b09c', '#4a4336'][i % 3]).rotation.y = r() * 3
}

function stairWindow(o: T.Group) {
  plate(o, 1.14, 2.1, 0, 1.2, .004, grime('#d3d1c6', 501, 'rgba(105,90,60,.2)', 'rgba(255,255,250,.3)'))
  const green = grime('#66725a', 502, 'rgba(25,34,20,.4)', 'rgba(190,190,160,.16)')
  const mesh: Paint = (c, w, h) => {
    const g = c.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#f2e6c4'); g.addColorStop(1, '#b59a72')
    c.fillStyle = g; c.fillRect(0, 0, w, h)
    c.strokeStyle = 'rgba(96,80,56,.75)'; c.lineWidth = 2
    for (let x = 0; x < w; x += 9) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke() }
    for (let y = 0; y < h; y += 9) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke() }
  }
  slab(o, .62, 1.3, .02, .17, 1.22, .016, '#4f5a45', green)
  plate(o, .56, .22, .17, 1.73, .03, mesh)
  plate(o, .28, .3, .02, 1.42, .03, mesh)
  for (const x of [-.14, .17, .48]) box(o, [x, 1.22, .04], [.03, 1.32, .025], '#74806a')
  for (const y of [.57, .9, 1.25, 1.6, 1.87]) box(o, [.17, y, .044], [.64, .028, .025], '#6d7862')
  about(o, 'lane-sign-no-littering', () => plate(o, .27, .21, .02, 1.11, .05, (c, w, h, r) => {
    grime('#e2d7b2', 503, 'rgba(120,90,40,.15)')(c, w, h, r)
    for (let i = 0; i < 6; i++) words(c, '\u{5404}\u{4f4f}\u{6236}\u{8acb}\u{52ff}\u{62cb}\u{68c4}', w * .1, h * (.1 + i * .155), h * .11, '#3a3228', w * .11, false)
  }))
  box(o, [.04, 1.83, .06], [.035, .36, .02], '#d8d5c8').rotation.z = .12
  slab(o, .7, .05, .09, .17, 1.91, .045, '#8d8a7c', grime('#a9a596', 504))
  wire(o, [[-.34, 2.25, .06], [-.22, 2.02, .06], [-.2, 1.75, .06], [-.22, 1.2, .06], [-.23, .25, .06]], .017, '#c9c7ba')
  wire(o, [[-.5, .46, .03], [-.2, .42, .045], [.1, .47, .035], [.3, .4, .045], [.55, .45, .03]], .008, '#4a4a36')
  // Coarse cloth hung on a nail.
  const hung = o.children.length
  const cloth = new T.PlaneGeometry(.24, .82, 8, 14), p = cloth.attributes.position
  for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) * (.6 + .4 * (.5 - p.getY(i) / .82)), p.getY(i), Math.sin(p.getX(i) * 70 + p.getY(i) * 5) * .018)
  cloth.computeVertexNormals()
  const c = new T.Mesh(cloth, new T.MeshStandardMaterial({ color: '#b79a5c', roughness: .95, side: T.DoubleSide }))
  c.position.set(-.42, .88, .045); o.add(c)
  wire(o, [[-.52, 1.24, .06], [-.43, 1.34, .07], [-.35, 1.26, .06]], .012, '#7a3426')
  for (const part of o.children.slice(hung)) tag(part, 'lane-hung-cloth')
}

function balconyGrilles(o: T.Group) {
  const teal = '#4c7a70', r = random(511), w = 1.5, low = .9, high = 1.82
  plate(o, w, high - low, 0, (low + high) / 2, .004, (c, W, H, q) => {
    c.fillStyle = '#3b342a'; c.fillRect(0, 0, W, H)
    for (let i = 0; i < 16; i++) { c.fillStyle = ['#a9835c', '#c8bb9c', '#8a5c40', '#d8cfb6', '#5e6a68'][i % 5]; c.fillRect(q() * W, q() * H * .6, 30 + q() * 90, 50 + q() * H * .6) }
    grime('rgba(0,0,0,0)', 512)(c, W, H, q)
  })
  // Washing hung inside, and pots on the ledge.
  const washing = o.children.length
  for (let i = 0; i < 10; i++) {
    const x = -.66 + i * .146 + (r() - .5) * .06, tall = .2 + r() * .24, wide = .09 + r() * .08
    const tone = ['#d9d6cc', '#c8a93a', '#3d4658', '#8a7a62', '#e6e2d8', '#3a2f28'][i % 6]
    // Shirts have shoulders and sleeves; the rest are towels and cloths that sag.
    const s = new T.Shape(), a = wide / 2, shirt = i % 2 === 0
    s.moveTo(-a * .5, 0); s.lineTo(a * .5, 0)
    if (shirt) { s.lineTo(a * 1.3, -tall * .3); s.lineTo(a * .95, -tall * .38); s.lineTo(a * .65, -tall * .28); s.lineTo(a * .8, -tall); s.lineTo(-a * .8, -tall * .95); s.lineTo(-a * .65, -tall * .28); s.lineTo(-a * .95, -tall * .38); s.lineTo(-a * 1.3, -tall * .3) }
    else { s.lineTo(a, -tall * .8); s.quadraticCurveTo(a * .2, -tall * 1.1, -a * .3, -tall * .85); s.lineTo(-a * 1.1, -tall * .95) }
    const cloth = new T.Mesh(new T.ShapeGeometry(s), new T.MeshStandardMaterial({ color: tone, roughness: .95 }))
    cloth.position.set(x, high - .09, .022 + r() * .014); cloth.rotation.z = (r() - .5) * .16; o.add(cloth)
  }
  for (const part of o.children.slice(washing)) tag(part, 'lane-balcony-washing')
  const shelf = o.children.length
  // A shelf crowded with tins, boxes and a red basin.
  box(o, [0, low + .215, .045], [w - .04, .016, .04], '#4a3d2c')
  for (let i = 0; i < 16; i++) {
    const bw = .035 + r() * .07, bh = .03 + r() * .08, x = -.68 + i * .091 + (r() - .5) * .03
    box(o, [x, low + .02 + bh / 2 + (i % 3 ? 0 : .205), .035 + r() * .012], [bw, bh, .028], ['#6d5a40', '#9a9a90', '#7c3428', '#c4b48c', '#3f4a48'][i % 5]).rotation.z = (r() - .5) * .25
  }
  for (const part of o.children.slice(shelf)) tag(part, 'lane-balcony-shelf')
  rod(o, [-.7, high - .08, .035], [.7, high - .1, .035], .005, '#2b2a26')
  const pots = o.children.length
  for (let i = 0; i < 6; i++) {
    const x = -.45 + i * .17 + r() * .04
    const pot = new T.Mesh(new T.CylinderGeometry(.035, .026, .065, 10), new T.MeshStandardMaterial({ color: i % 3 ? '#a3553f' : '#b9b6a8', roughness: .85 }))
    pot.position.set(x, low + .26, .04); o.add(pot)
    for (let k = 0; k < 6; k++) box(o, [x + (r() - .5) * .08, low + .31 + r() * .06, .04], [.022, .03, .012], '#3f5a2e').rotation.z = r() * 3
  }
  for (const part of o.children.slice(pots)) tag(part, 'lane-balcony-pots')
  for (let i = 0; i <= 16; i++) rod(o, [-w / 2 + i * w / 16, low, .065], [-w / 2 + i * w / 16, high, .065], i % 4 ? .0055 : .012, teal)
  for (const y of [low, low + .22, high - .22, high]) box(o, [0, y, .068], [w + .02, .022, .016], teal)
  // Curled ornament along the upper and lower panels.
  for (let i = 0; i < 16; i++) for (const y of [low + .11, high - .11]) {
    const x = -w / 2 + (i + .5) * w / 16
    // Two curls meeting at a point make the heart-shaped scroll of the photo.
    const up = y > (low + high) / 2 ? 1 : -1
    for (const s of [-1, 1]) wire(o, [[x, y - up * .06, .072], [x + s * .036, y - up * .005, .072], [x + s * .028, y + up * .035, .072], [x + s * .006, y + up * .03, .072], [x + s * .009, y + up * .008, .072]], .0036, '#8a7a62')
  }
  slab(o, w + .08, .05, .09, 0, low - .03, .045, '#35403a', grime('#4f5a50', 513))
  // Corrugated hood.
  const hood = o.children.length
  for (let i = 0; i < 40; i++) {
    const x = -w / 2 - .03 + i * (w + .06) / 39
    rod(o, [x, high + .11, .012], [x, high + .03, .11], .016, i % 2 ? '#6f665a' : '#8d8474')
  }
  for (const part of o.children.slice(hood)) tag(part, 'lane-balcony-hood')
}

// Where the approach wall stands: it leans as the passage turns toward the road.
const lean = Math.atan((points[0].x - points[1].x) / (points[0].z - points[1].z))
const passage = (side: number, z: number) => ({ x: centerAt(z) + side * gateHalfWidth, yaw: lean })
const flat = (x: number) => ({ x, yaw: 0 })

export const surfaceSpots = {
  sheetDoor: { side: -1, z: -10.4, wall: flat(-.87), build: sheetDoor },
  panelDoor: { side: -1, z: northExit - 4, wall: passage(-1, northExit - 4), build: panelDoor },
  shutter: { side: -1, z: -12, wall: flat(-1.5), build: shutter },
  barredWindow: { side: 1, z: -12, wall: flat(1.5), build: barredWindow },
  stairWindow: { side: -1, z: northExit - .75, wall: passage(-1, northExit - .75), build: stairWindow },
  threshold: { side: 1, z: northExit - .8, wall: passage(1, northExit - .8), build: threshold },
  metalGate: { side: 1, z: northExit - 2.1, wall: passage(1, northExit - 2.1), build: metalGate },
  lattice: { side: -1, z: northExit - 2.5, wall: passage(-1, northExit - 2.5), build: lattice },
  ironFrames: { side: 1, z: northExit - 7.7, wall: passage(1, northExit - 7.7), build: ironFrames },
  balcony: { side: 1, z: northExit - 9, wall: passage(1, northExit - 9), build: balconyGrilles },
}

const surfaceIds: Record<keyof typeof surfaceSpots, string> = {
  sheetDoor: 'lane-door-sheet', panelDoor: 'lane-door-panel', shutter: 'lane-dentist-shutter', barredWindow: 'lane-window-scraps',
  stairWindow: 'lane-stair-window', threshold: 'lane-stair-threshold', metalGate: 'lane-gate-metal', lattice: 'lane-lattice',
  ironFrames: 'lane-iron-frames', balcony: 'lane-balcony-grille',
}

// Squashes a relief so nothing stands more than a few centimetres off its wall.
export function flush(o: T.Group, most = .045) {
  o.updateMatrixWorld(true)
  const front = new T.Box3().setFromObject(o).max.z - o.position.z
  if (front > most) o.scale.z *= most / front
}

export function laneSurfaces(g: T.Group) {
  for (const [name, s] of Object.entries(surfaceSpots)) {
    const o = new T.Group(), out = -s.side
    const relief = new T.Group()
    s.build(relief)
    flush(relief)
    o.add(relief)
    // The approach leaves its plain door out behind each relief, so this sits on the wall itself.
    o.position.set(s.wall.x + out * .004, 0, s.z)
    o.rotation.y = out * Math.PI / 2 + s.wall.yaw
    g.add(tag(o, surfaceIds[name as keyof typeof surfaceSpots]))
  }
}
