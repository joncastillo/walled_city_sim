import * as T from 'three'
import { random } from '../../../../engine/objects'
import { paintStrip } from './stair-strip'
import { canvasMap } from '../../../materials/canvas-map'

// Small square stair tiles (P38): glaze that differs tile to tile, sunk dark joints, lost and cracked
// tiles, a pale rubbed way up the middle and black dirt packed into the back and sides.

const BAND = 68
const SIDE = 30 // one 30 px cell to a tile

// `bare` leaves out the painted footway, for a caller that lays its own worn line step by step.
export type TileRun = { cols: number, rows: number, seed: number, riser?: boolean, grooves?: boolean, bare?: boolean }

// Nobody lays small tiles dead straight: rows sag and columns wander by a few pixels. A shader that needs to know
// which tile it is on takes this off again, so the GLSL and the function must stay the same.
export const layGlsl = `
  vec2 stairPixel = vMapUv * vec2(1024., 1792.);
  vec2 laid = stairPixel;
  laid -= vec2(2.8 * sin(laid.y * .023) + 1.4 * sin(laid.y * .061 + laid.x * .013),
    2.4 * sin(laid.x * .019 + laid.y * .011) + 1.2 * sin(laid.x * .047));
  // Use the unwarped row for the sheet, but the original pixel for the strip at a cut edge.
  float stripNo = min(floor(stairPixel.y / 288.), 4.) + floor(max(0., stairPixel.y - 1152.) / 160.);
  vec2 sheetIndex = floor((laid / 32. + vec2(3., 5.)) / 8.);
  float sheetPhase = dot(sheetIndex, vec2(17.3, 41.7)) + 310. + stripNo * 7.;
  laid -= 1.9 * sin(sheetPhase * vec2(12.99, 7.23));`
const layWarp = (x: number, y: number) => [2.8 * Math.sin(y * .023) + 1.4 * Math.sin(y * .061 + x * .013),
  2.4 * Math.sin(x * .019 + y * .011) + 1.2 * Math.sin(x * .047)]

