import * as T from 'three'
import { canvasMap } from '../../../materials/canvas-map'
import { fine } from '../../../materials/fine'
import { pbrFinish } from '../../../materials/pbr/maps'

const maps = import.meta.glob<string>('../flour-bag/textures/*.webp', { eager: true, query: '?url', import: 'default' })

// Spun aluminium kettle with a sooted base. Origin at the middle of the foot, spout towards +X.
// About 0.25 m across the body and 0.27 m to the top of the handle.
export function kettle(tint = '#c4c1b6') {
  const g = new T.Group()
  const metal = pbrFinish(maps, 'prop-noodle-steel', { key: tint, color: tint, metalness: .7, envMapIntensity: .9 })
  const sooted = pbrFinish(maps, 'prop-noodle-steel', { key: 'soot' + tint, color: tint, metalness: .6, envMapIntensity: .8, vertexColors: true })
  const grip = new T.MeshStandardMaterial({ map: fine('rubber'), color: '#3a2a20', roughness: .55, metalness: 0 })
  const add = (geometry: T.BufferGeometry, finish: T.Material = metal) => {
    const mesh = new T.Mesh(geometry, finish)
    g.add(mesh)
    return mesh
  }
  const lathe = (profile: [number, number][], sides = 40) =>
    new T.LatheGeometry(profile.map(([x, y]) => new T.Vector2(x, y)), sides)

  // Body with a foot ring, a rolled seam and a shoulder. Flame soot climbs from the base.
  const body = lathe([[0, .008], [.082, .006], [.088, 0], [.096, .002], [.112, .018], [.124, .046], [.126, .07],
    [.129, .073], [.129, .079], [.124, .082], [.116, .112], [.098, .136], [.074, .15], [.066, .152], [.066, .158], [.06, .159]])
  const at = body.attributes.position, colors = new Float32Array(at.count * 3)
  for (let i = 0; i < at.count; i++) {
    const x = at.getX(i), y = at.getY(i), z = at.getZ(i), angle = Math.atan2(z, x)
    // Two shallow dents from years of use.
    const dent = .006 * Math.exp(-(((angle - 1.9) / .35) ** 2 + ((y - .07) / .028) ** 2))
      + .004 * Math.exp(-(((angle + .8) / .25) ** 2 + ((y - .11) / .02) ** 2))
    const r = Math.hypot(x, z), k = r ? (r - dent) / r : 1
    at.setXYZ(i, x * k, y, z * k)
    const flame = .034 + .012 * Math.sin(angle * 3 + 1) + .007 * Math.sin(angle * 7)
    const shade = T.MathUtils.lerp(.14, 1, T.MathUtils.smoothstep(y, flame * .35, flame * 1.7))
    colors.set([shade, shade * .97, shade * .93], i * 3)
  }
  body.setAttribute('color', new T.BufferAttribute(colors, 3))
  body.computeVertexNormals()
  add(body, sooted)
  // A seated lid with its own rim, and a turned knob.
  add(lathe([[.064, .155], [.067, .16], [.064, .164], [.045, .172], [.018, .177], [0, .178]]))
  add(lathe([[0, .177], [.009, .178], [.008, .187], [.019, .193], [.018, .202], [.008, .207], [0, .208]], 20), grip)

  // A tapering goose-neck spout with an open, dark mouth.
  const path = new T.CatmullRomCurve3([[.108, .045, 0], [.15, .068, 0], [.17, .115, 0], [.198, .15, 0]].map(p => new T.Vector3(...p)))
  const spout = new T.TubeGeometry(path, 20, 1, 16), points = spout.attributes.position, centre = new T.Vector3()
  for (let i = 0; i < points.count; i++) {
    const t = Math.floor(i / 17) / 20, radius = T.MathUtils.lerp(.027, .012, Math.sqrt(t))
    path.getPointAt(t, centre)
    points.setXYZ(i, centre.x + (points.getX(i) - centre.x) * radius, centre.y + (points.getY(i) - centre.y) * radius,
      centre.z + (points.getZ(i) - centre.z) * radius)
  }
  add(spout)
  const tip = path.getPointAt(1), way = path.getTangentAt(1)
  const face = (geometry: T.BufferGeometry, finish?: T.Material, out = 0) => {
    const mesh = add(geometry, finish)
    mesh.position.copy(tip).addScaledVector(way, out)
    mesh.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), way)
  }
  face(new T.TorusGeometry(.012, .0022, 8, 18))
  face(new T.CircleGeometry(.0105, 18), new T.MeshStandardMaterial({ color: '#14120f', roughness: .9, map: fine('rubber') }), -.001)

  // Bail handle on two riveted ears, with a wound cane grip.
  const arc = new T.CatmullRomCurve3([[-.098, .136, 0], [-.108, .205, 0], [-.062, .258, 0], [0, .27, 0], [.062, .258, 0], [.108, .205, 0], [.098, .136, 0]]
    .map(p => new T.Vector3(...p)))
  add(new T.TubeGeometry(arc, 48, .0048, 10))
  for (const x of [-.098, .098]) {
    const ear = add(new T.CylinderGeometry(.014, .016, .012, 18))
    ear.position.set(x, .134, 0)
    ear.rotation.z = x > 0 ? -1.05 : 1.05
    const rivet = add(new T.SphereGeometry(.0055, 10, 8))
    rivet.position.set(x * 1.075, .137, 0)
  }
  const cane = new T.MeshStandardMaterial({ map: canvasMap(64, 64, c => {
    for (let x = 0; x < 64; x += 4) {
      c.fillStyle = ['#a9844f', '#8f6c3d', '#b99762', '#7d5c33'][(x / 4) % 4]
      c.fillRect(x, 0, 3, 64)
      c.fillStyle = '#4a361f'
      c.fillRect(x + 3, 0, 1, 64)
    }
  }), roughness: .7, metalness: 0 })
  cane.map!.wrapS = cane.map!.wrapT = T.RepeatWrapping
  cane.map!.repeat.set(2, 1)
  const wound = new T.CatmullRomCurve3([.34, .42, .5, .58, .66].map(t => arc.getPointAt(t)))
  add(new T.TubeGeometry(wound, 24, .0105, 12), cane)
  return g
}
