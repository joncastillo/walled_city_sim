import * as T from 'three'
import { lightGraphics } from '../../../../../engine/quality'
import { random } from '../../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'

// Dirt and wear on the washing corner's walls, painted as one clear layer over the wall's own finish. Damp rises
// from the floor to a broken tide line with salt above it, water has leaked from under the slab, soot lies in the
// corners, and the coat is grainy, crazed and pitted. Relief is shaded in the colour, lit from above, so that it
// still reads under a baked light map. All damage is invented.

type Tone = [number, number, number]
export type Pits = [along: number, up: number, count: number, spread: number]
export type Grime = {
  seed: number, wide: number, high?: number,
  // Which side of the picture runs into the inner corner of the room.
  corner: 'left' | 'right',
  // How high the damp has crept, in metres above the foot of the picture.
  damp: number,
  pits?: Pits[],
  // Cracks as [metres along, metres up] points.
  cracks?: [number, number][][],
}

const scale = 480   // pixels to a metre

// Value noise read from a table. This picture asks for it millions of times, too often to work each corner afresh.
const size = 256, corners = (() => {
  const r = random(1405)
  return Float32Array.from({ length: size * size }, r)
})()
function noise(x: number, y: number) {
  const i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j
  const s = a * a * (3 - 2 * a), t = b * b * (3 - 2 * b)
  const x0 = i & 255, x1 = i + 1 & 255, y0 = (j & 255) * size, y1 = (j + 1 & 255) * size
  const low = corners[y0 + x0] + (corners[y0 + x1] - corners[y0 + x0]) * s
  return low + (corners[y1 + x0] + (corners[y1 + x1] - corners[y1 + x0]) * s - low) * t
}

const fbm = (x: number, y: number) =>
  .53 * noise(x, y) + .27 * noise(x * 2.13 + 5.2, y * 2.13 + 1.3) + .13 * noise(x * 4.41 + 9.7, y * 4.41 + 3.9) +
  .07 * noise(x * 9.3 + 2.8, y * 9.3 + 7.1)
const step = T.MathUtils.smoothstep

// Sand in the coat: each grain is lit on top and shaded under. One tile serves every wall and joins itself.
let tile: HTMLCanvasElement | undefined
function grain() {
  if (tile) return tile
  tile = document.createElement('canvas')
  tile.width = tile.height = size
  const c = tile.getContext('2d')!, image = c.createImageData(size, size), r = random(1406)
  const height = Float32Array.from({ length: size * size }, r)
  for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
    const at = (x: number, y: number) => height[(y & 255) * size + (x & 255)]
    // Blurred across neighbours, so that grains are round and not square dots.
    const soft = (x: number, y: number) => (2 * at(x, y) + at(x + 1, y) + at(x - 1, y) + at(x, y + 1) + at(x, y - 1)) / 6
    const slope = soft(i, j) - soft(i, j + 1), k = (j * size + i) * 4
    image.data.set(slope > 0 ? [238, 228, 210] : [38, 30, 22], k)
    image.data[k + 3] = Math.min(.24, Math.abs(slope) * .55) * 255
  }
  c.putImageData(image, 0, 0)
  return tile
}

