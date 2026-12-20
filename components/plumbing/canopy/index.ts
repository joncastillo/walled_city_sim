import * as T from 'three'
import { box, random, rod, wire, type XYZ } from '../../../engine/objects'
import { aged } from '../../../materials/oxidation'

// Overhead pipework as reusable pieces. Every run ends in a wall or ceiling, or rests on a bracket.
const tones = ['#5d5a52', '#47453f', '#6a6558', '#3c3f3a', '#503a2c', '#726b5d']
const iron = () => aged('#4a3a30')

// A run through its corners, with a tight elbow at each turn and a collar either side of it.
export function run(g: T.Object3D, points: XYZ[], radius: number, color: string, bend = radius * 2.6) {
  const finish = aged(color), collar = aged('#5a4a3c')
  const p = points.map(v => new T.Vector3(...v))
  let from = p[0]
  for (let i = 1; i < p.length; i++) {
    const at = p[i], next = p[i + 1]
    if (!next) { rod(g, from.toArray(), at.toArray(), radius, finish, 12); break }
    const before = at.clone().sub(from), after = next.clone().sub(at)
    const cut = Math.min(bend, before.length() * .45, after.length() * .45)
    const a = at.clone().addScaledVector(before.normalize(), -cut)
    const b = at.clone().addScaledVector(after.normalize(), cut)
    rod(g, from.toArray(), a.toArray(), radius, finish, 12)
    const elbow = new T.Mesh(new T.TubeGeometry(new T.QuadraticBezierCurve3(a, at, b), 10, radius * 1.03, 10), finish)
    g.add(elbow)
    rod(g, a.clone().addScaledVector(before, -.035).toArray(), a.toArray(), radius * 1.22, collar, 12)
    rod(g, b.toArray(), b.clone().addScaledVector(after, .035).toArray(), radius * 1.22, collar, 12)
    from = b
  }
}

// Tiers of small pipes on angle brackets. The wall is the plane x = 0, the pipes run along z.
export function wallPipeRack({ length = 2.4, rows = 8, gap = .125, reach = .3, seed = 1 } = {}) {
  const g = new T.Group(), r = random(seed), steel = iron()
  const arms = [-length / 2 + .2, 0, length / 2 - .2]
  for (let row = 0; row < rows; row++) {
    const y = row * gap, count = 1 + Math.floor(r() * 2.8)
    for (const z of arms) {
      box(g, [reach / 2, y, z], [reach, .022, .03], steel)
      rod(g, [0, y - .12, z], [reach * .7, y, z], .008, steel, 6)
    }
    for (let n = 0; n < count; n++) {
      const radius = .012 + r() ** 2 * .03, x = Math.max(radius, reach - .03 - n * .09 - r() * .02)
      const h = y + .011 + radius
      // Both ends turn back into the wall.
      const a = -length / 2 - r() * .08, b = length / 2 + r() * .08
      run(g, [[0, h, a], [x, h, a], [x, h, b], [0, h, b]], radius, tones[Math.floor(r() * tones.length)])
    }
  }
  // Branches slant across the tiers and go back into the wall above and below.
  for (let i = 0; i < 3; i++) {
    const z = (r() - .5) * length * .6, x = reach + .04, low = -.1 - r() * .2, high = rows * gap + r() * .2
    const lean = (i % 2 ? 1 : -1) * (.2 + r() * .45)
    run(g, [[0, low, z], [x, low, z], [x, high, z + lean], [0, high, z + lean]], .018 + r() * .01, tones[i * 2])
  }
  // Steep leads of small bore cross the whole rack.
  for (let i = 0; i < 2; i++) {
    const z = .1 + i * .5, x = reach + .08
    run(g, [[0, rows * gap + .12, z - .35], [x, rows * gap + .1, z - .35], [x, -.12, z + .1], [0, -.14, z + .1]], .013, tones[5])
  }
  // A short bend ending in a plugged drop, a junction block and its cap.
  const y = gap * (rows - 2.5)
  run(g, [[reach, y, .55], [reach + .06, y, .06], [reach + .06, y - gap * 2, .06]], .036, tones[2])
  box(g, [reach + .03, y - gap * 2.6, -.02], [.09, .13, .2], aged('#8d8877'))
  rod(g, [reach, y - gap * 1.4, -.12], [reach + .12, y - gap * 1.4, -.12], .05, aged('#b4b0a0'), 14)
  // Thin leads lie over the tiers, tied at the brackets.
  for (let i = 0; i < 24; i++) {
    const level = r() * rows * gap, points: XYZ[] = []
    for (let k = 0; k <= 4; k++) points.push([reach + .02 + r() * .03, level + (r() - .5) * .22 + (k - 2) * (r() - .4) * .09, -length / 2 + k * length / 4])
    points[0][0] = points[4][0] = 0
    wire(g, points, .003 + r() * .004, ['#1e1c19', '#77705f', '#4a3f33'][i % 3])
  }
  return g
}

