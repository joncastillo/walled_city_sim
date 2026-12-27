import * as T from 'three'
import { box, random, rod, wire, type XYZ } from '../../../../engine/objects'
import { aged } from '../../../materials/oxidation'
import { canvasMap } from '../../../materials/canvas-map'
import { lengthFittings } from './fittings'

// Overhead pipework as reusable pieces. Every run ends in a wall or ceiling, or rests on a bracket.
const tones = ['#69665e', '#4c4a46', '#7a756a', '#3e423f', '#544032', '#86806f']
const iron = () => aged('#453c36')

// Old paint on round pipe: smooth, with drip streaks, grime and only a little rust.
const coats = new Map<string, T.Material>()
function coat(color: string) {
  let made = coats.get(color)
  if (made) return made
  const r = random(parseInt(color.slice(1), 16))
  const map = canvasMap(128, 512, c => {
    c.fillStyle = color
    c.fillRect(0, 0, 128, 512)
    // Fine pitting keeps the surface from reading as plastic.
    for (let i = 0; i < 2600; i++) {
      c.fillStyle = i % 3 ? '#140f0b38' : '#ddd6c41c'
      c.fillRect(r() * 128, r() * 512, 1 + r() * 2, 1 + r() * 2)
    }
    for (let i = 0; i < 260; i++) {
      c.fillStyle = ['#14100d30', '#e8e2d414', '#5a2f1a22'][i % 3]
      c.fillRect(r() * 128, r() * 512, 1 + r() * 4, 8 + r() ** 2 * 120)
    }
    // Dirt lies in long uneven patches, so no two lengths read alike.
    for (let i = 0; i < 34; i++) {
      const x = r() * 128, y = r() * 512, s = 14 + r() * 44
      const dirt = c.createRadialGradient(x, y, 0, x, y, s)
      dirt.addColorStop(0, i % 4 ? '#0e0b0890' : '#5c3a2070')
      dirt.addColorStop(1, '#00000000')
      c.fillStyle = dirt
      c.fillRect(x - s, y - s, 2 * s, 2 * s)
    }
    for (let i = 0; i < 14; i++) {
      const x = r() * 128, y = r() * 512, s = 4 + r() * 16
      const spot = c.createRadialGradient(x, y, 0, x, y, s)
      spot.addColorStop(0, i % 3 ? '#1b140f88' : '#6e381c99')
      spot.addColorStop(1, '#00000000')
      c.fillStyle = spot
      c.fillRect(x - s, y - s, 2 * s, 2 * s)
    }
  })
  // A little of its own colour stands in for the lane's bounce light, so undersides do not read as black cut-outs.
  made = new T.MeshStandardMaterial({ map, roughness: .6, metalness: .14, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: .07 })
  coats.set(color, made)
  return made
}

// A visible fixing: a band round the pipe and a stem back to the wall, ceiling or bar that carries it.
export function clip(g: T.Object3D, at: XYZ, along: XYZ, radius: number, anchor: XYZ) {
  const p = new T.Vector3(...at), d = new T.Vector3(...along).normalize().multiplyScalar(.016), steel = iron()
  rod(g, p.clone().sub(d).toArray(), p.clone().add(d).toArray(), radius * 1.3, steel, 10)
  rod(g, at, anchor, .007, steel, 6)
  const out = new T.Vector3(...anchor).sub(p).normalize().multiplyScalar(-.012)
  rod(g, anchor, new T.Vector3(...anchor).add(out).toArray(), .022, steel, 8)
}
const mix = (a: XYZ, b: XYZ, t: number): XYZ => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]

// A run through its corners, with a tight elbow at each turn and a collar either side of it.
export function run(g: T.Object3D, points: XYZ[], radius: number, color: string, bend = radius * 2.6) {
  const finish = coat(color), collar = aged('#4b443c')
  const p = points.map(v => new T.Vector3(...v))
  // Small bore needs fewer sides than the mains.
  const sides = radius < .02 ? 9 : radius < .04 ? 13 : 18, steps = radius < .02 ? 8 : 12
  let from = p[0]
  for (let i = 1; i < p.length; i++) {
    const at = p[i], next = p[i + 1]
    if (!next) {
      rod(g, from.toArray(), at.toArray(), radius, finish, sides)
      lengthFittings(g, from, at, radius, sides)
      break
    }
    const before = at.clone().sub(from), after = next.clone().sub(at)
    const cut = Math.min(bend, before.length() * .45, after.length() * .45)
    const a = at.clone().addScaledVector(before.normalize(), -cut)
    const b = at.clone().addScaledVector(after.normalize(), cut)
    rod(g, from.toArray(), a.toArray(), radius, finish, sides)
    lengthFittings(g, from, a, radius, sides)
    const elbow = new T.Mesh(new T.TubeGeometry(new T.QuadraticBezierCurve3(a, at, b), steps, radius * 1.03, sides), finish)
    g.add(elbow)
    rod(g, a.clone().addScaledVector(before, -.035).toArray(), a.toArray(), radius * 1.22, collar, sides)
    rod(g, b.toArray(), b.clone().addScaledVector(after, .035).toArray(), radius * 1.22, collar, sides)
    from = b
  }
}

