import * as T from 'three'
import { box, random, rod, wire, type XYZ } from '../../../engine/objects'
import { aged } from '../../../materials/oxidation'

// A lashed cluster of leaning poles with aerials, coils and guy wires. The roof is y = 0.
export function roofMast({ height = 2.6, seed = 7 } = {}) {
  const g = new T.Group(), r = random(seed), wood = aged('#3b3129'), iron = aged('#34332f'), bright = aged('#8d8b84')
  const poles: [XYZ, XYZ][] = []
  for (const [x, lean, tall, radius] of [[-.55, .7, 1, .048], [-.3, .5, .86, .034], [.1, .14, .72, .024], [.42, .42, 1.02, .042], [.66, .06, .88, .038], [-.7, .25, .66, .028]]) {
    const foot: XYZ = [x, 0, (r() - .5) * .4], head: XYZ = [x + lean, height * tall, foot[2] + (r() - .5) * .2]
    poles.push([foot, head])
    rod(g, foot, head, radius, radius > .035 ? wood : iron, 8)
    box(g, [foot[0], .04, foot[2]], [.14, .08, .14], aged('#6a665c'))
  }
  const at = (i: number, t: number): XYZ => poles[i][0].map((v, k) => v + (poles[i][1][k] - v) * t) as XYZ
  // Thin struts lean every way through the cluster.
  for (let i = 0; i < 16; i++) {
    const foot: XYZ = [(r() - .5) * 1.3, 0, (r() - .5) * .45]
    const to = at(i % 6, .3 + r() * .65)
    rod(g, foot, to, .006 + r() * .011, iron, 6)
  }
  // Braces tie neighbouring poles together.
  for (let i = 0; i < 16; i++) {
    const a = i % 6, b = (i + 1 + (i % 3)) % 6, p = at(a, .2 + r() * .7), q = at(b, .2 + r() * .7)
    rod(g, p, q, .006 + r() * .01, iron, 6)
    for (const end of [p, q]) box(g, end, [.035, .045, .035], wood)
  }
  // Aerials: a boom lashed to a pole head, crossed by short rods.
  for (let i = 0; i < 9; i++) {
    const p = at([0, 0, 1, 3, 0, 4, 1, 3, 5][i], [1, .82, 1, 1, .66, .95, .72, .8, 1][i])
    const dir = new T.Vector3([-1, -1, -.8, .3, -1, .6, -.9, -.5, -1][i], [.55, .35, .3, .7, .2, .5, .1, .5, .35][i], (r() - .5) * .5).normalize()
    const long = .75 + r() * .7, start = new T.Vector3(...p).addScaledVector(dir, -.12)
    const end = start.clone().addScaledVector(dir, long)
    rod(g, start.toArray(), end.toArray(), .011, iron, 6)
    const across = new T.Vector3(0, 1, 0).cross(dir).normalize().applyAxisAngle(dir, .6 + r())
    for (let t = .12; t < 1; t += .1) {
      const c = start.clone().lerp(end, t), half = .14 - t * .05
      // Elements bend back from the boom like wings.
      for (const s of [-1, 1]) rod(g, c.toArray(), c.clone().addScaledVector(across, s * half).addScaledVector(dir, i % 2 ? .05 : -.02).toArray(), .0055, i % 2 ? bright : iron, 5)
    }
    box(g, p, [.05, .07, .05], i % 3 ? wood : aged('#b0934a'))
  }
  // Mesh reflectors hang behind the two busiest heads.
  for (const [i, t] of [[0, .86], [1, 1]]) {
    const p = at(i, t)
    for (let k = 0; k <= 6; k++) {
      const a = k / 6 - .5
      rod(g, [p[0] + a * .42 - .1, p[1] - .26, p[2] - .06], [p[0] + a * .42 + .02, p[1] + .12, p[2] - .06], .004, iron, 4)
      rod(g, [p[0] - .31, p[1] - .26 + k * .063, p[2] - .06], [p[0] + .11, p[1] - .26 + k * .063 + .06, p[2] - .06], .004, iron, 4)
    }
  }
  // Slack loops snarl the middle of the cluster.
  for (let n = 0; n < 26; n++) {
    let p = at(n % 6, .2 + r() * .6)
    const points: XYZ[] = [p]
    for (let k = 0; k < 3; k++) points.push(p = [p[0] + (r() - .5) * .45, Math.max(.05, p[1] + (r() - .55) * .4), p[2] + (r() - .5) * .15])
    points.push(at((n + 1) % 6, .2 + r() * .6))
    wire(g, points, .003 + r() * .004, n % 4 ? '#1c1b19' : '#8f8a7c')
  }
  // Two long aerials droop low across the front, lashed to the poles.
  for (const [i, t, dx, dy] of [[0, .58, -1.15, .32], [3, .5, -.9, .42]]) {
    const p = at(i, t), end: XYZ = [p[0] + dx, p[1] + dy, p[2] + .16]
    rod(g, p, end, .014, iron, 6)
    for (let k = .08; k < 1; k += .075) {
      const c = p.map((v, n) => v + (end[n] - v) * k) as XYZ
      rod(g, [c[0] - .025, c[1] - .07, c[2]], [c[0] + .025, c[1] + .07, c[2]], .008, k % .15 < .075 ? bright : iron, 5)
    }
    box(g, p, [.06, .08, .06], wood)
  }
  for (let k = 0; k < 5; k++) {
    const points: XYZ[] = []
    for (let a = 0; a <= 10; a++) points.push([-.55 + Math.cos(a * .628) * (.14 + r() * .03), .95 + Math.sin(a * .628) * .15, .3 + k * .008])
    wire(g, points, .006, '#c9c5b8')
  }
  // Guy wires run from the heads to pegs on the roof.
  for (let i = 0; i < 16; i++) {
    const p = at(i % 6, .65 + r() * .35), foot: XYZ = [(r() - .5) * 2.6, 0, (r() - .25) * 1.3]
    wire(g, [p, [(p[0] + foot[0]) / 2, p[1] / 2 - r() * .1, (p[2] + foot[2]) / 2], foot], .0035, i % 3 ? '#1c1b19' : '#a7a293')
    rod(g, foot, [foot[0], .07, foot[2]], .012, iron, 6)
  }
  // Coils of spare lead hung on the poles, and loose tails.
  for (let i = 0; i < 7; i++) {
    const p = at(i % 5, .3 + r() * .6), size = .06 + r() * .1
    for (let k = 0; k < 3; k++) {
      const points: XYZ[] = []
      for (let a = 0; a <= 8; a++) points.push([p[0] + Math.cos(a * .785) * size * (.8 + r() * .3), p[1] - size + Math.sin(a * .785) * size, p[2] + .05 + k * .008])
      wire(g, points, .004, i % 2 ? '#1c1b19' : '#8f8a7c')
    }
    wire(g, [p, [p[0] + (r() - .5) * .3, p[1] * .6, p[2] + .1], [p[0] + (r() - .5) * .6, p[1] * r() * .4, p[2] + .15]], .004, '#2a2824')
  }
  // Lines leave towards the neighbouring masts, and a mesh guard stands round the feet.
  for (let i = 0; i < 9; i++) {
    const p = at(i % 6, .75 + r() * .25)
    wire(g, [p, [p[0] + 1.3, p[1] + (r() - .5) * .3, p[2]], [p[0] + 2.8, p[1] + (r() - .5) * .8, p[2] - .4]], .003, '#1c1b19')
  }
  // A torn tarpaulin tied to the right-hand pole, and a dead set wedged in the middle.
  const cloth = new T.PlaneGeometry(.45, 1.05, 9, 18), v = cloth.attributes.position
  for (let k = 0; k < v.count; k++) {
    const u = v.getX(k), h = v.getY(k)
    v.setX(k, u * (.5 + .5 * (.5 - h / 1.05)) + Math.sin(h * 11) * .025)
    v.setZ(k, Math.sin(u * 27 + h * 5) * .045 + Math.sin(h * 13 + u * 9) * .025 + Math.sin(u * 61 - h * 37) * .012)
  }
  cloth.computeVertexNormals()
  const tarp = new T.Mesh(cloth, new T.MeshLambertMaterial({ color: '#7d879c', side: T.DoubleSide }))
  // Woven stripes and the seams of a patched sheet.
  for (let y = -.45; y < .5; y += .11) {
    const points: XYZ[] = []
    for (let k = 0; k <= 8; k++) {
      const u = (k / 8 - .5) * .45
      points.push([u * (.5 + .5 * (.5 - y / 1.05)) + Math.sin(y * 11) * .025, y + Math.sin(k + y * 9) * .008, Math.sin(u * 27 + y * 5) * .045 + Math.sin(y * 13 + u * 9) * .025 + .004])
    }
    wire(tarp, points, .004, r() < .5 ? '#4d5670' : '#b9bec9')
  }
  tarp.position.set(.72, .62, .32)
  tarp.rotation.z = -.14
  g.add(tarp)
  wire(g, [at(4, .55), [.72, 1.15, .32], at(3, .45)], .005, '#a7a293')
  box(g, [.12, .72, .05], [.55, .42, .25], aged('#3a3d42'))
  box(g, [.12, .72, .185], [.46, .34, .02], aged('#54585c'))
  box(g, [.12, .9, .19], [.5, .025, .025], aged('#b9b7ae'))
  for (const x of [-.1, .34]) rod(g, [x, .5, .05], [x, 0, .05], .02, iron, 6)
  // Pale leads run down to the lower left.
  for (let i = 0; i < 9; i++) {
    const p = at(i % 3, .35 + r() * .45), foot: XYZ = [-1.3 - r() * .3, 0, .3 + r() * .5]
    wire(g, [p, [(p[0] + foot[0]) / 2 + (r() - .5) * .2, p[1] * .4, .4], foot], .005, '#b9b4a4')
  }
  // The far ends of those lines are tied to a stay post.
  rod(g, [2.8, 0, -.4], [2.8, height * 1.45, -.4], .03, wood, 8)
  for (let x = -.6; x <= .65; x += .085) rod(g, [x, 0, .28], [x, .95, .28], .0035, iron, 4)
  for (let y = .08; y < 1; y += .09) rod(g, [-.6, y, .28], [.65, y, .28], .0035, iron, 4)
  return g
}
