import * as T from 'three'
import { box, random, rod } from '../../../../engine/objects'
import { tier } from '../../../../engine/quality'
import { canvasMap } from '../../../materials/canvas-map'
import { stoneFinish } from '../../props/worn-stone'

// The knot of pipes and cables over a lane doorway (P23). The wall is z = 0 and the parts face +z. Every run ends
// in the wall, a box or the floor, and is kept only where it passes through nothing laid before it. Metres.
// The layout is invented.

export type Riser = { x: number, z: number, radius: number, colour: string, top: number, foot: 'floor' | 'wall', clips: number[], rail: number }
export type DoorwayKnot = {
  risers: Riser[]
  // What the runs must stay out of: the doorway and whatever stands on it.
  solids: T.Box3[]
  // The height of the lowest run across, and how far each side the runs go into the wall.
  low: number, left: number, right: number
  // A junction box on the wall that takes the leads, and a spare coil hung on a nail on whatever face it names.
  box?: [number, number], coil?: [number, number, number]
  seed?: number
}

type Run = { points: T.Vector3[], radius: number }

// Straight legs joined by rounded corners.
function bent(points: T.Vector3[], round: number) {
  const path = new T.CurvePath<T.Vector3>()
  let from = points[0]
  for (let i = 1; i < points.length - 1; i++) {
    const at = points[i], before = from.distanceTo(at), after = at.distanceTo(points[i + 1])
    const into = at.clone().lerp(from, Math.min(round, before * .9) / before), out = at.clone().lerp(points[i + 1], Math.min(round, after * .45) / after)
    path.add(new T.LineCurve3(from, into))
    path.add(new T.QuadraticBezierCurve3(into, at, out))
    from = out
  }
  path.add(new T.LineCurve3(from, points[points.length - 1]))
  return path
}

function sample(path: T.Curve<T.Vector3>, step = .012) {
  return path.getSpacedPoints(Math.max(2, Math.ceil(path.getLength() / step)))
}

// Old paint on pipework, chipped to rust, streaked and grimed. u runs round the pipe, v along it.
function pipePaint(colour: string, seed: number) {
  const map = canvasMap(128, 512, c => {
    const q = random(seed)
    c.fillStyle = colour; c.fillRect(0, 0, 128, 512)
    for (let i = 0; i < 90; i++) { c.fillStyle = i % 3 ? `rgba(10,10,12,${.1 + q() * .22})` : `rgba(190,196,196,${.08 + q() * .16})`; c.fillRect(q() * 128, q() * 512, 2 + q() * 7, 14 + q() * q() * 140) }
    // Rust breaks through in patches of many small bites, a stained edge round each.
    for (let i = 0; i < 60; i++) {
      const x = q() * 128, y = q() * 512, R = 2 + q() * q() * 15
      const bites = Array.from({ length: 6 + Math.round(R * 3) }, () => [x + (q() - .5) * R * 2.4, y + (q() - .5) * R * 1.5 + (q() - .5) * q() * R * 3, .6 + q() * R * .3])
      for (const [fill, grow] of [['rgba(138,82,50,.3)', 2], [i % 3 ? '#43261a' : '#5e3820', 1]] as const) {
        c.fillStyle = fill
        for (const [bx, by, br] of bites) { c.beginPath(); c.ellipse(bx, by, br * grow, br * grow * .5, 0, 0, 7); c.fill() }
      }
    }
    for (let i = 0; i < 2500; i++) { c.fillStyle = i % 2 ? 'rgba(8,6,4,.4)' : 'rgba(156,138,112,.3)'; c.fillRect(q() * 128, q() * 512, 1.6, 1.6) }
    // Dust lies along the side that faces up.
    const dust = c.createLinearGradient(0, 0, 128, 0)
    dust.addColorStop(0, 'rgba(150,138,112,0)'); dust.addColorStop(.25, 'rgba(150,138,112,.3)'); dust.addColorStop(.5, 'rgba(150,138,112,0)')
    c.fillStyle = dust; c.fillRect(0, 0, 128, 512)
  })
  map.wrapS = map.wrapT = T.RepeatWrapping
  return new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 1.6, roughness: .58, metalness: .35 })
}

