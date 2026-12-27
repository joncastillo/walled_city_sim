// A tall steel coil spring stood on a timber block and leant back against a wall: the block on the floor, an iron
// seat screwed to it, and the top turn bearing on the plaster. The wall is at z = 0 and the front faces +z. Metres.
// The section drawing gives only a tall coil; its build and wear are inferred.
import * as T from 'three'
import { random, type XYZ } from '../../../../engine/objects'
import { tier } from '../../../../engine/quality'
import { canvasMap } from '../../../materials/canvas-map'
import { chipped, lacquer, softBox } from '../../household/worn-kit'

// Coil radius to the middle of the wire, wire radius, and the block's height.
const reach = .048, wire = .0065, block = .2, top = 1.81
// Where the middle of the spring stands: over the block at the foot, touching the wall at the head.
const foot = .085, head = reach + wire + .0005
// Turns wound close at each end and open between them.
const closed = 3, open = 25, turns = open + closed * 2

let steel: T.MeshStandardMaterial | undefined, marks: T.MeshBasicMaterial | undefined

// Freckled mill scale and rust on a near white ground; the vertex colours give the tone.
function metal() {
  return steel ??= new T.MeshStandardMaterial({ vertexColors: true, roughness: .46, metalness: .5, map: canvasMap(256, 64, c => {
    const r = random(1907)
    c.fillStyle = '#e8e4dc'
    c.fillRect(0, 0, 256, 64)
    for (let i = 0; i < 520; i++) {
      c.fillStyle = ['#6a3a1c90', '#2e241c70', '#ffffffa0', '#a8662e70'][i % 4]
      c.fillRect(r() * 256, r() * 64, 1 + r() ** 3 * 14, 1 + r() ** 3 * 5)
    }
  }) })
}

// Rust at the damp foot, a brighter band where hands take hold, brown dust settled on the upper sides.
function tone(geometry: T.BufferGeometry) {
  const at = geometry.attributes.position, normal = geometry.attributes.normal
  const colors = new Float32Array(at.count * 3), shade = new T.Color()
  const bare = new T.Color('#8a867d'), rust = new T.Color('#74391a'), worn = new T.Color('#b9b6ac'), dust = new T.Color('#776a56')
  for (let i = 0; i < at.count; i++) {
    const y = at.getY(i), blotch = Math.sin(y * 37 + at.getX(i) * 90) * Math.sin(y * 11.3 + at.getZ(i) * 61)
    const damp = 1 - T.MathUtils.smoothstep(y, .24, .72)
    shade.copy(bare).lerp(rust, T.MathUtils.clamp(damp * .9 + blotch * .55, 0, 1))
    shade.lerp(worn, Math.max(0, 1 - Math.abs(y - 1.18) / .24) * .8)
    shade.lerp(dust, Math.max(0, normal.getY(i)) ** 2 * .6)
    shade.toArray(colors, i * 3)
  }
  geometry.setAttribute('color', new T.BufferAttribute(colors, 3))
  return geometry
}

// The wire's path. The pitch eases from closed to open, and a few turns near two thirds up have taken a set.
function path() {
  const low = block + .006 + wire, high = top - wire
  const steps = turns * 32, rise = [0]
  for (let i = 1; i <= steps; i++) {
    const n = i / steps * turns
    const spread = T.MathUtils.smoothstep(n, closed - .5, closed + .5) * (1 - T.MathUtils.smoothstep(n, turns - closed - .5, turns - closed + .5))
    const set = 1 + .45 * Math.exp(-(((n - 20) / 1.6) ** 2)) + .06 * Math.sin(n * 2.1)
    rise.push(rise[i - 1] + spread * set)
  }
  // Close wound turns lie on one another; the open ones share the height left over.
  const stacked = wire * 2.04, spare = high - low - stacked * turns
  return Array.from({ length: steps + 1 }, (_, i) => {
    const n = i / steps * turns, y = low + stacked * n + spare * rise[i] / rise[steps]
    const s = (y - low) / (high - low), a = n * Math.PI * 2
    const z = T.MathUtils.lerp(foot, head, s) + Math.sin(s * Math.PI) * .007
    return new T.Vector3(Math.sin(s * Math.PI * 2) * .004 + Math.cos(a) * reach, y, z + Math.sin(a) * reach)
  })
}

