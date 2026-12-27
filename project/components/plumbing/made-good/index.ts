import * as T from 'three'
import { random, type XYZ } from '../../../../engine/objects'

// What is left where services pass into a wall or leak: a trowelled patch with a torn edge, and lime furred on in
// beads and short spikes. Metres.

// A patch on a wall that faces along x (`out` is 1 or -1). `at` is its middle on the wall face; it stands a
// millimetre clear, is thickest at the middle and thins to its ragged edge.
export function wallPatch(at: XYZ, out: 1 | -1, height: number, width: number, depth: number, material: T.Material,
  seed: number) {
  const r = random(seed), around = 34, rings = [.35, .65, .86, 1]
  const edge = Array.from({ length: around }, (_, i) => .72 + r() * .3 + Math.sin(i * 1.1 + seed) * .14)
  const positions = [out * depth, 0, 0], uv = [0, 0], index: number[] = []
  for (const [k, far] of rings.entries()) for (let i = 0; i < around; i++) {
    const a = i / around * Math.PI * 2, reach = far * (1 + (edge[i] - 1) * far)
    const y = Math.sin(a) * height / 2 * reach, z = Math.cos(a) * width / 2 * reach
    const thick = k === rings.length - 1 ? .001 : .001 + (depth - .001) * (1 - far * far) * (.75 + r() * .5)
    positions.push(out * thick, y, z)
    uv.push(z / .2 + seed * .13, y / .2)
  }
  const face = (a: number, b: number, c: number) => index.push(...out > 0 ? [a, b, c] : [a, c, b])
  for (let i = 0; i < around; i++) {
    const next = (i + 1) % around
    face(0, 1 + next, 1 + i)
    for (let k = 0; k < rings.length - 1; k++) {
      const a = 1 + k * around, b = a + around
      face(a + i, b + next, b + i)
      face(a + i, a + next, b + next)
    }
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geometry.setIndex(index)
  geometry.computeVertexNormals()
  const mesh = new T.Mesh(geometry, material)
  mesh.position.set(...at)
  return mesh
}

// Lime furred under a leaking joint on a pipe along z: beads crowded on the underside and spikes hanging from
// them. `at` is the pipe's centre at the joint; nothing reaches lower than `reach` below it.
export function limeCrust(at: XYZ, radius: number, length: number, reach: number, materials: T.Material[], seed: number) {
  const r = random(seed), g = new T.Group()
  const bead = new T.SphereGeometry(1, 8, 6)
  for (let i = 0; i < 46; i++) {
    const a = (r() - .5) * 2.2 * r(), size = .0022 + r() ** 2 * .0048
    const mesh = new T.Mesh(bead, materials[r() < .7 ? 0 : 1])
    mesh.position.set(Math.sin(a) * radius, -Math.cos(a) * radius, (r() - .5) * length * (.4 + r() * .6))
    mesh.scale.set(size, size * (.55 + r() * .7), size * (.8 + r() * .8))
    mesh.rotation.z = a
    g.add(mesh)
  }
  for (const [i, along] of [-.3, -.04, .22].entries()) {
    const long = Math.max(.006, (reach - radius) * (i === 0 ? 1 : .35 + r() * .35))
    const profile = [[0, -long], [.0011, -long * .86], [.0016, -long * .55], [.0034, -long * .2], [.0062, .002]]
    const spike = new T.Mesh(new T.LatheGeometry(profile.map(([x, y]) => new T.Vector2(x, y)), 7), materials[0])
    spike.position.set((r() - .5) * .004, -radius, along * length)
    g.add(spike)
  }
  g.position.set(...at)
  return g
}
