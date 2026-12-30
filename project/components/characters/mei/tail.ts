import * as T from 'three'
import { sway, worn, type Capsule, type Weather, type Worn } from '../../../../engine/worn'
import type { Bones } from '../people/skeleton'
import type { Locks } from '../people/hair-locks'

// The tied mass and the fine outer locks share the elastic and a single draw.
// The outer ends lag the tie further on turns and settle at a different rate.
export function hangingHair(root: T.Group, bones: Bones, batch: Locks, path: number[][],
  material: T.Material, bag: T.Group | null, firstLoose: number) {
  const rest = new T.CatmullRomCurve3(path.map(p => new T.Vector3().fromArray(p).multiplyScalar(.001))).getSpacedPoints(9)
  const n = rest.length, last = n - 1, geometry = batch.finish()
  const joints: number[] = [], weights: number[] = []
  batch.along.forEach((t, vertex) => {
    const i = Math.min(last - 1, Math.floor(t * last)), mix = t * last - i
    const loose = vertex >= firstLoose ? .63 * T.MathUtils.smoothstep(t, .25, .93) : 0
    joints.push(i, i + 1, n + i, n + i + 1)
    weights.push((1 - mix) * (1 - loose), mix * (1 - loose), (1 - mix) * loose, mix * loose)
  })
  geometry.setAttribute('skinIndex', new T.Uint16BufferAttribute(joints, 4))
  geometry.setAttribute('skinWeight', new T.Float32BufferAttribute(weights, 4))
  const mesh = new T.SkinnedMesh(geometry, material)
  mesh.name = 'ponytail'
  const chain = rest.concat(rest).map((p, i) => {
    const joint = new T.Bone()
    joint.name = 'ponytail' + i
    joint.position.copy(p)
    mesh.add(joint)
    return joint
  })
  mesh.updateMatrixWorld()
  mesh.bind(new T.Skeleton(chain))
  mesh.boundingSphere = new T.Sphere(rest[4].clone(), .38)
  root.add(mesh)

  // Limit the bend as well as the length. Otherwise adjacent links can
  // alternate directions as a loose lock settles under gravity.
  const links = rest.slice(1).flatMap((_, i) => i ? [i, i + 1, i - 1, i + 1] : [i, i + 1])
  // A short tail must turn with the neck before it can swing clear.
  // Cap its travel relative to its length so it cannot fold back onto the tie.
  const reach = Math.min(.16, .54 * rest[0].distanceTo(rest[last]))
  const reaches = rest.map((_, i) => i < 2 ? 0 : reach * ((i - 1) / (last - 1)) ** 1.4)
  const body = [bar(.096), bar(.12), bar(.118)]
  if (bag) body.push(bar(.085), bar(.084))
  const target = new Float32Array(n * 3)
  const layers: Weather[] = [
    { drag: .072, carried: .9, gravity: -6.8, stiffness: 46 },
    { drag: .067, carried: .875, gravity: -6.72, stiffness: 44 },
  ]
  const pieces: Worn[] = []
  const inverse = new T.Matrix3(), v = new T.Vector3(), a = new T.Vector3(), b = new T.Vector3()
  function across(segment: Capsule, part: T.Object3D, extent: number, y: number, z: number) {
    set(segment, a.set(-extent, y, z).applyMatrix4(part.matrixWorld), b.set(extent, y, z).applyMatrix4(part.matrixWorld))
  }
  const tip = new T.Vector3()
  const step = 1 / 60
  let elapsed = 0, lastTime = -Infinity
  return (time: number, dt: number, wind?: Weather['wind']) => {
    root.updateWorldMatrix(true, false)
    for (let i = 0; i < n; i++) v.copy(rest[i]).applyMatrix4(root.matrixWorld).toArray(target, i * 3)
    set(body[0], a.set(0, 1.2, .042).applyMatrix4(root.matrixWorld), b.set(0, 1.234, .042).applyMatrix4(root.matrixWorld))
    set(body[1], bones.neck.getWorldPosition(a), bones.torso.getWorldPosition(b))
    // The shoulder line and the two edges of the bag move with the
    // wearer. The satchel can lag or bob relative to the back.
    across(body[2], bones.torso, .114, .219, .029)
    if (bag) {
      bag.updateWorldMatrix(true, false)
      across(body[3], bag, .092, .317, .167)
      across(body[4], bag, .098, .235, .175)
    }
    // Initial assembly, room transitions and returning after a long absence
    // can place the tie metres from its last position. Start at the new pose
    // before interpolating. Otherwise the collider sweeps through the ends.
    const old = pieces[0]?.home
    const jump = old && v.fromArray(target).distanceToSquared(a.fromArray(old)) > .45 ** 2
    if (jump || time < lastTime || time - lastTime > .25) {
      elapsed = 0
      for (const piece of pieces) {
        piece.home.set(target)
        piece.homeBefore.set(target)
        piece.at.set(target)
        piece.before.set(target)
      }
    }
    lastTime = time
    for (let i = 0; i < layers.length; i++) {
      pieces[i] ??= worn(target, reaches, links)
      layers[i].wind = wind
      layers[i].time = time
    }
    // Fixed steps give the same drag on a phone as on a high refresh rate display.
    elapsed += Math.min(dt, .1)
    while (elapsed + 1e-8 >= step) {
      for (let i = 0; i < pieces.length; i++) {
        const piece = pieces[i]
        for (let k = 0; k < target.length; k++) piece.home[k] += (target[k] - piece.home[k]) * step / elapsed
        sway(piece, step, body, layers[i])
      }
      // Neighbouring fibres pull on one another as the locks separate.
      // The two pinned joints already coincide. Couple the loose lengths
      // once per fixed step so faster devices see the same spring.
      const [core, outer] = pieces
      for (let k = 6; k < outer.at.length; k++) outer.at[k] += (core.at[k] - outer.at[k]) * .009
      elapsed -= step
    }
    inverse.setFromMatrix4(root.matrixWorld).invert()
    for (let layer = 0; layer < pieces.length; layer++) {
      const piece = pieces[layer], start = layer * n
      for (let i = 0; i < n; i++) {
        v.fromArray(piece.at, i * 3).sub(a.fromArray(piece.home, i * 3)).applyMatrix3(inverse)
        chain[start + i].position.copy(rest[i]).add(v)
      }
      for (let i = 0; i < n; i++) {
        const lo = Math.max(0, i - 1), hi = Math.min(last, i + 1)
        a.subVectors(rest[hi], rest[lo]).normalize()
        b.subVectors(chain[start + hi].position, chain[start + lo].position).normalize()
        chain[start + i].quaternion.setFromUnitVectors(a, b)
      }
    }
    return tip.subVectors(chain[last].position, rest[last])
  }
}

function bar(r: number): Capsule {
  return { ax: 0, ay: 0, az: 0, bx: 0, by: 0, bz: 0, r }
}
function set(bar: Capsule, a: T.Vector3, b: T.Vector3) {
  bar.ax = a.x
  bar.ay = a.y
  bar.az = a.z
  bar.bx = b.x
  bar.by = b.y
  bar.bz = b.z
}
