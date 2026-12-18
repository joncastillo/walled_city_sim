import * as T from 'three'
import { paint, random, wire } from '../../../engine/objects'
import { pbrFinish } from '../../../materials/pbr/maps'
import type { XYZ } from '../../../engine/objects'

const maps = import.meta.glob<string>('./textures/*.webp', { eager: true, query: '?url', import: 'default' })

// Jute cloth. The weave tile is 0.25 m, so UVs are scaled by the sack's size in metres.
export function sack(parent: T.Group, position: XYZ, size: XYZ, tilt: XYZ, seed: number) {
  const r = random(seed)
  const cloth = pbrFinish(maps, 'prop-jute-sack', { color: ['#ffffff', '#f0ebdd', '#e0d2b0'][seed % 3], key: String(seed % 3), envMapIntensity: .15 })
  const bundle = new T.Group()
  bundle.position.set(...position)
  bundle.rotation.set(...tilt)
  bundle.scale.set(...size)
  parent.add(bundle)

  const geometry = new T.SphereGeometry(1, 20, 16)
  const points = geometry.attributes.position
  const phase = r() * Math.PI * 2
  for (let i = 0; i < points.count; i++) {
    const x = points.getX(i)
    const y = points.getY(i)
    const z = points.getZ(i)
    const angle = Math.atan2(z, x)
    const shoulder = T.MathUtils.smoothstep(y, 0.38, 0.92)
    const fold = 1 + 0.06 * Math.cos(angle * 7 + phase + y * 2) + 0.055 * Math.cos(angle * 3 - y)
    const width = (1 - shoulder * 0.73) * fold
    const height = Math.max(-0.77, y * 0.91)
    points.setXYZ(i, x * width + height * 0.1, height, z * width)
  }
  geometry.computeVertexNormals()
  const uv = geometry.attributes.uv
  for (let i = 0; i < uv.count; i++) {
    const around = Math.atan2(points.getZ(i), points.getX(i)) * size[0] / .25
    uv.setXY(i, around, points.getY(i) * size[1] / .25)
  }
  bundle.add(new T.Mesh(geometry, cloth))
  const neck = new T.Mesh(new T.CylinderGeometry(0.19, 0.105, 0.17, 9), cloth)
  neck.position.set(0.09, 0.89, 0)
  neck.rotation.z = -0.16
  bundle.add(neck)
  for (const y of [0.824, 0.854]) {
    const tie = new T.Mesh(new T.TorusGeometry(0.128, 0.018, 5, 12), paint('#6d583b'))
    tie.rotation.x = Math.PI / 2
    tie.position.set(0.085, y, 0)
    bundle.add(tie)
  }
  wire(
    bundle,
    [
      [0.17, 0.84, 0.1],
      [0.27, 0.79, 0.15],
      [0.31, 0.68, 0.18],
    ],
    0.013,
    '#6d583b',
  )
}
