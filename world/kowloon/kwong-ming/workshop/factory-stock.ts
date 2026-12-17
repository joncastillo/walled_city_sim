import * as T from 'three'
import { box, paint, random, rod, wire } from '../../../../engine/objects'
import type { XYZ } from '../../../../engine/objects'

function sack(parent: T.Group, position: XYZ, size: XYZ, tilt: XYZ, seed: number) {
  const r = random(seed)
  const cloth = paint(['#b6a585', '#c4bca4', '#a89872'][seed % 3])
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

export function factoryStock(group: T.Group, wood: T.Material, metal: string) {
  sack(group, [5.12, 0.33, -2.5], [0.26, 0.41, 0.26], [0.06, -0.2, -0.14], 4)
  sack(group, [4.86, 0.32, -2.91], [0.24, 0.37, 0.24], [-0.22, 0.6, 0.18], 5)
  sack(group, [5.18, 0.29, -1.91], [0.21, 0.36, 0.22], [0.14, -0.28, 0.03], 2)
  box(group, [5.03, 0.063, -4.42], [0.72, 0.11, 1.02], wood)
  for (let i = 0; i < 3; i++) {
    sack(
      group,
      [5.03 - i * 0.065, 0.23 + i * 0.191, -4.46 + i * 0.07],
      [0.12, 0.4 - i * 0.038, 0.25],
      [0, -0.18 + i * 0.34, Math.PI / 2],
      i,
    )
  }

  for (const y of [1.62, 2.06]) {
    box(group, [5.27, y, -2.88], [0.45, 0.045, 2.82], wood)
    for (const z of [-4.12, -2.86, -1.62]) {
      box(group, [5.38, y - 0.095, z], [0.13, 0.14, 0.045], metal)
    }
  }
  for (const [y, z] of [
    [1.66, -2.04],
    [1.7, -2.21],
    [2.1, -3.93],
  ]) {
    rod(group, [5.23, y, z], [5.23, y + 0.11, z], 0.08, '#8b8773', 14)
    rod(group, [5.23, y + 0.103, z], [5.23, y + 0.114, z], 0.093, '#a49c84', 14)
  }
  for (const [y, z] of [
    [1.66, -3.83],
    [2.1, -2.58],
    [2.1, -2.82],
  ]) {
    const packet = box(group, [5.25, y + 0.05, z], [0.23, 0.1, 0.19], '#a88e62')
    packet.rotation.y = (z % 1) * 0.32
  }
  box(group, [5.25, 1.74, -3.04], [0.32, 0.192, 0.31], '#625341')
  box(group, [5.25, 1.844, -3.04], [0.34, 0.022, 0.33], '#817054')
}
