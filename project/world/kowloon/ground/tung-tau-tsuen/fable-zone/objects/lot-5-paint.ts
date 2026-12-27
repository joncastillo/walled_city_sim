import * as T from 'three'
import { canvasMap } from '../../../../../../materials/canvas-map'
import { seeded, type Rect } from './lot-5-kit'

// Painting tools for the Fable lots' canvas textures. Nothing here is a photograph: every surface is painted in
// code from noise, runs and chips, at about 400 to 500 pixels a metre so it holds up at arm's length.
export type Ctx = CanvasRenderingContext2D
export const BRUSH = '"SignBrushEstate", "DFKai-SB", "KaiTi", serif'

// Smooth noise that repeats every `period` cells, so a painted tile joins itself.
export function noiseField(seed: number) {
  const r = seeded(seed), table = new Float32Array(4096)
  for (let i = 0; i < 4096; i++) table[i] = r()
  const corner = (x: number, y: number, period: number) => table[(((x % period) + period) % period * 61 + ((y % period) + period) % period * 197 + period * 13) & 4095]
  const smooth = (x: number, y: number, period: number) => {
    const x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0
    const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy)
    const top = corner(x0, y0, period) + (corner(x0 + 1, y0, period) - corner(x0, y0, period)) * sx
    const low = corner(x0, y0 + 1, period) + (corner(x0 + 1, y0 + 1, period) - corner(x0, y0 + 1, period)) * sx
    return top + (low - top) * sy
  }
  // u and v run 0..1 over the tile. `cells` is the coarsest grid; each octave doubles it.
  return (u: number, v: number, cells: number, octaves = 4, stretch = 1) => {
    let sum = 0, weight = 0, gain = 1
    for (let o = 0; o < octaves; o++) {
      const n = cells << o
      sum += smooth(u * n, v * n * stretch, n * stretch) * gain
      weight += gain
      gain *= .5
    }
    return sum / weight
  }
}

// Add grain and cloudy blotches to part of a canvas: fine is the per-pixel swing, coarse the blotch swing (0..255).
export function mottle(c: Ctx, rect: Rect, seed: number, fine: number, coarse: number, cells = 4, warm = 0, stretch = 1) {
  const [x, y, w, h] = rect, image = c.getImageData(x, y, w, h), d = image.data, r = seeded(seed), cloud = noiseField(seed + 7)
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const k = (j * w + i) * 4, blotch = (cloud(i / w, j / h, cells, 4, stretch) - .5) * 2 * coarse, add = (r() - .5) * fine + blotch
    d[k] += add + blotch * warm
    d[k + 1] += add
    d[k + 2] += add - blotch * warm
  }
  c.putImageData(image, x, y)
}

// Scatter small marks: chips, pits, fly specks. Sizes in pixels.
export function specks(c: Ctx, rect: Rect, seed: number, count: number, colours: string[], small: number, large: number) {
  const [x, y, w, h] = rect, r = seeded(seed)
  c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip()
  for (let i = 0; i < count; i++) {
    c.fillStyle = colours[Math.floor(r() * colours.length)]
    const size = small + r() * r() * (large - small)
    c.beginPath()
    c.ellipse(x + r() * w, y + r() * h, size, size * (.5 + r()), r() * 3, 0, 7)
    c.fill()
  }
  c.restore()
}

// Runs of dirt or rust that start along a line and trail downward, each fading out.
export function runs(c: Ctx, rect: Rect, seed: number, count: number, colour: string, longest: number, widest = 5, from = 0) {
  const [x, y, w, h] = rect, r = seeded(seed)
  c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip()
  for (let i = 0; i < count; i++) {
    const px = x + r() * w, py = y + from + r() * 6, long = longest * (.25 + r() * .75), wide = 1 + r() * r() * widest
    const fade = c.createLinearGradient(0, py, 0, py + long)
    fade.addColorStop(0, colour); fade.addColorStop(.35, colour); fade.addColorStop(1, 'rgba(0,0,0,0)')
    c.globalAlpha = .25 + r() * .6
    c.fillStyle = fade
    c.fillRect(px - wide / 2, py, wide, long)
  }
  c.restore()
  c.globalAlpha = 1
}

