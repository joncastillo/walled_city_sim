import * as T from 'three'
import { sway, worn, type Capsule, type Weather } from '../../../../engine/worn'
import type { Bones } from '../people/skeleton'
import type { Locks } from './locks'

// Follow the tied locks with a short chain. Skinning keeps the cross-section
// when the tail bends, and the renderer and shadow pass see the same motion.
export function hangingHair(root: T.Group, bones: Bones, batch: Locks, path: number[][], material: T.Material, bag: boolean) {
  const rest = new T.CatmullRomCurve3(path.map(p => new T.Vector3().fromArray(p).multiplyScalar(.001))).getSpacedPoints(9)
  const last = rest.length - 1, geometry = batch.finish()
  const joints: number[] = [], weights: number[] = []
  for (const t of batch.along) {
    const i = Math.min(last - 1, Math.floor(t * last)), mix = t * last - i
    joints.push(i, i + 1, 0, 0)
    weights.push(1 - mix, mix, 0, 0)
  }
  geometry.setAttribute('skinIndex', new T.Uint16BufferAttribute(joints, 4))
  geometry.setAttribute('skinWeight', new T.Float32BufferAttribute(weights, 4))
  const mesh = new T.SkinnedMesh(geometry, material)
  mesh.name = 'ponytail'
  const chain = rest.map((p, i) => {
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

  const links = chain.slice(1).flatMap((_, i) => [i, i + 1])
  const reaches = chain.map((_, i) => i < 2 ? 0 : .16 * ((i - 1) / (last - 1)) ** 1.4)
  const body: Capsule[] = [bar(.096), bar(bag ? .144 : .107)]
  const target = new Float32Array(chain.length * 3)
  const air: Weather = { drag: .072, carried: .9, gravity: -6.8 }
  const inverse = new T.Matrix3(), v = new T.Vector3(), a = new T.Vector3(), b = new T.Vector3()
  const tip = new T.Vector3()
  const step = 1 / 60
  let piece: ReturnType<typeof worn> | undefined, elapsed = 0
  return (time: number, dt: number, wind?: Weather['wind']) => {
    root.updateWorldMatrix(true, false)
    for (let i = 0; i <= last; i++) v.copy(rest[i]).applyMatrix4(root.matrixWorld).toArray(target, i * 3)
    if (!piece) piece = worn(target, reaches, links)
    air.wind = wind
    air.time = time
    set(body[0], a.set(0, 1.2, .042).applyMatrix4(root.matrixWorld), b.set(0, 1.234, .042).applyMatrix4(root.matrixWorld))
    set(body[1], bones.neck.getWorldPosition(a), bones.torso.getWorldPosition(b))
    // Fixed steps give the same drag on a phone as on a high refresh rate display.
    elapsed += Math.min(dt, .1)
    while (elapsed + 1e-8 >= step) {
      for (let k = 0; k < target.length; k++) piece.home[k] += (target[k] - piece.home[k]) * step / elapsed
      sway(piece, step, body, air)
      elapsed -= step
    }
    inverse.setFromMatrix4(root.matrixWorld).invert()
    for (let i = 0; i <= last; i++) {
      v.fromArray(piece.at, i * 3).sub(a.fromArray(piece.home, i * 3)).applyMatrix3(inverse)
      chain[i].position.copy(rest[i]).add(v)
    }
    for (let i = 0; i <= last; i++) {
      const lo = Math.max(0, i - 1), hi = Math.min(last, i + 1)
      a.subVectors(rest[hi], rest[lo]).normalize()
      b.subVectors(chain[hi].position, chain[lo].position).normalize()
      chain[i].quaternion.setFromUnitVectors(a, b)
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
