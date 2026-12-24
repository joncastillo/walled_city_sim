// The pictures of the acupuncturist's home, a texel at a time. A P-H3-Image wrap of each scored lower in a blind
// comparison. No graphics code here: a worker paints them (index.ts).
import { fbm, hash, mix, smooth } from '../../../../../materials/lattice-noise'
import type { Wall } from './paint'

const mix1 = (a: number, b: number, t: number) => a + (b - a) * t

// Crack segments [ax, ay, bx, by, half width a, half width b] in metres, binned in 10 cm cells.
function settlementCracks() {
  const cells = new Map<number, number[][]>()
  const grow = (x: number, y: number, heading: number, width: number, steps: number, seed: number) => {
    for (let i = 0; i < steps; i++) {
      const turn = heading + (hash(seed, i, 181) - .5) * 1.5, run = .03 + hash(seed, i, 183) * .05
      const next = [x + Math.cos(turn) * run, y + Math.sin(turn) * run]
      const segment = [x, y, next[0], next[1], width * (1 - i / steps), width * (1 - (i + 1) / steps)]
      for (let cx = Math.floor((Math.min(x, next[0]) - .01) / .1); cx <= Math.floor((Math.max(x, next[0]) + .01) / .1); cx++)
        for (let cy = Math.floor((Math.min(y, next[1]) - .01) / .1); cy <= Math.floor((Math.max(y, next[1]) + .01) / .1); cy++) {
          const key = cx + cy * 100
          if (!cells.has(key)) cells.set(key, [])
          cells.get(key)!.push(segment)
        }
      if (width > .0012 && hash(seed, i, 187) > .74)
        grow(next[0], next[1], turn + (hash(seed, i, 189) > .5 ? .9 : -.9), width * (1 - i / steps) * .6, Math.ceil((steps - i) * .6), seed * 31 + i + 1)
      ;[x, y] = next
    }
  }
  // From the ceiling corner, the dado and the openings downwards and across.
  for (const [i, [x, y, heading]] of [[.3, 2.54, -1.2], [1.35, 2.5, -2.0], [2.05, 1.9, -.9], [3.1, 2.55, -1.8], [3.75, 2.1, -2.5], [.1, 1.0, .5], [2.7, 1.05, -1.3]].entries())
    grow(x, y, heading, .0032, 13, i + 3)
  return cells
}

