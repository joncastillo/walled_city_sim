import * as T from 'three'
import { box, paint, random, rod, type XYZ } from '../../../../engine/objects'
import { tier, lightGraphics } from '../../../../engine/quality'
import { aged } from '../../../materials/oxidation'

// A heavy run of tangled wiring between two supports: mixed gauges twisted and sagging together, slack loops
// dropping out of the run, cloth ties on straps and, if asked, a junction box. `floor` gives head clearance.
const jackets = ['#16151a', '#1d1b18', '#26221d', '#3a2f29', '#1b2526', '#77705c', '#4a4d49', '#6b342a', '#2d3f55', '#b8b2a0']
const tapes = ['#8b877a', '#23211e', '#a89b7c', '#5d3a30']

export function heavyBundle(g: T.Object3D, from: XYZ, to: XYZ,
  { seed, count = 34, spread = .085, sag = .18, box: fitted = false, floor = () => 0, clear = 2.28 }:
  { seed: number, count?: number, spread?: number, sag?: number, box?: boolean, floor?: (x: number, z: number) => number, clear?: number }) {
  const r = random(seed), low = lightGraphics || tier === 'low'
  const a = new T.Vector3(...from), b = new T.Vector3(...to), span = a.distanceTo(b)
  const along = b.clone().sub(a).normalize()
  const across = new T.Vector3(-along.z, 0, along.x).normalize(), up = new T.Vector3().crossVectors(across, along).normalize()
  if (up.y < 0) up.negate()
  const spine = (t: number) => a.clone().lerp(b, t).add(new T.Vector3(0, -sag * 4 * t * (1 - t), 0))
  const keep = (p: T.Vector3) => { p.y = Math.max(p.y, floor(p.x, p.z) + clear); return p }
  const tube = (points: T.Vector3[], radius: number, color: string) => {
    const path = new T.CatmullRomCurve3(points.map(keep), false, 'centripetal')
    g.add(new T.Mesh(new T.TubeGeometry(path, points.length * (low ? 1 : 3), radius, low ? 3 : 5), paint(color)))
  }
  const steps = Math.max(8, Math.round(span * 7))
  for (let n = 0, total = low ? Math.ceil(count * .45) : count; n < total; n++) {
    // A few fat armoured cables, many thin ones.
    const radius = r() < .14 ? .016 + r() * .009 : .0045 + r() ** 2 * .008
    const phase = r() * 6.3, twist = (r() - .5) * 7, wide = spread * (.25 + r() * .9) * (low ? 1.1 : 1)
    const slack = (r() - .3) * sag * .7, loop = r() < .22 ? .2 + r() * .6 : -1, drop = .09 + r() * .2
    const points: T.Vector3[] = []
    for (let i = 0; i <= steps; i++) {
      const t = i / steps, angle = phase + twist * t, swell = .55 + .45 * Math.abs(Math.sin(t * Math.PI * (span / .55)))
      const p = spine(t)
        .addScaledVector(across, Math.cos(angle) * wide * swell + (r() - .5) * .03)
        .addScaledVector(up, Math.sin(angle) * wide * swell * .8 + (r() - .5) * .03)
      p.y -= slack * Math.sin(t * Math.PI)
      points.push(p)
      // A slack turn that has fallen out of the run and been left hanging.
      if (loop >= 0 && t <= loop && (i + 1) / steps > loop) for (const [f, d] of [[.02, .5], [.08, 1], [.02, 1.15], [-.05, .9], [-.01, .35]])
        points.push(spine(t + f).addScaledVector(across, (r() - .5) * .14).add(new T.Vector3(0, -drop * d - spread * .5, 0)))
    }
    // The fat ones are black, red or blue sheathed; the pale twin flex is all thin.
    const tone = jackets[Math.floor(r() * jackets.length)]
    tube(points, radius, radius > .012 && (tone === '#b8b2a0' || tone === '#77705c') ? '#211f1d' : tone)
  }
  // Ties of cloth tape and strip, each hung on a strap.
  const strap = aged('#4c463b'), ties = Math.max(2, Math.round(span / .7))
  for (let k = 0; k <= ties; k++) {
    const t = (k + .12 + r() * .2) / (ties + .5), p = keep(spine(t))
    const ring = new T.Mesh(new T.TorusGeometry(spread * (.72 + r() * .25), .009 + r() * .006, 5, low ? 8 : 14), paint(tapes[Math.floor(r() * tapes.length)]))
    ring.position.copy(p)
    ring.lookAt(p.clone().add(along))
    ring.scale.y = .8
    g.add(ring)
    if (k % 2 === 0) rod(g, [p.x, p.y + spread * .6, p.z], [p.x + (r() - .5) * .12, Math.max(a.y, b.y) + .28, p.z + (r() - .5) * .12], .004, strap)
  }
  if (!fitted) return
  // A painted iron junction box lashed under the run, its lid askew, with stub glands and tails.
  const at = keep(spine(.35 + r() * .3).add(new T.Vector3(0, -spread * .7, 0)))
  const shell = new T.Group()
  shell.position.copy(at)
  shell.rotation.set((r() - .5) * .25, Math.atan2(along.x, along.z), (r() - .5) * .2)
  g.add(shell)
  box(shell, [0, 0, 0], [.11, .13, .19], aged('#6c7168'))
  const lid = box(shell, [.062, -.004, 0], [.012, .14, .2], aged('#7d7a6c'))
  lid.rotation.z = .07
  for (const y of [-.05, .05]) for (const z of [-.08, .08]) rod(shell, [.066, y, z], [.074, y, z], .006, aged('#3b352c'), 8)
  for (const z of [-.11, .11]) for (const y of [-.03, .03]) {
    rod(shell, [0, y, z * .8], [0, y, z], .014, '#1d1b18', 8)
    tube([at.clone(), at.clone().addScaledVector(along, z * 1.6).add(new T.Vector3(0, y - .05, 0)), spine(z > 0 ? .85 : .15)], .006, jackets[Math.floor(r() * 5)])
  }
}
