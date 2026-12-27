// The thread patterns of the see-through cloths, painted once each and tiled. Red is how high a thread stands
// (its round side and twist, used for shade and relief) and green is where there is thread at all, so a hole is
// black. Nothing here is a photograph: every pattern is inferred from the common cloths of the period.
import { random } from '../../../../engine/objects'

export type Weave = 'lace' | 'hem' | 'crochet' | 'doily' | 'knit' | 'string' | 'gauze' | 'thin'
type Pen = CanvasRenderingContext2D
type Pattern = {
  // Pixels of one tile, and its size in metres. A doily is not tiled: its picture covers the whole disc.
  w: number, h: number, wide: number, high: number, paint: (c: Pen, w: number, h: number) => void
}

const high = (v: number) => `rgb(${v},255,0)`
const hole = '#000'
const turn = Math.PI * 2

// One thread along a path: its flanks, then its crown.
function thread(c: Pen, width: number, path: () => void) {
  c.lineCap = c.lineJoin = 'round'
  for (const [share, tone] of [[1, 150], [.45, 235]]) {
    c.strokeStyle = high(tone)
    c.lineWidth = width * share
    c.beginPath(); path(); c.stroke()
  }
}
const line = (c: Pen, width: number, ...p: number[]) => thread(c, width, () => {
  c.moveTo(p[0], p[1])
  for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1])
})
const ring = (c: Pen, width: number, x: number, y: number, r: number) => thread(c, width, () => c.arc(x, y, r, 0, turn))
const oval = (c: Pen, x: number, y: number, rx: number, ry: number, angle: number, tone: string) => {
  c.fillStyle = tone
  c.beginPath(); c.ellipse(x, y, rx, ry, angle, 0, turn); c.fill()
}
// Draws at a place and again across each edge, so the tile repeats without a cut motif.
function wrapped(w: number, h: number, x: number, y: number, draw: (x: number, y: number) => void) {
  for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]) draw(x + dx, y + dy)
}
// The fine diamond net that lace flowers are worked on.
function net(c: Pen, w: number, h: number, mesh: number, width: number) {
  for (let x = -h; x <= w + h; x += mesh) {
    line(c, width, x, 0, x + h, h)
    line(c, width, x, 0, x - h, h)
  }
}

// A woven flower: a corded outline, six petals with eyelets, two leaves and a sprig.
function bloom(c: Pen, x: number, y: number, size: number) {
  for (let k = 0; k < 2; k++) {
    const a = 2.4 + k * 1.9, lx = x + Math.cos(a) * size * 1.55, ly = y + Math.sin(a) * size * 1.55
    oval(c, lx, ly, size * .66, size * .3, a, high(150))
    line(c, 4, x, y, lx + Math.cos(a) * size * .5, ly + Math.sin(a) * size * .5)
  }
  for (let k = 0; k < 6; k++) {
    const a = turn * k / 6, px = x + Math.cos(a) * size * .62, py = y + Math.sin(a) * size * .62
    oval(c, px, py, size * .5, size * .36, a, high(165))
    thread(c, 5, () => c.ellipse(px, py, size * .5, size * .36, a, 0, turn))
    for (let d = 0; d < 3; d++) oval(c, px + Math.cos(a) * size * (d - 1) * .17, py + Math.sin(a) * size * (d - 1) * .17, 3, 3, 0, hole)
  }
  oval(c, x, y, size * .3, size * .3, 0, high(190))
  ring(c, 5, x, y, size * .3)
  for (let k = 0; k < 7; k++) oval(c, x + Math.cos(k) * size * .15, y + Math.sin(k) * size * .15, 2.5, 2.5, 0, hole)
}
function lace(c: Pen, w: number, h: number) {
  net(c, w, h, 16, 2.6)
  // A trailing stem joins one flower to the next, with a row of picots along it.
  wrapped(w, h, 0, 0, (x, y) => {
    thread(c, 7, () => { c.moveTo(x + 128, y + 128); c.bezierCurveTo(x + 280, y + 130, x + 230, y + 390, x + 384, y + 384) })
    thread(c, 5, () => { c.moveTo(x + 384, y + 384); c.bezierCurveTo(x + 400, y + 500, x + 620, y + 500, x + 640, y + 640) })
    for (const [dx, dy] of [[210, 165], [248, 235], [270, 310], [315, 368], [445, 455], [560, 510]]) ring(c, 3, x + dx + 9, y + dy - 9, 7)
  })
  wrapped(w, h, w * .25, h * .25, (x, y) => bloom(c, x, y, 82))
  wrapped(w, h, w * .75, h * .75, (x, y) => bloom(c, x, y, 82))
  for (const [u, v] of [[.76, .24], [.24, .76]]) wrapped(w, h, w * u, h * v, (x, y) => {
    for (let k = 0; k < 6; k++) oval(c, x + Math.cos(turn * k / 6) * 22, y + Math.sin(turn * k / 6) * 22, 17, 10, turn * k / 6, high(160))
    ring(c, 5, x, y, 10)
    for (let k = 0; k < 14; k++) ring(c, 3, x + Math.cos(turn * k / 14) * 52, y + Math.sin(turn * k / 14) * 52, 8)
  })
}

