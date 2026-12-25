// The 3/F sewing workshop's surface wiring: steel conduit saddled to the slab from the switch riser, a junction box
// at each branch, dipping under the beam where it has to cross. Positions are in the shell's 2/F frame.
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

// The conduit's centre along the slab and under the beam, and the slab's underside.
const up = 8.103, under = 8.005, slab = 8.116
const radius = .011

export function workshopWiring(shell: T.Object3D) {
  const steel = new T.MeshStandardMaterial({ color: '#4b4a43', metalness: .45, roughness: .55 })
  const tin = new T.MeshStandardMaterial({ color: '#77735f', metalness: .35, roughness: .6 })
  const sorted = new Map<T.Material, T.BufferGeometry[]>([[steel, []], [tin, []]])
  const add = (finish: T.Material, shape: T.BufferGeometry, x: number, y: number, z: number) =>
    sorted.get(finish)!.push(shape.translate(x, y, z))

  // A half-round strap under the pipe, an ear each side flat on the slab and a screw through each.
  const saddle = (at: T.Vector3, alongX: boolean) => {
    const turn = alongX ? Math.PI / 2 : 0, drop = slab - at.y
    const strap = new T.TorusGeometry(radius + .0012, .0017, 6, 14, Math.PI).rotateZ(Math.PI).scale(1, 1, 3).rotateY(turn)
    add(tin, strap, at.x, at.y, at.z)
    for (const side of [-1, 1]) {
      const x = alongX ? 0 : side, z = alongX ? side : 0
      for (const [wide, tall, out, y] of [[.003, drop, radius + .0012, drop / 2], [.014, .002, radius + .008, drop - .001]])
        add(tin, new T.BoxGeometry(alongX ? .01 : wide, tall, alongX ? wide : .01), at.x + x * out, at.y + y, at.z + z * out)
      add(steel, new T.CylinderGeometry(.0032, .004, .003, 8), at.x + x * (radius + .009), slab - .003, at.z + z * (radius + .009))
    }
  }
  const run = (...points: [number, number, number][]) => {
    for (let i = 1; i < points.length; i++) {
      const a = new T.Vector3(...points[i - 1]), b = new T.Vector3(...points[i])
      const way = b.clone().sub(a), length = way.length()
      way.normalize()
      const mid = a.clone().lerp(b, .5), turn = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), way)
      add(steel, new T.CylinderGeometry(radius, radius, length, 10).applyQuaternion(turn), mid.x, mid.y, mid.z)
      // The set bend at a joint.
      if (i > 1) add(steel, new T.SphereGeometry(radius * 1.04, 10, 8), a.x, a.y, a.z)
      if (length > .45 && Math.abs(way.y) < .01) {
        for (let d = .2; d < length - .08; d += .55) saddle(a.clone().addScaledVector(way, d), Math.abs(way.x) > .5)
        // A screwed coupler where two lengths meet.
        add(steel, new T.CylinderGeometry(radius * 1.25, radius * 1.25, .034, 10).applyQuaternion(turn), mid.x, mid.y, mid.z)
      }
    }
  }
  // A round box: its body against the slab and a lid held by two screws.
  const box = (x: number, z: number) => {
    add(tin, new T.CylinderGeometry(.042, .042, .032, 18), x, up - .003, z)
    add(steel, new T.CylinderGeometry(.036, .034, .005, 18), x, up - .0215, z)
    for (const side of [-1, 1]) add(tin, new T.CylinderGeometry(.0038, .003, .003, 8), x + side * .025, up - .025, z)
  }
  // Over (under) the beam at z = -.62 in a tight offset.
  const hop = (x: number, from: number, to: number) => {
    const s = Math.sign(to - from), near = -.62 - s * .09, far = -.62 + s * .09
    run([x, up, from], [x, up, near - s * .06], [x, under, near], [x, under, far], [x, up, far + s * .06], [x, up, to])
  }
  run([-7.77, 8.0, -2.0], [-7.77, up, -1.93])
  hop(-7.77, -1.93, -.34)
  run([-7.77, up, -.34], [-2.39, up, -.34], [-2.39, up, -.81])
  box(-7.77, -.34)
  for (const x of [-6.17, -3.67]) { box(x, -.34); run([x, up, -.34], [x, up, -.5]); run([x, up, -.5], [x, under, -.53], [x, under, -.71], [x, up, -.74], [x, up, -.81]); box(x, -.83) }
  box(-4.25, -.34); hop(-4.25, -.34, -.73); box(-4.25, -.73)
  box(-6.45, -.34); run([-6.45, up, -.34], [-6.45, up, .57]); box(-6.45, .57)

  for (const [finish, pieces] of sorted) {
    const mesh = new T.Mesh(mergeGeometries(pieces), finish)
    mesh.userData.excludeFromBake = true
    shell.add(mesh)
  }
}
