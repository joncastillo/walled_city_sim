import * as T from 'three'
import { paint, rod, type XYZ } from '../../../engine/objects'
import { tier } from '../../../engine/quality'

const jackets = ['#2a2823', '#1d1b18', '#3a2f29', '#1b2526', '#6d6757', '#4a4d49', '#5b332a', '#2d3f4a']

// A light tube for wires seen in bulk.
function line(g: T.Object3D, points: T.Vector3[], radius: number, color: string, round = false) {
  const path = new T.CatmullRomCurve3(points, false, 'centripetal')
  // Wires seen from arm's length need a round section and smooth bends; phones keep the light tube.
  const near = round && tier !== 'low'
  g.add(new T.Mesh(new T.TubeGeometry(path, points.length * (near ? 7 : 3), radius, near ? 7 : 4), paint(color)))
}

// Hang loose wires between anchors. They skip supports, cross over and sag by their span.
export function loose(g: T.Object3D, anchors: (r: () => number, i: number) => XYZ, steps: number,
  { count, sag, lowest, radius = .006 }: { count: number, sag: number, lowest: (x: number) => number, radius?: number }, r: () => number) {
  for (let n = 0; n < count; n++) {
    const points: T.Vector3[] = []
    let i = Math.floor(r() * steps * .6)
    const last = Math.min(steps, i + 2 + Math.floor(r() * steps * .7))
    while (i <= last) {
      const at = new T.Vector3(...anchors(r, i)), before = points.at(-1)
      if (before) {
        const span = before.distanceTo(at), dip = span * sag * (.35 + r())
        for (const t of [.25, .5, .75]) {
          const p = before.clone().lerp(at, t)
          p.x += (r() - .5) * .12
          p.y = Math.max(lowest(p.x), p.y - dip * 4 * t * (1 - t))
          points.push(p)
        }
      }
      points.push(at)
      i += 1 + Math.floor(r() * 2.4)
    }
    if (points.length > 2) line(g, points, radius * (.7 + r()), jackets[Math.floor(r() * jackets.length)])
  }
}

// Thin pipes and wires thrown across a lane at every angle. Runs between walls at +-half.
export function thicket(g: T.Object3D, z: number, reach: number, half: number, pipes: T.Material[], count: number, r: () => number, low = 2.6) {
  const side = () => (r() < .5 ? -1 : 1) * half
  for (let n = 0; n < count; n++) {
    const a = new T.Vector3(side(), low + r() * .62, z + (r() - .5) * reach)
    const b = new T.Vector3(r() < .72 ? -a.x : a.x * (.2 + r() * .5), low + .03 + r() * .62, z + (r() - .5) * reach * 1.9)
    const bend = a.clone().lerp(b, .3 + r() * .4)
    bend.y = Math.max(low - .04, bend.y - r() * .07)
    const path = new T.CatmullRomCurve3([a, a.clone().lerp(bend, .55), bend, bend.clone().lerp(b, .5), b], false, 'centripetal')
    g.add(new T.Mesh(new T.TubeGeometry(path, 10, .007 + r() ** 2 * .02, 6), pipes[n % pipes.length]))
  }
  loose(g, () => [(r() - .5) * 2 * half, low + r() * .6, z + (r() - .5) * reach * 1.4], 7,
    { count: count * 2, sag: .12, lowest: () => low - .16 }, r)
  for (let n = 0; n < Math.round(count / 5); n++)
    knot(g, new T.Vector3((r() - .5) * 1.5 * half, low + .06 + r() * .34, z + (r() - .5) * reach), r)
}

// Spare lengths wound up where they were joined: uneven loops bound with tape, one or two tails let fall.
function knot(g: T.Object3D, centre: T.Vector3, r: () => number) {
  const tape = new T.MeshStandardMaterial({ color: r() < .7 ? '#181715' : '#7a2b20', roughness: .45 })
  const size = .075 + r() * .05, colour = () => jackets[Math.floor(r() * jackets.length)]
  for (let loop = 0; loop < 7; loop++) {
    const turn = new T.Euler((r() - .5) * .9, r() * 3, (r() - .5) * .9), wide = size * (.6 + r() * .6)
    const points = Array.from({ length: 9 }, (_, i) => {
      const a = i / 8 * Math.PI * 2
      // The loops share a binding at the top and belly out below it.
      return new T.Vector3(Math.sin(a) * wide * .75, (Math.cos(a) - 1) * wide * (.8 + .06 * r()), (r() - .5) * .025)
        .applyEuler(turn).add(centre)
    })
    line(g, points, .0045 + r() * .004, colour(), true)
  }
  const wrap = new T.Mesh(new T.CylinderGeometry(.019, .022, .045, 10), tape)
  wrap.position.copy(centre).y -= .004
  wrap.rotation.z = Math.PI / 2 + (r() - .5) * .5
  g.add(wrap)
  const tails = 1 + Math.floor(r() * 2)
  for (let t = 0; t < tails; t++) {
    const length = .14 + r() * .2, x = (r() - .5) * .1, z = (r() - .5) * .1
    line(g, [centre.clone(), centre.clone().add(new T.Vector3(x * .5, -length * .4, z * .5)),
      centre.clone().add(new T.Vector3(x, -length, z)), centre.clone().add(new T.Vector3(x * 1.5, -length * .93, z * 1.4))], .004 + r() * .004, colour(), true)
  }
}