// The scalloped edge sewn along the bottom of a net: a band of eyelets, then half rounds with their picots.
function hem(c: Pen, w: number, h: number) {
  net(c, w, h * .55, 16, 2.6)
  for (const y of [5, 30]) line(c, 7, 0, y, w, y)
  for (let x = 8; x < w; x += 16) ring(c, 3, x, 17, 6)
  for (const x of [0, w / 2, w]) {
    const r = w / 4
    oval(c, x, 40, r * .8, r * .55, 0, high(150))
    for (let d = -1; d <= 1; d++) oval(c, x + d * 14, 52, 4, 6, 0, hole)
    thread(c, 8, () => c.arc(x, 40, r, 0, Math.PI))
    for (let k = 1; k < 8; k++) ring(c, 3.5, x + Math.cos(Math.PI * k / 8) * (r + 7), 40 + Math.sin(Math.PI * k / 8) * (r + 7), 4.5)
  }
}

// A square crochet motif: a wheel of petals in a ring of chain loops, joined to its neighbours at the corners.
function crochet(c: Pen, w: number, h: number) {
  const x = w / 2, y = h / 2
  for (let k = 0; k < 8; k++) {
    const a = turn * k / 8
    thread(c, 9, () => c.ellipse(x + Math.cos(a) * 36, y + Math.sin(a) * 36, 26, 12, a, 0, turn))
  }
  ring(c, 14, x, y, 10)
  ring(c, 9, x, y, 68)
  for (let k = 0; k < 16; k++) {
    const a = turn * (k + .5) / 16
    ring(c, 7, x + Math.cos(a) * 84, y + Math.sin(a) * 84, 14)
  }
  ring(c, 8, x, y, 100)
  wrapped(w, h, 0, 0, (cx, cy) => {
    ring(c, 9, cx, cy, 26)
    for (let k = 0; k < 4; k++) line(c, 9, cx, cy, cx + Math.cos(turn * (k + .5) / 4) * 82, cy + Math.sin(turn * (k + .5) / 4) * 82)
  })
  for (const [u, v] of [[0, y], [x, 0], [w, y], [x, h]]) line(c, 9, u, v, u + (x - u) * .24, v + (y - v) * .24)
}

// A round doily: rings, spokes and fans out to a scalloped rim.
function doily(c: Pen, w: number) {
  const m = w / 2
  const at = (a: number, r: number) => [m + Math.cos(a) * r * m, m + Math.sin(a) * r * m] as const
  for (const r of [.08, .2, .42, .47, .7, .75]) ring(c, 6, m, m, r * m)
  for (let k = 0; k < 12; k++) {
    const a = turn * k / 12
    thread(c, 6, () => c.ellipse(...at(a, .31), m * .1, m * .045, a, 0, turn))
  }
  for (let k = 0; k < 36; k++) line(c, 5, ...at(turn * k / 36, .47), ...at(turn * (k + .5) / 36, .7), ...at(turn * (k + 1) / 36, .47))
  for (let k = 0; k < 18; k++) {
    const a = turn * k / 18, [x, y] = at(a, .84)
    for (let j = -3; j <= 3; j++) line(c, 4.5, ...at(a, .75), ...at(a + j * .042, .93 - Math.abs(j) * .008))
    ring(c, 4, x, y, m * .035)
    thread(c, 7, () => c.arc(...at(a, .9), m * .085, a - 1.5, a + 1.5))
  }
}

