import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { rod } from '../../../../engine/objects'
import { glossEnamel } from '../../../materials/enamel'
import { aged } from '../../../materials/oxidation'

// A glazed ceramic sink on iron brackets with a brass bib tap, a trapped waste and a plastic washing bowl in it.
// The wall is at -z, the origin is on the floor under the middle of the sink. Sizes are inferred.
const profile = (points: number[][], wide: number, deep: number, square = 4) => {
  // A lathe whose plan is a rounded rectangle: each ring is stretched onto a superellipse.
  const geo = new T.LatheGeometry(points.map(([r, y]) => new T.Vector2(r, y)), 56)
  const p = geo.attributes.position
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), r = Math.hypot(x, z)
    if (!r) continue
    const k = Math.pow(Math.abs(x / r) ** square + Math.abs(z / r) ** square, -1 / square)
    p.setXYZ(i, x * k * wide, p.getY(i), z * k * deep)
  }
  geo.computeVertexNormals()
  return geo
}

export function washBasin(width = .42) {
  const g = new T.Group(), top = .79
  const glaze = glossEnamel('#d9d8cd', { chips: .5, roughness: .14 })
  const brass = new T.MeshStandardMaterial({ color: '#a5843f', roughness: .3, metalness: .85 })
  const iron = aged('#4d554e'), pipe = aged('#6a6d66')
  const sink = new T.Mesh(profile([[0, -.135], [.82, -.135], [.93, -.11], [.98, -.012], [1.03, -.004], [1.02, .012], [.95, .016],
    [.88, .006], [.84, -.085], [.74, -.104], [.1, -.112], [0, -.112]], width / 2, .17), glaze)
  sink.position.y = top
  g.add(sink)
  const drain = new T.Mesh(new T.TorusGeometry(.019, .006, 6, 18), brass)
  drain.rotation.x = Math.PI / 2
  drain.position.set(0, top - .11, 0)
  g.add(drain)
  for (let k = -1; k <= 1; k++) rod(g, [-.017, top - .112, k * .008], [.017, top - .112, k * .008], .002, brass, 6)
  // Angle-iron brackets from the wall.
  const bracket = width / 2 - .06
  for (const x of [-bracket, bracket]) {
    rod(g, [x, top - .145, -.19], [x, top - .145, .1], .009, iron, 8)
    rod(g, [x, top - .34, -.19], [x, top - .15, .03], .008, iron, 8)
    rod(g, [x, top - .36, -.188], [x, top - .12, -.188], .01, iron, 8)
  }
  const bend = (points: number[][], radius: number, material: T.Material) =>
    g.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(v => new T.Vector3(...v as [number, number, number])), false, 'centripetal'), 28, radius, 10), material))
  // Waste: down, a U trap, back into the wall.
  bend([[0, top - .135, 0], [0, top - .25, 0], [0, top - .31, -.035], [0, top - .28, -.075], [0, top - .25, -.1], [0, top - .26, -.19]], .019, pipe)
  // Cold feed up the wall to a bib tap with a cross handle.
  const tap = top + .2
  rod(g, [-.11, 0, -.175], [-.11, tap, -.175], .011, pipe, 10)
  for (const y of [.3, .65, tap - .05]) {
    const clip = new T.Mesh(new T.TorusGeometry(.014, .004, 6, 12).rotateX(Math.PI / 2), iron)
    clip.position.set(-.11, y, -.175)
    g.add(clip)
  }
  bend([[-.11, tap, -.175], [-.08, tap, -.165], [0, tap, -.16]], .012, pipe)
  rod(g, [0, tap, -.19], [0, tap, -.178], .032, brass, 20)
  rod(g, [0, tap, -.18], [0, tap, -.12], .017, brass, 14)
  bend([[0, tap, -.12], [0, tap + .006, -.08], [0, tap - .012, -.045], [0, tap - .05, -.035]], .012, brass)
  rod(g, [0, tap - .062, -.035], [0, tap - .048, -.035], .015, brass, 14)
  rod(g, [0, tap, -.118], [0, tap + .045, -.118], .007, brass, 10)
  for (const [x, z] of [[.028, 0], [0, .028]]) {
    rod(g, [-x, tap + .046, -.118 - z], [x, tap + .046, -.118 + z], .0055, brass, 8)
    for (const s of [-1, 1]) {
      const knob = new T.Mesh(new T.SphereGeometry(.008, 10, 8), brass)
      knob.position.set(s * x, tap + .046, -.118 + s * z)
      g.add(knob)
    }
  }
  // A red plastic bowl with a rolled rim, scuffed, standing in the sink.
  const plastic = glossEnamel('#b9443a', { chips: .25, roughness: .42 })
  const bowl = new T.Mesh(new T.LatheGeometry([[0, 0], [.078, .002], [.092, .016], [.118, .078], [.128, .084], [.126, .092],
    [.114, .088], [.088, .024], [.074, .012], [0, .012]].map(([r, y]) => new T.Vector2(r, y)), 40), plastic)
  bowl.position.set(.04, top - .108, .012)
  bowl.rotation.set(.04, .7, -.05)
  g.add(bowl)
  // A yellow bar of laundry soap on the rim.
  const soap = new T.Mesh(new RoundedBoxGeometry(.075, .028, .045, 3, .01), glossEnamel('#c9a23e', { chips: 0, roughness: .5 }))
  soap.position.set(.135, top + .026, -.14)
  soap.rotation.y = .3
  g.add(soap)
  return g
}
