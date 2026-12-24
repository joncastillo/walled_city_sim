import * as T from 'three'
import { random } from '../../../../../../engine/objects'
import { canvasMap } from '../../../../../../materials/canvas-map'
import type { Rect } from './lot-7-kit'
import { blotch, speckle, streaks } from './lot-7-paint'

// The painted surfaces of the roofs: corrugated iron, weathered boards, galvanised tank plate, chicken wire and a
// small sheet of leaves and tin labels. Each is drawn pale so a tint on the part gives its colour.
// Iron, plain matt and cloth come from lot-7-paint.ts, so the roofs share those materials with the fronts below.
const made = new Map<string, T.Material>()
const once = <M extends T.Material>(key: string, make: () => M) => (made.get(key) ?? made.set(key, make()).get(key)) as M

// Corrugated iron: eight waves across the picture (0.608 m at the 76 mm pitch) and one 2 m sheet top to bottom.
export const TIN = { wide: .608, long: 2 }
export const tin = () => once('roof-tin', () => {
  // 512 across and 1024 down: 840 dots a metre across the waves and 512 down the sheet, so rust keeps its edge
  // at arm's length.
  const W = 512, H = 1024, r = random(4101)
  // A round-edged spot. Every mark on the sheet is built from these, so nothing has a square corner.
  const spot = (c: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, turn = 0) => {
    for (const dx of [-W, 0, W]) { c.beginPath(); c.ellipse(x + dx, y, rx, ry, turn, 0, 7); c.fill() }
  }
  const map = canvasMap(W, H, c => {
    c.fillStyle = '#dedbd0'; c.fillRect(0, 0, W, H)
    blotch(c, W, H, 11, 110, 140, .1)
    // Zinc spangle: the faint flakes of a galvanised coat, a little lighter or darker than the sheet.
    for (let i = 0; i < 2600; i++) {
      c.fillStyle = r() < .5 ? 'rgba(255,255,255,' + (.03 + r() * .06) + ')' : 'rgba(60,64,66,' + (.03 + r() * .06) + ')'
      spot(c, r() * W, r() * H, 2 + r() * 5, 2 + r() * 6, r() * 3)
    }
    // Light on each crest and shade in each trough.
    for (let x = 0; x < W; x++) {
      const v = Math.cos(x / 64 * 2 * Math.PI)
      c.fillStyle = v > 0 ? 'rgba(255,255,255,' + v * .22 + ')' : 'rgba(18,20,22,' + -v * .36 + ')'
      c.fillRect(x, 0, 1, H)
    }
    // Rust in ragged patches, thickest toward the foot where the sheet stays wet. Each patch is a pale bloom,
    // then many small spots that crowd toward its middle, then a few dark pits where the iron is eaten.
    for (let i = 0; i < 40; i++) {
      const cx = r() * W, cy = H - r() * r() * H, spread = 6 + r() * r() * 90
      c.fillStyle = 'rgba(150,92,48,.07)'
      for (let j = 0; j < 5; j++) spot(c, cx + (r() - .5) * spread * .5, cy + (r() - .5) * spread, spread * (.3 + r() * .4), spread * (.7 + r() * .8))
      for (let j = 0; j < 150; j++) {
        const a = r() * 6.283, far = r() * r(), x = cx + Math.cos(a) * far * spread, y = cy + Math.sin(a) * far * spread * 2.6
        c.fillStyle = 'rgba(' + (100 + r() * 56) + ',' + (46 + r() * 30) + ',' + (18 + r() * 12) + ',' + (.16 + r() * .34) * (1 - far * .6) + ')'
        spot(c, x, y, .8 + r() * 3.2, 1.2 + r() * 7, (r() - .5) * .5)
      }
      c.fillStyle = 'rgba(58,30,18,.5)'
      for (let j = 0; j < 9; j++) spot(c, cx + (r() - .5) * spread * .4, cy + (r() - .5) * spread, .6 + r() * 1.6, .8 + r() * 2.4)
    }
    streaks(c, W, H, 12, 70, '116,60,26', 0, 16, 860, .45)
    streaks(c, W, H, 13, 46, '40,38,32', 0, 12, 600, .32)
    // The nailing line half way down: roofing nails on every other crest, each with its run of rust.
    streaks(c, W, H, 14, 30, '110,56,24', 512, 6, 440, .5)
    for (let x = 0; x < W; x += 128) for (const y of [28, 516]) {
      const halo = c.createRadialGradient(x + 2, y + 3, 1, x + 2, y + 3, 9); halo.addColorStop(0, 'rgba(96,48,22,.75)'); halo.addColorStop(1, 'rgba(96,48,22,0)')
      c.fillStyle = halo; spot(c, x + 2, y + 3, 9, 12)
      c.fillStyle = '#4c4944'; spot(c, x + 2, y, 3.4, 5)
      c.fillStyle = 'rgba(210,206,196,.5)'; spot(c, x + 1.2, y - 1.6, 1.2, 1.6)
    }
    const foot = c.createLinearGradient(0, H - 200, 0, H); foot.addColorStop(0, 'rgba(98,50,24,0)'); foot.addColorStop(1, 'rgba(98,50,24,.5)')
    c.fillStyle = foot; c.fillRect(0, H - 200, W, 200)
    // The cut foot is ragged with rust, and grit lies along the top lap.
    for (let i = 0; i < 260; i++) { c.fillStyle = 'rgba(' + (70 + r() * 40) + ',' + (34 + r() * 20) + ',18,' + (.3 + r() * .4) + ')'; spot(c, r() * W, H - r() * r() * 26, 1 + r() * 3, 1 + r() * 5) }
    for (let i = 0; i < 1400; i++) { c.fillStyle = 'rgba(40,36,30,' + (.08 + r() * .16) + ')'; spot(c, r() * W, r() * H, .5 + r() * .9, .6 + r() * 1.4) }
  })
  return new T.MeshStandardMaterial({ map, roughness: .7, metalness: .3, vertexColors: true, side: T.DoubleSide })
})