// Large bends dropping out of the ceiling around a hung angle iron. The ceiling is y = 0.
export function riserKnot({ width = 1.8, depth = 1.1, seed = 2 } = {}) {
  const g = new T.Group(), r = random(seed), steel = iron()
  const at = () => (r() - .5) * width * .8
  for (let i = 0; i < 5; i++) {
    const x = at(), z = (r() - .5) * .5, y = -.14 - r() * .42, x2 = x + (r() - .5) * .7
    const radius = i < 2 ? .072 : .032 + r() * .02
    run(g, [[x, 0, z], [x, y, z], [x2, y - r() * .06, z], [x2 + (r() - .5) * .2, -depth - r() * .2, z - r() * .2],
      [x2, -depth - .3, -.6], [x2, 0, -.6]], radius, tones[(i * 2 + 1) % tones.length], radius * 2.4)
  }
  for (let i = 0; i < 9; i++) {
    const x = at(), z = .02 + r() * .3
    run(g, [[x, 0, z], [x + (r() - .5) * .35, -depth * (.5 + r() * .6), z], [x + (r() - .5) * .3, -depth * (.8 + r() * .5), -.5],
      [x, 0, -.6]], .012 + r() * .018, tones[Math.floor(r() * tones.length)])
  }
  // The front bend crosses over and drops.
  run(g, [[width * .3, 0, .36], [width * .3, -.2, .36], [-width * .14, -.27, .36], [-width * .12, -depth * .75, .28],
    [-width * .12, -depth - .2, -.6], [-width * .12, 0, -.6]], .066, tones[2], .2)
  for (const x of [width * .08, width * .13]) run(g, [[x, 0, .33], [x, -depth - .1, .3], [x, -depth - .1, -.6], [x, 0, -.6]], .032, tones[5])
  // Level runs from wall to wall tie the knot together.
  for (const [y, z, radius] of [[-.3, .34, .028], [-.62, .3, .019], [-depth * .9, .12, .024]]) {
    rod(g, [-width / 2, y - .05, z], [width / 2, y + .04, z], radius, aged(tones[Math.floor(r() * 4)]), 10)
  }
  const bar = -depth * .82
  box(g, [0, bar, .4], [width, .06, .05], aged('#5b3429'))
  for (const x of [-width * .42, width * .4]) rod(g, [x, bar, .4], [x, 0, .4], .009, steel, 6)
  for (let i = 0; i < 34; i++) {
    const x = at(), z = .1 + r() * .38
    wire(g, [[x, 0, z], [x + (r() - .5) * .4, -depth * r(), z + .05], [x + (r() - .5) * .5, -depth * (.5 + r() * .7), z],
      [x + (r() - .5) * .7, 0, z - .5]], .002 + r() * .0045, ['#1e1c19', '#77705f', '#3b332b'][i % 3])
  }
  box(g, [width * .06, -depth * .55, .43], [.17, .12, .05], aged('#a8a08a'))
  rod(g, [width * .06, -depth * .49, .43], [width * .06, 0, .43], .014, steel, 8)
  return g
}

// Pipes slanting from high on one side down to a header, then turning back into the dark.
export function pipeFan({ width = 1.8, length = 1.6, drop = .9, count = 11, seed = 3 } = {}) {
  const g = new T.Group(), r = random(seed), half = width / 2, steel = iron()
  for (let i = 0; i < count; i++) {
    const t = i / (count - 1), radius = .014 + r() * .016, z = .02 + r() * .3
    // Parallel slants: in from the ceiling, down to the right, then back to the far wall of the slot.
    const x = -half * .85 + t * width * .62, low = -drop * (.42 + t * .25 + r() * .2)
    run(g, [[x, 0, z - .05], [x + width * .03, -.04 - r() * .08, z], [x + width * (.27 + r() * .08), low, z],
      [x + width * .3, low, -length * .5], [half, low, -length * .5]], radius, tones[Math.floor(r() * tones.length)])
  }
  // A second, deeper bank of slants fills the gaps.
  for (let i = 0; i < 8; i++) {
    const x = -half * .7 + i * width * .08, low = -drop * (.3 + i * .05 + r() * .15), z = -.2 - r() * .3
    run(g, [[x, 0, z - .1], [x + width * .02, -.05, z], [x + width * .3, low, z], [half, low, z]], .012 + r() * .014, tones[i % tones.length])
  }
  // Straight drops on the left, level runs below.
  for (let i = 0; i < 6; i++) {
    const x = -half * (.92 - i * .09) + r() * .04, lean = (r() - .4) * .22, z = .2 + r() * .2
    run(g, [[x, 0, z], [x + lean, -drop * 1.3 - r() * .2, z], [-half, -drop * 1.3 - r() * .2, z]], .01 + r() * .014, tones[i])
  }
  for (let i = 0; i < 8; i++) {
    const y = i < 3 ? -drop * (.08 + i * .11) : -drop * (.72 + (i - 3) * .12) - r() * .05, z = -r() * .3
    run(g, [[-half, y, z], [half, y + (r() - .5) * .12, z]], .01 + r() * .02, tones[(i + 2) % tones.length])
  }
  for (let i = 0; i < 10; i++) {
    const x = (r() - .5) * width * .8, z = .2 + r() * .15
    wire(g, [[x, 0, z], [x + r() * .12, -drop * (.3 + r() * .3), z], [x + .1 + r() * .25, -drop * (.7 + r() * .4), z - .1], [x + .3, -drop * 1.08, -.02]], .0025 + r() * .003, ['#6d6657', '#1e1c19'][i % 2])
  }
  for (const x of [-half * .55, half * .7]) {
    rod(g, [x, 0, -.02], [x, -drop * 1.08, -.02], .02, aged('#3e3a32'), 8)
    box(g, [x, -drop * .5, -.02], [.06, .03, .06], steel)
  }
  box(g, [0, -drop * 1.08, -.02], [width, .04, .04], steel)
  return g
}
