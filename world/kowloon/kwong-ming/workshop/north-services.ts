import * as T from 'three'
import { about } from '../../../../engine/tag'
import { light } from '../../../../engine/objects'
import { lampLevel } from '../../../../components/street/lamp-post'
import { hungTube } from '../../../../components/household/hung-tube'
import { cableCanopy } from '../../../../components/electrical/cable-canopy'
import { joists, pipeFan, riserKnot, wallPipeRack } from '../../../../components/plumbing/canopy'

// Overhead services in the bare north end of the lane. City of Darkness photographs show pipe racks, knots,
// fans and cable heaps like these; which stretch each one hung in is inferred. Lowest points stay over 2.1 m.
const ceiling = 3.31

// A tube slung under the pipes, so the north end is not a black lid. Position and lamp are inferred.
const lamp = { x: -.3, y: 2.36, z: -13.7 }

export function northServices(shell: T.Group, scene: T.Scene, low: boolean) {
  function hang(id: string, piece: T.Object3D, x: number, y: number, z: number) {
    piece.position.set(x, y, z)
    about(shell, id, () => shell.add(piece))
  }
  hang('lane-water-main', wallPipeRack({ length: 2.4, rows: 6 }), -1.5, 2.42, -12.6)
  const x = .3
  hang('lane-wire-knots', cableCanopy({ length: 3, width: 1.3, drop: .36, count: low ? 55 : 100, wall: -1.5 - x }), x, ceiling, -11)
  hang('pipe', riserKnot({ width: 2.98, depth: .72 }), 0, ceiling, -14.6)
  hang('lane-water-main', pipeFan({ width: 2.98, drop: .58 }), 0, ceiling, -15.9)
  const tube = hungTube(.9, 0, ceiling - lamp.y)
  tube.position.set(lamp.x, lamp.y, lamp.z)
  // Kept out of the batch so it can be switched: off by day, lit at night.
  about(scene, 'lane-tube-light', () => scene.add(tube))
  const bulb = light(scene, [lamp.x, lamp.y - .1, lamp.z], '#dfe8dc', 0, 4.2)
  const meshes = tube.children as T.Mesh<T.BufferGeometry, T.MeshStandardMaterial>[]
  const glass = meshes.find((m) => m.material.emissive.getHex())!
  meshes[0].frustumCulled = false
  meshes[0].onBeforeRender = () => {
    bulb.intensity = 2.2 * lampLevel.value
    glass.material.emissiveIntensity = 1.2 * lampLevel.value
  }
  // Joists carry the pieces where the slot is open to the sky.
  for (const [from, to] of [[-10.75, -14.15], [-14.3, -16.5]])
    hang('lane-service-rack', joists(3.1, from - to, 0, (from - to) / Math.ceil((from - to) / .9)), 0, ceiling, to)
}
