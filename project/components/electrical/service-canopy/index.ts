import * as T from 'three'
import { random } from '../../../../engine/objects'
import { tier } from '../../../../engine/quality'
import { canvasMap } from '../../../materials/canvas-map'
import { aged } from '../../../materials/oxidation'

type Section = [x: number, radius: number]

// Turn one continuous skin, including the shoulders of each fitting. Keep the
// end rings parallel to the walls even on the diagonal runs.
function span(g: T.Group, profile: Section[], material: T.Material, y: number, z: number,
  rise = 0, drift = 0, dip = 0, half = 1, sides = tier === 'low' ? 8 : 16) {
  const geometry = new T.LatheGeometry(profile.map(([x, radius]) => new T.Vector2(radius, x)), sides)
  geometry.rotateZ(-Math.PI / 2)
  const { position, uv } = geometry.attributes
  const grain = material.userData.grain ?? .65
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i), t = x / half
    position.setY(i, position.getY(i) + rise * t - dip * (1 - t * t))
    position.setZ(i, position.getZ(i) + drift * t)
    uv.setXY(i, x / grain + z, uv.getX(i))
  }
  geometry.computeVertexNormals()
  // Average the two copies of each normal where the texture wraps.
  const normals = geometry.attributes.normal
  for (let i = 0; i < profile.length; i++) {
    const j = i + sides * profile.length
    const n = new T.Vector3().fromBufferAttribute(normals, i).add(new T.Vector3().fromBufferAttribute(normals, j)).normalize()
    normals.setXYZ(i, n.x, n.y, n.z)
    normals.setXYZ(j, n.x, n.y, n.z)
  }
  const mesh = new T.Mesh(geometry, material)
  mesh.position.set(0, y, z)
  g.add(mesh)
}

// Flared wall sockets and a rolled lip at either end of the coupling.
function pipe(half: number, r: number, joint: number): Section[] {
  const end = half - .005
  return [
    [-end, r + .015], [-end + .009, r + .015], [-end + .014, r + .006], [-end + .04, r + .005], [-end + .044, r],
    [joint - .047, r], [joint - .044, r + .008], [joint - .036, r + .008], [joint - .034, r + .005],
    [joint + .027, r + .005], [joint + .03, r + .008], [joint + .038, r + .008], [joint + .042, r],
    [end - .044, r], [end - .04, r + .005], [end - .014, r + .006], [end - .009, r + .015], [end, r + .015],
  ]
}

function jacket(color: string, seed: number) {
  const r = random(seed)
  const map = canvasMap(512, 64, c => {
    c.fillStyle = color
    c.fillRect(0, 0, 512, 64)
    for (let i = 0; i < 480; i++) {
      c.fillStyle = r() < .65 ? '#0f0b082e' : '#c5af8819'
      c.fillRect(r() * 512, r() * 64, 1 + 55 * r() ** 3, 1 + r() * 2)
    }
  })
  return new T.MeshStandardMaterial({ map, roughness: .48, bumpMap: map, bumpScale: .001 })
}

// city3, looking south from z -29.6. Dimensions in metres. U07 suggests
// pale rigid runs over dark flexible lines. The routing is provisional.
export function serviceCanopy({ half = 1.1, reach = 2.6, low = 2.62, seed = 23 } = {}) {
  const g = new T.Group(), r = random(seed)
  const iron = ['#42342b', '#858374', '#aea999', '#514238', '#676b65'].map(aged)
  const grain = new T.MeshStandardMaterial({ roughness: .9, map: canvasMap(512, 64, c => {
    c.fillStyle = '#493828'
    c.fillRect(0, 0, 512, 64)
    for (let i = 0; i < 240; i++) {
      c.fillStyle = r() < .5 ? '#170f0966' : '#ac8d6338'
      c.fillRect(r() * 512, r() * 64, 8 + r() * 100, 1 + r() * 2)
    }
  }) })

  // Opposing diagonals cross at different heights above the concrete ledges.
  for (const [level, drift, rise, count] of [[.28, .065, .027, 10], [.43, -.14, .018, 8], [.57, .11, .043, 7]]) {
    for (let i = 0; i < count; i++) {
      const z = reach * ((i + .5) / count - .5) * (.91 - 2 * Math.abs(drift)) + (r() - .5) * .075
      const wood = count === 8 && i % 3 === 1
      const radius = wood ? .037 : .012 + r() ** 2 * .025
      const shape: Section[] = wood
        ? [[.005 - half, radius], [half - .005, radius * .88]]
        : pipe(half, radius, (r() - .5) * half * 1.48)
      const finish = wood ? grain : iron[(i + count) % iron.length]
      span(g, shape, finish, low + level + (r() - .5) * .018, z, rise, reach * drift, 0, half)
    }
  }

  const rubber = ['#24221f', '#453a30', '#303532', '#594338'].map((tone, i) => jacket(tone, seed + i))
  const steps = tier === 'low' ? 12 : 24
  const hose = (radius: number): Section[] => Array.from({ length: steps + 1 }, (_, i) =>
    [(half - .006) * (2 * i / steps - 1), radius])
  // Leave a gap for the existing crossbar and keep below the drip edge.
  for (const at of [-.44, -.393, -.35, -.18, -.135, -.06, -.036, .012, .105, .14, .175, .24, .414]) {
    const radius = .006 + r() ** 2 * .011
    span(g, hose(radius), rubber[Math.floor(r() * 4)], low - .085, reach * at, .006, reach * .029, .03 + r() * .062, half)
  }

  // Six jackets around a core. The binding follows the same sag as the wires.
  const y = low - .086, z = reach * .34, dip = .084
  span(g, hose(.007), rubber[0], y, z, 0, 0, dip, half)
  for (let i = 0; i < 6; i++) {
    const a = i * Math.PI / 3
    span(g, hose(.0075), rubber[i % 4], y + .016 * Math.sin(a), z + .016 * Math.cos(a), 0, 0, dip, half)
  }
  const tape = jacket('#877352', seed + 7)
  for (const x of [-half * .42, half * .48]) {
    const wrap: Section[] = [
      [x - .018, .0245], [x - .018, .026], [x - .005, .026], [x - .004, .027],
      [x + .011, .027], [x + .012, .026], [x + .018, .026], [x + .018, .0245],
    ]
    span(g, wrap, tape, y, z, 0, 0, dip, half, 24)
  }
  return g
}
