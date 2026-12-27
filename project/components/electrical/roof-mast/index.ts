import * as T from 'three'
import { box, random, rod, wire, type XYZ } from '../../../../engine/objects'
import { aged } from '../../../materials/oxidation'
import { canvasMap } from '../../../materials/canvas-map'

// Weathered woven sheet: sharp creases, grime along the hem and a few stains.
function sheeting(seed: number) {
  const r = random(seed)
  const map = canvasMap(256, 512, c => {
    c.fillStyle = '#737e94'
    c.fillRect(0, 0, 256, 512)
    for (let i = 0; i < 150; i++) {
      let x = r() * 256, y = r() * 512
      c.strokeStyle = i % 2 ? '#e8ecf270' : '#2b303c70'
      c.lineWidth = .7 + r() * 2.5
      c.beginPath(); c.moveTo(x, y)
      for (let k = 0; k < 3; k++) c.lineTo(x += (r() - .5) * 60, y += (r() - .3) * 50)
      c.stroke()
    }
    for (let i = 0; i < 5000; i++) {
      c.fillStyle = i % 3 ? '#20242c40' : '#ffffff30'
      c.fillRect(r() * 256, r() * 512, 2, 1 + r())
    }
    for (let i = 0; i < 26; i++) {
      const x = r() * 256, y = 200 + r() * 312, s = 10 + r() * 50
      const blot = c.createRadialGradient(x, y, 0, x, y, s)
      blot.addColorStop(0, '#2e271c90')
      blot.addColorStop(1, '#2e271c00')
      c.fillStyle = blot
      c.fillRect(x - s, y - s, 2 * s, 2 * s)
    }
  })
  return new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 3, roughness: .6, metalness: .15, side: T.DoubleSide })
}