// The broad stains, worked point by point so that no edge is round or soft in the same way twice. They are worked
// at half size, which is fine enough for a stain and four times quicker.
type Brush = CanvasRenderingContext2D
function stains(c: Brush, { seed, wide, high = 3, corner, damp }: Grime, relief?: Brush) {
  const half = document.createElement('canvas')
  half.width = Math.ceil(c.canvas.width / 2)
  half.height = Math.ceil(c.canvas.height / 2)
  const brush = half.getContext('2d')!, { width: W, height: H } = half, image = c.createImageData(W, H), r = random(seed)
  // Pack height in red and roughness in green, aligned with the stain pixels.
  const surface = relief?.createImageData(W, H)
  const s = seed % 97 * 1.37
  // Old leaks from under the slab, each a ragged patch with a darker rim where it dried.
  const leaks = Array.from({ length: 4 }, (_, i) => ({
    u: wide * (i + .2 + .6 * r()) / 4, y: high - .02 - .25 * r(), wide: .07 + .13 * r(), long: .18 + .55 * r(),
  }))
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const u = i / W * wide, y = (1 - j / H) * high
    let red = 0, green = 0, blue = 0, alpha = 0
    const lay = ([tr, tg, tb]: Tone, a: number) => {
      if (a <= .003) return
      const all = a + alpha * (1 - a)
      red = (tr * a + red * alpha * (1 - a)) / all
      green = (tg * a + green * alpha * (1 - a)) / all
      blue = (tb * a + blue * alpha * (1 - a)) / all
      alpha = all
    }
    // Both coordinates are pushed about, so that patches break into bays and tongues.
    const bend = fbm(u * 9 + s, y * 9) - .5, lift = fbm(u * 9, y * 9 + s) - .5
    const pu = u + bend * .16, py = y + lift * .16
    // Patches of old dirt and of paler, chalkier coat.
    lay([92, 72, 52], .24 * step(fbm(pu * 4.2 + s, py * 2.6), .48, .72))
    lay([120, 98, 74], .16 * step(fbm(pu * 11, py * 8 + s), .55, .66))
    lay([228, 218, 198], .26 * step(fbm(pu * 3.1 + 31, py * 3.4 + s), .56, .7))
    // Leaks.
    for (const leak of leaks) {
      const far = Math.hypot((pu - leak.u) / leak.wide, Math.max(0, high - py - .04) / leak.long) +
        (fbm(u * 26 + s, y * 19) - .5) * .7
      if (far > 1.12) continue
      lay([126, 88, 48], .15 * (1 - step(far, .9, 1.04)) * (.6 + .8 * fbm(u * 30, y * 12)))
      lay([74, 48, 26], .32 * step(far, .84, .99) * (1 - step(far, .99, 1.08)))
    }
    // Water runs: narrow, wandering, strongest near their heads.
    const run = fbm(pu * 38 + s, y * .9)
    lay([66, 50, 34], .26 * step(run, .6, .76) * step(fbm(u * 3 + s, y * 1.3 + 4), .42, .62) * step(y, damp * .7, high * .6))
    // Soot under the slab and in the corner.
    lay([34, 28, 22], .42 * step(y + (fbm(u * 7 + s, y * 4) - .5) * .5, high - .48, high + .05))
    const inward = corner === 'left' ? u : wide - u
    lay([40, 32, 24], .4 * Math.exp(-inward / (.012 + .05 * fbm(y * 6 + s, u * 9))))
    // Rising damp: darker the lower it goes, a brown rim where it stops and a crust of salt just over that.
    // Both walls of a corner come to the same height where they meet.
    const tide = damp * T.MathUtils.lerp(1, .72 + .62 * fbm(u * 4.6 + s, .7), step(inward, 0, .22)) +
      (fbm(u * 23, y * 23 + s) - .5) * .09
    let wet = 0, crust = 0
    if (y < tide + .09) {
      const under = 1 - step(y, tide - .012, tide + .004)
      lay([52, 42, 28], under * (.24 + .12 * fbm(pu * 15, py * 15)))
      lay([22, 22, 14], .52 * (1 - step(y + (fbm(u * 17 + s, y * 17) - .5) * .14, .02, damp * .62)))
      lay([44, 54, 26], .34 * step(fbm(pu * 21 + 7, py * 21 + s), .56, .68) * (1 - step(y, .08, damp * .5)))
      const pores = noise(u * 131 + s, y * 145)
      const edge = y - tide + (pores - .5) * .024
      wet = (1 - step(edge, -.19, .012)) * (.44 + .56 * fbm(u * 27 + s, y * 14))
      lay([27, 31, 24], .46 * wet)
      lay([72, 50, 28], (.12 + .36 * pores) * Math.max(0, 1 - Math.abs(edge) / .016))
      const salt = Math.max(0, 1 - Math.abs(y - tide - .032) / .045) * step(fbm(u * 19 + s, y * 19), .44, .66)
      crust = salt * step(fbm(u * 70 + y * 23, y * 70 - u * 23), .34, .72)
      lay([214, 206, 188], crust * (.22 + .72 * pores))
    }
    const k = (j * W + i) * 4
    if (surface) {
      surface.data[k] = 126 + 86 * crust + 22 * bend
      surface.data[k + 1] = 248 - 180 * wet
      surface.data[k + 3] = 255
    }
    image.data[k] = red; image.data[k + 1] = green; image.data[k + 2] = blue; image.data[k + 3] = alpha * 255
  }
  if (surface && relief) relief.putImageData(surface, 0, 0)
  brush.putImageData(image, 0, 0)
  c.drawImage(half, 0, 0, c.canvas.width, c.canvas.height)
  c.fillStyle = c.createPattern(grain(), 'repeat')!
  c.fillRect(0, 0, c.canvas.width, c.canvas.height)
  half.width = half.height = 0
}

