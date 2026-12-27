// The stair from the brush works' floor to the one above: a site made balustrade of square steel bars under a round
// timber handrail in iron collars, worn bright by hands, the flights closed underneath by their sloping slab,
// rendered risers on the plank flight and grime packed into the corner of every step. Nothing here is in the light
// bake. Inferred, after the barred rails of the section drawing.
import * as T from 'three'
import { weather } from '../../../../components/architecture/b1-parts/weather'
import { parts, type Parts, type XYZ } from '../../../../components/props/brush-works/kit'
import { about } from '../../../../../engine/tag'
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

function balustrade({ add, box, rod, tube, ball, shade, rng }: Parts) {
  // A square bar between two points in the plane of the rail.
  const bar = (name: 'iron' | 'rust', [x0, y0]: [number, number], [x1, y1]: [number, number], z: number) =>
    box(name, [.012, Math.hypot(x1 - x0, y1 - y0), .012], [(x0 + x1) / 2, (y0 + y1) / 2, z], [0, 0, -Math.atan2(x1 - x0, y1 - y0)], .0015)
  for (const [up, { z, step, at }] of flights.entries()) {
    // A flat strip lying along the pitch, 'high' above it, between a and b.
    const strip = (a: number, b: number, high: number, deep: number, wide: number, off = 0) =>
      box('iron', [(a - b) * Math.hypot(1, slope), deep, wide], [(a + b) / 2, at((a + b) / 2) + high, z + off], [0, 0, (up ? 1 : -1) * Math.atan(slope)], .0015)
    for (let i = 0; i < 8; i++) {
      const [centre, foot] = step(i)
      for (const side of [-.25, .25]) {
        // The end post takes this bar's place.
        if (side > 0 && i === (up ? 7 : 0)) continue
        const x = centre + side * t, top = at(x) + rail - .018
        // Cut and welded by hand: no two quite upright.
        const lean = (rng() - .5) * .012, stock = rng() < .2 ? 'rust' : 'iron'
        shade(.075, .075, [x, foot + .0012, z], true)
        box('iron', [.038, .006, .038], [x, foot + .004, z], [0, (rng() - .5) * .2, 0], .001)
        for (const s of [-1, 1]) rod('rust', [x + s * .013, foot + .007, z], [x + s * .013, foot + .01, z], .0033, 6)
        // The weld heaped round the foot, and the smaller one under the rail.
        rod('rust', [x, foot + .007, z], [x, foot + .018, z], .012, 7, .007)
        rod('iron', [x + lean, top - .03, z], [x + lean, top - .019, z], .0075, 7, .011)
        if (!up && i === 3 && side > 0) {
          // Kicked out of true by a load going past, and never straightened.
          const knee: XYZ = [x + lean / 2, foot + .34, z + .022]
          rod(stock, [x, foot + .006, z], knee, .0075, 4)
          rod(stock, knee, [x + lean, top, z], .0075, 4)
        } else if (up && i === 4 && side < 0) {
          // Broken off low and mended: a length of ribbed reinforcing bar wired to the stub.
          bar('rust', [x, foot + .006], [x, foot + .11], z)
          rod('rust', [x + .013, foot + .035, z], [x + lean, top, z], .0065, 8)
          for (let h = foot + .13; h < top - .06; h += .022) {
            const along = (h - foot - .035) / (top - foot - .035)
            rod('rust', [x + .013 + (lean - .013) * along, h, z], [x + .013 + (lean - .013) * along, h + .004, z], .0082, 8)
          }
          for (let k = 0; k < 6; k++) add('black', new T.TorusGeometry(.0125, .0017, 5, 12).rotateX(Math.PI / 2 + (rng() - .5) * .25).translate(x + .0065, foot + .048 + k * .009, z))
        } else bar(stock, [x, foot + .006], [x + lean, top], z)
      }
    }
    // A flat rail ties the bars below the handrail, welded to one face of them.
    strip(entry - .05, turn + .04, .26, .024, .006, .0085)
    // The handrail: timber screwed down to a flat iron that the bars are welded to.
    strip(entry - .03, turn + .02, rail - .037, .006, .026)
    rod('darkwood', [entry, at(entry) + rail, z], [turn, at(turn) + rail, z], .0285, 14)
    ball('darkwood', .0285, [entry, at(entry) + rail, z])
    // Iron collars over the ends and over the joint between two lengths of timber, each with its screw.
    for (const x of [entry - .016, turn + 1.02 + up * .17, turn + .016]) {
      rod('iron', [x - .015, at(x - .015) + rail, z], [x + .015, at(x + .015) + rail, z], .0312, 14)
      ball('rust', .0045, [x, at(x) + rail + .0375, z], [1, .5, 1])
    }
  }
  // The level bend that carries the hand round the turn from one flight's rail to the other's.
  const y = half + rail
  tube('darkwood', [[turn, y, lower], [turn - .06, y, lower + .018], [turn - .09, y, mid], [turn - .06, y, upper - .018], [turn, y, upper]], .0285, 14)
  rod('iron', [turn + .029, y, mid], [turn - .07, y, mid], .011, 8)
  // Newels: at the foot and the head, standing on their steps in bolted shoes.
  const newel = (x: number, z: number, from: number, to: number) => {
    box('iron', [.042, to - from, .042], [x, (from + to) / 2, z], [0, 0, 0], .004)
    box('iron', [.052, .012, .052], [x, to + .002, z], [0, 0, 0], .002)
    rod('iron', [x, to + .006, z], [x, to + .022, z], .016, 10, .01)
    ball('iron', .027, [x, to + .042, z])
  }
  for (const [z, floor, high] of [[lower, low + rise + .004, low + rail + .05], [upper, floorY(10) + .018, floorY(10) + rail + .05]]) {
    const x = entry - .05
    newel(x, z, floor, high)
    shade(.15, .15, [x, floor + .0012, z], true)
    box('rust', [.08, .01, .08], [x, floor + .005, z], [0, 0, 0], .001)
    for (const [dx, dz] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) rod('rust', [x + dx * .03, floor + .01, z + dz * .03], [x + dx * .03, floor + .017, z + dz * .03], .006, 6)
  }
  // The turn's newel stands off the open well, bolted through a plate to the edge of the half landing.
  newel(turn + .029, mid, half - .155, y + .03)
  box('rust', [.008, .15, .11], [turn + .004, half - .083, mid], [0, 0, 0], .001)
  for (const side of [-1, 1]) for (const h of [-.12, -.045]) rod('rust', [turn + .008, half + h, mid + side * .039], [turn + .017, half + h, mid + side * .039], .0065, 6)
}