// 3.84 m along by 2.56 m up: distemper over a faded green oil dado, rubbed at chair height and damp at the foot.
let cracks: ReturnType<typeof settlementCracks> | undefined
export const homeWall: Wall = (u, v) => {
  const x = u * 3.84, y = v * 2.56, grain = fbm(u, v, 240, 160, 37, 3), cloud = fbm(u, v, 9, 6, 41, 5), edge = fbm(u, v, 60, 40, 43, 4)
  const top = 1.1 + (fbm(u, v, 70, 5, 65, 3) - .5) * .035, dado = y < top
  let color = dado ? mix([84, 118, 98], [108, 138, 114], cloud) : mix([164, 158, 136], [188, 182, 158], cloud)
  let h = .6 + (grain - .5) * .015 + (fbm(u, v, 30, 20, 45, 4) - .5) * .06, rough = dado ? .48 : .88
  const low = 1 - smooth(.35, .9, y)
  // The paint flakes off where it is damp or knocked: round the foot, under the ceiling and in a few patches.
  const patch = fbm(u, v, 7, 5, 67, 5) * .75 + fbm(u, v, 40, 27, 69, 3) * .25 + (1 - smooth(0, .55, y)) * .09 + smooth(2.2, 2.56, y) * .06
  const under = smooth(.645, .67, patch), bare = smooth(.68, .7, patch), lip = smooth(.625, .645, patch) * (1 - under)
  const chip = smooth(.69, .72, fbm(u, v, 34, 23, 47, 5) * .8 + edge * .2 + low * .05)
  color = mix(color, mix([150, 140, 118], [180, 170, 146], grain), chip); h -= chip * .14; rough += chip * .35
  color = mix(color, dado ? [150, 148, 112] : [176, 156, 116], under); color = mix(color, mix([128, 112, 90], [160, 144, 118], grain), bare)
  h += lip * .25 - under * .14 - bare * .16; rough += bare * .4
  const rub = (1 - smooth(0, .22, Math.abs(y - .72))) * smooth(.45, .7, fbm(u, v, 24, 14, 53, 4))
  color = mix(color, [112, 96, 70], rub * .55)
  const hand = smooth(.56, .72, fbm(u, v, 11, 8, 57, 4)) * (1 - smooth(.3, .6, Math.abs(y - 1.25)))
  color = mix(color, [116, 100, 74], hand * .45)
  color = mix(color, [66, 58, 40], (1 - smooth(.02, .42, y - (cloud - .5) * .35)) * .75)
  color = mix(color, [120, 116, 98], smooth(2.3, 2.56, y + (cloud - .5) * .3) * .6)
  color = mix(color, [58, 60, 42], smooth(.56, .7, fbm(u, v, 80, 54, 115, 4)) * Math.max(smooth(2.25, 2.56, y), 1 - smooth(.05, .5, y)) * .8)
  const streak = smooth(.62, .8, fbm(u, v, 46, 3, 59, 4)) * smooth(1.5, 2.4, y)
  color = mix(color, [126, 106, 72], streak * .45)
  // Settlement cracks: short straight runs that wander, fork and thin out to nothing.
  let crack = 0
  for (const [ax, ay, bx, by, wa, wb] of (cracks ??= settlementCracks()).get(Math.floor(x / .1) + Math.floor(y / .1) * 100) ?? []) {
    const dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)))
    const d = Math.hypot(x - ax - dx * t + (grain - .5) * .004, y - ay - dy * t + (edge - .5) * .004), w = wa + (wb - wa) * t
    crack = Math.max(crack, (1 - smooth(w * .4, w * 1.6, d)) * Math.min(1, w / .0016))
  }
  color = mix(color, [74, 64, 48], crack * .85); h -= crack * .09
  color = mix(color, [214, 208, 188], crack * smooth(.5, .7, grain) * .2)
  // What years of living leave. 'box' is 1 inside a rectangle whose edges wander by 'torn' metres.
  const box = (x0: number, x1: number, y0: number, y1: number, torn: number) =>
    smooth(-.004, .004, Math.min(x - x0, x1 - x, y - y0, y1 - y) + (edge - .5) * torn)
  // Newsprint pasted over damp patches, yellowed, its columns still ruled.
  for (const [x0, x1, y0, y1] of [[.46, .93, 1.24, 1.58], [.86, 1.19, 1.42, 1.86], [2.9, 3.36, .42, .72]]) {
    const on = box(x0, x1, y0, y1, .045)
    if (!on) continue
    const col = Math.floor((x - x0) / .055), inCol = ((x - x0) % .055) / .055, row = Math.floor(y / .009)
    const type = inCol > .1 && inCol < .9 && y % .009 < .005 && hash(Math.floor(x / .006), row, 171) > .34 ? 1 : 0
    const head = y1 - y < .07 && y1 - y > .025 && hash(Math.floor(x / .022), col > 3 ? 1 : 0, 173) > .3 ? 1 : 0
    let sheet = mix([186, 170, 128], [204, 192, 156], cloud)
    sheet = mix(sheet, [92, 80, 62], Math.max(type * .6, head * .75))
    sheet = mix(sheet, [132, 100, 56], smooth(.5, .68, fbm(u, v, 13, 9, 177, 4)) * .7)
    color = mix(color, sheet, on); h += on * .045; rough = mix1(rough, .92, on)
    color = mix(color, [96, 78, 52], (box(x0 - .006, x1 + .006, y0 - .006, y1 + .006, .045) - on) * .5)
  }
  // Pale squares where pictures hung, each under its nail.
  for (const [x0, x1, y0, y1] of [[1.62, 1.95, 1.42, 1.86], [2.52, 2.76, 1.6, 1.78], [3.42, 3.7, 1.3, 1.66]]) {
    const on = box(x0, x1, y0, y1, .006)
    color = mix(color, [204, 196, 168], on * .55)
    color = mix(color, [118, 100, 72], (box(x0 - .012, x1 + .012, y0 - .02, y1 + .006, .02) - on) * .4)
    const nail = Math.hypot(x - (x0 + x1) / 2, y - y1 - .045)
    color = mix(color, [44, 34, 26], 1 - smooth(.006, .01, nail))
    color = mix(color, [132, 80, 42], (1 - smooth(.001, .006, Math.abs(x - (x0 + x1) / 2))) * box(0, 9, y1 - .06, y1 + .04, 0) * .55)
  }
  // A child's height pencilled against the wall, a mark a birthday.
  for (const [i, at] of [.86, .94, 1.01, 1.07, 1.16, 1.22].entries()) {
    const mark = box(2.14, 2.2 + (i % 3) * .014, at - .0022, at + .0022, .002) + box(2.23, 2.255, at - .008, at + .008, .01) * smooth(.45, .6, grain + edge * .3)
    color = mix(color, [62, 58, 56], Math.min(1, mark) * .8)
  }
  const line = 1 - smooth(.008, .016, Math.abs(y - 1.1 + (edge - .5) * .006))
  color = mix(color, [106, 66, 50], line * (1 - chip))
  return { color: color.map(c => c * (.94 + grain * .12 + (x % 1.9 < .5 && dado ? .012 : 0))), height: h, rough }
}