// Upright boards, six to the picture (0.9 m), 2 m long: grey weathered grain, dark gaps, nails top and bottom.
export const BOARDS = { wide: .9, long: 2 }
export const boards = () => once('roof-boards', () => {
  const S = 512, r = random(4201)
  const map = canvasMap(S, S, c => {
    for (let b = 0; b < 6; b++) {
      const x = b * S / 6, w = S / 6, v = 196 + Math.floor(r() * 44)
      c.fillStyle = 'rgb(' + v + ',' + (v - 4) + ',' + (v - 12) + ')'; c.fillRect(x, 0, w, S)
      for (let i = 0; i < 70; i++) { c.fillStyle = 'rgba(52,44,34,' + (.04 + r() * .16) + ')'; c.fillRect(x + r() * w, r() * S, 1 + r() * 1.6, 30 + r() * 200) }
      // A knot or two.
      for (let i = 0; i < 2; i++) if (r() < .6) { c.fillStyle = 'rgba(58,44,30,.55)'; c.beginPath(); c.ellipse(x + 12 + r() * (w - 24), r() * S, 4 + r() * 4, 7 + r() * 8, 0, 0, 7); c.fill() }
      c.fillStyle = 'rgba(16,14,12,.9)'; c.fillRect(x, 0, 2.5, S)
      c.fillStyle = 'rgba(255,250,236,.25)'; c.fillRect(x + 2.5, 0, 1.5, S)
      for (const y of [22, S / 2 + 6, S - 24]) for (const dx of [.28, .72]) {
        c.fillStyle = 'rgba(110,58,28,.5)'; c.fillRect(x + w * dx - 1, y, 3, 20)
        c.fillStyle = '#3c3630'; c.beginPath(); c.arc(x + w * dx, y, 2.6, 0, 7); c.fill()
      }
    }
    streaks(c, S, S, 21, 50, '34,34,28', 0, 10, 420, .3)
    const foot = c.createLinearGradient(0, S - 90, 0, S); foot.addColorStop(0, 'rgba(40,44,34,0)'); foot.addColorStop(1, 'rgba(40,44,34,.5)')
    c.fillStyle = foot; c.fillRect(0, S - 90, S, 90)
    speckle(c, S, S, 22, 4000, .18, .1)
  })
  return new T.MeshStandardMaterial({ map, roughness: .93, vertexColors: true, side: T.DoubleSide })
})

