import * as T from 'three'
import { random } from '../../../../../../../engine/objects'
import { tier } from '../../../../../../../engine/quality'
import { canvasMap } from '../../../../../../materials/canvas-map'
import { aged } from '../../../../../../materials/oxidation'
import { entryGoing, floorY, lot, stair } from '../../plan'
import { wellDoor } from '../../well-plan'

// Inferred fittings for the painted rail described in the P38 stair notes.
// Local X runs downhill, Y is square to the flight and Z points into the wall.
const radius = .023, offset = .081, bend = .052
const sides = tier === 'low' ? 12 : 24
const quarter = Math.PI / 2

// Sweep in the XY plane. Each ring gives the centre, tangent angle and radius.
// The last ring can be cut to fit the underside of the grip.
type Ring = [number, number, number, number]
function sweep(rings: Ring[], saddle = false) {
  const xyz: number[] = [], uv: number[] = [], faces: number[] = []
  let distance = 0
  for (const [i, [x, y, angle, r]] of rings.entries()) {
    if (i) distance += Math.hypot(x - rings[i - 1][0], y - rings[i - 1][1], r - rings[i - 1][3])
    for (let j = 0; j <= sides; j++) {
      const theta = 2 * Math.PI * (j % sides) / sides
      const across = r * Math.cos(theta)
      const end = saddle && i === rings.length - 1
      xyz.push(x - across * Math.sin(angle), end ? underside(across) : y + across * Math.cos(angle), r * Math.sin(theta))
      uv.push(distance / (saddle ? .27 : 1.68), j / sides)
      if (i && j) {
        const b = i * (sides + 1) + j, a = b - sides - 1
        faces.push(a - 1, a, b, a - 1, b, b - 1)
      }
    }
  }
  const geo = new T.BufferGeometry()
  geo.setIndex(faces)
  geo.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.computeVertexNormals()
  const normals = geo.attributes.normal
  for (let i = 0; i < normals.count; i += sides + 1) {
    const n = new T.Vector3().fromBufferAttribute(normals, i)
    n.add(new T.Vector3().fromBufferAttribute(normals, i + sides)).normalize()
    for (const k of [i, i + sides]) normals.setXYZ(k, n.x, n.y, n.z)
  }
  return geo
}

// Interpolate along the actual polygon faces, including on low detail.
function underside(z: number) {
  const step = 2 * Math.PI / sides
  const a = Math.floor(Math.asin(Math.abs(z) / radius) / step) * step
  const t = (Math.abs(z) / radius - Math.sin(a)) / (Math.sin(a + step) - Math.sin(a))
  return -.0001 - radius * T.MathUtils.lerp(Math.cos(a), Math.cos(a + step), t)
}

function enamel() {
  // The crown is a quarter turn from the seam. Use the same broken
  // streaks in both maps so hand-polished patches catch the light.
  function finish(rough: boolean) {
    const rand = random(3852)
    return canvasMap(1024, 96, c => {
      c.fillStyle = rough ? '#bcbcbc' : '#823421'
      c.fillRect(0, 0, 1024, 96)
      for (let i = 0; i < 9200; i++) {
        const x = rand() * 1024, y = rand() * 96
        const crown = Math.abs(y - 72 + 3 * Math.sin(x * .037)) < 9 + rand() * 9
        const chip = rand() < .035
        const w = (chip ? 5 : crown ? 33 : 7) * rand() ** 2 + .6
        const ink = chip ? '#392c23aa' : crown ? '#e3996338' : '#341b162a'
        c.fillStyle = rough ? (chip ? '#ddddddaa' : crown ? '#45454554' : '#eeeeee22') : ink
        for (const u of x + w > 1024 ? [x, x - 1024] : [x]) c.fillRect(u, y, w, chip ? 1.4 : .8)
      }
    })
  }
  const map = finish(false), roughnessMap = finish(true)
  roughnessMap.colorSpace = T.NoColorSpace
  return new T.MeshStandardMaterial({ map, roughnessMap, roughness: .94, bumpMap: map, bumpScale: .032, metalness: .17 })
}

function handrail(length: number) {
  // Fold the pipe into both wall collars. Sample the elbows separately
  // so a long straight does not take subdivisions away from either bend.
  const rings: Ring[] = []
  for (const sign of [-1, 1]) {
    const x = sign < 0 ? 0 : length
    const end: Ring[] = [
      [x + sign * bend, .0006, -sign * quarter, .036],
      [x + sign * bend, .007, -sign * quarter, .036],
      [x + sign * bend, .009, -sign * quarter, .034],
      [x + sign * bend, .01, -sign * quarter, .026],
      [x + sign * bend, .013, -sign * quarter, radius],
    ]
    for (let i = 0; i <= sides / 2; i++) {
      const a = quarter * (1 - 2 * i / sides)
      end.push([x + sign * bend * Math.sin(a), offset - bend * (1 - Math.cos(a)), -sign * a, radius])
    }
    rings.push(...(sign < 0 ? end : end.reverse()))
  }
  const grip = new T.Mesh(sweep(rings), enamel())
  grip.rotation.x = -quarter
  grip.name = 'Entry flight handrail'
  return grip
}

function support() {
  // One continuous flanged bracket from the plaster to the fishmouth cut.
  const rings: Ring[] = [
    [.0006, -.077, 0, .043], [.006, -.077, 0, .043], [.008, -.077, 0, .041],
    [.008, -.077, 0, .018], [.011, -.077, 0, .014], [.016, -.077, 0, .011],
  ]
  for (let i = 0; i <= sides / 3; i++) {
    const a = quarter * i * 3 / sides
    rings.push([offset - .025 + .025 * Math.sin(a), -.052 - .025 * Math.cos(a), a, .011])
  }
  rings.push([offset, -.034, quarter, .011], [offset, -.03, quarter, .014], [offset, -radius, quarter, .014])
  const steel = (aged('#473e32') as T.MeshStandardMaterial).clone()
  steel.roughness = .72
  steel.normalScale.set(.19, .19)
  const arm = new T.Mesh(sweep(rings, true), steel)
  arm.rotation.y = quarter
  const head = new T.CylinderGeometry(.005, .006, .004, 6)
  for (const side of [-1, 1]) {
    const bolt = new T.Mesh(head, steel)
    bolt.rotation.x = quarter
    bolt.position.set(.0101, -.077, side * .029)
    arm.add(bolt)
  }
  return arm
}

export function entranceRail(g: T.Group) {
  const slope = floorY(1) / (16 * entryGoing)
  const length = (wellDoor.from - .13 - stair.landing) * Math.hypot(1, slope)
  const rail = new T.Group()
  rail.position.set(stair.landing, floorY(1) + .9, lot.south)
  rail.rotation.z = -Math.atan(slope)
  rail.add(handrail(length))
  const bracket = support()
  for (let i = 0; i < 5; i++) {
    const arm = bracket.clone()
    arm.position.x = .14 + (length - .28) * i / 4
    rail.add(arm)
  }
  g.add(rail)
}