// Open knit: ribs of V stitches in thick wool, and a ladder of eyelets every third rib.
function knit(c: Pen, w: number, h: number) {
  const r = random(83), column = w / 7, row = h / 8
  for (let i = 0; i < 7; i++) for (let j = -1; j <= 8; j++) {
    const x = (i + .5) * column, y = j * row, lace = i % 7 === 3 || i % 7 === 6
    if (lace) {
      // Two strands twisted round, leaving a hole in every other row.
      line(c, 6, x + (j % 2 ? 1 : -1) * column * .55, y, x - (j % 2 ? 1 : -1) * column * .55, y + row)
    } else for (const s of [-1, 1]) {
      const fat = column * (.24 + r() * .04)
      oval(c, x + s * column * .244, y + row * .6, row * .66, fat, -s * 1.05, high(150))
      oval(c, x + s * column * .244, y + row * .6, row * .44, fat * .45, -s * 1.05, high(232))
    }
  }
}

// The knotted cotton mesh of a string vest.
function string(c: Pen, w: number, h: number) {
  const mesh = w / 4
  net(c, w, h, mesh, 13)
  for (let j = 0; j <= 8; j++) for (let i = 0; i <= 4; i++) oval(c, i * mesh + (j % 2) * mesh / 2, j * h / 8, 8, 9, 0, high(200))
}

// Gauze and mosquito net: single threads, never quite evenly spaced.
function gauze(c: Pen, w: number, h: number) {
  const r = random(29)
  for (let k = 0; k < 16; k++) {
    const at = (k + .5) * w / 16 + (r() - .5) * 4
    line(c, 3.4 + r() * 1.2, at, 0, at + (r() - .5) * 2, h / 2, at, h)
    const up = (k + .5) * h / 16 + (r() - .5) * 4
    line(c, 3.4 + r() * 1.2, 0, up, w / 2, up + (r() - .5) * 2, w, up)
  }
}

// Old thin cotton: a close weave, opened into tiny gaps where washing has worn it, with a few real holes.
function thin(c: Pen, w: number, h: number) {
  const r = random(47)
  c.fillStyle = high(160)
  c.fillRect(0, 0, w, h)
  for (let y = 0; y < h; y += 4) { c.fillStyle = high(150 + r() * 90); c.fillRect(0, y, w, 2) }
  for (let x = 0; x < w; x += 4) { c.fillStyle = `rgba(230,255,0,${r() * .5})`; c.fillRect(x, 0, 2, h) }
  c.fillStyle = hole
  for (let k = 0; k < 7; k++) {
    const u = r() * w, v = r() * h, size = 18 + r() * 34
    for (let y = 0; y < size * 2; y += 4) for (let x = 0; x < size * 2; x += 4) {
      const far = Math.hypot(x - size, y - size) / size
      if (far < 1 && r() > far) wrapped(w, h, u + x - size, v + y - size, (a, b) => c.fillRect(a & ~3, b & ~3, 2, 2))
    }
  }
}

export const weaves: Record<Weave, Pattern> = {
  lace: { w: 512, h: 512, wide: .22, high: .22, paint: lace },
  hem: { w: 256, h: 128, wide: .1, high: .05, paint: hem },
  crochet: { w: 256, h: 256, wide: .085, high: .085, paint: crochet },
  doily: { w: 512, h: 512, wide: 1, high: 1, paint: doily },
  knit: { w: 256, h: 256, wide: .05, high: .056, paint: knit },
  string: { w: 256, h: 256, wide: .036, high: .044, paint: string },
  gauze: { w: 256, h: 256, wide: .034, high: .034, paint: gauze },
  thin: { w: 256, h: 256, wide: .16, high: .16, paint: thin },
}