// Steel joists let into both walls, for hanging pieces where there is no slab overhead. Undersides at y = 0.
export function joists(width: number, from: number, to: number, spacing = .45) {
  const g = new T.Group(), steel = iron()
  for (let z = from; z >= to - .001; z -= spacing) angleRail(g, [0, .025, z], width, .05, .045, steel)
  return g
}

// An angle iron spanning along x between two walls: a bolted end plate and a knee brace at each end, and the
// bolts that hang things from it. `height` and `depth` are the two legs of the angle.
export function angleRail(g: T.Object3D, [x, y, z]: [number, number, number], width: number, height: number, depth: number, steel: T.Material) {
  const rust = aged('#7a4b2c')
  box(g, [x, y - height / 2 + .004, z], [width, .008, depth], steel)
  box(g, [x, y + .004, z - depth / 2 + .004], [width - .002, height - .008, .008], steel)
  for (const s of [-1, 1]) {
    const end = x + s * (width / 2 - .006)
    box(g, [end, y - .03, z], [.012, height + .09, depth + .05], rust)
    for (const dy of [-.062, .012]) for (const dz of [-1, 1])
      rod(g, [end - s * .016, y + dy - .005, z + dz * (depth / 2 + .012)], [end, y + dy - .005, z + dz * (depth / 2 + .012)], .009, steel, 6)
    rod(g, [end - s * .006, y - height - .03, z], [end - s * .17, y - height / 2, z], .008, steel, 6)
  }
  for (let at = -width / 2 + .35; at < width / 2 - .2; at += .44) {
    rod(g, [x + at, y - height / 2 - .01, z + depth * .2], [x + at, y - height / 2, z + depth * .2], .008, rust, 6)
    rod(g, [x + at, y - height / 2 - .022, z + depth * .2], [x + at, y - height / 2 - .01, z + depth * .2], .0045, rust, 8)
  }
}

