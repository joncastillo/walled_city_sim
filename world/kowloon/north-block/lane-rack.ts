import * as T from 'three'
import { random } from '../../../engine/objects'
import { holdSpace, takeSpace, type Stretch } from './pipe-space'
import { claim } from './wall-claims'

// What the service run lends the rack (lane-trunk.ts): its batches and its ways of making a piece.
export interface Kit {
  metal: T.BufferGeometry[]
  rubber: T.BufferGeometry[]
  put: (list: T.BufferGeometry[], g: T.BufferGeometry, color: string, joints?: T.Vector3[], along?: number) => void
  bar: (a: T.Vector3, b: T.Vector3, radius: number, color: string, sides?: number) => void
  box: (color: string, p: T.Vector3, sx: number, sy: number, sz: number, yaw: number) => void
  sleeve: (list: T.BufferGeometry[], p: T.Vector3, dir: T.Vector3, radius: number, long: number, color: string, sides?: number) => void
  bent: (corners: T.Vector3[], bend: number) => T.CurvePath<T.Vector3>
  free: (points: T.Vector3[], radius: number) => boolean
  low: boolean
}

// The pipe rack over the lane (P37): a cast-iron soil stack with its hubs down one wall; beside it a braced angle-iron
// frame carrying two shelves of thin water pipe from wall to wall; behind that a fan of pipes climbing steeply across to
// the flats above, wired to a raking bearer on struts; droppers down the wall; and hose and wire slung over the lot.
// v gives the point u metres along the lane, d metres out from the stack's wall, at height y. wide is the lane's width.
// Nothing is put up unless every piece has room.
export function pipeRack(kit: Kit, v: (u: number, d: number, y: number) => T.Vector3, wide: number, yaw: number) {
  const { metal, rubber, put, bar, box, sleeve, bent, free, low } = kit
  const r = random(3737), W = wide
  const across = v(0, 1, 0).sub(v(0, 0, 0)).normalize(), along = v(1, 0, 0).sub(v(0, 0, 0)).normalize(), up = new T.Vector3(0, 1, 0)
  const galv = ['#a9aca3', '#989b92', '#b5b0a0', '#8b8f88', '#a39d8b', '#7d8078', '#9c8f7c']
  const iron = '#4a3c2f'

  type Run = { corners: T.Vector3[], radius: number, color: string, points: T.Vector3[], length: number }
  const runs: Run[] = []
  const plan = (corners: T.Vector3[], radius: number, color = galv[Math.floor(r() * galv.length)]) => {
    const path = bent(corners, .025 + radius * 1.5), length = path.getLength()
    runs.push({ corners, radius, color, points: path.getSpacedPoints(Math.ceil(length / (low ? .12 : .05))), length })
  }

  // The lower and upper shelf of the frame, and where its two bearers and four brackets stand.
  const y0 = 2.6, y1 = 2.86, b0 = .34, b1 = W - .34, u0 = -.02, u1 = .76
  // Rungs: [along, height, radius, rises from the floor, climbs the far wall].
  const every: [number, number, number, boolean, boolean][] = [[.06, y0, .02, true, false], [.15, y1, .016, false, false], [.24, y0, .028, false, true], [.33, y1, .019, false, false],
    [.42, y0, .017, true, false], [.5, y1, .025, false, true], [.59, y0, .034, false, false], [.68, y1, .016, false, false]]
  const rungs = every.filter((_, k) => !low || k % 2 === 0)
  for (const [k, [u, shelf, radius, rises, climbs]] of rungs.entries()) {
    const y = shelf + radius
    const head = rises ? [v(u, -.02, .05), v(u, .045, .05), v(u, .045, y)] : [v(u, -.02, y)]
    const top = 4.9 + k * .12
    const tail = climbs ? [v(u, W - .045, y), v(u, W - .045, top), v(u, W + .02, top)] : [v(u, W + .02, y)]
    plan([...head, v(u, W * .3, y), v(u, W * .7, y), ...tail], radius)
  }
  // The fan: each leaves the stack's wall low, climbs across the lane over the raking bearer and goes in high on the far side.
  const fan: { u: number, mid: number, radius: number, top: (d: number) => number }[] = []
  for (let j = 0, n = low ? 4 : 8; j < n; j++) {
    const u = .93 + j * (low ? .22 : .11), radius = [.02, .026, .017, .032, .019, .024, .017, .028][j], start = 2.52 + (j % 3) * .07, mid = 3.5 + j * .05 + radius
    const slope = (mid - start) / (W / 2 - .12), end = start + slope * (W - .24)
    fan.push({ u, mid: mid - radius, radius, top: d => start + slope * (d - .12) + radius * 2 })
    plan([v(u, -.02, start), v(u, .12, start), v(u, W / 2, mid), v(u, W - .12, end), v(u, W + .02, end)], radius)
  }
  // A second lot crosses level beside the stack, under the foot of the fan (P37).
  if (!low) for (const [u, y, radius] of [[1.8, 2.52, .018], [1.86, 2.76, .024], [1.92, 2.6, .015], [1.98, 2.9, .02], [2.04, 2.68, .028], [2.1, 3.02, .016], [2.16, 2.5, .021]]) plan([v(u, -.02, y), v(u, W * .3, y), v(u, W * .7, y), v(u, W + .02, y)], radius)
  // Droppers down the stack's wall, out of it above and back in below.
  if (!low) for (let k = 0; k < 4; k++) {
    const u = -.045 - k * .05, top = 3.7 + r() * .9, foot = 2.02 + k * .09
    plan([v(u, -.02, top), v(u, .04, top), v(u, .04, foot), v(u, -.02, foot)], .011 + (k % 2) * .005)
  }
  // Three more cross higher up, below the fan's top.
  if (!low) for (let k = 0; k < 3; k++) { const y = 3.92 + k * .15; plan([v(.2 + k * .17, -.02, y), v(.2 + k * .17, W / 2, y), v(.2 + k * .17, W + .02, y)], .014 + k * .004) }

  const su = 2.32, sd = .1, sr = .068 // The soil stack, on the near side of the fan.
  const stack = [0, 1, 2, 3, 4, 5, 6].map(i => v(su, sd, .02 + i))
  const frame = [u0, u1].flatMap(u => [v(u, .02, y0 - .4), v(u, .2, y0 - .03), v(u, W - .2, y0 - .03), v(u, W - .02, y0 - .4), v(u, W - .02, y1), v(u, .02, y1)])
  const rake = [.84, .93 + (low ? .75 : .86)]
  const struts = rake.flatMap((u, i) => { const y = 3.44 + i * .37; return [v(u, W - .03, y - .95), v(u, W * .75, y - .45), v(u, .03, y + .8)] })
  if (!free([...stack, ...frame, ...struts], .05) || runs.some(run => !free(run.points, run.radius))) return false
  holdSpace(stack.slice(1).map((b, i): Stretch => [stack[i], b, sr + .03]))
  claim(new T.Box3().setFromPoints([v(su - .1, 0, 0), v(su + .3, .2, 6.2)]))
  holdSpace([u0, u1].flatMap(u => [0, W].map((d): Stretch => [v(u, d, y0 - .45), v(u, d, y1), .06])))
  holdSpace([b0, b1].map((d): Stretch => [v(u0, d, y0 + .1), v(u1, d, y0 + .1), .2]))

  // The stack: lengths of cast iron socketed into each other, a branch at the hub, and two-piece clamps to the wall.
  put(metal, new T.CylinderGeometry(sr, sr, 6.2, low ? 8 : 14, 12).translate(0, 3.1, 0).applyMatrix4(new T.Matrix4().setPosition(v(su, sd, 0))), '#5b554b', [v(su, sd, 2.42), v(su, sd, 4.3), v(su, sd, .9)], 6)
  for (const y of [.9, 2.42, 4.3]) {
    sleeve(metal, v(su, sd, y), up, sr + .022, .15, '#4f4a42', 14)
    sleeve(metal, v(su, sd, y + .085), up, sr + .034, .03, '#463f37', 14)
    sleeve(metal, v(su, sd, y - .06), up, sr + .03, .025, '#463f37', 14)
  }
  const branch = bent([v(su, sd, 2.3), v(su + .2, sd, 2.12), v(su + .2, -.02, 2.12)], .05)
  put(metal, new T.TubeGeometry(branch, 24, .048, low ? 6 : 12), '#57514a', [v(su, sd, 2.3)], 2)
  sleeve(metal, v(su + .2, .01, 2.12), across, .07, .03, '#463f37', 12)
  for (const y of [1.5, 3.3, 5.1]) {
    box('#3a3028', v(su, sd, y), .03 + sr * 2, .035, .05 + sr * 2, yaw)
    box('#3a3028', v(su, sd / 2 - .02, y), sd, .035, .03, yaw)
  }

  // The frame: an arm off each wall with a knee brace under it, a bearer along the lane on each pair, posts and a second
  // bearer above for the upper shelf.
  for (const u of [u0, u1]) for (const [wall, d] of [[0, b0], [W, b1]]) {
    const inward = wall ? -1 : 1, tip = d + inward * .03
    box(iron, v(u, wall + inward * .012, y0 - .2), .024, .56, .07, yaw)
    box(iron, v(u, (wall + tip) / 2, y0 - .045), Math.abs(tip - wall), .035, .04, yaw)
    bar(v(u, tip - inward * .03, y0 - .06), v(u, wall + inward * .02, y0 - .42), .014, iron, 4)
    for (const y of [y0 - .02, y0 - .4]) sleeve(metal, v(u, wall + inward * .03, y), across, .013, .016, '#6a4b34', 6)
    box(iron, v(u, d, (y0 + y1) / 2 - .02), .035, y1 - y0 + .04, .035, yaw)
  }
  for (const d of [b0, b1]) for (const y of [y0, y1]) box(iron, v((u0 + u1) / 2, d, y - .02), .04, .04, u1 - u0 + .1, yaw)
  // Each rung is wired down to both bearers.
  for (const [u, shelf, radius] of rungs) for (const d of [b0, b1]) {
    put(metal, new T.TorusGeometry(radius + .006, .0035, 4, 8).rotateY(yaw + Math.PI / 2).translate(...v(u, d, shelf + radius - .004).toArray()), '#2e2a25')
  }

  // The raking bearer under the middle of the fan, on a strut from the far wall at each end, tied back by a rod.
  const first = fan[0], last = fan[fan.length - 1], lift = (u: number) => first.mid + (last.mid - first.mid) * (u - first.u) / (last.u - first.u) - .028
  bar(v(rake[0] - .05, W / 2, lift(rake[0] - .05)), v(rake[1] + .05, W / 2, lift(rake[1] + .05)), .026, iron, 4)
  for (const u of rake) {
    const y = lift(u)
    bar(v(u, W / 2, y), v(u, W - .02, y - .95), .02, iron, 4)
    bar(v(u, W / 2, y), v(u, .02, y + .8), .007, '#5a4a3a', 5)
    box(iron, v(u, W - .012, y - .95), .024, .16, .07, yaw)
    box(iron, v(u, .012, y + .8), .024, .1, .06, yaw)
  }
  for (const p of fan) put(metal, new T.TorusGeometry(p.radius + .008, .0035, 4, 8).rotateY(yaw + Math.PI / 2).translate(...v(p.u, W / 2, p.mid + p.radius - .008).toArray()), '#2e2a25')

  // The pipes themselves, with a flange where each meets a wall, a fitting at each elbow and couplings along the lengths.
  for (const { corners, radius, color, points, length } of runs) {
    if (!takeSpace(points.slice(1).map((b, i): Stretch => [points[i], b, radius * .8]))) continue
    const joints = corners.slice(1, -1)
    put(metal, new T.TubeGeometry(new T.CatmullRomCurve3(points), points.length - 1, radius, low ? 6 : 9), color, joints, length * 2)
    for (const [i, p] of [corners[0], corners[corners.length - 1]].entries()) {
      const next = i ? corners[corners.length - 2] : corners[1], dir = next.clone().sub(p).normalize()
      if (p.y > .3) sleeve(metal, p.clone().addScaledVector(dir, .03), dir, radius * 2.1, .016, '#55483a', 10)
    }
    for (let i = 1; i < corners.length - 1; i++) {
      const a = corners[i - 1].clone().sub(corners[i]).normalize(), b = corners[i + 1].clone().sub(corners[i]).normalize()
      if (a.dot(b) < -.9) continue // Straight through: not an elbow.
      for (const dir of [a, b]) sleeve(metal, corners[i].clone().addScaledVector(dir, .03 + radius * 1.6), dir, radius * 1.32, .03, '#5e5346')
    }
    for (let i = 1; i < corners.length; i++) {
      const a = corners[i - 1], b = corners[i], span = a.distanceTo(b)
      if (span < .9) continue
      const dir = b.clone().sub(a).normalize()
      for (let t = .35 + r() * .3; t < span - .3; t += 1 + r() * .8) {
        const p = a.clone().addScaledVector(dir, t)
        sleeve(metal, p, dir, radius * 1.3, .06, color)
        for (const e of [-.036, .036]) sleeve(metal, p.clone().addScaledVector(dir, e), dir, radius * 1.45, .014, '#584638', 6)
      }
    }
  }
  // A gate valve on the fattest rung, wheel down.
  {
    const [u, shelf, radius] = rungs[rungs.length - (low ? 1 : 2)], p = v(u, W * .62, shelf + radius), hub = p.clone().setY(p.y - .1)
    sleeve(metal, p, across, radius * 1.8, .1, '#6b6a5c')
    for (const e of [-.06, .06]) sleeve(metal, p.clone().addScaledVector(across, e), across, radius * 2.1, .018, '#4d463a')
    bar(p, hub, .008, '#4a4a42')
    put(metal, new T.TorusGeometry(.045, .008, 6, 16).rotateX(Math.PI / 2).translate(hub.x, hub.y, hub.z), '#8c3022')
  }

  // Hose and wire slung over the rungs from wall to wall, and slack loops hanging through them.
  const sling = (points: T.Vector3[], radius: number, color: string, sides = 7) => {
    const curve = new T.CatmullRomCurve3(points, false, 'centripetal')
    put(rubber, new T.TubeGeometry(curve, points.length * (low ? 5 : 12), radius, low ? 4 : sides), color, [], curve.getLength() * 3)
  }
  const dull = ['#2a2a27', '#3a3936', '#4f342e', '#44483f', '#6f6a58', '#77746a', '#2c3438', '#1c1c1a']
  for (let k = 0, n = low ? 3 : 7; k < n; k++) {
    const d = .46 + r() * (W - .92), radius = .012 + r() * r() * .016, top = y1 + .034 + radius, color = dull[Math.floor(r() * dull.length)]
    const a = r() < .5 ? 0 : W, e = a ? 0 : W
    sling([v(u0 - .12 - r() * .1, a ? W + .02 : -.02, 3.05 + r() * .3), v(u0 - .08, a ? W - .1 : .1, 3 + r() * .1), v(.1, d, top + .02), v(.33, d + (r() - .5) * .06, top), v(.55, d + (r() - .5) * .06, top + .01), v(.73, d, top - .01),
      v(u1 + .05, d + (e ? .1 : -.1), y0 - .12 - r() * .12), v(u1 + .02, e ? W - .1 : .1, y0 + .1 + r() * .2), v(u1 + .02 + r() * .03, e ? W + .02 : -.02, y0 + .3 + r() * .25)], radius, color)
  }
  // Loops let down between two rungs and tied back up.
  for (let k = 0, n = low ? 2 : 6; k < n; k++) {
    const i = Math.floor(r() * (rungs.length - 2)), d = .45 + r() * (W - .9), a = rungs[i][0] + .045, b = rungs[i + 1][0] + .045 + (!low && r() < .5 ? .09 : 0), deep = 2.3 + r() * .2
    sling([v(a, d, y1 + .06), v(a - .01, d, y0 - .05), v((a + b) / 2, d + (r() - .5) * .08, deep), v(b + .01, d + .02, y0 - .05), v(b, d + .03, y1 + .06)], .006 + r() * .008, dull[Math.floor(r() * dull.length)], 5)
  }
  // Thin wire strung along the fan, sagging from pipe to pipe.
  for (let k = 0, n = low ? 2 : 6; k < n; k++) {
    const f = .2 + r() * .6, points = [v(rake[0] - .1, r() < .5 ? -.02 : W + .02, 3 + r() * 1.2)]
    for (const p of fan) { const d = W * f + (r() - .5) * .1, y = p.top(d) + .012; points.push(v(p.u - .02, d, y), v(p.u + .045, d, y - .05 - r() * .08)) }
    points.push(v(rake[1] + .12, W + .02, 3.6 + r() * .8))
    sling(points, .0035 + r() * .004, '#151513', 4)
  }
  return true
}
