import * as T from 'three'
import type { Kit, Tint, XYZ } from './lot-7-kit'
import { iron, matte } from './lot-7-paint'
import { rnd } from './roofscape-parts'

// Fishbone television aerials and their cables. In 1989 every flat with a set had its own aerial on the roof, on
// a bamboo or a length of water pipe, with its own lead dropped down the front of the building to the window.
// All of them look the same way, toward the hill station. Which way that was from this road is not recorded
// here: the bearing below (a little east of north) is a guess.
export const BEARING = .22
const ALLOY = '#b9b8ae', LEAD = '#2a2824'

// A cable through the given points, gently curved. Three-sided, with two lengths between each pair of points,
// so a long run stays cheap.
export function cable(k: Kit, points: XYZ[], radius = .005, tint: Tint = LEAD, sides = 3) {
  const curve = new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p)), false, 'centripetal')
  let long = 0
  for (let i = 1; i < points.length; i++) long += Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1], points[i][2] - points[i - 1][2])
  k.solid(iron(), new T.TubeGeometry(curve, Math.max((points.length - 1) * 2, Math.min(24, Math.round(long * 1.5))), radius, sides, false), tint)
}

// The points of a cable hung between a and b, sagging by `sag` at the middle.
export function hung(a: XYZ, b: XYZ, sag: number, steps = 6): XYZ[] {
  return Array.from({ length: steps + 1 }, (_, i) => {
    const t = i / steps
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.sin(t * Math.PI) * sag, a[2] + (b[2] - a[2]) * t]
  })
}

// One fishbone array at [x, y, z]: a boom with a reflector at the back, a folded dipole and a row of directors
// growing shorter toward the front. `turn` 0 points the front to -z. `small` is the short kind for the high band.
function fishbone(k: Kit, at: XYZ, turn: number, long: number, small: boolean, r: () => number) {
  const I = iron(), sin = Math.sin(turn), cos = Math.cos(turn), spin: XYZ = [0, turn, 0]
  // Along the boom: t from the back (+) to the front (-).
  const on = (t: number, side = 0, up = 0): XYZ => [at[0] + sin * t + cos * side, at[1] + up, at[2] + cos * t - sin * side]
  k.bar(I, ...on(-long * .12), .018, .018, long, ALLOY, spin)
  const count = small ? 13 : 6 + Math.floor(long * 3.2), widest = small ? .34 : .86
  for (let i = 0; i < count; i++) {
    const t = long * .38 - i * (long / (count - 1)), wide = i === 0 ? widest : widest * (.86 - .34 * i / count)
    // Some elements have been bent by wind and by pigeons.
    const bent = r() < .12 ? (r() - .5) * .3 : 0
    k.bar(I, ...on(t), wide, .007, .007, ALLOY, [0, turn + bent, bent * .5])
    if (i === 1) {
      // The folded dipole: a second rod under the first, joined at the ends, with the lead's box at the middle.
      k.bar(I, ...on(t, 0, -.028), wide, .007, .007, ALLOY, spin)
      for (const s of [-1, 1]) k.bar(I, ...on(t, s * wide / 2, -.014), .007, .035, .007, ALLOY, spin)
      k.bar(matte(), ...on(t, 0, -.02), .05, .045, .03, '#3a3834', spin)
    }
  }
  if (small) {
    // The high band kind has a wire screen behind it instead of one rod.
    for (const up of [-.16, -.08, .08, .16]) k.bar(I, ...on(long * .42, 0, up), .4, .005, .005, ALLOY, spin)
    for (const s of [-.19, 0, .19]) k.bar(I, ...on(long * .42, s), .005, .34, .005, ALLOY, spin)
  }
}

