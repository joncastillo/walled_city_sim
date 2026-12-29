import * as T from 'three'
import { random } from '../../../../engine/objects'
import { multisampled } from '../../../../engine/quality'
import type { LidShape } from './lid-shape'

// Use the moving rim of the fitted head for depth. Work in bind
// millimetres, then attach both rows to the head joint in metres.
export function upperLashes(head: T.SkinnedMesh, shape: LidShape, blink: number) {
  const { skeleton, geometry } = head
  const bone = skeleton.bones.find(b => b.name === 'head')
  const lid = geometry.morphAttributes.position?.[blink]
  if (!bone || !lid || !geometry.morphTargetsRelative) return
  const [centre, base, tilt, rise] = shape.lower
  const [height, angle, drop] = shape.upper
  const rand = random(Math.round(base * 643))
  const position = geometry.attributes.position
  const rim: number[][] = []
  for (let i = 0; i < position.count; i++) {
    if (lid.getY(i) >= -.00025) continue
    const x = Math.abs(position.getX(i)) * 1000, y = position.getY(i) * 1000 - base
    if (Math.abs(centre - x) > 14 || y < -.5 || y > 13) continue
    const z = position.getZ(i) * 1000
    rim.push([x, y, z, z + lid.getZ(i) * 1000])
  }
  if (!rim.length) return

  const points: number[] = [], delta: number[] = [], colour: number[] = [], indices: number[] = []
  const count = 86
  for (const side of [-1, 1]) for (let j = 0; j < count; j++) {
    const u = (j + rand()) / count, t = 1.72 * u - .84
    const x = centre + 11 * t, y = height + t * (angle - drop * t) + .52
    const shut = t * (tilt + rise * t) + .03
    let z = Infinity, closedZ = Infinity
    // Follow the front skin, allowing for distance to the nearest vertex.
    for (const [at, h, open, closed] of rim) {
      const distance = .145 * (at - x) ** 2 + .19 * (h - y) ** 2
      z = Math.min(z, open + distance)
      closedZ = Math.min(closedZ, closed + distance)
    }
    const radius = .044 + rand() * .038
    const length = (3.36 + rand() * 1.53) * (.42 + .58 * Math.sin(u * 2.9))
    const bend = .075 * Math.sin(j * 1.46), fan = .36 * t + .036 + rand() * .25 + bend
    const down = .23 + rand() * .39 + .13 * Math.cos(t * 3)
    const offset = rand() * .29, alpha = .51 + rand() * .41
    for (let k = 0; k <= 4; k++) {
      const f = k / 4, r = radius * (1 - .94 * f ** 1.27)
      const along = x + length * f * (fan + .12 * f + bend * f)
      const openY = y + length * f * (f * .385 - down) - offset
      const closedY = shut - length * f * (.79 - .34 * f + offset * .66)
      const start = points.length / 3
      for (let m = 0; m < 3; m++) {
        const a = m * Math.PI * 2 / 3, dx = Math.cos(a) * r, dy = Math.sin(a) * r
        points.push((side * along + dx) / 1000, (base + openY + dy) / 1000, (z + .22 - length * f * .925 - .12 * dy) / 1000)
        delta.push(0, (closedY - openY - .24 * dy) / 1000, (closedZ - z + .055 * length * f - .45 * dy) / 1000)
        colour.push(.018, .009, .005, alpha * (1 - .43 * f))
        const i = start + m, next = start + (m + 1) % 3
        if (k) indices.push(i - 3, i, next - 3, next - 3, i, next)
      }
    }
  }

  const mesh = new T.BufferGeometry()
  mesh.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  mesh.setAttribute('color', new T.Float32BufferAttribute(colour, 4))
  mesh.setIndex(indices)
  // The WebGPU morph pass reads normals even on an unlit material.
  mesh.computeVertexNormals()
  mesh.morphAttributes.position = [new T.Float32BufferAttribute(delta, 3)]
  mesh.morphTargetsRelative = true
  mesh.computeBoundingSphere()
  const material = new T.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false })
  const hairs = new T.Mesh(mesh, material), point = new T.Vector3()
  hairs.name = 'upperLashes'
  hairs.position.setFromMatrixPosition(skeleton.boneInverses[skeleton.bones.indexOf(bone)])
  hairs.onBeforeRender = (_renderer, _scene, camera) => {
    hairs.morphTargetInfluences![0] = head.morphTargetInfluences![blink]
    point.copy(mesh.boundingSphere!.center).applyMatrix4(hairs.modelViewMatrix)
    const scale = hairs.matrixWorld.getMaxScaleOnAxis() * camera.projectionMatrix.elements[5]
    const near = camera instanceof T.PerspectiveCamera ? 1 - T.MathUtils.smoothstep(-point.z / scale, .32, .9) : 1
    material.opacity = (multisampled ? .8 : .51) * near
    mesh.setDrawRange(0, near ? mesh.index!.count : 0)
  }
  bone.add(hairs)
}
