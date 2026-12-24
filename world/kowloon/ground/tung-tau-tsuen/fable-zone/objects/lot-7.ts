import * as T from 'three'
import { random } from '../../../../../../engine/objects'
import { Kit } from './lot-7-kit'
import { iron, matte } from './lot-7-paint'
import { body, cage, clutter, cooler, GROUND, H, plant, shadeOn, stacks, Storey, W, washing, windowWall } from './lot-7-floors'
import { barber, DEEP, regions, signs } from './lot-7-barber'

// Lot 7: a tenement of 12 storeys on the city's north face. A barber on the ground floor, eleven floors of caged
// windows above, a water tank on a bracket at the fourth floor and two name boards hung out over the pavement.
// The fabric follows Greg Girard's 1987 photograph of this front (public/references/study-5.jpg). The trades, the
// names on the boards and the order of the floors are invented.
const STOREYS = 12
const renders = ['#d9d2bd', '#bccab6', '#d6bfae', '#b4c3cc', '#d2c094', '#c6c1b4', '#e2ddce']
const frames = ['#6f8c7c', '#8a8674', '#5f7388', '#7c5a48', '#a3a08e']
const cages = ['#5d6a62', '#6b5a4a', '#7a8a80', '#4c5258', '#8a7a5c']

// What each upper floor carries. Drawn from one seed, then the tank floor is cleared on its west half.
function plan(): Storey[] {
  const r = random(707)
  return Array.from({ length: STOREYS - 1 }, (_, i) => {
    const pick = <V>(list: V[]) => list[Math.floor(r() * list.length)]
    const depth = .42 + Math.floor(r() * 3) * .08, tank = i === 3
    return {
      wall: i < 2 ? renders[5] : pick(renders), frame: pick(frames), lights: r() < .4 ? 3 : 4, open: r() < .5 ? Math.floor(r() * 3) : undefined, glass: Math.floor(r() * 8),
      cage: { x0: tank ? 1.52 : .38 + r() * .1, x1: W - .36 - r() * .1, depth, low: .68 + r() * .2, high: 2.2 + r() * .2, tint: pick(cages), roof: r() < .45, boarded: r() < .3 ? .3 + r() * .3 : 0, cross: r() < .4 },
      cooler: r() < .3 ? W - .85 : undefined, wash: i < 2 ? undefined : pick(['out', 'along', 'along', undefined] as const), plants: Math.floor(r() * 4),
    }
  })
}

// A steel tank on two cantilevered angles with struts under them, fed from the pipes beside it.
function tankBracket(k: Kit, y: number) {
  const I = iron(), M = matte(), rust = '#6e4a34', zinc = '#9a9e98', x0 = .3, x1 = 1.3, out = -.98, base = y + .55
  for (const x of [x0, x1]) {
    k.bar(I, x, base, out / 2, .05, .05, -out, rust)
    k.strut(I, [x, base - .62, 0], [x, base - .02, out + .12], .04, .04, rust)
  }
  for (const z of [out + .03, out / 2, -.08]) k.bar(I, (x0 + x1) / 2, base + .04, z, x1 - x0 + .1, .04, .04, rust)
  // The tank: pressed panels with stiffening straps, a loose lid, an overflow that has stained the front.
  const tw = .9, th = .74, td = .72, tx = (x0 + x1) / 2, ty = base + .06 + th / 2, tz = out + .1 + td / 2
  k.block(I, tx, ty, tz, tw, th, td, [zinc, '#a7aba4'], [.45, .37])
  for (const e of [-1, 0, 1]) k.bar(I, tx + e * (tw / 2 - .02), ty, tz - td / 2 - .006, .03, th, .012, '#868a84')
  for (const e of [-1, 1]) k.bar(I, tx, ty + e * (th / 2 - .02), tz - td / 2 - .006, tw, .03, .012, '#868a84')
  k.block(I, tx + .02, ty + th / 2 + .012, tz - .01, tw + .05, .016, td + .05, '#7e8078', [.45, .37])
  k.block(M, tx - .2, ty + th / 2 + .05, tz + .1, .2, .06, .1, '#8f4a3a', [.3, .3])
  k.pipe(I, [[tx + .3, ty + th / 2 - .1, tz - td / 2], [tx + .3, ty + th / 2 - .1, tz - td / 2 - .06], [tx + .3, ty + th / 2 - .2, tz - td / 2 - .06]], .014, '#6a665c', 6)
  k.card(I, tx + .3, ty - .1, tz - td / 2 - .003, .1, .5, [.1, .1, .2, .6], Math.PI, '#7a5234')
  k.pipe(I, [[.14, ty - .2, -.04], [.14, ty - .2, tz], [tx - tw / 2, ty - .2, tz]], .014, '#8b8d88', 6)
}