// A wandering hairline crack.
export function crack(c: Ctx, x: number, y: number, length: number, heading: number, seed: number, colour = 'rgba(40,36,30,.55)') {
  const r = seeded(seed)
  c.strokeStyle = colour; c.lineWidth = .8 + r() * .8
  c.beginPath(); c.moveTo(x, y)
  for (let done = 0; done < length; done += 6) {
    heading += (r() - .5) * .9
    x += Math.cos(heading) * 6; y += Math.sin(heading) * 6
    c.lineTo(x, y)
    if (r() < .06) { c.stroke(); crack(c, x, y, length * .3, heading + (r() - .5) * 2, seed + done + 1, colour); c.beginPath(); c.moveTo(x, y) }
  }
  c.stroke()
}

// Paint that has failed in patches: irregular blots of what lies under it, with a pale lifted rim.
export function chips(c: Ctx, rect: Rect, seed: number, count: number, under: string, rim: string, large = 14) {
  const [x, y, w, h] = rect, r = seeded(seed)
  c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip()
  for (let i = 0; i < count; i++) {
    const px = x + r() * w, py = y + r() * h, size = 2 + r() * r() * large, lobes = 5 + Math.floor(r() * 5)
    const blot = (grow: number) => {
      c.beginPath()
      for (let k = 0; k <= lobes; k++) {
        const a = k / lobes * Math.PI * 2, reach = (size + grow) * (.55 + ((k * 7 + i) % 5) * .13)
        c.lineTo(px + Math.cos(a) * reach, py + Math.sin(a) * reach * .8)
      }
      c.closePath(); c.fill()
    }
    c.fillStyle = rim; blot(1.2)
    c.fillStyle = under; blot(0)
  }
  c.restore()
}

// A named grid of square swatches on a 1024 canvas.
export function grid<K extends string>(names: K[], columns: number) {
  const cell = 1024 / columns, out = {} as Record<K, Rect>
  names.forEach((name, i) => { out[name] = [(i % columns) * cell, Math.floor(i / columns) * cell, cell, cell] })
  return out
}

// A map that is painted again once the brush font has arrived (the preview page does not load it itself).
export function letteredMap(size: number, draw: (c: Ctx) => void) {
  let c: Ctx | undefined
  const map = canvasMap(size, size, ctx => { c = ctx; draw(ctx) }, true)
  map.wrapS = map.wrapT = T.ClampToEdgeWrapping
  map.anisotropy = 8
  const have = [...document.fonts].some(face => face.family.replace(/"/g, '') === 'SignBrushEstate' && face.status === 'loaded')
  if (!have) new FontFace('SignBrushEstate', 'url(/fonts/signs-brush-estate.woff2)').load().then(face => {
    document.fonts.add(face)
    if (!c || !c.canvas.width) return
    c.clearRect(0, 0, size, size)
    draw(c)
    map.needsUpdate = true
  }).catch(() => { /* the device's own kai or serif face stands in */ })
  return map
}

// Brush lettering with a slightly uneven hand: each character is set on its own with a small shift and turn.
export function brush(c: Ctx, text: string, x: number, y: number, size: number, ink: string, down = false, gap = 1.08, seed = 1) {
  const r = seeded(seed * 97 + text.length)
  c.save()
  c.fillStyle = ink; c.textAlign = 'center'; c.textBaseline = 'middle'
  c.font = '700 ' + size + 'px ' + BRUSH
  const chars = [...text], step = size * gap
  chars.forEach((ch, i) => {
    const along = (i - (chars.length - 1) / 2) * step
    c.save()
    c.translate(down ? x : x + along, down ? y + along : y)
    c.rotate((r() - .5) * .03)
    c.fillText(ch, (r() - .5) * size * .03, (r() - .5) * size * .03)
    c.restore()
  })
  c.restore()
}
