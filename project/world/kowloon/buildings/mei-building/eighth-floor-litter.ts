// What the broom leaves on 8/F: a film of dirt in the angle of floor and wall, crumbs packed into it, scraps of
// paper, orange peel and flakes off the paint, thickest in the corners. The runs follow the altar room's and the old
// resident's own walls and stop at their doors. One mesh for the film and
// one for everything lying on it. All inferred.
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { random } from '../../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'
import { doorway, floorPlan, rect } from './layout'
import { drift, litterFinish, printed, sheet, tint } from './litter'
import { floorY, inner, stair, toiletDoor, toilets } from './plan'

type Point = [number, number]
type Kind = 'altar' | 'home' | 'hall'
// Along a wall from one point to another, on the room's side of it.
type Run = { from: Point, to: Point, into: Point, kind: Kind }

// Above the altar room's tiles (.004) and the lino (.003).
const lift = .0058

function runs(): Run[] {
  const rooms = floorPlan(8), out: Run[] = []
  const add = (kind: Kind, from: Point, to: Point, into: Point) => out.push({ kind, from, to, into })

  // The altar room, clear of its skirting (.016) and door frames.
  const altar = rooms.find(p => p.name === 'Altar room')!, a = rect(altar), gate = doorway(altar), wc = toilets[1]
  const s = .017, mid = (wc.west + wc.east) / 2, jamb = toiletDoor / 2 + .035
  add('altar', [a.west + s, a.north + s], [gate.west - .035, a.north + s], [0, 1])
  add('altar', [gate.east + .035, a.north + s], [a.east - s, a.north + s], [0, 1])
  add('altar', [a.east - s, a.north + s], [a.east - s, a.south - s], [-1, 0])
  add('altar', [wc.east + s, a.south - s], [a.east - s, a.south - s], [0, -1])
  add('altar', [a.west + s, a.north + s], [a.west + s, wc.north - s], [1, 0])
  add('altar', [a.west + s, wc.north - s], [mid - jamb, wc.north - s], [0, -1])
  add('altar', [mid + jamb, wc.north - s], [wc.east + s, wc.north - s], [0, -1])
  add('altar', [wc.east + s, wc.north - s], [wc.east + s, a.south - s], [1, 0])

  // The old resident's room, in its own plan (eighth-home.ts): the door east and the washroom door are left clear.
  const home = rooms.find(p => p.name === 'Old resident\'s room' && p.room.door)!, b = rect(home), e = .006
  const own = (from: Point, to: Point, into: Point) =>
    add('home', [b.west + from[0], b.north + from[1]], [b.west + to[0], b.north + to[1]], into)
  own([e, e], [3.3 - e, e], [0, 1])
  own([3.3 - e, e], [3.3 - e, .31], [-1, 0])
  own([3.3 - e, 1.24], [3.3 - e, 3.83 - e], [-1, 0])
  own([2.1 - e, 3.83 - e], [2.3, 3.83 - e], [0, -1])
  own([3.1, 3.83 - e], [3.3 - e, 3.83 - e], [0, -1])
  own([2.1 - e, 3.83 - e], [2.1 - e, 5.08 - e], [-1, 0])
  own([e, 5.08 - e], [2.1 - e, 5.08 - e], [0, -1])
  own([e, e], [e, 5.08 - e], [1, 0])

  // The outer walls beyond the two rooms, either side of the stair well.
  add('hall', [inner.west + e, inner.north + e], [stair.west - .15, inner.north + e], [0, 1])
  add('hall', [stair.entry + .15, inner.north + e], [inner.east - e, inner.north + e], [0, 1])
  add('hall', [inner.west + e, inner.north + e], [inner.west + e, stair.south + .1], [1, 0])
  return out
}

// The dirt itself, densest against the wall (the top of the picture) and breaking into specks. It tiles along x.
let film: T.Material | undefined
function filmFinish() {
  return film ??= new T.MeshStandardMaterial({
    roughness: 1, transparent: true, depthWrite: false, vertexColors: true, polygonOffset: true, polygonOffsetFactor: -2,
    map: canvasMap(512, 64, c => {
      const r = random(8017)
      const wrapped = (x: number, draw: (x: number) => void) => { for (const k of [-512, 0, 512]) draw(x + k) }
      for (let i = 0; i < 260; i++) {
        const x = r() * 512, y = r() * r() * 34, size = 3 + r() * r() * 16, alpha = .1 + r() * .2
        wrapped(x, at => {
          const g = c.createRadialGradient(at, y, 0, at, y, size)
          g.addColorStop(0, `rgba(27,20,12,${alpha})`)
          g.addColorStop(1, 'rgba(27,20,12,0)')
          c.fillStyle = g
          c.fillRect(at - size, y - size, size * 2, size * 2)
        })
      }
      for (let i = 0; i < 1900; i++) {
        const x = r() * 512, y = r() * r() * 62, size = .5 + r() * r() * 1.8
        c.fillStyle = [`rgba(20,14,8,${.35 + r() * .5})`, 'rgba(92,80,58,.55)', 'rgba(168,154,122,.4)'][i % 7 < 4 ? 0 : i % 7 < 6 ? 1 : 2]
        wrapped(x, at => c.fillRect(at, y, size, size * (.5 + r() * .5)))
      }
    }),
  })
}