// 10 cm ceramic tiles, muted buff and grey, sunk grout, chips, and a dull path walked in from the door.
export const homeFloor: Wall = (u, v) => {
  const x = u * 16, y = v * 16, i = Math.floor(x), j = Math.floor(y), grain = fbm(u, v, 180, 180, 71, 3)
  const face = smooth(.03, .08, Math.min(x - i, i + 1 - x, y - j, j + 1 - y) + (fbm(u, v, 90, 90, 73, 2) - .5) * .05)
  let color = (i + j) % 2 ? mix([122, 102, 84], [142, 120, 98], hash(i, j, 79)) : mix([142, 138, 120], [164, 156, 134], hash(i, j, 83))
  if (hash(i, j, 89) > .93) color = mix(color, [104, 90, 66], .6)
  color = mix(color, [96, 84, 62], smooth(.5, .72, fbm(u, v, 5, 5, 97, 5)) * .55)
  color = mix(color, [176, 168, 146], smooth(.66, .7, fbm(u, v, 40, 40, 101, 4)) * .5)
  const crack = hash(i, j, 103) > .9 ? 1 - smooth(.004, .012, Math.abs(fbm(u, v, 14, 14, 107, 5) - .5)) : 0
  color = mix(color, [58, 48, 36], crack)
  // A few tiles have been lifted and filled with cement, a few have lost a corner, and none wears alike.
  const lost = hash(i, j, 131) > .955
  const cement = mix([72, 70, 62], [102, 98, 86], fbm(u, v, 110, 110, 137, 3))
  if (lost) color = mix(color, cement, smooth(.04, .12, Math.min(x - i, i + 1 - x, y - j, j + 1 - y) + (fbm(u, v, 70, 70, 139, 3) - .5) * .3))
  const cx = Math.round(x), cy = Math.round(y)
  const chip = hash(cx % 16, cy % 16, 149) > .8 ? 1 - smooth(.16, .2, Math.hypot(x - cx, y - cy) + (fbm(u, v, 80, 80, 151, 3) - .5) * .35) : 0
  color = mix(color, [92, 84, 68], chip)
  // Grime packed into the joints and out over the arrises, grey water marks, and bits trodden in.
  const dirt = smooth(.42, .7, fbm(u, v, 9, 9, 157, 5))
  color = mix(color, [52, 44, 32], (1 - smooth(.04, .2, Math.min(x - i, i + 1 - x, y - j, j + 1 - y))) * dirt * .75)
  color = mix(color, [112, 102, 84], smooth(.6, .63, fbm(u, v, 6, 6, 163, 5)) * (1 - smooth(.63, .7, fbm(u, v, 6, 6, 163, 5))) * .6)
  color = mix(color, [40, 32, 22], smooth(.79, .82, fbm(u, v, 130, 130, 167, 2)) * (.25 + dirt * .4))
  color = mix([66, 56, 42], color, face)
  return { color: color.map(c => c * (.93 + grain * .14)), height: face * .3 - crack * .08 + hash(i, j, 109) * .03 - (lost ? .08 : 0) - chip * .12, rough: face > .5 ? .34 + smooth(.4, .7, fbm(u, v, 6, 6, 113, 4)) * .45 : .92 }
}

