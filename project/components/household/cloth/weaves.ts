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

// Slanted satin stitches run from a narrow spine to the two sides of a pointed leaf.
function leaf(c: Pen, length: number, breadth: number) {
  for (let i = 1; i < 16; i++) {
    const t = i / 16, reach = breadth * Math.sin(Math.PI * t) ** .8
    for (const side of [-1, 1]) line(c, 4, length * t - 6, 0, length * t + 5, side * reach)
  }
  line(c, 4, 0, 0, length, 0)
}

// Cord around an open eye, with stitches fanning out towards the petal tip.
function petal(c: Pen, size: number) {
  const outline = () => {
    c.moveTo(12, 0)
    c.bezierCurveTo(29, -12, 68, -43, 85, -12)
    c.quadraticCurveTo(92, 0, 85, 12)
    c.bezierCurveTo(68, 43, 29, 12, 12, 0)
  }
  c.save()
  c.scale(size / 82, size / 82)
  for (let i = 0; i < 26; i++) {
    const a = turn * i / 26, u = Math.cos(a), v = Math.sin(a)
    line(c, 4, 52 + 18 * u, 7 * v, 52 + 34 * u, (21 + 6 * u) * v)
  }
  thread(c, 5, outline)
  thread(c, 3, () => c.ellipse(52, 0, 18, 7, 0, 0, turn))
  c.restore()
}

function bloom(c: Pen, x: number, y: number, size: number) {
  c.save()
  c.translate(x, y)
  for (const a of [2.4, 4.3]) {
    c.save()
    c.rotate(a)
    line(c, 5, 0, 0, size, 0)
    c.translate(size * .94, 0)
    leaf(c, size * 1.23, size * .3)
    c.restore()
  }
  for (let k = 0; k < 6; k++) {
    petal(c, size)
    c.rotate(turn / 6)
  }
  ring(c, 5, 0, 0, 21)
  for (let k = 0; k < 10; k++) {
    ring(c, 3, 15, 0, 4.5)
    c.rotate(turn / 10)
  }
  ring(c, 5, 0, 0, 9)
  c.restore()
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
    for (let k = 0; k < 6; k++) {
      const a = turn * k / 6
      thread(c, 5, () => c.ellipse(x + Math.cos(a) * 22, y + Math.sin(a) * 22, 17, 9, a, 0, turn))
    }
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
    for (let k = 1; k < 12; k++) {
      const a = Math.PI * k / 12
      line(c, 4, x + 15 * Math.cos(a), 34, x + r * Math.cos(a), 40 + r * Math.sin(a))
      ring(c, 3, x + 49 * Math.cos(a), 40 + 49 * Math.sin(a), 5)
    }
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

// Open knit. The feet of each loop tuck into the head of the stitch below it.
// Repeat the same tension across the top and bottom of the tile.
function knit(c: Pen, w: number, h: number) {
  const r = random(83), column = w / 7, row = h / 8
  // The last eyelet column crosses the left edge too.
  for (let i = -1; i < 7; i++) {
    const tension = Array.from({ length: 8 }, () => r() * 2 - 1)
    const x = (i + .5) * column
    for (let j = 8; j >= -1; j--) {
      const y = j * row, pull = tension[(j + 8) % 8]
      if (i === -1 || i === 3 || i === 6) {
        const span = (j % 2 ? 1 : -1) * column * .67
        thread(c, 7, () => {
          c.moveTo(x + span, y)
          c.bezierCurveTo(x + span, y + 12, x - span, y + row - 12, x - span, y + row)
        })
        continue
      }
      const width = 14 + pull
      thread(c, width, () => {
        c.moveTo(x - 4, y + row + 4)
        c.bezierCurveTo(x - 4, y + 21, x - 24, y - 3, x + pull, y - 3)
        c.bezierCurveTo(x + 24, y - 3, x + 4, y + 21, x + 4, y + row + 4)
      })
      // Short diagonal plies follow the two legs of the stitch.
      c.strokeStyle = high(110)
      c.lineWidth = 1.6
      c.beginPath()
      for (const side of [-1, 1]) for (let k = 0; k < 5; k++) {
        const u = x + side * (12 - k * 1.6), v = y + 6 + k * 5.5
        c.moveTo(u - 3, v + 2)
        c.lineTo(u + 3, v - 2)
      }
      c.stroke()
    }
  }
}

// The knotted cotton mesh of a string vest.
function string(c: Pen, w: number, h: number) {
  const mesh = w / 4
  net(c, w, h, mesh, 13)
  for (let j = 0; j <= 8; j++) for (let i = 0; i <= 4; i++) oval(c, i * mesh + (j % 2) * mesh / 2, j * h / 8, 8, 9, 0, high(200))
}

// Loose plain weave. Lift alternate warp threads over the weft at each crossing.
function gauze(c: Pen, w: number, h: number) {
  const r = random(29)
  const strands = (span: number) => Array.from({ length: 16 }, (_, k) => ({
    at: (k + .5) * span / 16 + (r() - .5) * 4,
    width: 3.4 + r() * 1.2,
    bow: (r() - .5) * 4
  }))
  const warp = strands(w), weft = strands(h)
  const bend = (t: number) => Math.sin(Math.PI * t) ** 2
  for (const a of warp) {
    const path = [a.at, 0]
    for (const b of weft) path.push(a.at + a.bow * bend(b.at / h), b.at)
    line(c, a.width, ...path, a.at, h)
  }
  for (const b of weft) {
    const path = [0, b.at]
    for (const a of warp) path.push(a.at, b.at + b.bow * bend(a.at / w))
    line(c, b.width, ...path, w, b.at)
  }
  for (const [i, a] of warp.entries()) for (const [j, b] of weft.entries()) {
    if ((i + j) % 2) continue
    const x = a.at + a.bow * bend(b.at / h), y = b.at + b.bow * bend(a.at / w)
    line(c, a.width, x, y - 4, x, y + 4)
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