// Galvanised tank plate: one riveted panel (0.6 m square) to the picture, lime and rust under each seam.
export const galv = () => once('roof-galv', () => {
  const S = 256, r = random(4301)
  const map = canvasMap(S, S, c => {
    c.fillStyle = '#d8d9d4'; c.fillRect(0, 0, S, S)
    // The spangle of the zinc: pale and dark flakes.
    for (let i = 0; i < 900; i++) { c.fillStyle = r() < .5 ? 'rgba(255,255,255,' + r() * .16 + ')' : 'rgba(60,66,70,' + r() * .14 + ')'; c.fillRect(r() * S, r() * S, 3 + r() * 9, 2 + r() * 6) }
    blotch(c, S, S, 31, 30, 70, .1)
    streaks(c, S, S, 32, 26, '226,224,210', 6, 8, 200, .4)
    streaks(c, S, S, 33, 22, '122,62,26', 6, 8, 230, .5)
    c.fillStyle = 'rgba(40,40,38,.5)'; c.fillRect(0, 0, S, 3); c.fillRect(0, 0, 3, S)
    c.fillStyle = 'rgba(255,255,255,.3)'; c.fillRect(0, 9, S, 1.5); c.fillRect(9, 0, 1.5, S)
    for (let i = 0; i < S; i += 21) for (const [x, y] of [[i + 10, 5], [5, i + 10]]) {
      c.fillStyle = 'rgba(100,52,24,.55)'; c.fillRect(x - 1.5, y, 3, 11)
      c.fillStyle = '#8f908a'; c.beginPath(); c.arc(x, y, 2.8, 0, 7); c.fill()
      c.fillStyle = 'rgba(255,255,255,.6)'; c.fillRect(x - 1.4, y - 1.6, 1.6, 1.2)
    }
    speckle(c, S, S, 34, 1600, .2, .12)
  })
  return new T.MeshStandardMaterial({ map, roughness: .5, metalness: .45, vertexColors: true })
})

// Chicken wire for the pigeon loft: 25 mm hexagons, eight to the picture (0.2 m). Open between the wires.
export const NET = .2
export const netting = () => once('roof-net', () => {
  const S = 128
  const map = canvasMap(S, S, c => {
    c.clearRect(0, 0, S, S)
    c.strokeStyle = '#b9b6aa'; c.lineWidth = 1.7
    const w = S / 8, h = S / 4
    for (let row = -1; row < 5; row++) for (let col = -1; col < 9; col++) {
      const x = col * w + (row % 2 ? w / 2 : 0), y = row * h
      c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + h * .34); c.lineTo(x + w / 2, y + h); c.moveTo(x, y + h * .34); c.lineTo(x - w / 2, y + h); c.stroke()
    }
  })
  map.magFilter = T.LinearFilter
  return new T.MeshStandardMaterial({ map, alphaTest: .35, roughness: .6, metalness: .4, vertexColors: true, side: T.DoubleSide })
})