// Tiers of small pipes on angle brackets. The wall is the plane x = 0, the pipes run along z.
export function wallPipeRack({ length = 2.4, rows = 8, gap = .125, reach = .3, seed = 1 } = {}) {
  const g = new T.Group(), r = random(seed), steel = iron()
  const arms = [-length / 2 + .2, 0, length / 2 - .2]
  for (let row = 0; row < rows; row++) {
    const y = row * gap, count = 1 + Math.floor(r() * 2.1)
    for (const z of arms) {
      box(g, [reach / 2, y, z], [reach, .022, .03], steel)
      rod(g, [0, y - .12, z], [reach * .7, y, z], .008, steel, 6)
    }
    for (let n = 0; n < count; n++) {
      const radius = .012 + r() ** 2 * .03 + (row < 4 ? .009 : 0), x = Math.max(radius, reach - .03 - n * .09 - r() * .02)
      const h = y + .011 + radius
      // Both ends turn back into the wall.
      const a = -length / 2 - r() * .08, b = length / 2 + r() * .08
      // Long runs settle unevenly between their brackets.
      const s1 = (r() - .5) * .035, s2 = (r() - .5) * .035
      run(g, [[0, h, a], [x, h + s1, a], [x, h + (s1 + s2) / 2 - r() * .012, 0], [x, h + s2, b], [0, h, b]], radius, tones[Math.floor(r() * tones.length)])
    }
  }
  // Branches slant across the tiers and go back into the wall above and below.
  for (let i = 0; i < 1; i++) {
    const z = (r() - .5) * length * .6, x = reach + .04, low = -.1 - r() * .2, high = rows * gap + r() * .2
    const lean = (i % 2 ? 1 : -1) * (.2 + r() * .45)
    const radius = .024 + r() * .014
    run(g, [[0, low, z], [x, low, z], [x, high, z + lean], [0, high, z + lean]], radius, ['#8a8570', '#77736a', '#6d6a58'][i])
    for (const t of [.3, .72]) {
      const at = mix([x, low, z], [x, high, z + lean], t)
      clip(g, at, [0, high - low, lean], radius, [0, at[1], at[2]])
    }
  }
  // Steep leads of small bore cross the whole rack.
  for (let i = 0; i < 1; i++) {
    const z = .1 + i * .5, x = reach + .08
    run(g, [[0, rows * gap + .12, z - .35], [x, rows * gap + .1, z - .35], [x, -.12, z + .1], [0, -.14, z + .1]], .009, tones[0])
    for (const t of [.35, .7]) {
      const at = mix([x, rows * gap + .1, z - .35], [x, -.12, z + .1], t)
      clip(g, at, [0, -rows * gap - .22, .45], .009, [0, at[1], at[2]])
    }
  }
  // A short bend ending in a plugged drop, a junction block and its cap.
  const y = gap * (rows - 2.5)
  run(g, [[reach, y, .55], [reach + .06, y, .06], [reach + .06, y - gap * 2, .06]], .036, tones[2])
  clip(g, [reach + .06, y, .3], [0, 0, 1], .036, [0, y + .05, .3])
  // A second heavy bend over the tiers, and drops crowding the far end.
  run(g, [[0, rows * gap, .1], [reach + .12, rows * gap - .02, .1], [reach + .12, rows * gap - .04, -.34], [reach + .12, gap * 2, -.36], [0, gap * 2, -.36]], .034, tones[0], .09)
  clip(g, [reach + .12, rows * gap - .03, -.12], [0, 0, 1], .034, [0, rows * gap, -.12])
  clip(g, [reach + .12, gap * 3.5, -.355], [0, 1, 0], .034, [0, gap * 3.5, -.355])
  for (let i = 0; i < 5; i++) {
    const z = -length * .24 - i * .085 - r() * .03, x = .06 + r() * .16, radius = .016 + r() * .02
    run(g, [[0, rows * gap + .2, z], [x, rows * gap + .18, z], [x, -.2 - r() * .1, z + (r() - .5) * .1], [0, -.3, z]], radius, tones[i % tones.length])
    clip(g, [x, gap * 2.5, z], [0, 1, 0], radius, [0, gap * 2.5, z])
  }
  // Two more heavy bends low on the rack.
  for (const [at, high, low, radius] of [[.5, gap * 3, -gap * .3, .032]]) {
    const x = reach + .09
    run(g, [[0, high, at], [x, high, at], [x, high, at - .3], [x, low, at - .34], [0, low, at - .34]], radius, tones[1], .08)
    clip(g, [x, high, at - .12], [0, 0, 1], radius, [0, high, at - .12])
  }
  // Two dark stays slant over the top tiers.
  for (const [a, b, radius] of [[.35, -.15, .03], [-.05, -.62, .022]]) {
    const x = reach + .12, from: XYZ = [x, rows * gap + .2, a], to: XYZ = [x, rows * gap * .5, b]
    run(g, [[0, from[1], a], from, to, [0, to[1], b]], radius, tones[3])
    clip(g, mix(from, to, .5), [0, to[1] - from[1], b - a], radius, [0, (from[1] + to[1]) / 2, (a + b) / 2])
  }
  // A rag snagged behind the drops.
  const cloth = new T.SphereGeometry(1, 40, 30), cv = cloth.attributes.position, v = new T.Vector3()
  for (let i = 0; i < cv.count; i++) {
    v.fromBufferAttribute(cv, i)
    // Slumped over the run: narrow at the knot, falling in uneven folds.
    const fold = 1 + .11 * Math.sin(v.z * 9 + v.y * 2) + .05 * Math.sin(v.z * 19 - v.x * 6) + .28 * Math.sin(v.y * 8 + v.z * 5) * Math.sin(v.z * 13 - v.y * 4), hang = Math.max(0, -v.y)
    cv.setXYZ(i, v.x * .035 * fold, v.y * .11 - hang * hang * .09 * Math.sin(v.z * 5 + 1), v.z * (.045 + hang * .05) * fold)
  }
  cloth.computeVertexNormals()
  const rag = new T.Mesh(cloth, new T.MeshStandardMaterial({ color: '#1a1e2e', roughness: 1 }))
  rag.position.set(reach + .05, gap * 4.3, -.27)
  g.add(rag)
  wire(g, [[0, gap * 6.4, -.2], [reach + .02, gap * 5.6, -.26], [0, gap * 6.4, -.34]], .004, '#77705f')
  box(g, [reach + .03, y - gap * 2.6, -.02], [.09, .13, .2], aged('#8d8877'))
  rod(g, [reach + .11, y - gap * 1.3, -.13], [reach + .12, y - gap * .7, -.14], .045, aged('#b4b0a0'), 18)
  rod(g, [reach, y - gap * 1.3, -.13], [reach + .11, y - gap * 1.3, -.13], .012, steel, 6)
  // Thin leads lie over the tiers, tied at the brackets.
  for (let i = 0; i < 13; i++) {
    const level = r() * rows * gap, points: XYZ[] = []
    for (let k = 0; k <= 4; k++) points.push([reach + .02 + r() * .03, level + (r() - .5) * .22 + (k - 2) * (r() - .4) * .09, -length / 2 + k * length / 4])
    points[0][0] = points[4][0] = 0
    wire(g, points, .003 + r() * .004, ['#1e1c19', '#77705f', '#4a3f33'][i % 3])
  }
  // Packing blocks wedged under the junction box, and a pale lead knotted round the far drops.
  for (let i = 0; i < 2; i++) box(g, [reach + .08, y - gap * (3.55 + i * .5), -.02 - i * .03], [.05, gap * .42, .17 - i * .03], aged(['#6f6a58', '#565043'][i]))
  let h = rows * gap + .15
  const knot: XYZ[] = [[0, h, -.46], [reach + .14, h -= .1, -.46]]
  while (h > -.1) knot.push([reach + .14 + r() * .03, h -= .05 + r() * .09, -.4 - r() * .2])
  knot.push([0, h, -.55])
  wire(g, knot, .0045, '#6f6857')
  // Thin pale leads laid along the tiers, tied off at the wall each end.
  for (let i = 0; i < 3; i++) {
    const h = (i + .4) * rows * gap / 3, x = reach + .1
    wire(g, [[0, h, -length / 2], [x, h - r() * .03, -length / 4], [x, h - .03 - r() * .05, r() * .3], [x, h + r() * .04, length / 3], [0, h, length / 2]], .0028, '#7b745f')
  }
  // Tie wires hold the leads to the bracket line.
  for (const z of arms) for (let row = 0; row < rows; row += 2) rod(g, [0, row * gap + .05, z], [reach + .05, row * gap + .05, z], .002, '#77705f', 5)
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
      [x2, -depth - .3, -.6], [x2, 0, -.6]], radius, i % 2 ? '#2c2b29' : tones[(i * 2 + 1) % tones.length], radius * 2.4)
    clip(g, [x, y * .55, z], [0, 1, 0], radius, [x + .13, 0, z])
  }
  for (let i = 0; i < 5; i++) {
    const x = at(), z = .02 + r() * .3
    run(g, [[x, 0, z], [x + (r() - .5) * .35, -depth * (.5 + r() * .6), z], [x + (r() - .5) * .3, -depth * (.8 + r() * .5), -.5],
      [x, 0, -.6]], .012 + r() * .018, ['#20211f', '#2e2c29', '#3a2d25', '#4c4a46'][Math.floor(r() * 4)])
    clip(g, [x, -.04, z], [0, 1, 0], .02, [x + .05, 0, z])
  }
  // The front bend crosses over and drops.
  run(g, [[width * .3, 0, .36], [width * .3, -.2, .36], [-width * .14, -.27, .36], [-width * .12, -depth * .75, .28],
    [-width * .12, -depth - .2, -.6], [-width * .12, 0, -.6]], .074, '#857b69', .2)
  for (const x of [width * .08, width * .13]) run(g, [[x, 0, .33], [x, -depth - .1, .3], [x, -depth - .1, -.6], [x, 0, -.6]], .032, tones[5])
  clip(g, [width * .08, -depth * .3, .32], [0, 1, 0], .032, [width * .105, 0, .32])
  clip(g, [-width * .05, -.25, .36], [1, .17, 0], .066, [-width * .05, 0, .36])
  clip(g, [width * .22, -.208, .36], [1, .17, 0], .066, [width * .22, 0, .36])
  // Level runs from wall to wall tie the knot together.
  for (const [y, z, radius] of [[-.46, .3, .032], [-.66, .3, .019], [-depth * .9, .12, .024]]) {
    rod(g, [-width / 2, y - .05, z], [width / 2, y + .04, z], radius, aged(tones[Math.floor(r() * 4)]), 10)
  }
  const bar = -depth * .99
  box(g, [width * .2, bar, .4], [width * .6, .055, .05], aged('#46282b'))
  for (const x of [-width * .07, width * .44]) rod(g, [x, bar, .4], [x, 0, .4], .009, steel, 6)
  // A long pale pipe slants down the right side, and a level tube runs along the left.
  run(g, [[width * .42, 0, .42], [width * .36, -depth * .55, .42], [width * .27, -depth * .95, .4], [width * .27, -depth - .3, -.4], [width * .27, 0, -.4]], .045, tones[5], .12)
  clip(g, [width * .39, -depth * .3, .42], [-.06, -.55, 0], .045, [width * .39, 0, .42])
  run(g, [[-width / 2, -depth * .52, .46], [-width * .02, -depth * .46, .46], [width / 2, -depth * .44, .3]], .024, tones[2])
  // A rag stuffed behind the left runs and a white fitting screwed to one of them.
  const wad = new T.SphereGeometry(1, 30, 22), wv = wad.attributes.position, v = new T.Vector3()
  for (let i = 0; i < wv.count; i++) {
    v.fromBufferAttribute(wv, i)
    const fold = 1 + .1 * Math.sin(v.y * 7 + v.x * 3) + .06 * Math.sin(v.x * 13 - v.y * 5)
    wv.setXYZ(i, v.x * .08 * fold, v.y * .04 * fold - Math.max(0, -v.y) * .04 * (1 + Math.sin(v.x * 9)), v.z * .045 * fold)
  }
  wad.computeVertexNormals()
  const rag = new T.Mesh(wad, new T.MeshStandardMaterial({ color: '#1d2130', roughness: 1 }))
  rag.position.set(-width * .24, -depth * .99, .46)
  g.add(rag)
  wire(g, [[-width * .3, -depth * .9, .49], [-width * .24, -depth * .93, .52], [-width * .17, -depth * .9, .49]], .004, '#77705f')
  rod(g, [-width * .37, -depth * .93, .53], [-width * .37, -depth * .83, .53], .042, aged('#b9b6aa'), 16)
  rod(g, [-width * .37, -depth * .83, .53], [-width * .37, 0, .53], .006, steel, 6)
  // A stack of level runs crosses the left side.
  for (let i = 0; i < 5; i++) {
    const y = -depth * (.56 + i * .085) + (r() - .5) * .07, z = .5 - i * .015
    const x = -width * (.06 + r() * .2)
    run(g, [[-width / 2, y + (r() - .5) * .08, z], [x, y - .02, z], [x, y - .02, -.5 - i * .02], [x, 0, -.5 - i * .02]], .011 + r() * .02, tones[(i * 2 + 1) % tones.length])
    clip(g, [-width * .34, y - .008, z], [1, -.05, 0], .02, [-width * .34, 0, z])
  }
  // Knotted pale string trails from the beam.
  for (let i = 0; i < 4; i++) {
    // Each hangs from the grey tube and is tied off on the beam.
    let x = width * (.14 + r() * .2), y = -depth * (.6 + r() * .2)
    const points: XYZ[] = [[x, -depth * .46, .47], [x, y, .47]]
    for (let k = 0; k < 6; k++) points.push([x += (r() - .5) * .17, y += (r() - .62) * .13, .46 + r() * .05])
    points.push([width * (.1 + r() * .28), bar, .43])
    wire(g, points, .0028, '#726c60')
  }
  for (let i = 0; i < 12; i++) {
    const x = at(), z = .1 + r() * .38, x2 = x + (r() - .5) * .8, low = -depth * (.45 + r() * .75)
    // Slack leads that curl on the way down and hook back up.
    const points: XYZ[] = [[x, 0, z]]
    for (let k = 1; k < 6; k++) {
      const t = k / 6
      points.push([x + (x2 - x) * t + (r() - .5) * .14, low * Math.sin(Math.PI * t * .85), z + (r() - .5) * .08])
    }
    points.push([x2, 0, z - .5])
    wire(g, points, .002 + r() * .0045, i % 7 ? ['#1e1c19', '#3b332b'][i % 2] : '#5c564a')
  }
  box(g, [width * .17, -depth * .93, .46], [.17, .12, .05], aged('#77705f'))
  rod(g, [width * .17, -depth * .87, .46], [width * .17, 0, .46], .014, steel, 8)
  for (let i = 0; i < 3; i++) {
    const x = -width * (.2 + i * .07), foot: XYZ = [x - width * .1, -depth - .28, .5]
    run(g, [[x + width * .06, -depth * (.34 + i * .07), .5], foot, [-width / 2, foot[1] - .02, .5]], .012 - i * .002, tones[0])
    rod(g, [x + width * .06, -depth * (.34 + i * .07), .5], [x + width * .06, 0, .5], .004, steel, 6)
    clip(g, mix([x + width * .06, -depth * (.34 + i * .07), .5], foot, .3), [-.16, -depth * .6, 0], .012, [-width / 2, foot[1] * .7, .5])
  }
  // Pale roots and old cord loop down across the front and climb back to the ceiling behind.
  for (let i = 0; i < 5; i++) {
    const x = (r() - .5) * width * .8, z = .5 + r() * .05, x2 = x - .12 - r() * .26, low = -depth * (.62 + r() * .25)
    wire(g, [[x, 0, z - .1], [x - r() * .05, -depth * .3, z], [(x + x2) / 2 + (r() - .5) * .16, -depth * (.45 + r() * .2), z + .03],
      [x2, low, z], [x2 - .04 + r() * .08, low + .1, z - .15], [x2 - .02, 0, -.3]], .0035 + r() * .004, '#6c6250')
    wire(g, [[x2, low, z], [x2 + .06, low - .05, z + .02], [x2 - .02, low - .09, z - .02], [x2 + .08, low - .12, z], [x2 + .03, low - .02, z - .04], [x2, low, z]], .003, '#6c6250')
  }
  return g
}