export type Aerial = {
  pole: 'bamboo' | 'steel', high: number,
  // Lean of the pole: metres off plumb at the head, [x, z].
  lean?: [number, number], twin?: boolean, small?: boolean,
  // Where its lead goes after it reaches the foot, and where its guy wires are pegged.
  lead?: XYZ[], guys?: XYZ[],
}
// An aerial on its pole, standing on `foot`. A bamboo is lashed on with wire; a pipe is held by two clips.
export function aerial(k: Kit, foot: XYZ, a: Aerial, seed: number) {
  const I = iron(), M = matte(), r = rnd(seed * 67 + 13), lean = a.lean ?? [(r() - .5) * .12, (r() - .5) * .12]
  const head: XYZ = [foot[0] + lean[0], foot[1] + a.high, foot[2] + lean[1]], turn = BEARING + (r() - .5) * .5
  const up = (t: number, bow = 0): XYZ => [foot[0] + lean[0] * t + Math.sin(t * Math.PI) * bow, foot[1] + a.high * t, foot[2] + lean[1] * t]
  if (a.pole === 'bamboo') {
    // A bamboo bows a little and tapers; dark rings mark its joints.
    const bow = (r() - .5) * .1, steps = 5
    for (let i = 0; i < steps; i++) {
      const p = up(i / steps, bow), q = up((i + 1) / steps, bow), rad = .027 - i * .003
      const geo = new T.CylinderGeometry(rad - .003, rad, 1, 6, 1, true).translate(0, .5, 0)
      const dir = new T.Vector3(q[0] - p[0], q[1] - p[1], q[2] - p[2]), long = dir.length()
      geo.scale(1, long, 1).applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), dir.normalize())).translate(...p)
      k.solid(M, geo, i === 0 ? ['#7c745e', '#a89868'] : ['#a89868', '#b9a870'])
      k.drum(M, ...p, rad + .003, rad + .003, .014, '#6e6450', 6, true)
    }
    for (const h of [.25, .7]) k.drum(I, foot[0], foot[1] + h, foot[2], .034, .034, .05, '#4c4038', 6, true)
  } else {
    // Water pipe, with a thinner length sleeved into its top.
    k.pipe(I, [foot, up(.62)], .021, ['#6e5a4a', '#8f8e88'], 6)
    k.pipe(I, [up(.6), head], .014, '#8f8e88', 5)
    for (const h of [.2, .75]) k.bar(I, foot[0], foot[1] + h, foot[2], .09, .03, .06, '#55483c')
  }
  const long = a.small ? .75 : 1.15 + r() * .75
  fishbone(k, [head[0], head[1] - .06, head[2]], turn, long, !!a.small, r)
  if (a.twin) fishbone(k, [head[0] - lean[0] * .25, head[1] - .06 - a.high * .22, head[2] - lean[1] * .25], turn + (r() - .5) * .9, .75, r() < .7, r)
  // The lead: from the dipole down the pole, taped on here and there, then away.
  const side = .03
  cable(k, [[head[0] + .03, head[1] - .1, head[2] + .1], [head[0] + side, head[1] - .35, head[2] + .01], ...[.7, .4, .12].map(t => { const p = up(t); return [p[0] + side * (t > .5 ? 1 : .8), p[1], p[2] + .012] as XYZ }), ...(a.lead ?? [[foot[0] + .1, foot[1] + .01, foot[2] + .1] as XYZ])], .0045)
  for (const g of a.guys ?? []) k.strut(I, up(.62), g, .004, .004, '#5a554c')
}

// A string course or slab edge that the leads must pass over: from `from` to `to` metres below the top of the
// drop, standing `out` metres proud of the wall.
export type Ledge = [from: number, to: number, out: number]
// A bundle of leads dropped down a wall from `top`, `long` metres, held by a clip every storey. `top` is on the
// wall's face (the leads lie one thickness off it). Each lead ends at its own floor and turns in toward the
// building; one or two have come loose and hang clear. Where a ledge crosses the drop the leads step out over it.
export function drop(k: Kit, top: XYZ, long: number, count: number, seed: number, inward = 1, ledges: Ledge[] = []) {
  const r = rnd(seed * 83 + 9), I = iron(), off = .008
  const over = (d: number) => ledges.find(l => d > l[0] - .1 && d < l[1] + .1)
  for (let i = 0; i < count; i++) {
    const x = top[0] + (i - (count - 1) / 2) * .013, len = long * (.35 + .65 * (i + 1) / count), loose = r() < .25
    const points: XYZ[] = [[x, top[1], top[2] - off]]
    for (let d = 1.36; d < len - .2; d += 1.36) if (!over(d)) points.push([x + (r() - .5) * .012, top[1] - d, top[2] - off - (loose ? .03 + r() * .05 : 0)])
    for (const [from, to, out] of ledges) if (to < len - .1) points.push([x, top[1] - from + .07, top[2] - off - out * .6], [x, top[1] - from, top[2] - off - out], [x, top[1] - to, top[2] - off - out], [x, top[1] - to - .07, top[2] - off - out * .5])
    points.sort((a, b) => b[1] - a[1])
    points.push([x, top[1] - len, top[2] - off], [x + inward * (.1 + r() * .12), top[1] - len - .06, top[2] + .01])
    cable(k, points, .0045, r() < .3 ? '#4a4640' : LEAD)
  }
  for (let d = .5; d < long * .8; d += 2.72) if (!over(d)) k.bar(I, top[0], top[1] - d, top[2] - .006, count * .013 + .03, .022, .022, '#6a5a4a')
}
