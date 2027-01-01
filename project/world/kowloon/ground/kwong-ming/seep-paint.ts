import * as T from 'three'
import { random } from '../../../../../engine/objects'
import { lightGraphics } from '../../../../../engine/quality'
import { canvasMap } from '../../../../materials/canvas-map'

// The wall under a broken waste stub, worked out point by point, so colour, shine and relief agree.
// Metres: x runs along the wall from the middle of the stain, y up from the paving.
export const WIDE = .54, TOP = 2.31, STUB = 2.24
// Where salt has bloomed: height, side of the stain and length of each patch.
const BLOOMS = [[1.7, -1, .22], [1.45, 1, .14], [1.08, 1, .36], [.86, -1, .28], [.56, 1, .22], [.34, -1, .18]] as const
// Where the limewash has let go: middle, half width and half height.
const BALD = [[-.05, 1.54, .06, .115], [.068, 1.02, .048, .095], [-.072, .66, .078, .15], [.034, .45, .04, .062],
  [.036, .8, .024, .034], [-.026, 1.28, .017, .03]] as const

// Cracks in the render that the water has found: top, foot, x at each end and a seed for the wander.
// The last two are short branches off the first two.
const CRACKS = [[2.17, 1.68, .022, .125, 41], [1.52, 1.17, -.072, -.15, 57], [.93, .63, .05, .112, 73],
  [1.93, 1.81, .075, .118, 91], [1.38, 1.3, -.1, -.142, 93]] as const

type Colour = readonly [number, number, number]
const { clamp, lerp, smoothstep } = T.MathUtils

const hash = (x: number, y: number) => {
  let n = Math.imul(x, 374761393) ^ Math.imul(y, 668265263)
  n = Math.imul(n ^ n >>> 13, 1274126177)
  return ((n ^ n >>> 16) >>> 0) / 4294967296
}
function noise(x: number, y: number) {
  const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j
  const s = u * u * (3 - 2 * u), t = v * v * (3 - 2 * v)
  return lerp(lerp(hash(i, j), hash(i + 1, j), s), lerp(hash(i, j + 1), hash(i + 1, j + 1), s), t)
}
const fbm = (x: number, y: number) => noise(x, y) * .57 + noise(x * 2.3 + 17, y * 2.3 + 5) * .29 + noise(x * 5.1 + 3, y * 5.1 + 29) * .14

// How far inside a patch of fallen limewash a point lies, ragged at the rim: positive is bare, negative is coat.
export function bald(x: number, y: number) {
  let most = -9
  for (const [cx, cy, wide, tall] of BALD) {
    if (Math.abs(x - cx) > wide * 2.2 || Math.abs(y - cy) > tall * 2) continue
    most = Math.max(most, 1 - Math.hypot((x - cx) / wide, (y - cy) / tall)
      + (fbm(x * 55, y * 45) - .5) * 1.3 + (noise(x * 170, y * 170) - .5) * .3)
  }
  return most
}
export const patches = BALD

// How far the damp has crept to each side at a height. It leans, and bulges where the render is porous.
export function reach(y: number, side: number) {
  const down = clamp((STUB - y) / STUB, 0, 1), phase = side * 2.3, near = Math.min(1, down * 4)
  const wander = .022 * Math.sin(y * 7.3 + phase) + .012 * Math.sin(y * 17 + phase * 3)
  const bulge = side > 0 ? .075 * Math.exp(-(((y - .98) / .2) ** 2)) : .055 * Math.exp(-(((y - .4) / .24) ** 2))
  const half = .042 + .095 * Math.pow(down, .8) + wander * near + bulge
  const lean = .028 * Math.sin(y * 2.6 + .5) * near
  return clamp(half + side * lean, .02, .235)
}

// One thread of water, rust or lime: where it starts and stops, how wide and how strong.
type Run = { x: number, from: number, to: number, wide: number, strength: number, tone: Colour, id: number }
function threads() {
  const r = random(733), runs: Run[] = []
  const add = (count: number, make: () => Omit<Run, 'id'>) => { for (let i = 0; i < count; i++) runs.push({ ...make(), id: runs.length * 13.7 }) }
  add(11, () => ({ x: (r() - .5) * .12, from: STUB - r() * .15, to: .08 + r() * 1.5, wide: .0016 + r() * r() * .007, strength: .36, tone: [14, 17, 13] }))
  add(13, () => {
    const from = STUB - .01 - r() * .05
    return { x: (r() - .5) * .08, from, to: from - .2 - r() * r() * 1.2, wide: .0015 + r() * .006, strength: .4 + r() * .4,
      tone: r() < .5 ? [124, 62, 20] : [84, 40, 14] }
  })
  add(5, () => ({ x: (r() - .5) * .08, from: STUB - .04 - r() * .1, to: 1.2 + r() * .65, wide: .0015 + r() * .004, strength: .24, tone: [176, 164, 134] }))
  return runs
}

