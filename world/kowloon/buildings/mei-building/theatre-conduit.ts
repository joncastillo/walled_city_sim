// The surface conduit of the 7/F operating room: steel tube painted over with the ceiling, bent at the corners,
// joined by sleeves, held by screwed saddles and broken by lidded boxes where it branches. All inferred.
import * as T from 'three'
import { flat, type Parts, type XYZ } from '../../../../components/props/parts'
import { lifted } from '../../../../components/household/theatre/finishes'

const radius = .009, bend = .045
// Pale enough to read against the ceiling, which gets little light from below.
const paint = () => lifted(flat('#b6ae96', .5, .15), .26)
const lid = () => lifted(flat('#8f8874', .45, .4), .24), rust = () => lifted(flat('#74482a', .8, .25), .12)

// One run through its corners. 'off' points from the tube to the surface it is fixed on, for each straight length.
export function conduit(p: Parts, points: XYZ[], off: XYZ[]) {
  const at = points.map(point => new T.Vector3(...point))
  for (let i = 0; i < at.length - 1; i++) {
    const along = at[i + 1].clone().sub(at[i]), long = along.length()
    along.normalize()
    const from = at[i].clone().addScaledVector(along, i ? bend : 0), to = at[i + 1].clone().addScaledVector(along, i < at.length - 2 ? -bend : 0)
    p.bar(paint(), from.toArray(), to.toArray(), radius)
    if (i < at.length - 2) {
      const next = at[i + 2].clone().sub(at[i + 1]).normalize()
      const curve = new T.QuadraticBezierCurve3(to, at[i + 1], at[i + 1].clone().addScaledVector(next, bend))
      p.add(paint(), new T.TubeGeometry(curve, 10, radius, 10))
    }
    const surface = new T.Vector3(...off[i])
    for (let d = .17; d < long - .1; d += .46) saddle(p, at[i].clone().addScaledVector(along, d), along, surface)
    // A sleeve where two lengths meet, rusted at its lip.
    if (long > .8) {
      const mid = at[i].clone().addScaledVector(along, long * .5 + .07)
      const end = (d: number) => mid.clone().addScaledVector(along, d).toArray()
      p.bar(lid(), end(-.02), end(.02), .0108)
      p.bar(rust(), end(.02), end(.024), .0108)
    }
  }
}

// A strap over the tube with an ear and a screw either side. It stops a hair short of the surface.
function saddle(p: Parts, at: T.Vector3, along: T.Vector3, surface: T.Vector3) {
  const side = along.clone().cross(surface).normalize()
  const turn = new T.Matrix4().makeBasis(side, surface.clone().negate(), side.clone().cross(surface.clone().negate()))
  const put = (material: T.Material, shape: T.BufferGeometry) => p.add(material, shape.applyMatrix4(turn), at.toArray())
  put(lid(), new T.TorusGeometry(radius + .0012, .0013, 5, 12, Math.PI).scale(1, 1, 4))
  for (const s of [-1, 1]) {
    put(lid(), new T.BoxGeometry(.0018, .0104, .01).translate(s * (radius + .0012), -.0052, 0))
    put(lid(), new T.BoxGeometry(.011, .0018, .011).translate(s * (radius + .0062), -.0103, 0))
    put(rust(), new T.CylinderGeometry(.0028, .0032, .0022, 8).translate(s * (radius + .0075), -.0085, 0))
  }
}

// A round box on the ceiling with its screwed lid, where a branch leaves. 'at' is the line of the tube.
export function ceilingBox(p: Parts, [x, y, z]: XYZ) {
  p.add(paint(), new T.CylinderGeometry(.031, .031, .022, 20), [x, y, z])
  p.add(lid(), new T.CylinderGeometry(.027, .03, .004, 20), [x, y - .013, z])
  for (const s of [-1, 1]) p.add(rust(), new T.CylinderGeometry(.0032, .0032, .002, 8), [x + s * .018, y - .016, z + s * .006])
}
