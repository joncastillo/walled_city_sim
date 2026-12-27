import * as T from 'three'
import { random } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

// Small square stair tiles (P38): glaze that differs tile to tile, sunk dark joints, lost and cracked
// tiles, a pale rubbed way up the middle and black dirt packed into the back and sides.

const SIDE = 30 // one 30 px cell to a tile

// `bare` leaves out the painted footway, for a caller that lays its own worn line step by step.
export type TileRun = { cols: number, rows: number, seed: number, riser?: boolean, grooves?: boolean, bare?: boolean }

// Nobody lays small tiles dead straight: rows sag and columns wander by a few pixels. A shader that needs to know
// which tile it is on takes this off again, so the GLSL and the function must stay the same.
export const layGlsl = `
  vec2 laid = vMapUv * vec2(1024., 1792.);
  laid -= vec2(2.8 * sin(laid.y * .023) + 1.4 * sin(laid.y * .061 + laid.x * .013),
    2.4 * sin(laid.x * .019 + laid.y * .011) + 1.2 * sin(laid.x * .047));`
const layWarp = (x: number, y: number) => [2.8 * Math.sin(y * .023) + 1.4 * Math.sin(y * .061 + x * .013),
  2.4 * Math.sin(x * .019 + y * .011) + 1.2 * Math.sin(x * .047)]

// `at` is how far down a shared picture this run starts, so the wander carries on from the runs above.
export function paintTiles(c: CanvasRenderingContext2D, w: number, h: number, { cols, rows, seed, riser, bare }: TileRun, at = 0) {
  const r = random(seed), cw = w / cols, ch = h / rows
  c.fillStyle = '#39321f'; c.fillRect(0, 0, w, h)
  const tones = ['#a2977a', '#989076', '#b0a688', '#89836c', '#a9936c', '#7d8774']
  const mend = [r() * cols, r() * rows]
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    const tone = new T.Color(tones[Math.floor(r() ** 1.4 * tones.length)]).multiplyScalar((riser ? .92 : 1) * (.86 + r() * .26))
    const mid = (x + .5) * cw, down = (y + .5) * ch + at, [dx, dy] = layWarp(mid, down)
    const tw = cw - 2.4 - r() * 1.4, th = ch - 2.4 - r() * 1.4
    const lost = r() < .025 || Math.hypot(x - mend[0], (y - mend[1]) * 1.3) < 1.7 * r() + .4
    // Tiles came stuck in sheets of eight, and no layer butted two sheets quite true: a joint pinched here, gaping
    // there. Kept under 2 px so a shader still finds the tile with layGlsl alone.
    const sheet = Math.floor((x + 3) / 8) * 17.3 + Math.floor((y + at / ch + 5) / 8) * 41.7 + seed
    const slipX = Math.sin(sheet * 12.99) * 1.9, slipY = Math.sin(sheet * 7.23) * 1.9
    c.save()
    c.translate(mid + dx + slipX, down - at + dy + slipY)
    // Each tile follows its row, then sits a touch askew of it.
    c.rotate(Math.atan((layWarp(mid + 8, down)[1] - layWarp(mid - 8, down)[1]) / 16) * .8 + (r() - .5) * .05)
    // Cut and pressed by hand: no two outlines or corners match.
    const edge = () => (r() - .5) * 1.1, nick = () => 1.2 + r() ** 4 * 7
    const [a, b, d, e] = [nick(), nick(), nick(), nick()], l = -tw / 2, t = -th / 2
    const face = new Path2D()
    face.moveTo(l + a, t + edge()); face.lineTo(-l - b, t + edge()); face.lineTo(-l + edge(), t + b)
    face.lineTo(-l + edge(), -t - d); face.lineTo(-l - d, -t + edge()); face.lineTo(l + e, -t + edge())
    face.lineTo(l + edge(), -t - e); face.lineTo(l + edge(), t + a); face.closePath()
    c.fillStyle = lost ? (r() < .5 ? '#645e4b' : '#544d39') : '#' + tone.getHexString()
    c.fill(face)
    c.clip(face)
    // Glaze that pooled and pinholed in the firing, or the ragged mortar bed where a tile has gone.
    for (let i = 0; i < (lost ? 34 : 12); i++) {
      c.fillStyle = i % 3 ? `rgba(30,22,8,${.06 + r() * .18})` : `rgba(226,214,176,${.05 + r() * .14})`
      c.beginPath(); c.arc((r() - .5) * tw, (r() - .5) * th, .5 + r() ** 3 * (lost ? 3.5 : 3), 0, 7); c.fill()
    }
    // A worn arris that catches light in places only, and dirt creeping in from the foot.
    c.fillStyle = `rgba(255,245,214,${lost ? 0 : .06 + r() * .26})`; c.fillRect(l + r() * 4, t, tw * (.4 + r() * .6), 1.8)
    c.fillStyle = `rgba(20,14,4,${.18 + r() * .3})`; c.fillRect(l, -t - 1.4 - r() * 1.8, tw, 4)
    if (r() < .05) { c.strokeStyle = 'rgba(30,22,8,.85)'; c.lineWidth = 1.1; c.beginPath(); let cy = (r() - .5) * th; c.moveTo(l, cy); for (let i = 1; i <= 4; i++) c.lineTo(l + tw * i / 4, cy += (r() - .5) * th * .3); c.stroke() }
    c.restore()
  }
  const blot = (x: number, y: number, rx: number, ry: number, tone: string, a: number) => {
    c.save(); c.translate(x, y); c.scale(rx, ry)
    const soft = c.createRadialGradient(0, 0, 0, 0, 0, 1)
    soft.addColorStop(0, `rgba(${tone},${a})`); soft.addColorStop(1, `rgba(${tone},0)`)
    c.fillStyle = soft; c.fillRect(-1, -1, 2, 2); c.restore()
  }
  for (let i = 0; i < 26; i++) blot(r() * w, r() * h, 20 + r() * 90, 10 + r() * 45, '34,26,10', .14 + r() * .24)
  // Black dirt trodden into clots: thickest along the back (the foot of a riser) and at the two sides.
  const clot = (x: number, y: number, far: number) => {
    for (let i = 0; i < 60; i++) {
      const a = r() * 7, d = r() ** 1.5 * far
      c.fillStyle = `rgba(20,15,6,${.18 + r() * .38})`
      c.beginPath(); c.arc(x + Math.cos(a) * d * 1.6, y + Math.sin(a) * d * .7, .6 + r() ** 3 * 3.4 * (1 - d / far), 0, 7); c.fill()
    }
  }
  for (let i = 0; i < w / 26; i++) clot(r() * w, riser ? h - r() ** 2 * h * .2 : r() ** 3 * h * .3, 8 + r() * 24)
  for (let i = 0; i < h / 9; i++) clot(i % 2 ? r() ** 2 * w * .09 : w - r() ** 2 * w * .09, r() * h, 8 + r() * 20)
  // The way feet go, off the centre a little.
  const way = w * (.42 + r() * .16)
  if (!riser && !bare) for (let i = 0; i < 7; i++) blot(way + (r() - .5) * w * .18, h * (.55 + r() * .45), w * (.1 + r() * .12), h * (.25 + r() * .3), '196,184,148', .2)
  // Dirt along the back of a tread or the foot of a riser, and up both sides.
  for (let i = 0; i < 46; i++) blot(r() * w, riser ? h - r() * h * .18 : r() * r() * h * .26, 12 + r() * 40, 6 + r() * 20, '18,13,4', riser ? .3 : .4)
  for (let i = 0; i < 40; i++) blot(i % 2 ? r() ** 2 * w * .1 : w - r() ** 2 * w * .1, r() * h, 12 + r() * 34, 14 + r() * 40, '18,13,4', .45)
  for (let i = 0; i < w * h / 260; i++) { c.fillStyle = i % 4 ? `rgba(22,16,6,${.2 + r() * .4})` : 'rgba(216,206,172,.4)'; c.fillRect(r() * w, r() * h, 1 + r() ** 3 * 5, 1 + r() ** 3 * 3) }
  // Water run off the edge of a riser.
  if (riser) for (let i = 0; i < 16; i++) blot(r() * w, r() * h * .4, 3 + r() * 9, 20 + r() * h, '24,20,8', .34)
}