// Old dark paint on the ironwork, chipped to red lead and rusting up from the welds at each step, rubbed to bare
// steel here and there higher up.
const ironWear = `
  float south = step(${mid.toFixed(3)}, wearAt.z);
  float along = mix(${entry.toFixed(3)} - wearAt.x, wearAt.x - (${turn.toFixed(3)}), south) / ${t.toFixed(4)};
  float up = wearAt.y - mix(${low.toFixed(3)}, ${half.toFixed(3)}, south) - (floor(clamp(along, 0., 7.99)) + 1.) * ${rise.toFixed(3)};
  float freckle = wFbm(wearAt * 44.) + (wNoise(wearAt * 170.) - .5) * .2;
  float foot = 1. - smoothstep(.02, .2, up + (wFbm(wearAt * 23.) - .5) * .12);
  float chip = smoothstep(.57, .59, freckle + foot * .14);
  float rust = smoothstep(.61, .67, freckle + foot * .24);
  float rub = smoothstep(.56, .74, wFbm(wearAt * 9. + 31.)) * smoothstep(.3, .6, up);
  vec3 coat = vec3(.075, .095, .08) * (.65 + .7 * wFbm(wearAt * 5.)) * (.9 + .2 * wNoise(wearAt * 300.));
  coat = mix(coat, vec3(.17, .055, .028), chip);
  coat = mix(coat, vec3(.14, .055, .018) * (.5 + wNoise(wearAt * 230.)), rust);
  diffuseColor.rgb = mix(coat, vec3(.17, .155, .135), rub * (1. - rust) * .7);
  wearRough = mix(.5 - .2 * rub, .88, rust);
  wearMetal = mix(.25 + .5 * rub, .1, rust);
  wearBump = .0004 * chip + .0009 * rust * wNoise(wearAt * 260.);
`

// The timber handrail: old brown varnish with the grain along the pitch, worn bright on the crown by hands and
// black with grease on the shoulders and underneath.
const railWear = `
  float south = step(${mid.toFixed(3)}, wearAt.z);
  float level = step(${turn.toFixed(3)}, wearAt.x);
  float across = wearAt.y - mix(-1., 1., south) * level * wearAt.x * ${slope.toFixed(4)};
  float grain = wNoise(vec3(wearAt.x * 7., across * 260., wearAt.z * 260.));
  float crown = smoothstep(.25, .9, wearUp.y);
  float worn = crown * smoothstep(.32, .62, wFbm(wearAt * vec3(5., 7., 5.)));
  float grime = (1. - crown) * smoothstep(.4, .7, wFbm(wearAt * 13.));
  diffuseColor.rgb *= vec3(.66, .46, .36) * (.68 + .64 * grain);
  diffuseColor.rgb *= mix(vec3(1.), vec3(2.1, 1.85, 1.5), worn);
  diffuseColor.rgb *= 1. - .55 * grime;
  wearRough = mix(.58, .24, worn) + .2 * grime;
`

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

// Toes have knocked and blacked the risers of both flights, low down: tiled below the turn, rendered above it.
function kicks({ box, rng }: Parts) {
  const tiled = (inner.north + mid - .05) / 2, plank = (mid + .05 + stair.south) / 2
  // Each face's x, the way it looks, its foot and its middle across the flight.
  const faces = Array.from({ length: 8 }, (_, i) => [
    [turn + i * t - .0102, -1, half + i * rise, plank],
    [entry - i * t + .0087, 1, low + i * rise, tiled],
  ]).flat()
  const wide = stair.south - mid - .068
  for (const [x, way, foot, z] of faces) for (let k = 0; k < 7; k++) {
    box(k % 3 ? 'iron' : 'dust', [.0012, .003 + rng() * .006, .012 + rng() * .04],
      [x + way * k * .0001, foot + .014 + rng() * rng() * .07, z + (rng() - .5) * (wide - .14)],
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
      if (doc === 'home-core-rail') {
        weather(made, 'brush-rail-iron', ironWear, name => name === 'brushworks-iron')
        weather(made, 'brush-rail-wood', railWear, name => name === 'brushworks-darkwood')
      }
      made.traverse(o => { o.userData.excludeFromBake = true })
      g.add(made)
    })
  }
}
