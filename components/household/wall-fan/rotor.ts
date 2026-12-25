import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

// Three pale blue plastic blades on a hub, turning about +Z while they are drawn. Each trails a faint second
// image, the blur the eye sees on a running fan. The tips reach .21 m and the rotor is .05 m deep, to sit inside
// a guard of .23 m radius.
const blade = new T.MeshStandardMaterial({ color: '#8fb4d2', roughness: .15, metalness: .15, transparent: true, opacity: .72, side: T.DoubleSide })
// Smoke and dust settle on the leading edge first.
const edge = new T.MeshStandardMaterial({ color: '#8a8470', roughness: .8, transparent: true, opacity: .7 })
const smear = new T.MeshStandardMaterial({ color: '#8fb4d2', roughness: .4, transparent: true, opacity: .14, side: T.DoubleSide, depthWrite: false })
const hub = new T.MeshStandardMaterial({ color: '#7797b2', roughness: .28, metalness: .15 })

// A paddle: narrow at the root, broad and round at the tip, pitched across its width and cupped a little.
const paddle = (x: number, y: number) => {
  const out = x / .095, wide = .52 + .48 * (out + 1) / 2
  return new T.Vector3(x * .98 + .112, y * wide + .014 * out * out, .25 * y * wide - .008 * out * out)
}

let shapes: Record<'centre' | 'blades' | 'dirt' | 'smears', T.BufferGeometry> | undefined
function shaped() {
  if (shapes) return shapes
  const leaf = new T.CircleGeometry(.095, 36), at = leaf.attributes.position
  for (let i = 0; i < at.count; i++) at.setXYZ(i, ...paddle(at.getX(i), at.getY(i)).toArray())
  leaf.computeVertexNormals()
  const lead = Array.from({ length: 17 }, (_, i) => {
    const a = .35 + i / 16 * 2.3
    return paddle(Math.cos(a) * .094, Math.sin(a) * .094)
  })
  const rim = new T.TubeGeometry(new T.CatmullRomCurve3(lead), 24, .0016, 4)
  const around = (shape: T.BufferGeometry, lag = 0) => [0, 1, 2].map(i => shape.clone().rotateZ(i * Math.PI * 2 / 3 - lag))
  return shapes = {
    centre: mergeGeometries([
      new T.CylinderGeometry(.043, .047, .044, 28).rotateX(Math.PI / 2),
      new T.SphereGeometry(.043, 24, 8, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(Math.PI / 2).scale(1, 1, .6).translate(0, 0, .022),
    ]),
    blades: mergeGeometries(around(leaf)),
    dirt: mergeGeometries(around(rim)),
    smears: mergeGeometries([...around(leaf, .2), ...around(leaf, .4)]),
  }
}

// The speed is in radians a second: slow enough that three blades never seem to run backwards at 30 frames.
export function fanRotor(speed = 17) {
  const parts = shaped()
  // The outer group stays out of the static batches; the inner one turns, whatever tilt it hangs under.
  const mount = new T.Group(), rotor = new T.Group()
  mount.userData.live = true
  rotor.name = 'fan-rotor'
  mount.add(rotor)
  // One mesh to a material, so the whole rotor costs four draws.
  const put = (geometry: T.BufferGeometry, material: T.Material) => {
    const mesh = new T.Mesh(geometry, material)
    mesh.userData.live = true
    rotor.add(mesh)
    return mesh
  }
  // The hub is solid, so it is drawn before the blades: it turns the rotor for all of them.
  put(parts.centre, hub).onBeforeRender = () => {
    rotor.rotation.z = performance.now() / 1000 * speed % (Math.PI * 2)
    rotor.updateMatrixWorld(true)
  }
  put(parts.blades, blade)
  put(parts.dirt, edge)
  put(parts.smears, smear)
  return mount
}
