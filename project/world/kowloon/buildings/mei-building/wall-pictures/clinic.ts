// The clinic's wall picture, a texel at a time. No graphics code here: a worker paints it (index.ts).
import { clamp, fbm, hash, mix, smooth } from '../../../../../materials/lattice-noise'

// The wall picture covers this many metres along and this many up from the floor.
export const span = 3.96, tall = 2.56, tile = .033, dado = 1.287

export function wallTexel(u: number, v: number) {
  const x = u * span, y = v * tall
  const grain = fbm(u, v, 160, 104, 203, 3), cloud = fbm(u, v, 6, 4, 207), edge = fbm(u, v, 40, 26, 219, 4)
  const fine = fbm(u, v, 72, 46, 221, 4)
  const damp = 1 - smooth(.03, .55, y - (fbm(u, v, 14, 9, 211, 4) - .5) * .9)
  let color: number[], h: number, rough: number
  if (y < dado) {
    const i = Math.floor(x / tile), j = Math.floor(y / tile), fx = x / tile - i, fy = y / tile - j
    const seam = Math.min(fx, 1 - fx, fy, 1 - fy), face = smooth(.05, .11, seam)
    const skirt = y < tile * 3
    const pick = hash(i, j, 223)
    let glaze = skirt ? mix([30, 34, 30], [46, 48, 42], pick) : mix([180, 130, 126], [212, 176, 166], pick)
    // Odd replacement tiles, and the worn capping course along the top.
    if (!skirt && pick > .93) glaze = pick > .965 ? [170, 176, 160] : [208, 198, 182]
    if (y > dado - tile) glaze = mix([152, 148, 126], [184, 178, 152], pick)
    // Speckle fired into the glaze.
    glaze = mix(glaze, [120, 82, 80], smooth(.66, .82, fbm(u, v, 300, 200, 225, 2)) * .55)
    color = mix([96, 82, 66], glaze, face)
    h = .55 + face * .22 + (hash(i, j, 224) - .5) * .06; rough = face > .5 ? .16 + edge * .22 : .85
    // A few pieces have dropped off and were filled with cement.
    if (hash(i, j, 227) > (y < .5 ? .93 : .972)) { color = mix([112, 102, 88], [142, 132, 114], grain); h = .42; rough = .92 }
    // Corners knocked off, splash dirt off the floor, greasy hands and brown water run down over the glaze.
    const chip = smooth(.66, .7, fbm(u, v, 140, 90, 228, 3)) * smooth(.45, .62, fbm(u, v, 12, 8, 230))
    color = mix(color, [116, 100, 82], chip); h -= chip * .25; rough += chip * .5
    const low = 1 - smooth(.08, .7, y + (cloud - .5) * .6)
    const greasy = (1 - smooth(0, .32, Math.abs(y - 1.05))) * smooth(.45, .7, fbm(u, v, 18, 11, 232))
    const drip = smooth(.55, .76, fbm(u, v, 48, 3, 234)) * smooth(.45, .66, fbm(u, v, 6, 2, 236)) * smooth(.3, 1.25, y)
    color = mix(color, [78, 60, 42], clamp(low * .6 + greasy * .45 + drip * .6))
    rough = clamp(rough + low * .35 + drip * .2)
    color = mix(color, [92, 70, 48], smooth(.46, .72, cloud * .6 + fine * .4) * .5 * (1.4 - face))
  } else {
    // Cream oil paint gone yellow and grimy, flaking in ragged patches to the old green coat and the render.
    color = mix([188, 180, 148], [210, 202, 174], cloud)
    color = mix(color, [160, 144, 108], smooth(.46, .72, fbm(u, v, 9, 6, 229)) * .7)
    h = .62 + (grain - .5) * .12; rough = .72
    // Paint fails first under the ceiling, above the dado and at the ends of a run, where damp gets in.
    const bias = .09 * smooth(1.9, 2.5, y) + .07 * (1 - smooth(0, .45, y - dado)) - .045 * (1 - Math.abs(fbm(u, v, 3, 1, 231) - .5) * 4)
    const zone = fbm(u, v, 5, 4, 233, 5) + bias
    const torn = zone * .62 + fbm(u, v, 24, 16, 235, 5) * .26 + fine * .12
    const flake = smooth(.555, .565, torn), lip = smooth(.54, .556, torn) * (1 - flake)
    color = mix(color, [226, 218, 190], lip * .8); h += lip * .12
    color = mix(color, mix([104, 132, 108], [142, 158, 132], grain), flake); h -= flake * .2; rough += flake * .12
    const bare = smooth(.625, .632, torn)
    color = mix(color, mix([112, 102, 90], [150, 138, 118], fine), bare); h -= bare * .18; rough = rough + bare * .15
    // Smoke under the ceiling, brown water running from above, and hands at shoulder height.
    color = mix(color, [106, 84, 52], smooth(1.85, 2.55, y + (cloud - .5) * .9) * .65)
    const run = smooth(.56, .78, fbm(u, v, 56, 2, 239)) * smooth(.45, .68, fbm(u, v, 5, 3, 241))
    color = mix(color, [112, 76, 44], run * .6)
    const hands = (1 - smooth(0, .34, Math.abs(y - 1.45))) * smooth(.46, .68, fbm(u, v, 20, 13, 251))
    color = mix(color, [120, 96, 74], hands * .5)
    const off = Math.abs(fbm(u, v, 7, 3, 257, 5) - .5)
    const crack = (1 - smooth(.0016, .0046, off)) * smooth(.5, .66, fbm(u, v, 4, 3, 263))
    color = mix(color, [92, 78, 58], crack * .5); h -= crack * .2
    // Black mould freckles gather where the paint is damp.
    color = mix(color, [66, 66, 48], smooth(.68, .76, fbm(u, v, 110, 70, 265, 3)) * smooth(.48, .66, zone) * .7)
  }
  color = mix(color, [70, 54, 40], damp * .65)
  return { color: color.map(c => c * (.92 + grain * .16)), height: h, rough }
}