// `at` is how far down a shared picture this run starts, so the wander carries on from the runs above.
export function paintTiles(
  c: CanvasRenderingContext2D, w: number, h: number, run: TileRun, at = 0, relief?: CanvasRenderingContext2D
) {
  const { cols, rows, seed, riser, bare } = run
  const finish = random(seed + 125)
  if (relief) {
    relief.fillStyle = '#30ed00'
    relief.fillRect(0, 0, w, h)
  }
  const r = random(seed), cw = w / cols, ch = h / rows
  // Old grout varies in long patches. Keep the dark, open joints near the walls
  // and let fine dust soften the grid where feet cross it.
  const bed = random(seed + 173)
  const grout = c.createLinearGradient(0, 0, w, h * .35)
  for (let i = 0; i <= 12; i++) {
    const dust = Math.sin(Math.PI * i / 12) * (.18 + .65 * bed())
    const colour = new T.Color('#393323').lerp(new T.Color('#928974'), dust)
    grout.addColorStop(i / 12, '#' + colour.getHexString())
  }
  c.fillStyle = grout
  c.fillRect(0, 0, w, h)
  for (let i = 0; i < w * h / 78; i++) {
    c.fillStyle = bed() < .65 ? 'rgba(25,20,12,.36)' : 'rgba(201,193,158,.3)'
    c.fillRect(bed() * w, bed() * h, 1 + bed() ** 3 * 3, 1 + bed())
  }
  const tones = ['#afa589', '#a49c82', '#bdb496', '#958f78', '#b59f76', '#879584']
  const mend = [r() * cols, r() * rows]
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    const tone = new T.Color(tones[Math.floor(r() ** 1.4 * tones.length)]).multiplyScalar((riser ? .92 : 1) * (.86 + r() * .26))
    const mid = (x + .5) * cw, down = (y + .5) * ch + at, [dx, dy] = layWarp(mid, down)
    const tw = cw - 2.4 - r() * 1.4, th = ch - 2.4 - r() * 1.4
    const lost = r() < .025 || Math.hypot(x - mend[0], (y - mend[1]) * 1.3) < 1.7 * r() + .4
    // Match the sheet offsets in layGlsl for the eight atlas strips.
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
    // Red holds height, green holds roughness. Dirt and firing colour should not lift the surface.
    if (relief && !lost) {
      const wear = riser ? 0 : Math.exp(-(((mid / w - .48) / .23) ** 2)) * (y + 1) / rows
      const glaze = Math.round(157 + finish() * 45 - 54 * wear)
      const height = Math.round(180 + finish() * 38)
      relief.save()
      relief.setTransform(c.getTransform())
      relief.clip(face)
      relief.fillStyle = `rgb(${height},${glaze},0)`
      relief.fill(face)
      relief.strokeStyle = '#72d000'
      relief.lineWidth = 2.6
      relief.stroke(face)
      relief.restore()
    }
    c.clip(face)
    // Glaze that pooled and pinholed in the firing, or the ragged mortar bed where a tile has gone.
    for (let i = 0; i < (lost ? 34 : 12); i++) {
      c.fillStyle = i % 3 ? `rgba(30,22,8,${.06 + r() * .18})` : `rgba(226,214,176,${.05 + r() * .14})`
      c.beginPath(); c.arc((r() - .5) * tw, (r() - .5) * th, .5 + r() ** 3 * (lost ? 3.5 : 3), 0, 7); c.fill()
    }
    if (lost) {
      // Mortar left inside a broken socket, darkest just under the remaining edges.
      c.strokeStyle = 'rgba(26,21,11,.55)'
      c.lineWidth = 3 + bed() * 4
      c.stroke(face)
      for (let i = 0; i < 9; i++) {
        c.fillStyle = i % 3 ? 'rgba(27,21,11,.42)' : 'rgba(192,177,143,.5)'
        c.fillRect(l + bed() * tw, t + bed() * th, 1 + bed() * 5, 1 + bed() * 2)
      }
      // A piece still keyed into one corner, with the clay exposed along the break.
      if (bed() < .65) {
        c.scale(bed() < .5 ? -1 : 1, bed() < .5 ? -1 : 1)
        const reach = .45 + bed() * .48
        c.beginPath()
        c.moveTo(l - 1, t - 1)
        c.lineTo(l + tw * reach, t - 1)
        for (let i = 1; i <= 6; i++) {
          const u = i / 6
          c.lineTo(l + tw * reach * (1 - u) - u, t + th * (reach * u + (bed() - .5) * .28))
        }
        c.fillStyle = '#' + tone.getHexString()
        c.fill()
        c.strokeStyle = '#73543a'
        c.lineWidth = 2.4
        c.stroke()
        c.strokeStyle = '#c4ab83'
        c.lineWidth = 1
        c.stroke()
      }
    } else {
      // A narrow bevel follows the actual chipped corners, fading on the worn side.
      const rim = c.createLinearGradient(l, t, -l, -t)
      rim.addColorStop(0, 'rgba(252,241,206,.42)')
      rim.addColorStop(.48, 'rgba(228,211,173,.05)')
      rim.addColorStop(1, 'rgba(34,24,11,.42)')
      c.strokeStyle = rim
      c.lineWidth = 1.6 + r() * 2
      c.stroke(face)
      if (r() < .05) {
        c.beginPath()
        let cy = (r() - .5) * th
        c.moveTo(l, cy)
        for (let i = 1; i <= 5; i++) {
          cy += (r() - .5) * th * .3
          c.lineTo(l + tw * i / 5, cy)
        }
        c.strokeStyle = 'rgba(92,62,32,.45)'
        c.lineWidth = 2.6
        c.stroke()
        c.strokeStyle = 'rgba(30,22,8,.85)'
        c.lineWidth = .9
        c.stroke()
      }
    }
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
  // Fine pores and a dirt line where the tile bed meets the upright face.
  const grain = random(seed + 271)
  const pixels = c.getImageData(0, at, w, h)
  const data = pixels.data
  for (let y = 0; y < h; y++) {
    const distance = riser ? h - y - 1 : y
    const contact = 1 - .45 * Math.exp(-distance / 4)
    for (let x = 0; x < w; x++) {
      const i = 4 * (y * w + x)
      const grit = (grain() - .5) * 17
      for (let channel = i; channel < i + 3; channel++) data[channel] = data[channel] * contact + grit
    }
  }
  c.putImageData(pixels, 0, at)
  // Water run off the edge of a riser.
  if (riser) for (let i = 0; i < 16; i++) blot(r() * w, r() * h * .4, 3 + r() * 9, 20 + r() * h, '24,20,8', .34)
}

export function tileMap(run: TileRun, relief?: CanvasRenderingContext2D) {
  const w = run.cols * SIDE, h = run.rows * SIDE, band = run.grooves ? BAND : 0
  return canvasMap(w, h + band, c => {
    paintTiles(c, w, h, run, 0, relief)
    if (band) paintStrip(c, h, band, run.seed, relief)
  })
}

export function stairMaps(run: TileRun) {
  let map!: T.CanvasTexture
  const relief = canvasMap(run.cols * SIDE, run.rows * SIDE + (run.grooves ? BAND : 0), c => {
    map = tileMap(run, c)
  })
  relief.colorSpace = T.NoColorSpace
  for (const texture of [map, relief]) texture.wrapS = texture.wrapT = T.ClampToEdgeWrapping
  return { map, relief }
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
