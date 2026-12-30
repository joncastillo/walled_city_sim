import * as T from 'three'

// Three outward runs in counterclockwise order as seen from behind the doctor.
// Each starts with a ring at the fork. Join adjacent half rings and close the two ends of the seam.
const sides = 12
const steps = [14, 14, 28]
const starts = [0, (steps[0] + 1) * sides, (steps[0] + steps[1] + 2) * sides]
const count = starts[2] + (steps[2] + 1) * sides
const circle = Array.from({ length: sides }, (_, i) => new T.Vector2(1, 0).rotateAround(new T.Vector2(), i * 2 * Math.PI / sides))

function surface() {
  const indices: number[] = []
  for (const [branch, start] of starts.entries()) {
    for (let i = 0; i < steps[branch]; i++) {
      const ring = start + i * sides
      for (let j = 0; j < sides; j++) {
        const a = ring + j, b = ring + (j + 1) % sides
        indices.push(a, b, a + sides, b, b + sides, a + sides)
      }
    }
    const next = starts[(branch + 1) % 3]
    for (let j = 0; j < sides / 2; j++) {
      const a = start + (sides - j) % sides, b = start + sides - j - 1
      const c = next + j
      indices.push(a, b, c, b, c + 1, c)
    }
  }
  const [a, b, c] = starts, half = sides / 2
  indices.push(a, b, c, a + half, c + half, b + half)
  return indices
}

export function stethoscope(group: T.Object3D, material: T.Material) {
  const geometry = new T.BufferGeometry()
  const positions = new T.BufferAttribute(new Float32Array(count * 3), 3).setUsage(T.DynamicDrawUsage)
  geometry.setAttribute('position', positions)
  geometry.setAttribute('normal', new T.BufferAttribute(new Float32Array(count * 3), 3).setUsage(T.DynamicDrawUsage))
  geometry.setIndex(surface())
  group.add(new T.Mesh(geometry, material))

  const curve = new T.CubicBezierCurve3()
  const centre = new T.Vector3(), tangent = new T.Vector3(), radial = new T.Vector3(), across = new T.Vector3()
  const back = new T.Vector3(), fork = new T.Vector3(), axis = new T.Vector3(), rim = new T.Vector3()
  const rotation = new T.Quaternion(), torsoRotation = new T.Quaternion()
  const first = new T.Vector3(), middle = new T.Vector3(), last = new T.Vector3()
  function sweep(branch: number, radius: number) {
    first.subVectors(curve.v1, curve.v0)
    middle.subVectors(curve.v2, curve.v1)
    last.subVectors(curve.v3, curve.v2)
    radial.copy(back)
    let vertex = starts[branch]
    for (let i = 0; i <= steps[branch]; i++) {
      const t = i / steps[branch]
      curve.getPoint(t, centre)
      tangent.copy(first).multiplyScalar((1 - t) ** 2)
        .addScaledVector(middle, 2 * t * (1 - t)).addScaledVector(last, t * t).normalize()
      // Carry the previous ring's axes along the bend, including through straight stretches.
      across.crossVectors(tangent, radial).normalize()
      radial.crossVectors(across, tangent)
      for (const p of circle) {
        positions.setXYZ(vertex++,
          centre.x + radius * (p.x * radial.x + p.y * across.x),
          centre.y + radius * (p.x * radial.y + p.y * across.y),
          centre.z + radius * (p.x * radial.z + p.y * across.z))
      }
    }
  }

  return (torso: T.Object3D, right: T.Vector3, left: T.Vector3, disc: T.Mesh<T.CylinderGeometry>) => {
    group.worldToLocal(torso.localToWorld(fork.set(0, .34, -.128)))
    group.getWorldQuaternion(rotation).invert().multiply(torso.getWorldQuaternion(torsoRotation))
    back.set(0, 0, 1).applyQuaternion(rotation)
    for (let i = 0; i < 2; i++) {
      const sign = i ? -1 : 1
      axis.set(sign * .8, .6, 0).applyQuaternion(rotation)
      curve.v0.copy(fork).addScaledVector(axis, .012)
      curve.v1.copy(fork).addScaledVector(axis, .068)
      curve.v2.set(sign * .077, .105, .035).applyQuaternion(rotation).add(fork)
      curve.v3.copy(i ? left : right)
      sweep(i, .0045)
    }

    // Leave the fork downwards. Approach the tapered rim in the plane of the disc.
    axis.set(0, -1, 0).applyQuaternion(rotation)
    curve.v0.copy(fork).addScaledVector(axis, .012)
    const reach = fork.distanceTo(disc.position)
    curve.v1.copy(fork).addScaledVector(axis, reach * .52).addScaledVector(back, -.055)
    axis.set(0, 1, 0).applyQuaternion(disc.quaternion)
    rim.subVectors(fork, disc.position).projectOnPlane(axis).normalize()
    const { radiusTop, radiusBottom, height } = disc.geometry.parameters
    const thickness = .0055
    const radius = (radiusTop + radiusBottom) / 2
    curve.v3.copy(disc.position).addScaledVector(rim, radius)
    curve.v2.copy(curve.v3).addScaledVector(rim, .055)
    sweep(2, thickness)
    // Cut the last ring to the slope of the metal, leaving a fraction of a millimetre clear.
    for (let i = count - sides; i < count; i++) {
      centre.fromBufferAttribute(positions, i).sub(disc.position)
      const slope = centre.dot(axis) * (radiusTop - radiusBottom) / height
      centre.addScaledVector(rim, slope + .0002).add(disc.position)
      positions.setXYZ(i, centre.x, centre.y, centre.z)
    }
    positions.needsUpdate = true
    geometry.computeVertexNormals()
    geometry.computeBoundingSphere()
  }
}