// One small sheet for cut-out leaves and the faces of old tins. Cells are [left, top, right, bottom].
export const CELL: Record<'broad' | 'blades' | 'bush' | 'kerosene' | 'biscuit' | 'oil' | 'bare', Rect> = {
  broad: [0, 0, .5, .5], blades: [.5, 0, 1, .5], bush: [0, .5, .5, 1],
  kerosene: [.5, .5, .75, .75], biscuit: [.75, .5, 1, .75], oil: [.5, .75, .75, 1], bare: [.75, .75, 1, 1],
}
export const bits = () => once('roof-bits', () => {
  const S = 512, r = random(4401)
  const map = canvasMap(S, S, c => {
    c.clearRect(0, 0, S, S)
    const leaf = (x: number, y: number, long: number, wide: number, turn: number, tone: number) => {
      c.save(); c.translate(x, y); c.rotate(turn)
      c.fillStyle = 'rgb(' + Math.floor(150 * tone) + ',' + Math.floor(196 * tone) + ',' + Math.floor(120 * tone) + ')'
      c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(wide, -long * .5, 0, -long); c.quadraticCurveTo(-wide, -long * .5, 0, 0); c.fill()
      c.strokeStyle = 'rgba(230,240,200,.5)'; c.lineWidth = 1; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -long * .9); c.stroke()
      c.restore()
    }
    // Broad leaves on stems from the foot of the cell: a rubber plant or money plant.
    for (let i = 0; i < 46; i++) {
      const t = r() * 2 - 1, reach = 40 + r() * 170, x = 128 + t * reach * .5, y = 250 - reach * (1 - Math.abs(t) * .35)
      c.strokeStyle = '#6c7a4a'; c.lineWidth = 2; c.beginPath(); c.moveTo(128 + t * 8, 256); c.quadraticCurveTo(128 + t * 20, y + 40, x, y); c.stroke()
      leaf(x, y, 34 + r() * 30, 13 + r() * 9, t * 1.1 + (r() - .5) * .8, .62 + r() * .4)
    }
    // Blades: spring onions and chives, grown in tins on every roof.
    for (let i = 0; i < 70; i++) {
      const x0 = 384 + (r() - .5) * 70, lean = (r() - .5) * 150, high = 90 + r() * 150, tone = .6 + r() * .4
      c.strokeStyle = 'rgb(' + Math.floor(128 * tone) + ',' + Math.floor(190 * tone) + ',' + Math.floor(104 * tone) + ')'; c.lineWidth = 2 + r() * 2.5
      c.beginPath(); c.moveTo(x0, 256); c.quadraticCurveTo(x0 + lean * .2, 256 - high * .6, x0 + lean, 256 - high); c.stroke()
    }
    // A small bush with a few orange fruit: a kumquat kept from the new year.
    for (let i = 0; i < 150; i++) {
      const a = r() * 6.283, d = Math.sqrt(r()) * 96, x = 128 + Math.cos(a) * d, y = 372 + Math.sin(a) * d * .9
      leaf(x, y, 16 + r() * 14, 6 + r() * 4, a + 1.57 + (r() - .5), .5 + r() * .5)
    }
    c.fillStyle = '#5a4630'; c.fillRect(124, 440, 8, 72)
    for (let i = 0; i < 14; i++) { c.fillStyle = r() < .5 ? '#e08a1e' : '#d8701a'; c.beginPath(); c.arc(128 + (r() - .5) * 150, 380 + (r() - .5) * 130, 6, 0, 7); c.fill() }
    // Faces of tins. No lettering: only the colour bands such tins carried, so nothing here names a real maker.
    const face = (x: number, y: number, ground: string, draw: () => void, seed: number) => {
      c.save(); c.beginPath(); c.rect(x, y, 128, 128); c.clip(); c.translate(x, y)
      c.fillStyle = ground; c.fillRect(0, 0, 128, 128); draw()
      blotch(c, 128, 128, seed, 14, 40, .14)
      streaks(c, 128, 128, seed + 1, 12, '110,56,24', 0, 10, 120, .55)
      const q = random(seed + 2)
      for (let i = 0; i < 60; i++) { c.fillStyle = 'rgba(' + (96 + q() * 40) + ',' + (48 + q() * 20) + ',22,' + (.3 + q() * .5) + ')'; const e = q() < .5; c.fillRect(e ? q() * 128 : (q() < .5 ? q() * 8 : 120 + q() * 8), e ? (q() < .5 ? q() * 8 : 118 + q() * 10) : q() * 128, 2 + q() * 5, 2 + q() * 5) }
      c.strokeStyle = 'rgba(30,26,20,.5)'; c.lineWidth = 2; c.strokeRect(1, 1, 126, 126)
      c.restore()
    }
    face(256, 256, '#3f6a96', () => { c.fillStyle = '#e6e2d2'; c.beginPath(); c.moveTo(64, 26); c.lineTo(104, 64); c.lineTo(64, 102); c.lineTo(24, 64); c.fill() }, 51)
    face(384, 256, '#a8322a', () => { c.fillStyle = '#d8b25a'; c.fillRect(0, 22, 128, 9); c.fillRect(0, 98, 128, 9); c.beginPath(); c.ellipse(64, 64, 34, 22, 0, 0, 7); c.fill() }, 61)
    face(256, 384, '#d6b23a', () => { c.fillStyle = '#b8382a'; c.beginPath(); c.arc(64, 60, 30, 0, 7); c.fill(); c.fillStyle = '#2f5a3a'; c.fillRect(0, 104, 128, 12) }, 71)
    face(384, 384, '#9d9b90', () => { c.fillStyle = 'rgba(255,255,255,.12)'; c.fillRect(0, 0, 128, 40); c.fillStyle = 'rgba(50,48,42,.3)'; c.fillRect(0, 12, 128, 2); c.fillRect(0, 114, 128, 2); c.fillStyle = 'rgba(112,58,26,.45)'; c.fillRect(0, 70, 128, 58) }, 81)
  })
  return new T.MeshStandardMaterial({ map, alphaTest: .5, roughness: .85, vertexColors: true, side: T.DoubleSide })
})

