import * as T from 'three'
import { rod } from '../../../engine/objects'
import { fine } from '../../../materials/fine'
import { scan } from '../../../materials/scans'
import { aged } from '../../../materials/oxidation'

// A shopkeeper's stool: a padded vinyl seat with a studded band on four splayed timber legs.
// Origin on the floor under the middle. The seat top is at the given height. A cover picture can replace the
// default mottled one on the vinyl.
export function stool(wood: T.Material, height = .55, radius = .2, cover: T.Texture = fine('china')) {
  const g = new T.Group()
  const leather = scan('brown_leather', fine('china'))
  const vinyl = new T.MeshStandardMaterial({ map: cover, normalMap: leather.normalMap, roughnessMap: leather.roughnessMap,
    color: '#ffffff', roughness: .75, metalness: 0, vertexColors: true, envMapIntensity: .25 })
  const cushion = new T.LatheGeometry([[0, -.028], [radius * .96, -.028], [radius, -.018], [radius * 1.01, -.004],
    [radius * .95, .012], [radius * .7, .02], [radius * .35, .017], [0, .015]].map(([x, y]) => new T.Vector2(x, y)), 48)
  // The vinyl has faded and rubbed pale where people sit and on the edge.
  const at = cushion.attributes.position, colors = new Float32Array(at.count * 3)
  const red = new T.Color('#8a3326'), rubbed = new T.Color('#b98a72'), tone = new T.Color()
  for (let i = 0; i < at.count; i++) {
    const x = at.getX(i), z = at.getZ(i), r = Math.hypot(x, z) / radius, a = Math.atan2(z, x)
    const patch = Math.max(0, 1 - Math.hypot(x - radius * .12, z + radius * .1) / (radius * .55))
    const rim = T.MathUtils.smoothstep(r, .9, 1) * (.5 + .5 * Math.sin(a * 5 + 1) * Math.sin(a * 2))
    tone.copy(red).lerp(rubbed, Math.min(1, patch * .65 + Math.max(0, rim)))
    colors.set([tone.r, tone.g, tone.b], i * 3)
  }
  cushion.setAttribute('color', new T.BufferAttribute(colors, 3))
  const seat = new T.Mesh(cushion, vinyl)
  seat.position.y = height - .02
  g.add(seat)
  const band = new T.Mesh(new T.CylinderGeometry(radius * .97, radius * .97, .03, 40, 1, true), aged('#8e8a7c'))
  band.position.y = height - .062
  g.add(band)
  rod(g, [0, height - .078, 0], [0, height - .05, 0], radius * .95, wood, 32)
  const stud = new T.SphereGeometry(.0065, 10, 8)
  for (let i = 0; i < 28; i++) {
    const a = i / 28 * Math.PI * 2
    const nail = new T.Mesh(stud, aged('#b09a62'))
    nail.position.set(Math.cos(a) * radius * .975, height - .048, Math.sin(a) * radius * .975)
    g.add(nail)
  }
  const top = radius * .56, foot = radius * .8
  const corners = [[1, 1], [-1, 1], [-1, -1], [1, -1]]
  corners.forEach(([x, z], i) => {
    rod(g, [x * foot, 0, z * foot], [x * top, height - .07, z * top], .019, wood, 12)
    const [nx, nz] = corners[(i + 1) % 4], y = i % 2 ? .13 : .18, k = T.MathUtils.lerp(foot, top, y / (height - .07))
    rod(g, [x * k, y, z * k], [nx * k, y, nz * k], .012, wood, 10)
  })
  return g
}