export type Sheet = { map: T.Texture, roughness: T.Texture, normal: T.Texture,
  // Relief in metres at a point, and how thick the salt lies there, 0 to 1.
  height(x: number, y: number): number, salt(x: number, y: number): number }

export function paintSeep(): Sheet {
  const W = lightGraphics ? 192 : 384, H = W * 4
  const colour = new Uint8ClampedArray(W * H * 4), gloss = new Uint8ClampedArray(W * H * 4), bumps = new Uint8ClampedArray(W * H * 4)
  const heights = new Float32Array(W * H), salts = new Float32Array(W * H)
  const runs = threads()

  for (let row = 0; row < H; row++) {
    const y = (1 - (row + .5) / H) * TOP
    // The water does not fall plumb: below the stub its course wanders across the face.
    const drift = (noise(y * 3.1, 4.2) - .5) * .085 * smoothstep(STUB - y, .08, .55)
    const here = runs.filter(run => y <= run.from && y >= run.to - .012).map(run => {
      const gone = (run.from - y) / (run.from - run.to)
      return { ...run,
        at: run.x + drift + (noise(y * 5, run.id) - .5) * .018 + (noise(y * 43, run.id + 5) - .5) * .005,
        half: run.wide * (1 - .65 * clamp(gone, 0, 1)) * (.6 + .8 * noise(y * 26, run.id + 9)),
        fade: run.strength * smoothstep(run.from - y, 0, .05) * (1.3 * smoothstep(noise(y * 11, run.id + 2), .12, .85)),
        // The bead of dirt it dried to at its end.
        bead: Math.exp(-(((y - run.to) / .006) ** 2)) * .45,
      }
    })
    const edges = [reach(y, -1), reach(y, 1)]
    for (let col = 0; col < W; col++) {
      const x = ((col + .5) / W - .5) * WIDE, i = row * W + col
      // Across from the middle of the water's course at this height.
      const from = x - drift, edge = edges[from < 0 ? 0 : 1]
      // Dry wall well clear of the water stays unpainted, which saves half the work.
      if (Math.abs(from) - edge > .11 && y > .4) {
        gloss.set([230, 230, 230, 255], i * 4)
        continue
      }
      let red = 60, green = 52, blue = 36, alpha = 0, rough = .9, high = 0
      const over = (tone: Colour, a: number) => {
        if (a <= 0) return
        const all = a + alpha * (1 - a), keep = alpha * (1 - a) / all
        red = tone[0] * (1 - keep) + red * keep
        green = tone[1] * (1 - keep) + green * keep
        blue = tone[2] * (1 - keep) + blue * keep
        alpha = all
      }
      const coarse = fbm(x * 24, y * 15), fine = fbm(x * 90, y * 70), grain = noise(x * 520, y * 520)
      // How far inside the damp this point lies; negative outside. Water halts unevenly in the pores.
      const above = Math.max(0, y - STUB + .015)
      const column = edge - Math.abs(from) +(coarse - .5) * .085 + (fine - .5) * .024 - above * 1.4
        // Big soft lobes, where porous patches of the render drank more than the rest.
        + (fbm(x * 9 + 71, y * 6.5) - .5) * .13 * smoothstep(STUB - y, .05, .5)
      // Damp rising from the paving, spreading the foot of the stain well past the run.
      // Highest under the drip, sinking away raggedly to each side.
      const climb = (.08 + .2 * fbm(x * 13 + 23, 3.1)) * Math.max(0, 1 - (x / .25) ** 2) + .07 * Math.exp(-((x / .1) ** 2))
      const rising = (climb - y) * .55 + (coarse - .5) * .06 + (fine - .5) * .03 - smoothstep(Math.abs(x), .17, .25) * .09
      const e = Math.max(column, rising)

      // An older, wider wetting left the coat yellowed; the live one is dark, mottled and darkest down its core.
      over([128, 101, 56], smoothstep(e, -.05, -.012) * (.08 + .16 * fbm(x * 13 + 40, y * 9)))
      const soak = smoothstep(e, -.006, .012)
      if (soak > 0) {
        const core = Math.exp(-((from / (.03 + .03 * coarse)) ** 2))
        const blotch = fbm(x * 31 + 9, y * 8)
        over([36, 35, 26], soak * clamp(.14 + .34 * blotch + .2 * core + .1 * smoothstep(e, .01, .07), 0, .72))
        rough = lerp(rough, clamp(.88 - .42 * core - .32 * smoothstep(blotch, .48, .72), .42, .9), soak)
      }

      // Rust off the iron: a broad smear under the collar, broken into vertical grain.
      const smear = Math.exp(-((x / .05) ** 2)) * smoothstep(y, 1.55, STUB - .04) * (1 - smoothstep(y, STUB, STUB + .03))
      over([112, 55, 20], smear * (.15 + .75 * smoothstep(fbm(x * 140, y * 5), .35, .7)))
      rough = lerp(rough, .9, smear)

      // The limewash has blistered and dropped where it stayed wet, baring damp sandy render.
      const pd = bald(x, y)
      if (pd > 0) {
        const sand = (grain - .5) * 30 + (fine - .5) * 22 + (coarse - .5) * 26
        // Grit and small stones standing in the mortar.
        const stone = smoothstep(noise(x * 140 + 31, y * 140), .66, .82)
        // The coat above throws its shadow on the render just under it.
        const shade = 1 - .4 * (1 - smoothstep((bald(x, y + .005) + bald(x, y + .011)) / 2, -.2, .35))
        over([(88 + sand + stone * 34) * shade, (78 + sand + stone * 30) * shade, (61 + sand + stone * 22) * shade], .94)
        rough = .93
        high = grain * .0005 + stone * .0012
      } else if (pd > -.3) {
        // The coat still on stands a little proud, with a thin broken edge of old lime showing.
        const near = smoothstep(pd, -.3, -.04)
        over([156, 144, 115], smoothstep(pd, -.14, -.02) * (.2 + .45 * fine))
        high = near * .0036
        rough = lerp(rough, .92, near)
      }

      // Cracked render: a dark fissure with broken lips, damp bleeding out of it and lime weeping along one side.
      for (const [top, foot, x0, x1, seed] of CRACKS) {
        if (y > top || y < foot) continue
        const along = (top - y) / (top - foot)
        const off = x - lerp(x0, x1, along) - (noise(y * 38, seed) - .5) * .017 - (noise(y * 140, seed + 3) - .5) * .005
        if (Math.abs(off) > .03) continue
        // A hairline that pinches shut and opens again, never one even stroke.
        const open = Math.min(1, along * 6, (1 - along) * 2.5) * (.2 + .8 * smoothstep(noise(y * 57, seed + 9), .2, .65))
        over([40, 34, 22], Math.exp(-((off / .012) ** 2)) * open * .3 * (.4 + coarse))
        over([156, 144, 115], Math.exp(-(((off + .0036) / .002) ** 2)) * open * .6 * fine)
        over([22, 18, 11], Math.exp(-((off / (.0005 + .0014 * open * fine)) ** 2)) * open * .85)
        high += Math.exp(-(((Math.abs(off) - .0034) / .002) ** 2)) * open * .0009
      }

      // Threads of water, rust and lime down the face.
      for (const run of here) {
        const off = x - run.at
        if (Math.abs(off) > run.half * 4) continue
        const body = Math.exp(-((off / run.half) ** 2)) * run.fade + Math.exp(-((off / run.wide) ** 2)) * run.bead
        over(run.tone, clamp(body * (.3 + 1.1 * grain) * (.5 + fine), 0, .85))
        if (run.tone[0] < 40) rough = lerp(rough, .45, clamp(body, 0, 1))
      }

      // Sand in the soaked render: dark pinholes, pale grit and a tooth that catches the light.
      if (soak > 0 && pd <= 0) {
        // Two turned lattices added together, so no speck comes out square; thick in some places, sparse in others.
        const fleck = (scale: number, shift: number) => (noise((x * .8 + y * .6) * scale + shift, (y * .8 - x * .6) * scale)
          + noise((x * .34 - y * .94) * scale * 1.37, (y * .34 + x * .94) * scale * 1.37 + shift)) / 2
        const porous = smoothstep(fbm(x * 38 + 7, y * 30), .25, .72)
        over([20, 18, 12], smoothstep(fleck(300, 91), .66, .8) * soak * (.08 + .26 * porous))
        over([124, 114, 90], smoothstep(fleck(220, 57), .68, .84) * soak * .22 * (1 - porous * .5))
        high += soak * (fleck(170, 7) * .0006 + fine * .0005)
      }

      // Tide marks where each wetting stood and dried: broken, never a whole outline.
      for (const [level, strength] of [[.001, .5], [-.026, .28], [.034, .2]]) {
        const off = e - level
        if (Math.abs(off) > .012) continue
        // Sharp on the outer side, bleeding back toward the wet.
        const line = Math.exp(-((off / (off < 0 ? .0016 : .005)) ** 2))
        over([80, 57, 28], line * strength * smoothstep(fbm(x * 11 + level * 900, y * 8), .38, .66) * (.5 + grain))
      }

      // Black mould in specks and clots, thickest at the splash zone and along the drying edge.
      const foot = 1 - smoothstep(y, .05, .75)
      const colony = smoothstep(fbm(x * 19 + 61, y * 14), .5, .74) * clamp(foot * 1.3 + .5 * Math.exp(-((e / .03) ** 2)), 0, 1) * smoothstep(e, -.03, .01)
      if (colony > 0) {
        over([22, 26, 16], colony * .3)
        const speck = smoothstep(noise(x * 260 + 7, y * 260) * .65 + noise(x * 610, y * 610) * .35, .62 - colony * .12, .76)
        over([11, 14, 9], speck * colony * .92)
      }
      // Green slime where the splash never dries.
      const green_ = (1 - smoothstep(y, .1, .46)) * smoothstep(fbm(x * 27 + 5, y * 24), .42, .68) * smoothstep(e, -.045, .03)
      over([48 + grain * 24, 56 + grain * 26, 26], green_ * .66)
      if (green_ > .3) rough = lerp(rough, .42, green_)

      // Salt blooms where the edge dries out: a furred crust in broken patches, never a whole line.
      let bloom = 0
      for (const [by, side, long] of BLOOMS) {
        if (from * side < 0 || Math.abs(y - by) > long) continue
        const along = 1 - smoothstep(Math.abs(y - by) / long, .2, .72)
        bloom = Math.max(bloom, along * Math.exp(-(((e + .002) / .021) ** 2)))
      }
      if (bloom > 0) {
        const crust = clamp(bloom * smoothstep(fbm(x * 75, y * 60), .3, .68) * 1.5, 0, 1)
        const tooth = smoothstep(noise(x * 300, y * 300) * .6 + grain * .4, .34, .72)
        // Dirty white, clumped: some stretches thick, most only a haze.
        const thick = smoothstep(fbm(x * 28 + 13, y * 21), .34, .68)
        over([136 + grain * 40, 129 + grain * 40, 108 + grain * 38], crust * tooth * (.18 + .62 * thick) + bloom * .14)
        salts[i] = crust
        rough = lerp(rough, 1, crust)
        high += crust * (.0004 + tooth * .0014)
      }

      // Mud splashed up off the paving by the drip, in scattered drops.
      const splashed = (1 - smoothstep(y, .04, .36)) * smoothstep(noise(x * 140 + 3, y * 105) * .7 + noise(x * 330, y * 330) * .3, .68, .77)
      over([38, 31, 21], splashed * .7)

      // Grime trapped under the mortar edge, washed down more heavily below.
      if (y > STUB - .13) {
        const distance = Math.hypot(x, y - STUB + .014) + (fine - .5) * .016
        const trapped = (1 - smoothstep(distance, .042, .102)) * smoothstep(TOP - y, 0, .019)
        over([32, 24, 14], trapped * (.48 + grain * .26))
      }

      // Nothing ends on the edge of the sheet.
      alpha *= clamp((WIDE / 2 - Math.abs(x)) / .018, 0, 1)
      heights[i] = high
      colour.set([red, green, blue, alpha * 255], i * 4)
      gloss.set([rough * 255, rough * 255, rough * 255, 255], i * 4)
    }
  }

  // The slope of the relief, so lips, grains and pits catch the light from the lane.
  const across = WIDE / W, down = TOP / H, normal = new T.Vector3()
  for (let row = 0; row < H; row++) for (let col = 0; col < W; col++) {
    const at = (c: number, r: number) => heights[clamp(r, 0, H - 1) * W + clamp(c, 0, W - 1)]
    normal.set((at(col - 1, row) - at(col + 1, row)) / (2 * across), (at(col, row + 1) - at(col, row - 1)) / (2 * down), 1).normalize()
    bumps.set([127.5 + normal.x * 127.5, 127.5 + normal.y * 127.5, 127.5 + normal.z * 127.5, 255], (row * W + col) * 4)
  }

  const picture = (data: Uint8ClampedArray, srgb: boolean) => {
    const map = canvasMap(W, H, c => {
      const image = c.createImageData(W, H)
      image.data.set(data)
      c.putImageData(image, 0, 0)
    })
    if (!srgb) map.colorSpace = T.NoColorSpace
    map.wrapS = map.wrapT = T.ClampToEdgeWrapping
    return map
  }
  const sample = (values: Float32Array) => (x: number, y: number) =>
    values[clamp(Math.floor((1 - y / TOP) * H), 0, H - 1) * W + clamp(Math.floor((x / WIDE + .5) * W), 0, W - 1)]
  return { map: picture(colour, true), roughness: picture(gloss, false), normal: picture(bumps, false), height: sample(heights), salt: sample(salts) }
}
