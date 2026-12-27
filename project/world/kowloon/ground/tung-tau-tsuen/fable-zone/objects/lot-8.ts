import * as T from 'three'
import { random } from '../../../../../../engine/objects'
import { drape, Kit } from './lot-7-kit'
import { cloth, matte } from './lot-7-paint'
import { body, Cage, cage, clutter, cooler, GROUND, H, plant, recess, stacks, Storey, W, washing } from './lot-7-floors'
import { DEEP, store } from './lot-8-store'

// Lot 8: a tenement of 10 storeys beside the corner building. A provisions store on the ground floor, an open
// verandah with a low parapet on the first floor, then eight floors of balconies caged in pale green iron.
// It is built from the same kit as lot 7. The fabric follows the 1987 facade photograph
// (public/references/study-5.jpg); the store, its name and what each balcony holds are invented.
const STOREYS = 10
const renders = ['#d2cdbc', '#c4cbb8', '#d9d0b6', '#c9c6bc', '#bfc8c4']
// Pale green as first painted, as it has faded, and as it was last touched up.
const greens = ['#a9c9ae', '#9dbba6', '#b4cdb0', '#8fae9a']

function plan(): Storey[] {
  const r = random(808)
  return Array.from({ length: STOREYS - 1 }, (_, i) => {
    const pick = <V>(list: V[]) => list[Math.floor(r() * list.length)]
    const wall = pick(renders), frame = pick(['#6f8c7c', '#8a8674', '#7c5a48'])
    if (i === 0) return { wall: renders[0], frame, lights: 0, glass: 2, recess: { parapet: .58 } }
    const tint = pick(greens)
    return {
      wall, frame, lights: 0, glass: Math.floor(r() * 8), recess: { parapet: .86 },
      cage: { x0: .22, x1: W - .22, depth: .26 + Math.floor(r() * 3) * .07, low: .96, high: 2.3 + r() * .06, tint, roof: r() < .3, boarded: r() < .35 ? .25 + r() * .25 : 0, cross: r() < .5 },
      cooler: r() < .25 ? .8 + r() : undefined, wash: pick(['out', 'along', 'along', undefined] as const), plants: Math.floor(r() * 4),
    }
  })
}

// The first floor verandah: plants along the coping, a bamboo blind rolled up under the beam, washing on a pole
// and the store's spare cartons stacked against the wall.
function verandah(k: Kit, y: number) {
  const M = matte(), C = cloth()
  for (const [x, s] of [[.5, 1], [.82, 2], [2.2, 3], [2.62, 5]]) plant(k, x, y + .68, .05, s)
  k.solid(M, new T.CylinderGeometry(.055, .055, W - .6, 10).rotateZ(Math.PI / 2).translate(W / 2, y + 2.26, .12), '#b39a62')
  for (const x of [.6, W - .6]) k.bar(M, x, y + 2.3, .12, .008, .14, .008, '#d9d2ba')
  k.pipe(M, [[.25, y + 2.02, .3], [W - .25, y + 2.0, .3]], .015, '#b59a5e', 6)
  const r = random(4)
  for (let x = .5; x < 2.2; x += .46) k.solid(C, drape(.38, .5 + r() * .25, 1.5 + r(), .03, x * 7).translate(x + .1, y + 2.0, .3), ['#e8e4d8', '#7d93ad', '#c98f92', '#f0eee6'][Math.floor(r() * 4)])
  for (const [x, yy] of [[1.2, .07], [1.24, .37], [1.68, .07]]) k.block(M, x, y + yy + .15, .82, .42, .3, .32, '#a98a5c', [.5, .5])
  // A folding chair left open by the door.
  k.block(M, 2.3, y + .5, .6, .36, .02, .34, '#5d7f96', [.3, .3])
  k.block(M, 2.3, y + .78, .76, .36, .3, .02, '#5d7f96', [.3, .3])
  for (const e of [-1, 1]) { k.strut(M, [2.3 + e * .17, y + .07, .44], [2.3 + e * .17, y + .94, .78], .02, .02, '#8a8d88'); k.strut(M, [2.3 + e * .17, y + .07, .78], [2.3 + e * .17, y + .5, .44], .02, .02, '#8a8d88') }
}

export function build() {
  const k = new Kit(), floors = plan()
  const top = body(k, STOREYS, '#c1bcad', 8, DEEP, 1.25)
  store(k)
  floors.forEach((s, i) => {
    const y = GROUND + i * H
    recess(k, y, s, i + 80)
    const c: Cage | undefined = s.cage
    if (c) {
      cage(k, y, c, i + 80)
      clutter(k, y, c, i + 80)
      if (s.wash) washing(k, y, c, s.wash, i + 80)
      for (let p = 0; p < (s.plants ?? 0); p++) plant(k, c.x0 + .2 + p * .34, y + c.low + .04, -c.depth + .12, i * 7 + p)
    }
    if (s.cooler) cooler(k, s.cooler, y + 1.5, i, 1.05)
  })
  verandah(k, GROUND)
  stacks(k, top, W - .1, .07)
  const g = k.build()
  g.name = 'lot-8'
  return g
}
