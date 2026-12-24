// The stair from the brush works' floor to the one above: a site made balustrade of square steel bars under a round
// handrail worn bright by hands, the flights closed underneath by their sloping slab, rendered risers on the plank
// flight and grime packed into the corner of every step. Nothing here is in the light bake. Inferred, after the
// barred rails of the section drawing.
import * as T from 'three'
import { parts, type Parts, type XYZ } from '../../../../components/props/brush-works/kit'
import { about } from '../../../../engine/tag'
import { wallFinish, withRelief } from '../../../../materials/wall-finish'
import { floorY, inner, stair } from './plan'

const { tread: t, entry, turn, mid } = stair
const low = floorY(9), rise = (floorY(10) - low) / 16, half = low + rise * 8, slope = rise / t
const rail = .9, lower = mid - .09, upper = mid + .09

// A flight's run: its height at x, on the line through the rail posts.
const flights = [
  { z: lower, step: (i: number) => [entry - (i + .5) * t, low + (i + 1) * rise + .004] as const, at: (x: number) => low + (entry - x) * slope },
  { z: upper, step: (i: number) => [turn + (i + .5) * t, half + (i + 1) * rise + .02] as const, at: (x: number) => half + (x - turn) * slope },
]

function balustrade({ box, rod, ball, rng }: Parts) {
  for (const { z, step, at } of flights) {
    for (let i = 0; i < 8; i++) {
      const [centre, foot] = step(i)
      for (const side of [-.25, .25]) {
        const x = centre + side * t, top = at(x) + rail - .018
        // Cut and welded by hand: no two quite upright.
        const lean = (rng() - .5) * .012
        box('iron', [.038, .006, .038], [x, foot + .004, z], [0, 0, 0], .001)
        rod(rng() < .2 ? 'rust' : 'iron', [x, foot + .006, z], [x + lean, top, z], .0075, 4)
        for (const s of [-1, 1]) rod('rust', [x + s * .012, foot + .007, z], [x + s * .012, foot + .01, z], .003, 6)
      }
    }
    // A flat rail ties the bars below the handrail.
    const a = entry - .04, b = turn + .04
    rod('iron', [a, at(a) + .26, z], [b, at(b) + .26, z], .0065, 4)
    rod('darkwood', [entry, at(entry) + rail, z], [turn, at(turn) + rail, z], .0285, 12)
    // Where hands run, the paint is gone and the wood is greased dark.
    rod('black', [entry - .12, at(entry - .12) + rail, z], [entry - .42, at(entry - .42) + rail, z], .0292, 12)
  }
  // Newels: at the foot, in the turn and at the head, each with its bolted shoe.
  const posts: [number, number, number, number][] = [
    [entry - .022, lower, low + .002, low + rail + .06], [turn + .022, mid, half + .002, half + rail + .08],
    [entry - .022, upper, floorY(10) + .002, floorY(10) + rail + .06]]
  for (const [x, z, from, to] of posts) {
    box('iron', [.042, to - from, .042], [x, (from + to) / 2, z], [0, 0, 0], .003)
    box('rust', [.09, .01, .09], [x, from + .005, z], [0, 0, 0], .001)
    ball('iron', .03, [x, to + .02, z])
  }
  for (const z of [lower, upper]) rod('iron', [turn + .022, half + rail, mid], [turn + .002, half + rail, z], .016, 8)
}

// The sloping slab under a flight, a hair clear of the step blocks it carries.
function waist(x: (i: number) => number, under: (i: number) => number, floor: number, at: (x: number) => number, z0: number, z1: number) {
  const points: [number, number][] = []
  for (let i = 0; i < 8; i++) points.push([x(i), under(i) - .002], [x(i + 1), under(i) - .002])
  for (const i of [8, 0]) points.push([x(i), Math.max(floor, at(x(i)) - .215)])
  const shape = new T.ExtrudeGeometry(new T.Shape(points.map(([px, py]) => new T.Vector2(px, py))), { depth: z1 - z0, bevelEnabled: false })
  return shape.translate(0, 0, z0)
}

// The slabs under both flights and the rendered faces of the plank flight's risers, in the stair's own old render.
function render(g: T.Group) {
  const slab = withRelief(wallFinish('plaster', 58, '#938d80', .7)), face = withRelief(wallFinish('cement', 92, '#a29b86', .5))
  const add = (shape: T.BufferGeometry, finish: T.Material) => g.add(new T.Mesh(shape, finish))
  add(waist(i => entry - i * t, i => low + (i + 1) * rise - .2, low - .19, flights[0].at, inner.north + .008, mid - .058), slab)
  add(waist(i => turn + i * t, i => half + (i + 1) * rise - .2, half - .178, flights[1].at, mid + .058, stair.south - .012), slab)
  const z = (mid + .05 + stair.south) / 2, wide = stair.south - mid - .068
  for (let i = 0; i < 8; i++) {
    const shape = new T.BoxGeometry(.007, rise - .014, wide - (i % 3) * .012)
    add(shape.translate(turn + i * t - .006, half + (i + .5) * rise - .001, z), face)
  }
}

// Toes have knocked and blacked the plank flight's risers, low down.
function kicks({ box, rng }: Parts) {
  const z = (mid + .05 + stair.south) / 2, wide = stair.south - mid - .068
  for (let i = 0; i < 8; i++) for (let k = 0; k < 7; k++) {
    box(k % 3 ? 'iron' : 'dust', [.0012, .003 + rng() * .006, .012 + rng() * .04],
      [turn + i * t - .0102 - k * .0001, half + i * rise + .014 + rng() * rng() * .07, z + (rng() - .5) * (wide - .14)],
      [(rng() - .5) * .9, 0, 0], 0)
  }
}

// Dust, hair and crumbs in the angle of each step, thickest against the wall.
function grime({ shade, box, rng }: Parts) {
  for (const [up, { step }] of flights.entries()) for (let i = 0; i < 8; i++) {
    const [x, y] = step(i), wall = up ? stair.south - .012 : inner.north + .012, out = up ? -1 : 1
    shade(t * .98, .26, [x, y + .0045, wall + out * .12], true)
    shade(.09, up ? .88 : .8, [x + (up ? 1 : -1) * t * .38, y + .005, up ? stair.south - .46 : inner.north + .45], true)
    for (let k = 0; k < 16; k++) {
      const long = .004 + rng() * .016
      box(k % 4 ? 'dust' : 'paper', [long, .0025, .004 + rng() * .006],
        [x + (rng() - .5) * t * .8, y + .004, wall + out * (.008 + rng() * rng() * .2)], [0, rng() * 3, 0], 0)
    }
  }
}

export function brushStair(g: T.Group) {
  about(g, 'home-stair-steps', () => {
    const made = new T.Group()
    render(made)
    made.traverse(o => { o.userData.excludeFromBake = true })
    g.add(made)
  })
  for (const [doc, build] of [['home-core-rail', [balustrade]], ['home-stair-steps', [kicks, grime]]] as const) {
    about(g, doc, () => {
      const p = parts(doc.length * 37)
      for (const part of build) part(p)
      const made = p.build('brush-stair')
      made.traverse(o => { o.userData.excludeFromBake = true })
      g.add(made)
    })
  }
}