// A painted concrete slab, 2.4 m a picture: board marks, hairline cracks, pale tide marks and thin soot.
export const homeCeiling: Wall = (u, v) => {
  const grain = fbm(u, v, 140, 140, 121, 3), cloud = fbm(u, v, 5, 5, 127, 5), board = v * 12, at = Math.floor(board)
  let color = mix([152, 149, 134], [170, 166, 150], cloud)
  const joint = 1 - smooth(.012, .04, Math.min(board - at, at + 1 - board) + (grain - .5) * .03)
  color = mix(color, [122, 118, 104], joint * .5)
  color = color.map(c => c * (.97 + hash(at, 3, 131) * .06))
  const leak = fbm(u, v, 3, 3, 137, 6)
  color = mix(color, [134, 114, 80], smooth(.62, .66, leak) * .35 + smooth(.6, .62, leak) * (1 - smooth(.62, .635, leak)) * .5)
  color = mix(color, [108, 100, 82], smooth(.5, .78, fbm(u, v, 4, 4, 139, 4)) * .45)
  const flake = smooth(.71, .74, fbm(u, v, 22, 22, 149, 5))
  color = mix(color, [126, 122, 110], flake)
  const crack = (1 - smooth(.0008, .003, Math.abs(fbm(u, v, 4, 4, 151, 6) - .5))) * smooth(.5, .62, fbm(u, v, 3, 3, 157))
  color = mix(color, [80, 74, 62], crack)
  // Where the flat above leaks: tide rings one inside another, brown at the rim, and black mould spotting the wet.
  const wet = fbm(u, v, 3, 2, 163, 5) + (fbm(u, v, 30, 30, 167, 3) - .5) * .05
  const soaked = smooth(.56, .575, wet)
  color = mix(color, [146, 126, 90], soaked * .32)
  for (const [at, strength] of [[.566, .55], [.605, .32], [.65, .22]]) color = mix(color, [98, 70, 40], (1 - smooth(.002, .009, Math.abs(wet - at))) * strength)
  const spot = smooth(.68, .76, fbm(u, v, 190, 190, 173, 3)) * smooth(.58, .68, wet)
  color = mix(color, [66, 68, 52], spot * .6)
  // The wettest concrete has spalled away from its bars, which rust and stain what is round them.
  const gone = fbm(u, v, 9, 9, 179, 4) * .7 + wet * .3 + (fbm(u, v, 50, 50, 181, 3) - .5) * .1
  const hole = smooth(.625, .635, gone), edge = smooth(.605, .625, gone) * (1 - hole)
  const rib = 1 - smooth(.07, .12, Math.abs(((u * 16 + v * .9) % 1) - .5))
  color = mix(color, [182, 176, 158], edge * .55)
  color = mix(color, mix([92, 84, 70], [134, 124, 104], fbm(u, v, 120, 120, 191, 2)), hole)
  color = mix(color, mix([96, 48, 22], [150, 84, 38], grain), hole * rib)
  color = mix(color, [52, 44, 32], hole * (1 - smooth(.635, .655, gone)) * .75)
  const height = .6 + (grain - .5) * .025 - flake * .2 - joint * .1 - crack * .1 + edge * .15 - hole * .45 + hole * rib * .3
  return { color: color.map(c => c * (.95 + grain * .1)), height, rough: .94 }
}