// A ribbon of the film along one run: its outer edge wanders and it dies away at both ends.
function ribbon({ from, to, into }: Run, y: number, r: () => number) {
  const long = Math.hypot(to[0] - from[0], to[1] - from[1]), n = Math.max(2, Math.ceil(long / .09))
  const at: number[] = [], uv: number[] = [], colour: number[] = [], index: number[] = [], start = r()
  const turn = (to[0] - from[0]) * into[1] - (to[1] - from[1]) * into[0]
  for (let i = 0; i <= n; i++) {
    const t = i / n, end = Math.min(t, 1 - t) * long, x = from[0] + (to[0] - from[0]) * t, z = from[1] + (to[1] - from[1]) * t
    // Broader in the corners, where the broom cannot turn.
    const wide = .06 + r() * .05 + .06 * Math.max(0, 1 - end / .25), alpha = Math.min(1, .35 + end / .09)
    for (const [off, v] of [[0, 1], [wide, 0]]) {
      at.push(x + into[0] * off, y, z + into[1] * off)
      uv.push(start + t * long / 1.1, v)
      colour.push(1, 1, 1, alpha)
    }
    if (i === n) continue
    const k = i * 2
    // Wound to face up whichever way the run goes.
    if (turn < 0) index.push(k, k + 2, k + 1, k + 1, k + 2, k + 3)
    else index.push(k, k + 1, k + 2, k + 1, k + 3, k + 2)
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(at, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setAttribute('color', new T.Float32BufferAttribute(colour, 4))
  g.setAttribute('normal', new T.Float32BufferAttribute(at.map((_, i) => i % 3 === 1 ? 1 : 0), 3))
  g.setIndex(index)
  return g
}

// A torn piece of orange peel, skin and pith, lying either way up.
function peel(size: number, r: () => number) {
  const sweep = 1.3 + r() * 1.4, cup = .7 + r() * .5, over = r() < .35
  const layers = [1, .88].map(k => new T.SphereGeometry(size * k, 7, 4, 0, sweep, 0, cup).scale(1, .7, .6 + size * 12))
  if (!over) for (const g of layers) g.rotateX(Math.PI)
  for (const g of layers) g.computeBoundingBox()
  const low = Math.min(...layers.map(g => g.boundingBox!.min.y))
  // Brought to the middle of the piece, resting on the floor.
  const centre = layers[0].boundingBox!.getCenter(new T.Vector3())
  return layers.map(g => g.translate(-centre.x, -low, -centre.z))
}

// What one household drops is not what another does.
const papers: Record<Kind, string[]> = {
  // Joss paper, red candle wrappers and newsprint.
  altar: ['#c7a45c', '#c7a45c', '#9c2a1e', '#b9b3a2'],
  home: ['#b9b3a2', '#a89c80', '#8d7a54', '#7d8a86', '#9c4b3a'],
  hall: ['#a89c80', '#8d7a54', '#9c4b3a'],
}
// Paint and limewash off the walls above.
const flakes: Record<Kind, string[]> = { altar: ['#a8946a', '#32483a', '#8a7a56'], home: ['#c6bc9a', '#6f877a', '#9db0a4'], hall: ['#b8b296', '#53685a'] }

export function eighthFloorLitter(seed = 8) {
  const r = random(seed), y = floorY(8) + lift, parts: T.BufferGeometry[] = [], films: T.BufferGeometry[] = []
  const pick = <V>(list: V[]) => list[Math.floor(r() * list.length)]
  const put = (g: T.BufferGeometry, color: string, x: number, z: number, high = 0, spread?: number) => {
    g.translate(x, y + high, z)
    parts.push(tint(g, color, r, spread))
  }
  const crumb = (x: number, z: number) => {
    const size = .0015 + r() * r() * .006
    put(new T.TetrahedronGeometry(size * 1.2).scale(1, .45, 1).rotateY(r() * 7), pick(['#2a241a', '#4a4234', '#6e6450', '#9a8f74']), x, z, size * .25)
  }
  const scrap = (kind: Kind, x: number, z: number, wide: number) => {
    put(sheet(wide, wide * (.45 + r() * .5), .004 + r() * .01, r).rotateY(r() * 7), pick(papers[kind]), x, z, .0004, .12)
    printed(parts[parts.length - 1], r)
  }

  for (const run of runs()) {
    const { from, to, into, kind } = run
    const long = Math.hypot(to[0] - from[0], to[1] - from[1]), along: Point = [(to[0] - from[0]) / long, (to[1] - from[1]) / long]
    films.push(ribbon(run, y - .0004, r))
    // A place on this run for something of this radius, clear of the wall and of the ends. Half the time the
    // broom has pushed it toward an end.
    const spot = (radius: number, out: number): Point => {
      let t = r()
      if (r() < .5) t = r() < .5 ? t * t * .3 : 1 - t * t * .3
      const s = radius + t * Math.max(0, long - radius * 2), off = radius + r() * r() * out
      return [from[0] + along[0] * s + into[0] * off, from[1] + along[1] * s + into[1] * off]
    }
    for (let i = Math.round(long * 55); i > 0; i--) crumb(...spot(.008, .07))
    // Hairs, straws and spent sticks.
    for (let i = Math.round(long * 6); i > 0; i--) {
      const stick = kind === 'altar' && r() < .3, length = .02 + r() * .035, thick = stick ? .0013 : .0005
      const [x, z] = spot(length / 2, .08)
      put(new T.CylinderGeometry(thick, thick, length, 4).rotateZ(Math.PI / 2).rotateY(r() * 7), stick ? '#8e3426' : pick(['#1f1c17', '#8d8467', '#6a5b3c']), x, z, thick)
    }
    for (let i = Math.floor(long * 2.2 + r()); i > 0; i--) {
      const wide = .016 + r() * r() * .034
      scrap(kind, ...spot(wide * .75, .09), wide)
    }
    for (let i = Math.floor(long * 7); i > 0; i--) {
      const size = .003 + r() * r() * .008, [x, z] = spot(size, .035)
      put(new T.CircleGeometry(size, 3 + Math.floor(r() * 3)).rotateX(-Math.PI / 2 + (r() - .5) * .25).rotateY(r() * 7), pick(flakes[kind]), x, z, size * .14 + .0004, .15)
    }
    if (kind !== 'hall') for (let i = Math.floor(long * (kind === 'home' ? 1.3 : .7) + r()); i > 0; i--) {
      const size = .012 + r() * .012, [x, z] = spot(size * 1.4, .08), yaw = r() * 7
      peel(size, r).forEach((g, k) => put(g.rotateY(yaw), k ? '#d9bc85' : '#b8661e', x, z, 0, .15))
    }
    // Dust heaped where the run ends.
    for (const [end, way] of [[from, 1], [to, -1]] as const) {
      const size = .018 + r() * .02, off = size * 1.35
      const g = drift(size, size, .003 + r() * .004, r)
      put(g, pick(['#3b362b', '#494234', '#57503f']), end[0] + along[0] * way * off + into[0] * off, end[1] + along[1] * way * off + into[1] * off, 0, .4)
    }
  }

  // The altar room's last sweeping, still lying by the broom at the washroom wall.
  const altar = rect(floorPlan(8).find(p => p.name === 'Altar room')!)
  const hx = toilets[1].east + .21, hz = altar.south - .22
  put(drift(.08, .06, .012, r), '#494234', hx, hz, 0, .45)
  for (let i = 0; i < 160; i++) {
    const a = r() * 7, d = r() * r() * .14
    crumb(hx + Math.cos(a) * d, hz + Math.sin(a) * d)
  }
  for (let i = 0; i < 7; i++) {
    scrap('altar', hx + (r() - .5) * .11, hz + (r() - .5) * .08, .018 + r() * .025)
    parts[parts.length - 1].translate(0, .004 + r() * .008, 0)
  }

  const out = new T.Group()
  for (const [list, finish] of [[films, filmFinish()], [parts, litterFinish('paper')]] as const) {
    const mesh = new T.Mesh(mergeGeometries(list), finish)
    mesh.userData.excludeFromBake = true
    mesh.receiveShadow = true
    out.add(mesh)
  }
  return out
}