// A rubbed smear on the plaster behind the head, and rust wept from under the seat down the block.
function smears(g: T.Group) {
  marks ??= new T.MeshBasicMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, map: canvasMap(64, 128, c => {
    const r = random(611)
    for (let i = 0; i < 130; i++) {
      const y = 8 + r() ** 1.6 * 108, fade = 1 - y / 128
      c.fillStyle = `rgba(${96 + r() * 30 | 0},${52 + r() * 20 | 0},24,${fade * (.1 + r() * .24)})`
      c.fillRect(32 + (r() - .5) * 38 * fade - 2, y, 1 + r() * 4, 2 + r() * 14)
    }
  }) })
  for (const [w, h, y, z] of [[.09, .17, 1.73, .0015], [.075, .13, block - .068, foot + .0805]]) {
    const mark = new T.Mesh(new T.PlaneGeometry(w, h), marks)
    mark.position.set(0, y, z)
    mark.userData.excludeFromBake = true
    g.add(mark)
  }
}

export function coilSpring() {
  const g = new T.Group(), r = random(83), low = tier === 'low'
  const iron = chipped('#3d3a34'), timber = lacquer('#7a5238', .66, 2)
  const add = (geometry: T.BufferGeometry, material: T.Material, at: XYZ = [0, 0, 0]) => {
    const mesh = new T.Mesh(geometry, material)
    mesh.position.set(...at)
    g.add(mesh)
    return mesh
  }

  softBox(g, [0, block / 2, foot], [.16, block, .16], timber, .009)
  // The seat plate and its four slotted screws.
  add(new T.CylinderGeometry(.069, .071, .006, 28), iron, [0, block + .003, foot])
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    add(new T.CylinderGeometry(.0065, .0075, .004, 10), iron, [x * .045, block + .008, foot + z * .045])
    add(new T.BoxGeometry(.01, .0012, .0018), timber, [x * .045, block + .0103, foot + z * .045]).rotation.y = r() * 3
  }
  // Three bent straps hold the bottom turn down to the plate.
  for (let i = 0; i < 3; i++) {
    const a = i * Math.PI * 2 / 3 + .5, x = Math.cos(a), z = Math.sin(a)
    const strap = add(new T.BoxGeometry(.022, .004, .012), iron, [x * reach, block + .006 + wire * 2 + .002, foot + z * reach])
    strap.rotation.y = -a
    add(new T.BoxGeometry(.004, wire * 2 + .004, .012), iron, [x * (reach + wire + .002), block + .006 + wire + .002, foot + z * (reach + wire + .002)]).rotation.y = -a
  }

  const points = path(), curve = new T.CatmullRomCurve3(points)
  const tube = new T.TubeGeometry(curve, turns * (low ? 14 : 24), wire, low ? 6 : 9)
  const long = curve.getLength() / .16, uv = tube.attributes.uv
  for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * long)
  add(tone(tube), metal())
  // The two cut ends.
  for (const end of [points[0], points[points.length - 1]]) add(tone(new T.SphereGeometry(wire, 9, 6).translate(end.x, end.y, end.z)), metal())

  // Flakes of rust shaken down round the block.
  for (let i = 0; i < 22; i++) {
    const x = (r() - .5) * .24, z = foot + .083 + r() ** 2 * .07
    add(new T.TetrahedronGeometry(.0018 + r() * .0022), iron, [x, .0015, z]).rotation.set(r() * 3, r() * 3, r() * 3)
  }
  smears(g)
  return g
}