// Marks a thing leaves on the roof under it: the shade at its foot and the dirt it sheds. White with a soft
// edge, so the tint on the part gives the colour (near black for shade, brown for rust, green-black for damp).
// Cells: `soft` a rectangle that fades at its edges, `round` a disc that fades, `blot` a ragged stain, `run` a
// stain drawn out one way, as water runs from a drip toward the drain.
export const MARK: Record<'soft' | 'round' | 'blot' | 'run', Rect> = {
  soft: [.01, .01, .49, .49], round: [.51, .01, .99, .49], blot: [.01, .51, .49, .99], run: [.51, .51, .99, .99],
}
export const marks = () => once('roof-marks', () => {
  const S = 256, H = S / 2, r = random(4501)
  const map = canvasMap(S, S, c => {
    const picture = c.createImageData(S, S), px = picture.data
    const ease = (t: number) => { const u = Math.min(1, Math.max(0, t)); return u * u * (3 - 2 * u) }
    // A ragged field for the two stains: a sum of soft discs, strongest in the middle of the cell.
    const field = (long: number) => {
      const out = new Float32Array(H * H)
      for (let i = 0; i < 70; i++) {
        const cx = H / 2 + (r() - .5) * H * (long > 1 ? .3 : .52), cy = H / 2 + (r() - .5) * H * .52, rad = 5 + r() * 16, gain = .25 + r() * .5
        for (let y = Math.max(0, Math.floor(cy - rad * long)); y < Math.min(H, cy + rad * long); y++) for (let x = Math.max(0, Math.floor(cx - rad)); x < Math.min(H, cx + rad); x++) {
          const d = Math.hypot(x - cx, (y - cy) / long) / rad
          if (d < 1) out[y * H + x] += gain * (1 - d) * (1 - d)
        }
      }
      return out
    }
    const blot = field(1), run = field(2.4)
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const u = (x % H) / (H - 1), v = (y % H) / (H - 1), edge = Math.min(u, 1 - u, v, 1 - v), grit = .86 + r() * .14
      // Every cell fades to nothing at its border, so a neighbour never bleeds in.
      const border = ease(edge / .06), i = (y % H) * H + (x % H)
      const a = y < H
        ? (x < H ? ease(edge / .3) : ease((1 - Math.hypot(u - .5, v - .5) * 2) / .7))
        // A stain is thin: the roof shows through it.
        : Math.min(1, (x < H ? blot[i] : run[i]) * 1.1) * (.38 + r() * .2)
      px.set([255, 255, 255, Math.round(255 * a * border * grit)], (y * S + x) * 4)
    }
    c.putImageData(picture, 0, 0)
  })
  // Drawn after the roof and a hair above it; it writes no depth, so marks may lie over one another.
  return new T.MeshStandardMaterial({ map, transparent: true, depthWrite: false, roughness: 1, vertexColors: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })
})