// Pipes slanting from high on one side down to a header, then turning back into the dark.
export function pipeFan({ width = 1.8, length = 1.6, drop = .9, count = 11, seed = 3 } = {}) {
  const g = new T.Group(), r = random(seed), half = width / 2, steel = iron()
  // A wider slot is seen from further off, so the slants are stouter.
  const bore = width / 1.8
  for (let i = 0; i < count; i++) {
    const t = i / (count - 1), radius = (.011 + r() * .015) * bore, z = .08 + r() * .3
    // Parallel slants: in from the ceiling, down to the right, then back to the far wall of the slot.
    const x = -half * .9 + t ** 1.5 * width * .66 + (r() - .5) * .14, low = -drop * (.48 + t * .2 + r() * .2)
    run(g, [[x, 0, z - .05], [x + width * .03, -.04 - r() * .08, z], [x + width * (.18 + r() * .2), low, z],
      [x + width * (.26 + r() * .1), low - r() * .07, -length * .5], [half, low + (r() - .5) * .22, -length * .5]], radius, ['#2f302d', '#4c4a46', '#544032', '#3e423f', '#69665e'][Math.floor(r() * 5)])
    clip(g, [x + width * .015, -.04, z - .025], [.1, -1, 0], radius, [x, 0, z])
  }
  // Pipes lying across the others, clipped to the ceiling at the top and the side wall below.
  for (let i = 0; i < 3; i++) {
    const x = -half * (.1 - i * .35), z = -.06 + i * .02, foot: XYZ = [x - width * (.14 + i * .04), -drop * (1 - i * .12), z]
    run(g, [[x, 0, z], foot, [-half, foot[1] - .05, z]], .013 + r() * .005, tones[5 - i])
    clip(g, mix([x, 0, z], foot, .12), [foot[0] - x, foot[1], 0], .022, [x + .06, 0, z])
  }
  // Thin risers and runs bunch in the lower left, with a scrap of white cloth tied among them.
  for (let i = 0; i < 3; i++) {
    const x = -half * (.86 - i * .2), y = -drop * (.82 + i * .09)
    run(g, [[x, 0, .3 - i * .03], [x + .05, y, .3 - i * .03], [half, y - .03, .3 - i * .03]], .007 + r() * .006, '#20211f')
  }
  const scrap = new T.PlaneGeometry(.03, .06, 6, 10), sv = scrap.attributes.position
  for (let k = 0; k < sv.count; k++) sv.setXYZ(k, sv.getX(k) * (.8 + .5 * Math.sin(sv.getY(k) * 90)) + Math.sin(sv.getY(k) * 55) * .006, sv.getY(k) + Math.sin(sv.getX(k) * 160) * .006, Math.sin(sv.getY(k) * 90) * .012)
  scrap.computeVertexNormals()
  const cloth = new T.Mesh(scrap, new T.MeshLambertMaterial({ color: '#57554f', side: T.DoubleSide }))
  cloth.position.set(-half * .04, -drop * 1.31, .29)
  g.add(cloth)
  rod(g, [-half * .04, -drop * 1.21, .29], [-half * .04, -drop * .88, .2], .002, steel, 4)
  // Thin pale tubes slide down from the upper left to a common header.
  for (let i = 0; i < 7; i++) {
    const x = -half * (.98 - i * .11) + (r() - .5) * .06, y = -drop * (.6 + i * .09 + (i % 2) * .05), z = .42 + i * .012
    run(g, [[x, 0, z], [x + width * (.2 + r() * .08), y, z], [half, y - .02 + (r() - .5) * .16, z]], (.0095 + r() * .005) * bore, tones[i % 2 ? 5 : 2])
    clip(g, mix([x, 0, z], [x + width * .19, y, z], .08), [.19 * width, y, 0], .01, [x + .05, 0, z])
  }
  // Two stout level mains cross low, sagging a little between the walls.
  for (const [y, z, radius] of [[-drop * .88, .2, .03], [-drop * 1.0, .12, .024]])
    run(g, [[-half, y, z], [-half * .1, y - .03, z], [half, y + .02, z]], radius, tones[5])
  // One heavy bent pipe drops down the right side.
  run(g, [[half * .86, 0, .42], [half * .62, -drop * .5, .42], [half * .4, -drop * .72, .4], [half * .1, -drop * .84, .2], [half, -drop * .84, .2]], .045, tones[1], .14)
  clip(g, [half * .74, -drop * .25, .42], [-.24, -drop * .5, 0], .045, [half * .74, 0, .42])
  rod(g, [half * .1, -drop * .25, .4], [half * .1, -drop * .44, .4], .024, aged('#77746a'), 12)
  rod(g, [half * .1, 0, .4], [half * .1, -drop * .25, .4], .007, steel, 6)
  // A short angle iron under the slants, hung from the ceiling.
  for (const [y, x0, x1] of [[-drop * .56, -half * .1, half * .75]]) {
    box(g, [(x0 + x1) / 2, y, .33], [x1 - x0, .022, .03], steel)
    for (const x of [x0 + .02, x1 - .02]) rod(g, [x, y, .33], [x, 0, .33], .007, steel, 6)
  }
  // A second, deeper bank of slants fills the gaps.
  for (let i = 0; i < 4; i++) {
    const x = -half * .7 + i * width * .16, low = -drop * (.3 + i * .05 + r() * .15), z = -.2 - r() * .3
    run(g, [[x, 0, z - .1], [x + width * .02, -.05, z], [x + width * .3, low, z], [half, low, z]], .012 + r() * .014, tones[i % tones.length])
    clip(g, [x + width * .02, -.05, z], [0, 1, 0], .02, [x + width * .02, 0, z])
  }
  // Two dark heavy bars slant across the upper right.
  for (const x of [half * .2, half * .55])
    run(g, [[x, 0, .4], [x + half * .3, -drop * .62, .4], [half, -drop * .62, .4]], .026, '#20211f')
  // Straight drops on the left, level runs below.
  for (let i = 0; i < 6; i++) {
    const x = -half * (.92 - i * .09) + r() * .04, lean = (r() - .4) * .22, z = .2 + r() * .2
    const foot = -drop * 1.3 - r() * .2
    run(g, [[x, 0, z], [x + lean, foot, z], [-half, foot, z]], .01 + r() * .014, tones[i])
    clip(g, [x + lean * .5, foot * .5, z], [lean, foot, 0], .018, [-half, foot * .5, z])
  }
  for (let i = 0; i < 6; i++) {
    const y = i < 3 ? -drop * (.08 + i * .11) : -drop * [.74, .8, 1.04, 1.1, 1.36][i - 3] - r() * .02, z = -r() * .3
    const mid = (r() - .5) * width * .7
    run(g, [[-half, y + (r() - .5) * .1, z], [mid, y - r() * .07, z + (r() - .5) * .1], [half, y + (r() - .5) * .2, z]], .006 + r() ** 2 * .034, ['#20211f', '#4c4a46', '#2c2621', '#3e423f'][i % 4])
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