// Perished rubber and plastic sheathing: dust caught in patches, a dull shine where it is clean.
function sheath(colour: string, seed: number) {
  const map = canvasMap(256, 32, c => {
    const q = random(seed)
    c.fillStyle = colour; c.fillRect(0, 0, 256, 32)
    for (let i = 0; i < 90; i++) { c.fillStyle = i % 3 ? 'rgba(130,116,92,' + q() * .3 + ')' : 'rgba(0,0,0,' + q() * .35 + ')'; c.fillRect(q() * 256, q() * 32, 2 + q() * q() * 40, 2 + q() * 12) }
    for (let i = 0; i < 700; i++) { c.fillStyle = i % 2 ? 'rgba(176,162,134,.35)' : 'rgba(0,0,0,.35)'; c.fillRect(q() * 256, q() * 32, 1.4, 1.4) }
  })
  map.wrapS = map.wrapT = T.RepeatWrapping
  return new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: .5, roughness: .48 })
}

export function doorwayKnot({ risers, solids, low, left, right, box: junction, coil, seed = 463 }: DoorwayKnot) {
  const o = new T.Group(), r = random(seed), taken: Run[] = []
  const near = new T.Vector3()
  // Whether a run of this radius passes clear of everything laid so far. Its own two ends may bed into the wall.
  const clear = (points: T.Vector3[], radius: number, gap = .004) => points.every(p => {
    if (p.z < radius * .5) return true
    if (kept.some(s => s.distanceToPoint(p) < radius + gap)) return false
    return taken.every(run => {
      const reach = run.radius + radius + gap, line = new T.Line3()
      for (let i = 1; i < run.points.length; i++) {
        line.set(run.points[i - 1], run.points[i]).closestPointToPoint(p, true, near)
        if (near.distanceToSquared(p) < reach * reach) return false
      }
      return true
    })
  })
  const tube = (path: T.Curve<T.Vector3>, radius: number, finish: T.Material, sides: number, tile: number) => {
    const length = path.getLength(), phone = tier === 'low'
    const geometry = new T.TubeGeometry(path, Math.max(6, Math.ceil(length / (phone ? .06 : .025))), radius, phone ? Math.min(6, sides) : sides)
    const uv = geometry.attributes.uv, shift = r()
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getY(i) + shift, uv.getX(i) * length / tile + shift * 3)
    o.add(new T.Mesh(geometry, finish))
  }
  const skins = ['#2e353d', '#4a5660', '#6a4434', '#384450', '#55584c'].map((colour, i) => pipePaint(colour, 480 + i))
  const fitting = stoneFinish('#453a32', .55), clipIron = stoneFinish('#4a3326', .6), mortar = stoneFinish('#69655a', .95)
  // A screwed socket: a short sleeve with a raised lip at each end.
  const socket = (at: T.Vector3, along: T.Vector3, radius: number) => {
    const span = (from: number, to: number, fat: number) => rod(o, at.clone().addScaledVector(along, from).toArray(), at.clone().addScaledVector(along, to).toArray(), radius * fat, fitting, 16)
    span(-.022, .022, 1.2)
    for (const s of [-1, 1]) span(s * .022 - .004, s * .022 + .004, 1.34)
  }
  // Where a run goes through the wall: a rough collar of mortar trowelled round it.
  const collar = (x: number, y: number, radius: number) => {
    const geometry = new T.CylinderGeometry(radius * 1.35, radius * 1.85, .012, 13, 1), p = geometry.attributes.position
    for (let i = 0; i < p.count; i++) {
      const turn = Math.atan2(p.getZ(i), p.getX(i)), k = 1 + .17 * Math.sin(turn * 3 + x * 40) + .11 * Math.sin(turn * 7 + y * 31)
      p.setXYZ(i, p.getX(i) * k, p.getY(i), p.getZ(i) * k)
    }
    geometry.computeVertexNormals()
    const m = new T.Mesh(geometry, mortar)
    m.rotation.x = Math.PI / 2
    m.position.set(x, y, .0065)
    o.add(m)
  }
  const V = (x: number, y: number, z: number) => new T.Vector3(x, y, z)
  // The box and the coil are kept out of like the doorway is.
  const kept = [...solids]
  if (junction) kept.push(new T.Box3(V(junction[0] - .05, junction[1] - .067, 0), V(junction[0] + .05, junction[1] + .067, .052)))
  if (coil) kept.push(new T.Box3(V(coil[0] - .075, coil[1] - .37, coil[2]), V(coil[0] + .075, coil[1] + .015, coil[2] + .067)))

  // Heavy risers stand proud of the doorway and turn into the wall above it.
  for (const [i, { x, z, radius, colour, top, foot, clips, rail }] of risers.entries()) {
    const skin = pipePaint(colour, 464 + i)
    const start = foot === 'floor' ? [V(x, .002, z)] : [V(x, .62, .004), V(x, .62, z)]
    const path = bent([...start, V(x, top, z), V(x, top, .004)], .075)
    tube(path, radius, skin, 20, 1.1)
    taken.push({ points: sample(path), radius: radius * 1.34 })
    collar(x, top, radius)
    if (foot === 'floor') rod(o, [x, .002, z], [x, .022, z], radius * 1.6, clipIron, 16)
    else collar(x, .62, radius)
    for (const y of [1.25, 1.95]) socket(V(x, y, z), V(0, 1, 0), radius)
    // Each clip: a strap round the pipe, a stud back to the rail and its screwed foot plate.
    for (const y of clips) {
      const strap = new T.Mesh(new T.TorusGeometry(radius + .003, .004, 8, 24), clipIron)
      strap.rotation.x = Math.PI / 2
      strap.position.set(x, y, z)
      o.add(strap)
      rod(o, [x, y, rail], [x, y, z - radius - .002], .007, clipIron, 10)
      box(o, [x, y, rail + .003], [.05, .026, .005], clipIron)
      for (const s of [-1, 1]) rod(o, [x + s * .017, y, rail + .005], [x + s * .017, y, rail + .009], .0045, '#8a847a', 8)
    }
  }

  // Cables hang in their own weight between two fixings, so each sags in one smooth curve. A few run in twos and
  // threes, taped together.
  const sheaths = ['#15161a', '#1b1d22', '#2a2623', '#8b887c', '#77705c', '#2b3540'].map((colour, i) => sheath(colour, 520 + i))
  const tape = sheath('#3c3a35', 533)
  const hang = (a: T.Vector3, b: T.Vector3, drop: number, z: number) => {
    // It leaves the wall on a slant and is soon hanging free.
    return new T.CatmullRomCurve3(Array.from({ length: 17 }, (_, i) => {
      const t = i / 16, out = i === 0 || i === 16 ? .002 : z * Math.sqrt(Math.min(1, t * 4, (1 - t) * 4))
      return V(T.MathUtils.lerp(a.x, b.x, t), T.MathUtils.lerp(a.y, b.y, t) - drop * 4 * t * (1 - t), out)
    }), false, 'centripetal')
  }
  const lay = (path: T.Curve<T.Vector3>, radius: number, finish: T.Material, gap = .002) => {
    const points = sample(path)
    if (!clear(points, radius, gap)) return false
    tube(path, radius, finish, 7, .5)
    taken.push({ points, radius })
    return true
  }
  // A cleat or gland where a lead goes into the wall.
  const gland = (p: T.Vector3, radius: number) => rod(o, [p.x, p.y, .001], [p.x, p.y, .011], radius * 2.1, fitting, 10)

  // The thick bundle that slides down to the right, taped at intervals.
  {
    const from = V(-left - .02, low + .66, .002), to = V(right + .03, low - .13, .002)
    const lead = .0062, ties = [.1, .27, .45, .63, .8, .92]
    const path = hang(from, to, .09, .262)
    // The leads keep their places round a common line, so they are laid as one thick run.
    for (let n = 0; n < 6; n++) {
      const turn = n / 6 * Math.PI * 2, out = lead * 2.15
      const points = path.getSpacedPoints(30).map((p, i) => {
        if (i === 0 || i === 30) return p.clone()
        // Each lead bellies out a little between the ties.
        const slack = 1 + .5 * Math.abs(Math.sin(i * .55 + n))
        return p.clone().add(V(0, Math.cos(turn) * out * slack, Math.sin(turn) * out * slack))
      })
      tube(new T.CatmullRomCurve3(points, false, 'centripetal'), lead, sheaths[[0, 1, 0, 3, 2, 5][n]], 7, .5)
    }
    taken.push({ points: sample(path), radius: lead * 4.3 })
    for (const t of ties) {
      const at = path.getPointAt(t), dir = path.getTangentAt(t)
      rod(o, at.clone().addScaledVector(dir, -.013).toArray(), at.clone().addScaledVector(dir, .013).toArray(), lead * 3.5, tape, 12)
    }
    gland(from, lead * 2); gland(to, lead * 2)
  }

  // Pipes across: out of the wall at one end, along, and back into it. The first nine run nearly level, each in
  // its own height; the rest climb across above them.
  for (let i = 0; i < 20; i++) {
    const level = i % 3 === 0, radius = level ? .022 + r() * .016 : .009 + r() * r() * .022
    for (let go = 0; go < 90; go++) {
      // The climbing runs may stop short and turn into the wall part of the way over.
      const x0 = level ? -left - r() * .07 : -left - r() * .07 + r() * r() * .6, x1 = level ? right + r() * .07 : right + r() * .07 - r() * r() * .5
      const z = .05 + r() * .25
      const y0 = level ? low + i * .028 + r() * .08 : low + r() * .65
      const y1 = level ? y0 + (r() - .5) * .14 : y0 + (r() < .5 ? 1 : -1) * (.16 + r() * .42)
      if (x1 - x0 < .5 || Math.max(y0, y1) > low + .75) continue
      if (Math.min(y0, y1) < low - .03) continue
      const a = V(x0, y0, z), b = V(x1, y1, z + (r() - .5) * .04)
      const path = bent([V(x0, y0, .004), a, b, V(x1, y1, .004)], .065), points = sample(path)
      if (!clear(points, radius * 1.34)) continue
      tube(path, radius, skins[i % skins.length], 16, 1.1)
      taken.push({ points, radius: radius * 1.34 })
      collar(x0, y0, radius); collar(x1, y1, radius)
      const along = b.clone().sub(a).normalize()
      for (const t of [.22 + r() * .12, .66 + r() * .2]) socket(a.clone().lerp(b, t), along, radius)
      // A saddle and stud near each end hold the run off the wall, where nothing lies behind it.
      for (const from of [.08, .9]) for (let k = 0; k < 4; k++) {
        const at = a.clone().lerp(b, from + (from < .5 ? k : -k) * .07), stud = [V(at.x, at.y - radius * .2, .012), V(at.x, at.y - radius * .2, at.z - radius * 1.5)]
        const line = new T.LineCurve3(stud[0], stud[1])
        const others = taken.pop()!
        const free = clear(sample(line), .007, .002)
        taken.push(others)
        if (!free) continue
        const strap = new T.Mesh(new T.TorusGeometry(radius + .003, .0035, 8, 24), clipIron)
        strap.quaternion.setFromUnitVectors(V(0, 0, 1), along)
        strap.position.copy(at)
        o.add(strap)
        rod(o, [at.x, at.y - radius * .2, .001], [at.x, at.y - radius, at.z], .006, clipIron, 10)
        box(o, [at.x, at.y - radius * .2, .004], [.028, .05, .006], clipIron)
        taken.push({ points: sample(line), radius: .008 })
        break
      }
      break
    }
  }

  let laid = 0
  for (let go = 0; go < 900 && laid < 24; go++) {
    const across = laid < 8
    const x0 = across ? -left - .02 + r() * .1 : -left + r() * (left + right - .3)
    const x1 = Math.min(right, across ? right + .02 - r() * .1 : x0 + (r() < .5 ? .08 : .2) + r() * .3)
    const y0 = low + r() * .62, y1 = low + r() * .62
    const drop = across ? .08 + r() * .32 : .09 + r() * r() * .46
    const radius = .0028 + r() * r() * .005, z = .11 + r() * .22
    const path = hang(V(x0, y0, .002), V(x1, y1, .002), drop, z)
    const finish = sheaths[Math.floor(r() * r() * sheaths.length)]
    if (!lay(path, radius, finish)) continue
    gland(V(x0, y0, 0), radius); gland(V(x1, y1, 0), radius)
    laid++
    if (!across || laid % 3) continue
    // Two thinner leads follow it, slack of their own, bound to it here and there.
    const thin = radius * .62
    for (const s of [-1, 1]) {
      const beside = new T.CatmullRomCurve3(path.getSpacedPoints(24).map((p, i) => i === 0 || i === 24 ? p.clone() : p.clone().add(V(0, 0, s * (radius + thin + .0004) * (1 + .9 * Math.abs(Math.sin(i * .5)))))), false, 'centripetal')
      lay(beside, thin, sheaths[(laid + s + 5) % 3], -.0003)
    }
    for (const t of [.24, .5, .77]) {
      const at = path.getPointAt(t), dir = path.getTangentAt(t)
      rod(o, at.clone().addScaledVector(dir, -.011).toArray(), at.clone().addScaledVector(dir, .011).toArray(), radius + thin * 1.3, tape, 10)
    }
  }

  // Slack loops let down under the lowest pipes, in front of the lintel.
  for (let go = 0, hung = 0; go < 300 && hung < 9; go++) {
    const x0 = -left + r() * (left + right - .25), x1 = Math.min(right, x0 + .24 + r() * .4)
    const y0 = low - .03 + r() * .16, y1 = low - .03 + r() * .16, radius = .0028 + r() * .0034
    if (!lay(hang(V(x0, y0, .002), V(x1, y1, .002), .08 + r() * r() * .3, .115 + r() * .13), radius, sheaths[Math.floor(r() * r() * sheaths.length)])) continue
    gland(V(x0, y0, 0), radius); gland(V(x1, y1, 0), radius)
    hung++
  }

  // The box: a pressed tin case on the wall, its lid held by four screws, leads dropping into its top.
  if (junction) {
    const [x, y] = junction, tin = skins[4]
    box(o, [x, y, .022], [.085, .12, .042], tin)
    box(o, [x, y, .0462], [.097, .132, .005], tin)
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) rod(o, [x + sx * .033, y + sy * .05, .0487], [x + sx * .033, y + sy * .05, .0522], .0055, fitting, 8)
    for (const [dx, lean, rise] of [[-.022, -.02, .5], [0, .05, .38], [.022, .09, .62]]) {
      const path = new T.CatmullRomCurve3([V(x + dx, y + .082, .029), V(x + dx, y + .115, .03), V(x + dx + lean * .6, y + rise * .6, .035), V(x + dx + lean, low + rise * .4, .002)], false, 'centripetal')
      if (lay(path, .0045, sheaths[1])) gland(V(x + dx + lean, low + rise * .4, 0), .0045)
      rod(o, [x + dx, y + .066, .028], [x + dx, y + .082, .029], .0075, fitting, 10)
    }
  }
  // The coil: six loose turns hung over one nail, the tail hanging in front.
  if (coil) {
    const [x, y, face] = coil, radius = .0042
    rod(o, [x, y, face], [x, y, face + .062], .004, fitting, 8)
    for (let n = 0; n < 6; n++) {
      const wide = .052 + r() * .018, tall = .085 + r() * .03, lean = (r() - .5) * .022, out = face + .007 + n * .0088
      const points = Array.from({ length: 16 }, (_, i) => {
        const turn = i / 16 * Math.PI * 2, hung = (1 - Math.cos(turn)) / 2
        return V(x + Math.sin(turn) * wide * (.45 + .55 * hung) + lean * hung, y + .0085 - hung * tall * 2 + (r() - .5) * .006 * hung, out)
      })
      tube(new T.CatmullRomCurve3(points, true), radius, sheaths[0], 7, .5)
    }
    tube(new T.CatmullRomCurve3([V(x + .012, y - .012, face + .058), V(x + .03, y - .2, face + .062), V(x + .012, y - .3, face + .03), V(x + .022, y - .36, face + .012)], false, 'centripetal'), radius, sheaths[0], 7, .5)
  }
  return o
}