// A lashed cluster of leaning poles with aerials, coils and guy wires. The roof is y = 0.
export function roofMast({ height = 2.6, seed = 7 } = {}) {
  const g = new T.Group(), r = random(seed), wood = aged('#3b3129'), iron = aged('#34332f')
  // Weathered aluminium: most aerials on P56 still catch the sky.
  const bright = new T.MeshStandardMaterial({ color: '#a4a6a2', roughness: .42, metalness: .65 })
  // An element from a to b; some have been knocked, so the outer part droops or is gone.
  const element = (a: T.Vector3, b: T.Vector3, radius: number, m: T.Material) => {
    const fate = r()
    if (fate < .07) return
    if (fate > .84) {
      const knee = a.clone().lerp(b, .55), tip = b.clone().add(new T.Vector3((r() - .5) * .05, -.02 - r() * .07, (r() - .5) * .05))
      rod(g, a.toArray(), knee.toArray(), radius, m, 5); rod(g, knee.toArray(), tip.toArray(), radius, m, 5)
    } else rod(g, a.toArray(), b.toArray(), radius, m, 5)
  }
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
    const dir = new T.Vector3([-1, -1, -.8, .3, -1, .6, -.9, -.5, -1][i], [.55, .35, .3, .7, .2, .5, .1, .5, .35][i] + (r() - .5) * .4, (r() - .5) * .9).normalize()
    const long = .8 + r() * .75, start = new T.Vector3(...p).addScaledVector(dir, -.12)
    const end = start.clone().addScaledVector(dir, long)
    const metal = i % 3 === 2 ? iron : bright
    rod(g, start.toArray(), end.toArray(), .019, metal, 7)
    const across = new T.Vector3(0, 1, 0).cross(dir).normalize().applyAxisAngle(dir, .6 + r())
    for (let t = .12; t < 1; t += .1) {
      const c = start.clone().lerp(end, t), half = (.14 - t * .05) * (.7 + r() * .7)
      // Elements bend back from the boom like wings; on the two big arrays each tip forks into a V.
      for (const s of [-1, 1]) {
        const tip = c.clone().addScaledVector(across, s * half).addScaledVector(dir, (i % 2 ? .05 : -.02) + (r() - .5) * .08)
        element(c, tip, .0075, metal)
        if (i < 2) element(c.clone().lerp(tip, .45), tip.clone().addScaledVector(dir, -.085), .0055, metal)
      }
      rod(g, c.clone().addScaledVector(dir, -.014).toArray(), c.clone().addScaledVector(dir, .014).toArray(), .025, wood, 6)
    }
    box(g, p, [.05, .07, .05], i % 3 ? wood : aged('#b0934a'))
  }
  // Smaller aerials, many of them broken, crowd the upper half.
  for (let i = 0; i < 14; i++) {
    const p = at(i % 6, .45 + r() * .55)
    const dir = new T.Vector3(r() < .72 ? -.4 - r() * .6 : .5, .05 + r() * .6, (r() - .5) * .8).normalize()
    const end = new T.Vector3(...p).addScaledVector(dir, .3 + r() * .55), metal = i % 3 ? bright : iron
    rod(g, p, end.toArray(), .008, metal, 5)
    const across = new T.Vector3(0, 1, 0).cross(dir).normalize().applyAxisAngle(dir, r() * 2)
    for (let t = .2; t <= 1; t += .11) {
      const c = new T.Vector3(...p).lerp(end, t), half = .03 + r() * .07
      element(c.clone().addScaledVector(across, -half), c.clone().addScaledVector(across, half * (r() < .2 ? .2 : 1)), .0042, metal)
    }
    box(g, p, [.05, .06, .05], wood)
  }
  // Two long heavy booms reach out low to the left, thick with dark elements.
  for (const [i, t, dx, dy] of [[1, .7, -1.25, .12], [0, .5, -1.35, .42]]) {
    const p = at(i, t), from = new T.Vector3(...p), end = from.clone().add(new T.Vector3(dx, dy, .25))
    rod(g, p, end.toArray(), .02, iron, 6)
    for (let k = .1; k <= 1; k += .055) {
      const c = from.clone().lerp(end, k)
      rod(g, [c.x - .035, c.y - .09, c.z - .03], [c.x + .035, c.y + .09, c.z + .03], .01, iron, 5)
      box(g, c.toArray(), [.04, .03, .05], wood)
    }
  }
  // Lashings of old wire wrap the joints.
  for (let i = 0; i < 24; i++) {
    const n = i % 6, t = .2 + r() * .75, p = at(n, t), q = at(n, t + .05)
    const points: XYZ[] = []
    for (let a = 0; a <= 24; a++) points.push([p[0] + (q[0] - p[0]) * a / 24 + Math.cos(a * 1.05) * .048, p[1] + (q[1] - p[1]) * a / 24, p[2] + Math.sin(a * 1.05) * .048])
    wire(g, points, .0045, i % 3 ? '#1c1b19' : '#6e6a60')
  }
  // Panels of wire netting are tied up among the poles.
  for (const [x, y, w, h, z] of [[-.5, 1.1, .8, .7, -.16], [.35, .75, .9, .8, -.24], [-.2, 1.75, .55, .45, .1]]) {
    for (let k = 0; k <= w / .07; k++) rod(g, [x - w / 2 + k * .07, y - h / 2, z], [x - w / 2 + k * .07 + (r() - .5) * .04, y + h / 2, z], .0025, iron, 3)
    for (let k = 0; k <= h / .07; k++) rod(g, [x - w / 2, y - h / 2 + k * .07, z], [x + w / 2, y - h / 2 + k * .07 + (r() - .5) * .04, z], .0025, iron, 3)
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
    for (let a = 0; a <= 10; a++) points.push([-.55 + Math.cos(a * .628) * (.1 + r() * .09) + (r() - .5) * .04, .95 + Math.sin(a * .628) * (.11 + r() * .1) - k * .012, .3 + k * .008])
    wire(g, points, .0045, '#aaa597')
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
  // A torn silver tarpaulin, creased hard, tied to the right-hand pole.
  const cloth = new T.PlaneGeometry(.54, 1.3, 30, 60), v = cloth.attributes.position
  for (let k = 0; k < v.count; k++) {
    const u = v.getX(k), h = v.getY(k), down = .5 - h / 1.05
    v.setX(k, u * (.3 + .75 * Math.sin(down * 2 + .5)) + Math.sin(h * 11) * .03 + Math.sin(h * 29 + u * 13) * .006)
    v.setY(k, h + Math.sin(u * 37 + h * 3) * .03 * down)
    v.setZ(k, Math.sin(u * 17 + h * 2) * .055 * down + Math.sin(u * 34 + h * 3 + Math.sin(h * 7) * 2) * .02 + Math.sin(h * 21 - u * 61) * .012 + Math.sin(u * 89 + h * 17) * .004)
    // Sharp crumples, and a torn outline that bites in from the sides and hem.
    const crease = Math.abs(((u * 9 + h * 7) % 1 + 1) % 1 - .5) - Math.abs(((u * 6 - h * 11) % 1 + 1) % 1 - .5)
    v.setZ(k, v.getZ(k) + crease * .028)
    const edge = (Math.abs(u) / .225) ** 4
    v.setX(k, v.getX(k) + Math.sign(u) * edge * (Math.sin(h * 9 + u * 4) * .022 + Math.sin(h * 21) * .008))
    if (down > .85) v.setY(k, v.getY(k) + Math.abs(Math.sin(u * 11 + 1)) * (down - .85) * .5)
  }
  cloth.computeVertexNormals()
  const tarp = new T.Mesh(cloth, sheeting(seed))
  tarp.position.set(.72, .7, .32)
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
    // Each sags its own way, with a kink where it catches, then trails off along the roof.
    const catchAt: XYZ = [p[0] + (foot[0] - p[0]) * (.2 + r() * .4), p[1] * (.3 + r() * .5), .3 + r() * .3]
    wire(g, [p, [p[0] - r() * .25, (p[1] + catchAt[1]) / 2 - r() * .25, .33], catchAt, [(catchAt[0] + foot[0]) / 2 + (r() - .5) * .4, catchAt[1] * r() * .45, foot[2]], [foot[0] * .9, .015, foot[2]], foot],
      .0035 + r() * .0025, i % 3 ? '#b9b4a4' : '#8f8a7c')
  }
  // A thick coil of spare lead slung over the left pole.
  for (let k = 0; k < 6; k++) {
    const points: XYZ[] = [], size = .13 + r() * .05
    for (let a = 0; a <= 12; a++) points.push([-.5 + Math.cos(a * .524) * size * (.9 + r() * .2), 1.2 + Math.sin(a * .524) * size * 1.15, .22 + k * .012 + (r() - .5) * .02])
    wire(g, points, .0055, k % 4 ? '#c4c0b0' : '#8f8a7c')
  }
  // The yellow junction box lashed high on the trunk, its lid screwed and a lead dropping from it.
  const tin = at(3, .66), yellow = aged('#b9973c')
  const boxAt = new T.Group(); boxAt.position.set(tin[0], tin[1], tin[2] + .08); boxAt.rotation.z = -.35; g.add(boxAt)
  box(boxAt, [0, 0, 0], [.16, .23, .08], yellow)
  box(boxAt, [0, 0, .044], [.14, .21, .008], aged('#a5852f'))
  for (const x of [-.055, .055]) for (const y of [-.085, .085]) rod(boxAt, [x, y, .046], [x, y, .054], .008, iron, 6)
  box(boxAt, [0, .02, -.02], [.19, .025, .1], iron)
  wire(g, [[tin[0], tin[1] - .11, tin[2] + .08], [tin[0] - .14, tin[1] - .42, .3], [tin[0] - .05, .5, .34], [tin[0] - .5, .02, .6]], .006, '#1c1b19')
  // Two stout weathered timbers stand lashed together at the right, a little out of true.
  for (const [x, lean, tall] of [[.98, .12, 1.02], [1.12, .03, .95]]) {
    rod(g, [x, 0, .1], [x + lean, height * tall, .1], .055, wood, 9)
    box(g, [x, .2, .1], [.13, .4, .13], iron)
  }
  for (const y of [.55, 1.35, 2.05]) {
    const points: XYZ[] = []
    for (let a = 0; a <= 40; a++) points.push([1.08 + y * .03 + Math.cos(a * .8) * .14, y + a * .004, .1 + Math.sin(a * .8) * .075])
    wire(g, points, .006, '#6e6a60')
  }
  // Pale leads hang slack in front, knotted round the poles.
  for (let i = 0; i < 9; i++) {
    const p = at(i % 4, .45 + r() * .45), x = -.6 + r() * 1.1
    wire(g, [p, [(p[0] + x) / 2 + (r() - .5) * .3, p[1] * .45, .3 + r() * .15], [x, .15 + r() * .5, .36], [x + (r() - .5) * .5, .02, .5 + r() * .3]], .0045, i % 3 ? '#b9b4a4' : '#8f8a7c')
  }
  // A second, slighter mast stands behind with its own aerials.
  rod(g, [-.05, 0, -.55], [.05, height * 1.3, -.6], .03, wood, 8)
  for (const [y, side, long] of [[1.3, 1, .55], [1.18, -1, .7], [1.04, 1, .4]]) {
    const from: XYZ = [.05, height * y, -.6], to: XYZ = [.05 + side * long, height * y + .16, -.55]
    rod(g, from, to, .012, iron, 5)
    for (let t = .15; t <= 1; t += .14) rod(g, [from[0] + (to[0] - from[0]) * t, from[1] + .16 * t - .08 - r() * .04, -.57], [from[0] + (to[0] - from[0]) * t + .03, from[1] + .16 * t + .08 + r() * .04, -.57], .006, iron, 4)
  }
  // The far ends of those lines are tied to a stay post.
  rod(g, [2.8, 0, -.4], [2.8, height * 1.45, -.4], .03, wood, 8)
  for (let x = -.6; x <= .65; x += .085) rod(g, [x, 0, .28], [x, .95, .28], .0035, iron, 4)
  for (let y = .08; y < 1; y += .09) rod(g, [-.6, y, .28], [.65, y, .28], .0035, iron, 4)
  return g
}