// A name board hung out over the pavement on an angle frame with two outriggers and wire stays, facing the road.
function hungBoard(k: Kit, y: number, z: number, w: number, h: number, part: [number, number, number, number], tint: string) {
  const I = iron(), M = matte(), A = signs(), frame = '#4a4038'
  k.block(M, W / 2, y, z + .02, w, h, .028, ['#bdb7a6', '#d2ccba'], [.8, .8])
  k.card(A, W / 2, y, z + .004, w - .03, h - .03, part)
  for (const e of [-1, 1]) {
    k.bar(I, W / 2, y + e * (h / 2 + .012), z + .02, w + .05, .028, .045, frame)
    k.bar(I, W / 2 + e * (w / 2 + .012), y, z + .02, .028, h + .05, .045, frame)
    const x = W / 2 + e * (w / 2 - .12)
    for (const yy of [y + h / 2 - .06, y - h / 2 + .06]) k.bar(I, x, yy, z / 2 + .03, .035, .035, -z - .02, frame)
    k.strut(I, [x, y + h / 2 + .7, 0], [x, y + h / 2, z + .05], .008, .008, '#3a3632')
  }
  // Two tin shades with tubes over the board, lit after dark.
  k.bar(M, W / 2, y + h / 2 + .07, z - .08, w * .8, .012, .2, tint, [-.35, 0, 0])
  k.bar(M, W / 2, y + h / 2 + .045, z - .07, w * .7, .026, .026, '#e9eee6')
}

// Loose wires slung across the front from lot to lot.
function wires(k: Kit, y: number, seed: number) {
  const r = random(seed)
  for (let i = 0; i < 3; i++) {
    const a = y + r() * .5, b = y + r() * .5, sag = .1 + r() * .2, z = -.05 - r() * .05
    const line = new T.CatmullRomCurve3([new T.Vector3(0, a, z), new T.Vector3(W / 2, (a + b) / 2 - sag, z - .03), new T.Vector3(W, b, z)])
    k.solid(matte(), new T.TubeGeometry(line, 10, .006, 4), '#26241f')
  }
}

export function build() {
  const k = new Kit(), floors = plan()
  const top = body(k, STOREYS, '#bdb8a9', 7, DEEP)
  barber(k)
  floors.forEach((s, i) => {
    const y = GROUND + i * H
    windowWall(k, y, s, i + 70)
    if (s.cage) {
      cage(k, y, s.cage, i + 70)
      // The cage floor and what stands on it shade the wall below; a tin roof shades the wall above the window.
      shadeOn(k, 'fall', s.cage.x0 - .1, s.cage.x1 + .1, y + s.cage.low, .78)
      if (s.cage.roof) shadeOn(k, 'soft', s.cage.x0 - .04, s.cage.x1 + .04, y + s.cage.high, .5)
      clutter(k, y, s.cage, i + 70)
      if (s.wash) washing(k, y, s.cage, s.wash, i + 70)
      for (let p = 0; p < (s.plants ?? 0); p++) plant(k, s.cage.x0 + .18 + p * .3, y + s.cage.low + .04, -s.cage.depth + .14, i * 5 + p)
    }
    if (s.cooler) { cooler(k, s.cooler, y + 1.3, i); shadeOn(k, 'fall', s.cooler - .36, s.cooler + .36, y + 1.1, .5) }
  })
  tankBracket(k, GROUND + 3 * H)
  // The tank and the two boards stand a metre out: each leaves a soft pool of shade on the wall below it.
  shadeOn(k, 'pool', .1, 1.5, GROUND + 3 * H + .75, 1.1)
  shadeOn(k, 'pool', .1, W - .1, 4.25, 1.0)
  shadeOn(k, 'pool', .2, W - .2, 6.95, .9)
  hungBoard(k, 4.62, -1.08, 2.72, .6, regions.board1, '#77756a')
  hungBoard(k, 7.3, -.96, 2.5, .56, regions.board2, '#6f7a70')
  stacks(k, top, W - .13, .1)
  wires(k, GROUND + .2, 5)
  wires(k, GROUND + 2 * H + .3, 9)
  const g = k.build()
  g.name = 'lot-7'
  return g
}