// A bundle that slumps down a wall and coils on the floor. Out points away from the wall.
export function slump(g: T.Object3D, top: XYZ, floor: number, out: [number, number], count: number, r: () => number) {
  const along = [-out[1], out[0]]
  const tape = new T.MeshStandardMaterial({ color: '#161513', roughness: .45 })
  const steel = new T.MeshStandardMaterial({ color: '#59483a', roughness: .65, metalness: .5 })
  const at = (away: number, y: number, beside = 0): XYZ =>
    [top[0] + out[0] * away + along[0] * beside, y, top[2] + out[1] * away + along[1] * beside]
  // The drop hangs from a short iron arm, lashed where it leaves and again lower down.
  rod(g, at(-.2, top[1] + .012), at(.04, top[1] + .012), .009, steel, 8)
  rod(g, at(-.2, top[1] + .012), at(-.2, top[1] - .07), .014, steel, 6)
  for (const [down, away, width] of [[.015, .006, .03], [.2, .045, .022]]) {
    const y = top[1] - (top[1] - floor) * down
    const wrap = new T.Mesh(new T.TorusGeometry(width, .009, 6, 16), tape)
    wrap.position.set(...at(away, y))
    wrap.rotation.x = Math.PI / 2
    g.add(wrap)
  }
  for (let n = 0; n < count; n++) {
    const points: T.Vector3[] = []
    const push = (y: number, away: number, beside: number) => points.push(new T.Vector3(
      top[0] + out[0] * away + along[0] * beside, y, top[2] + out[1] * away + along[1] * beside))
    const lean = (r() - .5) * .16, belly = .03 + r() * .07, drop = top[1] - floor
    push(top[1], 0, lean * .3)
    push(top[1] - drop * .2, belly, lean * .6 + (r() - .5) * .05)
    push(top[1] - drop * (.45 + r() * .1), belly * .6, lean + (r() - .5) * .08)
    const ends = r()
    if (ends < .3) {
      // Some stop short with a hooked end.
      push(floor + drop * .28, belly + .03, lean * 1.2)
      push(floor + drop * .25, belly + .07, lean * 1.2 + .04)
      push(floor + drop * .31, belly + .08, lean * 1.2 + .07)
    } else {
      push(floor + .22, belly, lean * 1.3)
      const size = .07 + r() * .09, turns = 1 + r() * 1.6, spin = r() < .5 ? -1 : 1
      for (let a = 0; a < turns * 6; a++) {
        const angle = a / 6 * Math.PI * 2 * spin
        push(floor + .012 + a * .004 + r() * .008, .06 + size * (1 - Math.cos(angle)) * .7, lean * 1.3 + Math.sin(angle) * size * 1.3)
      }
    }
    const radius = .005 + r() * .006
    line(g, points, radius, jackets[Math.floor(r() * jackets.length)], true)
    // A cut end shows its copper.
    if (ends < .3) {
      const end = points.at(-1)!, back = points.at(-2)!, tip = end.clone().sub(back).normalize().multiplyScalar(.024)
      for (let k = -1; k <= 1; k++) rod(g, end.toArray(),
        end.clone().add(tip).add(new T.Vector3(k * .006, Math.abs(k) * .004, k * .004)).toArray(), .0013, '#a4653a', 4)
    }
  }
}

// A hose lying along the foot of a wall.
export function trailing(g: T.Object3D, from: number, to: number, place: (z: number) => [number, number], color: string, radius: number, r: () => number) {
  const points: T.Vector3[] = []
  for (let z = from; z > to; z -= .34 + r() * .2) {
    const [x, y] = place(z)
    points.push(new T.Vector3(x + (r() - .5) * .07, y + radius, z))
  }
  line(g, points, radius, color)
}
