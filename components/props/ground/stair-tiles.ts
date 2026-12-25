import * as T from 'three'
import { random } from '../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

// Small square stair tiles (P38): glaze that differs tile to tile, sunk dark joints, lost and cracked
// tiles, a pale rubbed way up the middle and black dirt packed into the back and sides.

const SIDE = 30 // one 30 px cell to a tile

// `bare` leaves out the painted footway, for a caller that lays its own worn line step by step.
export type TileRun = { cols: number, rows: number, seed: number, riser?: boolean, grooves?: boolean, bare?: boolean }

export function paintTiles(c: CanvasRenderingContext2D, w: number, h: number, { cols, rows, seed, riser, bare }: TileRun) {
  const r = random(seed), cw = w / cols, ch = h / rows
  c.fillStyle = '#39321f'; c.fillRect(0, 0, w, h)
  const tones = ['#948a6c', '#8a8268', '#a2987a', '#7b755f', '#9a8560', '#6f7866']
  const mend = [r() * cols, r() * rows]
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    const tone = new T.Color(tones[Math.floor(r() ** 1.4 * tones.length)]).multiplyScalar((riser ? .76 : 1) * (.86 + r() * .26))
    const px = x * cw + 1.5 + (r() - .5), py = y * ch + 1.5 + (r() - .5), tw = cw - 3, th = ch - 3
    if (r() < .025 || Math.hypot(x - mend[0], (y - mend[1]) * 1.3) < 1.7 * r() + .4) { c.fillStyle = r() < .5 ? '#6a6450' : '#57503c'; c.fillRect(px - 1.5, py - 1.5, cw, ch); continue }
    c.fillStyle = '#' + tone.getHexString(); c.beginPath(); c.roundRect(px, py, tw, th, 2.5); c.fill()
    // Lit top arris and shaded foot, so each tile stands on its bed.
    c.fillStyle = 'rgba(255,245,214,.28)'; c.fillRect(px + 2, py, tw - 4, 2)
    c.fillStyle = 'rgba(20,14,4,.38)'; c.fillRect(px + 2, py + th - 2, tw - 4, 2)
    if (r() < .05) { c.strokeStyle = 'rgba(30,22,8,.85)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(px, py + r() * th); c.lineTo(px + tw, py + r() * th); c.stroke() }
    if (r() < .07) { c.fillStyle = '#4c4532'; c.beginPath(); c.moveTo(px, py); c.lineTo(px + 4 + r() * 8, py); c.lineTo(px, py + 4 + r() * 8); c.fill() }
  }
  const blot = (x: number, y: number, rx: number, ry: number, tone: string, a: number) => {
    c.save(); c.translate(x, y); c.scale(rx, ry)
    const soft = c.createRadialGradient(0, 0, 0, 0, 0, 1)
    soft.addColorStop(0, `rgba(${tone},${a})`); soft.addColorStop(1, `rgba(${tone},0)`)
    c.fillStyle = soft; c.fillRect(-1, -1, 2, 2); c.restore()
  }
  for (let i = 0; i < 26; i++) blot(r() * w, r() * h, 20 + r() * 90, 10 + r() * 45, '34,26,10', .2 + r() * .34)
  // The way feet go, off the centre a little.
  const way = w * (.42 + r() * .16)
  if (!riser && !bare) for (let i = 0; i < 7; i++) blot(way + (r() - .5) * w * .18, h * (.55 + r() * .45), w * (.1 + r() * .12), h * (.25 + r() * .3), '196,184,148', .2)
  // Dirt along the back of a tread or the foot of a riser, and up both sides.
  for (let i = 0; i < 46; i++) blot(r() * w, riser ? h - r() * h * .18 : r() * r() * h * .26, 12 + r() * 40, 6 + r() * 20, '18,13,4', .55)
  for (let i = 0; i < 40; i++) blot(i % 2 ? r() ** 2 * w * .1 : w - r() ** 2 * w * .1, r() * h, 12 + r() * 34, 14 + r() * 40, '18,13,4', .6)
  for (let i = 0; i < w * h / 160; i++) { c.fillStyle = i % 4 ? `rgba(22,16,6,${.2 + r() * .4})` : 'rgba(216,206,172,.4)'; c.fillRect(r() * w, r() * h, 1 + r() ** 3 * 5, 1 + r() ** 3 * 3) }
  // Water run off the edge of a riser.
  if (riser) for (let i = 0; i < 16; i++) blot(r() * w, r() * h * .4, 3 + r() * 9, 20 + r() * h, '24,20,8', .5)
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
      paintTiles(c, 1024, high, { cols: 32, rows: riser ? 5 : 9, seed: 310 + i * 7, riser, bare: true })
      c.restore()
    }
  })
  // The steps' UVs count down the picture from its top row. A canvas uploads flipped unless told not to, which
  // laid the riser strips on the treads and the tread strips on the risers.
  atlas.flipY = false
  return atlas
}
