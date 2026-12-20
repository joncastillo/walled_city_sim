import * as T from 'three'
import { random } from '../../../engine/objects'
import { holdSpace, type Stretch } from './pipe-space'
import { claim } from './wall-claims'
import type { Kit } from './lane-rack'

// The fan (U07): where a dozen flats' supplies come through one hole in the wall, banded together, and spread up and
// along the lane to their own walls. Thick pale pipe and hose crusted with lime and dust, dark hose and wire crossing
// it, a valve, a filter canister on the wall beside it, and paper and rag caught in the strands.
// v gives the point u metres along the lane, d metres out from the fan's wall, at height y. Nothing is below 2.3 m.
export function pipeFan(kit: Kit, v: (u: number, d: number, y: number) => T.Vector3, wide: number, yaw: number) {
  const { metal, rubber, put, bar, box, sleeve, free, low } = kit
  const r = random(707), W = wide, up = new T.Vector3(0, 1, 0)
  const across = v(0, 1, 0).sub(v(0, 0, 0)).normalize(), along = v(1, 0, 0).sub(v(0, 0, 0)).normalize()
  const pale = ['#b9bdb0', '#a8b0a4', '#c4c0ae', '#8f9a90', '#9aa39a', '#b0ab98', '#7f8a80']
  const dark = ['#2a2a27', '#3a3936', '#4a2a24', '#31414a', '#1c1c1a']
  const root = 2.44, n = low ? 12 : 46

  type Strand = { points: T.Vector3[], radius: number, hose: boolean, color: string, far: boolean }
  const strands: Strand[] = []
  for (let k = 0; k < n; k++) {
    // Spread evenly from flat along the wall one way, over the top, to flat the other way; layered out from the wall.
    const turn = (.1 + .8 * ((k * 7) % n + r() * .6) / n) * Math.PI, c = Math.cos(turn), s = Math.sin(turn)
    const layer = .06 + (k % 5) * .065, hose = k % 3 === 1, radius = hose ? .014 + r() * .016 : .02 + r() * .03
    const reach = .95 + r() * .9, far = s > .45 && k % 2 === 0 // These cross to the other wall.
    const lift = (t: number) => root + Math.max(.03, s) * t + .1 * t * t * (1 - Math.abs(c)) // Low strands still rise a little.
    const p = (t: number, d: number) => v(c * t, d, lift(t))
    const end = far ? [p(reach * .8, W * .55), p(reach, W - .1), p(reach + .02, W + .02)] : [p(reach * .75, layer + .03), p(reach, .05), p(reach + .01, -.02)]
    const bow = hose ? (r() - .5) * .3 : (r() - .5) * .05
    strands.push({ points: [v(c * .02, -.02, root + s * .02), p(.12, layer), p(reach * .4, layer + .04 + bow), ...end], radius, hose, color: hose ? dark[k % dark.length] : pale[k % pale.length], far })
  }
  const curves = strands.map(s => new T.CatmullRomCurve3(s.points, false, 'centripetal', .5))
  const sampled = curves.map(c => c.getSpacedPoints(Math.ceil(c.getLength() / .12)))
  const can = [v(1.3, .08, 2.5), v(1.3, .08, 3)], frame = [v(-.15, .02, root - .14), v(.15, .02, root + .2)]
  // The wall beside the hole carries the red characters (lane-dressing.ts), so it must be bare from door height up.
  for (let u = .2; u <= 1.1; u += .15) for (let y = 1.75; y <= 3.4; y += .15) frame.push(v(u, .03, y))
  if (!free([...can, ...frame], .08) || sampled.some((points, i) => !free(points, strands[i].radius))) return false
  claim(new T.Box3().setFromPoints([v(-.25, 0, 1.75), v(1.45, .12, 3.4)])) // Meter cases and hanks keep off the characters and the canister.
  // The wall under and beside the fan is kept for it: cases and shutters hung later use this to stay off.
  holdSpace([1.8, 2.05, 2.3, 2.55, 2.8, 3.05, 3.3].map((y): Stretch => [v(y < 2.3 ? -.2 : -1.3, .06, y), v(1.45, .06, y), .13]))
  holdSpace(sampled.flatMap((points, i) => points.slice(1).map((b, j): Stretch => [points[j], b, strands[i].radius])))

  // Crust: the skin pushed in and out before it is aged, so lime and dust sit in lumps.
  const crusted = (curve: T.Curve<T.Vector3>, radius: number, sides: number, lumps: number) => {
    const g = new T.TubeGeometry(curve, Math.ceil(curve.getLength() / (low ? .1 : .05)), radius, sides), q = g.getAttribute('position'), m = g.getAttribute('normal')
    for (let i = 0; i < q.count; i++) {
      const x = q.getX(i), y = q.getY(i), z = q.getZ(i)
      const lump = (Math.sin(x * 93 + y * 41) * Math.sin(y * 117 + z * 37) * Math.sin(z * 101 + x * 29) + .5 * Math.sin(x * 211) * Math.sin(y * 197) * Math.sin(z * 223)) * radius * lumps
      q.setXYZ(i, x + m.getX(i) * lump, y + m.getY(i) * lump, z + m.getZ(i) * lump)
    }
    g.computeVertexNormals()
    return g
  }
  for (const [i, s] of strands.entries()) {
    const curve = curves[i], length = curve.getLength()
    put(s.hose ? rubber : metal, crusted(curve, s.radius, low ? 5 : 8, s.hose ? .18 : .3), s.color, s.hose ? [] : [curve.getPointAt(.35), curve.getPointAt(.8)], length * 2)
    const last = s.points[s.points.length - 1], dir = s.far ? across.clone().negate() : across
    sleeve(metal, last.clone().addScaledVector(dir, .03), dir, s.radius * 2, .016, '#55483a', 8)
    if (s.hose || low) continue
    // Couplings, and tape wound round the odd split.
    for (let t = .3 + r() * .2; t < .9; t += .3 + r() * .3) {
      const p = curve.getPointAt(t), d = curve.getTangentAt(t)
      sleeve(metal, p, d, s.radius * 1.32, .06, s.color)
      for (const e of [-.036, .036]) sleeve(metal, p.clone().addScaledVector(d, e), d, s.radius * 1.46, .014, '#6a5a48', 6)
    }
  }
  // The hole they come through, ragged and packed with mortar, and the iron band that gathers them.
  put(metal, new T.TorusGeometry(.11, .035, 6, 14).scale(1.25, 1, .5).rotateY(yaw + Math.PI / 2).translate(...v(0, .012, root + .02).toArray()), '#8d897c')
  put(metal, new T.TorusGeometry(.085, .011, 5, 14).scale(1.2, 1, 1).rotateY(yaw + Math.PI / 2).translate(...v(0, .1, root + .06).toArray()), '#3a3028')
  // A gate valve on the fattest rigid pipe.
  {
    const i = strands.reduce((best, s, k) => !s.hose && s.radius > strands[best].radius ? k : best, 0), s = strands[i]
    const p = curves[i].getPointAt(.3), d = curves[i].getTangentAt(.3), hub = p.clone().addScaledVector(across, .09)
    sleeve(metal, p, d, s.radius * 1.9, .1, '#7a7868')
    for (const e of [-.062, .062]) sleeve(metal, p.clone().addScaledVector(d, e), d, s.radius * 2.2, .02, '#5a5244')
    bar(p, hub, .008, '#4a4a42')
    put(metal, new T.TorusGeometry(.046, .008, 6, 16).rotateY(yaw + Math.PI / 2).translate(hub.x, hub.y, hub.z), '#8c3022')
  }
  // The filter canister strapped to the wall, with its thin feed up from the floor and on into the wall above.
  put(metal, new T.CylinderGeometry(.075, .075, .46, low ? 8 : 14, 6).translate(...v(1.3, .085, 2.75).toArray()), '#a9aea6', [v(1.3, .085, 2.98), v(1.3, .085, 2.52)], 1)
  for (const y of [2.52, 2.98]) put(metal, new T.SphereGeometry(.075, low ? 8 : 12, 6).scale(1, .45, 1).translate(...v(1.3, .085, y).toArray()), '#9a9f97')
  for (const y of [2.62, 2.88]) box('#3a3028', v(1.3, .085, y), .17, .025, .17, yaw)
  bar(v(1.3, .085, 3.0), v(1.3, .085, 3.5), .012, '#8b8f88', 6)
  bar(v(1.3, .085, 3.5), v(1.3, -.02, 3.5), .012, '#8b8f88', 6)
  bar(v(1.3, .085, 2.5), v(1.3, .085, 2.36), .012, '#8b8f88', 6)
  bar(v(1.3, .085, 2.36), v(1.3, -.02, 2.36), .012, '#8b8f88', 6)

  // Dark wire and thin hose looped across the strands, each end into a wall.
  for (let k = 0, m = low ? 3 : 9; k < m; k++) {
    const a = -1.1 + r() * .9, b = .2 + r() * 1.1, h = 2.75 + r() * .9, out = .28 + r() * .12
    const curve = new T.CatmullRomCurve3([v(a, -.02, h + .2), v(a + .08, out * .6, h + .1), v((a + b) / 2, out, h - .12 - r() * .15), v(b - .08, out * .6, h + .15), v(b, -.02, h + .3)], false, 'centripetal')
    put(rubber, new T.TubeGeometry(curve, low ? 12 : 30, .004 + r() * .006, 5), k % 4 === 2 ? '#7a2a20' : '#161614', [], curve.getLength() * 3)
  }
  // Paper and rag caught in the strands: crumpled wads, and cloth hanging in folds from where it snagged.
  const wads = ['#c9c2a8', '#b8b4a2', '#a9655a', '#d2ccb6', '#8e9aa0', '#bdb7a0']
  for (let k = 0, m = low ? 3 : 18; k < m; k++) {
    const i = (k * 5 + 2) % strands.length, at = curves[i].getPointAt(.3 + r() * .45)
    if (at.y < 2.56) continue
    if (k % 2) {
      const wad = new T.IcosahedronGeometry(.05 + r() * .035, low ? 1 : 3), q = wad.getAttribute('position')
      for (let j = 0; j < q.count; j++) {
        const x = q.getX(j), y = q.getY(j), z = q.getZ(j)
        const f = 1 + .3 * Math.sin(x * 83 + k) * Math.sin(y * 71 + k) + .22 * Math.sin(z * 157 + x * 131) + .12 * Math.sin(y * 311 + k)
        q.setXYZ(j, x * f, y * f * 1.25, z * f * .7)
      }
      wad.computeVertexNormals()
      put(rubber, wad.rotateY(r() * 3).translate(at.x, at.y - .06, at.z), wads[k % wads.length], [], .4)
    } else {
      const wide2 = .1 + r() * .08, tall = .2 + r() * .16, rag = new T.PlaneGeometry(wide2, tall, 10, 14), q = rag.getAttribute('position'), phase = r() * 6
      for (let j = 0; j < q.count; j++) {
        const x = q.getX(j), y = q.getY(j), fall = .5 - y / tall // 0 where it is caught, 1 at the hem
        const torn = 1 - .25 * Math.max(0, Math.sin(x * 61 + phase)) * fall
        q.setXYZ(j, x * (.3 + .7 * Math.min(1, fall * 1.6)) + .01 * Math.sin(y * 40 + phase), (y - tall / 2) * torn, .03 * Math.sin(x * 55 + phase) * fall + .012 * Math.sin(y * 70))
      }
      rag.computeVertexNormals()
      const turn = r() * 3, color = wads[(k + 2) % wads.length]
      for (const flip of [0, Math.PI]) put(rubber, rag.clone().rotateY(turn + flip).translate(at.x, at.y - .01, at.z), color, [], .4)
    }
  }
  void along; void up
  return true
}
