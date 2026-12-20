import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { rod } from '../../../engine/objects'

// A three blade ceiling fan, hung from the origin, turning slowly. All fans share one rotor shape and two
// materials; the rotor turns as it is drawn, so no scene has to update it.
const enamel = new T.MeshStandardMaterial({ color: '#b7b09a', roughness: .5, metalness: .35 })
const vane = new T.MeshStandardMaterial({ color: '#8d8a78', roughness: .6, metalness: .25 })
let rotorShape: T.BufferGeometry | undefined

function rotor() {
  if (rotorShape) return rotorShape
  const parts: T.BufferGeometry[] = [new T.CylinderGeometry(.07, .07, .045, 16).toNonIndexed()]
  for (let i = 0; i < 3; i++) {
    const blade = new T.BoxGeometry(.4, .006, .12, 6, 1, 1), at = blade.attributes.position
    // Rounded at the tip, narrow at the iron, and tipped a little to move the air.
    for (let k = 0; k < at.count; k++) {
      const x = at.getX(k), along = (x + .2) / .4
      const wide = .62 + .38 * Math.sin(Math.min(1, along * 1.25) * Math.PI / 2) - .5 * Math.max(0, along - .84) / .16
      const z = at.getZ(k) * wide
      at.setXYZ(k, x, at.getY(k) + z * .2, z)
    }
    blade.computeVertexNormals()
    parts.push(blade.translate(.31, -.008, 0).rotateY(i * Math.PI * 2 / 3).toNonIndexed())
    parts.push(new T.BoxGeometry(.11, .008, .034).translate(.09, 0, 0).rotateY(i * Math.PI * 2 / 3).toNonIndexed())
  }
  return rotorShape = mergeGeometries(parts)
}

// Many fans for one builder: fixed stems and motors, and every rotor in one instanced mesh. Each spot is the
// point on the ceiling and the angle its blades start at.
export function ceilingFans(spots: [x: number, ceiling: number, z: number, phase: number][], drop = .22, speed = 2.1) {
  const g = new T.Group()
  for (const [x, y, z] of spots) {
    rod(g, [x, y - .035, z], [x, y, z], .055, '#b7b09a', 10)
    rod(g, [x, y - drop, z], [x, y - .03, z], .012, '#b7b09a', 6)
    rod(g, [x, y - drop - .1, z], [x, y - drop, z], .085, '#b7b09a', 12)
  }
  const blades = new T.InstancedMesh(rotor(), vane, spots.length)
  const at = new T.Object3D()
  const turn = (time: number) => {
    spots.forEach(([x, y, z, phase], i) => {
      at.position.set(x, y - drop - .075, z)
      at.rotation.y = phase + time * speed
      at.updateMatrix()
      blades.setMatrixAt(i, at.matrix)
    })
    blades.instanceMatrix.needsUpdate = true
  }
  turn(0)
  blades.computeBoundingSphere()
  blades.userData.live = true
  blades.onBeforeRender = () => turn(performance.now() / 1000)
  g.add(blades)
  return g
}

export function ceilingFan(drop = .28, phase = 0, speed = 2.1) {
  const g = new T.Group()
  rod(g, [0, -.035, 0], [0, 0, 0], .055, enamel, 16)
  rod(g, [0, -drop, 0], [0, -.03, 0], .012, enamel, 8)
  rod(g, [0, -drop - .1, 0], [0, -drop, 0], .085, enamel, 20)
  const blades = new T.Mesh(rotor(), vane)
  blades.position.y = -drop - .075
  blades.rotation.y = phase
  blades.userData.live = true
  blades.onBeforeRender = () => {
    blades.rotation.y = phase + performance.now() / 1000 * speed
    blades.updateMatrixWorld()
  }
  g.add(blades)
  return g
}