export function tileMap(run: TileRun) {
  const w = run.cols * SIDE, h = run.rows * SIDE, band = run.grooves ? 68 : 0
  return canvasMap(w, h + band, c => {
    paintTiles(c, w, h, run)
    if (!band) return
    // The grooved strip along the front edge of a tread.
    c.fillStyle = '#8d8670'; c.fillRect(0, h, w, band)
    for (const y of [12, 31, 50]) { c.fillStyle = '#1b180f'; c.fillRect(0, h + y, w, 7); c.fillStyle = 'rgba(224,214,182,.35)'; c.fillRect(0, h + y + 7, w, 3) }
    const r = random(run.seed + 5)
    for (let i = 0; i < w / 4; i++) { c.fillStyle = `rgba(24,18,6,${.2 + r() * .5})`; c.fillRect(r() * w, h + r() * band, 2 + r() * r() * 30, 2 + r() * 9) }
  })
}

// One picture for the modelled flights: four treads of 288 rows over four risers of 160, 1024 wide.
let atlas: T.Texture | undefined
export function treadAtlas() {
  if (atlas) return atlas
  atlas = canvasMap(1024, 1792, c => {
    for (let i = 0; i < 8; i++) {
      const riser = i > 3, high = riser ? 160 : 288, top = riser ? 1152 + (i - 4) * 160 : i * 288
      c.save(); c.translate(0, top); c.beginPath(); c.rect(0, 0, 1024, high); c.clip()
      paintTiles(c, 1024, high, { cols: 32, rows: riser ? 5 : 9, seed: 310 + i * 7, riser, bare: true }, top)
      c.restore()
    }
  })
  // The steps' UVs count down the picture from its top row. A canvas uploads flipped unless told not to, which
  // laid the riser strips on the treads and the tread strips on the risers.
  atlas.flipY = false
  return atlas
}
