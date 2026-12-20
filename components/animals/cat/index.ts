import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

// A cat resting with its paws tucked under, on a ledge at the origin, its head to +X and turned towards +Z.
const coats = ['#24221f', '#8a7658', '#c9bfa8'].map(color => new T.MeshStandardMaterial({ color, roughness: .95 }))
const dark = new T.MeshStandardMaterial({ color: '#15130f', roughness: .5 })
const eyes = new T.MeshStandardMaterial({ color: '#c8a43a', roughness: .25, emissive: '#3a2c08' })

export function cat(coat = 0, turn = .9) {
  const g = new T.Group(), fur = coats[coat % coats.length]
  const ball = (x: number, y: number, z: number, sx: number, sy: number, sz: number, w = 18) =>
    new T.SphereGeometry(1, w, Math.ceil(w * .7)).scale(sx, sy, sz).translate(x, y, z)
  const tail = new T.TubeGeometry(new T.CatmullRomCurve3([[-.14, .06, 0], [-.19, .025, .05], [-.1, .022, .115], [.06, .022, .11]].map(p => new T.Vector3(...p as [number, number, number]))), 24, .022, 8)
  // One loaf from rump to chest, so the back reads as a single curve: round haunches, a dip, then the shoulders.
  const loaf = new T.SphereGeometry(1, 28, 18).rotateZ(Math.PI / 2), at = loaf.attributes.position
  for (let i = 0; i < at.count; i++) {
    const x = at.getX(i), fat = 1 - .1 * Math.exp(-x * x * 18) - .07 * x
    at.setXYZ(i, x * .175, .08 + Math.max(-.075, at.getY(i) * .088 * fat + .012 * Math.max(0, x)), at.getZ(i) * .098 * fat)
  }
  loaf.computeVertexNormals()
  const body = [
    loaf,
    ball(.11, .022, .045, .045, .022, .026, 10), ball(.11, .022, -.04, .045, .022, .026, 10), tail, ball(.06, .022, .11, .024, .022, .022, 8),
  ]
  g.add(new T.Mesh(mergeGeometries(body), fur))
  const head = new T.Group()
  head.position.set(.14, .17, 0)
  head.rotation.y = -turn + Math.PI / 2
  const skull: T.BufferGeometry[] = [ball(0, 0, 0, .062, .055, .056), ball(0, -.018, .045, .03, .022, .022, 10)]
  for (const x of [-.036, .036]) skull.push(new T.ConeGeometry(.024, .05, 8).rotateZ(-x * 6).translate(x, .056, 0))
  head.add(new T.Mesh(mergeGeometries(skull), fur))
  head.add(new T.Mesh(mergeGeometries([-.022, .022].map(x => ball(x, .006, .052, .01, .008, .006, 8))), eyes))
  head.add(new T.Mesh(mergeGeometries([ball(0, -.01, .068, .008, .006, .005, 8), ball(-.022, .006, .058, .003, .008, .002, 6), ball(.022, .006, .058, .003, .008, .002, 6)]), dark))
  g.add(head)
  return g
}