// Knocks, blown grains, splashes and cracks, drawn over the stains.
function damage(c: Brush, { seed, wide, high = 3, pits = [], cracks = [] }: Grime, relief?: Brush) {
  const chips = random(seed + 2)
  const r = random(seed + 1)
  const at = (u: number, y: number): [number, number] => [u * scale, (high - y) * scale]
  const shape = (points: [number, number][], tone: string, brush = c) => {
    brush.fillStyle = tone
    brush.beginPath()
    for (const [x, y] of points) brush.lineTo(x, y)
    brush.fill()
  }
  // A hole: the wall under its top edge is in shadow, its lower lip catches the light.
  const pit = (x: number, y: number, size: number) => {
    const rim = Array.from({ length: 9 }, (_, k): [number, number] => {
      const a = k / 9 * Math.PI * 2, far = size * (.5 + r() * .85)
      return [x + Math.cos(a) * far, y + Math.sin(a) * far * .75]
    })
    const moved = (dy: number, part = 1) => rim.map(([px, py]): [number, number] => [x + (px - x) * part, y + dy + (py - y) * part])
    const depth = .35 + .65 * chips()
    const lip = Math.max(.55, size * .18) * depth
    shape(moved(lip), 'rgba(221,206,179,.42)')
    shape(rim, 'rgba(108,92,76,.69)')
    shape(moved(-lip, .64), 'rgba(47,38,29,.56)')
    if (size < 2) return
    if (relief) {
      shape(rim, 'rgb(92,212,0)', relief)
      shape(moved(-lip, .68), `rgb(${92 - 85 * depth},188,0)`, relief)
    }
    // Grains of exposed sand break up the floor and lip of the larger chips.
    for (let i = 0; i < size * 2; i++) {
      const [px, py] = rim[Math.floor(chips() * rim.length)]
      const t = .3 + chips() * .8
      c.fillStyle = chips() < .5 ? 'rgba(49,43,36,.46)' : 'rgba(200,184,159,.44)'
      c.fillRect(x + (px - x) * t, y + (py - y) * t, .5 + chips(), .5 + chips())
    }
  }
  for (const [u, y, count, spread] of pits) for (let i = 0; i < count; i++) {
    // Mostly pinholes, a few broad knocks, thickest at the middle of the cluster.
    const [x, v] = at(u + (r() - .5) * r() * spread * 2, y + (r() - .5) * r() * spread * 2)
    pit(x, v, i % 11 ? .9 + r() * r() * r() * 6 : 4 + r() * 5)
  }
  for (let i = 0; i < 260; i++) {
    const [x, y] = at(r() * wide, r() * high)
    pit(x, y, .7 + r() * r() * 2.2)
  }
  // Muddy splashes thrown up from the floor.
  for (let i = 0; i < 700; i++) {
    const [x, y] = at(r() * wide, .01 + r() * r() * r() * .5)
    c.fillStyle = i % 4 ? `rgba(52,42,30,${.25 + r() * .5})` : `rgba(178,164,138,${.2 + r() * .4})`
    c.beginPath(); c.ellipse(x, y, .6 + r() * r() * 3.2, .8 + r() * r() * 4.5, (r() - .5) * .8, 0, Math.PI * 2); c.fill()
  }
  // A crack is broken at every scale and thins toward its end; the far lip catches light.
  const crack = (from: [number, number], to: [number, number], width: number) => {
    let path = [from, to]
    for (let pass = 0; pass < 5; pass++) path = path.flatMap((p, i): [number, number][] => {
      const q = path[i + 1]
      if (!q) return [p]
      const bend = (r() - .5) * .42
      return [p, [(p[0] + q[0]) / 2 - (q[1] - p[1]) * bend, (p[1] + q[1]) / 2 + (q[0] - p[0]) * bend]]
    })
    for (const [shift, tone] of [[1.4, 'rgba(232,218,196,.45)'], [0, 'rgba(36,26,18,.8)']] as const) {
      c.strokeStyle = tone
      for (let i = 1; i < path.length; i++) {
        c.lineWidth = width * (1 - .8 * i / path.length) * (.6 + r() * .8)
        const a = at(...path[i - 1]), b = at(...path[i])
        c.beginPath(); c.moveTo(a[0] + shift, a[1]); c.lineTo(b[0] + shift, b[1]); c.stroke()
      }
    }
  }
  for (const points of cracks) for (let i = 1; i < points.length; i++) crack(points[i - 1], points[i], 2.2)
  // Fine crazing where the coat dried too fast.
  for (let n = 0; n < 5; n++) {
    let from: [number, number] = [(.1 + .8 * r()) * wide, .6 + r() * 1.9]
    for (let i = 0; i < 4; i++) {
      const to: [number, number] = [from[0] + (r() - .5) * .14, from[1] - .02 - r() * .09]
      crack(from, to, .9)
      if (i % 2) crack(to, [to[0] + (r() - .5) * .13, to[1] + (r() - .5) * .04], .7)
      from = to
    }
  }
}

export function grimeFinish(spec: Grime) {
  const w = Math.round(spec.wide * scale), h = Math.round((spec.high ?? 3) * scale)
  const paint = (relief?: Brush) => canvasMap(w, h, c => {
    stains(c, spec, relief)
    relief?.scale(relief.canvas.width / w, relief.canvas.height / h)
    damage(c, spec, relief)
  })
  if (lightGraphics) return { map: paint() }

  let map!: T.Texture
  const surface = canvasMap(Math.ceil(w / 2), Math.ceil(h / 2), relief => { map = paint(relief) })
  surface.colorSpace = T.NoColorSpace
  surface.wrapS = surface.wrapT = T.ClampToEdgeWrapping
  return { map, bumpMap: surface, bumpScale: .0025, roughnessMap: surface }
}
