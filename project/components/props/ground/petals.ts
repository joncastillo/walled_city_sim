import * as T from 'three'
import { random } from '../../../../engine/objects'

// Fallen flower parts: cupped, pointed petals, pale pink to white, some bruised brown.
// Each clump is [x, z, radius, count] in metres; the pieces lie flat enough to be walked on.
export type Clump = [number, number, number, number]

function petal() {
  const shape = new T.PlaneGeometry(1, 1, 6, 8), at = shape.attributes.position, tone: number[] = []
  for (let i = 0; i < at.count; i++) {
    const u = at.getX(i) * 2, v = at.getY(i) + .5
    // Narrow at the claw, broad past the middle, drawn to a soft point.
    const half = Math.sin(Math.PI * Math.min(1, v * .86 + .06)) ** .7 * (.45 + .55 * v)
    at.setXYZ(i, u * half * .36, u * u * half * .2 + v * v * .16, .5 - v)
    const shade = .72 + .28 * v - .08 * Math.abs(Math.sin(u * 7)) * (1 - v)
    tone.push(shade, shade * (.9 + .1 * v), shade * (.92 + .08 * v))
  }
  shape.setAttribute('color', new T.Float32BufferAttribute(tone, 3))
  shape.computeVertexNormals()
  return shape
}

export function fallenPetals(clumps: Clump[], seed: number) {
  const r = random(seed), total = clumps.reduce((sum, c) => sum + c[3], 0)
  const skin = new T.MeshStandardMaterial({ roughness: .55, side: T.DoubleSide, vertexColors: true })
  const mesh = new T.InstancedMesh(petal(), skin, total), at = new T.Object3D(), tint = new T.Color()
  let i = 0
  for (const [x, z, radius, count] of clumps) for (let k = 0; k < count; k++, i++) {
    const a = r() * 6.3, d = Math.sqrt(r()) * radius, long = .026 + r() * .032
    // Heaped a little in the middle of a tight clump.
    at.position.set(x + Math.cos(a) * d, .0065 + r() * .012 * (1 - d / radius), z + Math.sin(a) * d)
    at.rotation.set((r() - .5) * .35, r() * 6.3, (r() - .5) * .35)
    at.scale.set(long, long, long)
    at.updateMatrix()
    mesh.setMatrixAt(i, at.matrix)
    mesh.setColorAt(i, tint.set(['#e8b8c4', '#f2dcd8', '#d89ab0', '#f4ece0', '#e0a8b8', '#a88468'][Math.floor(r() ** 1.3 * 6)]))
  }
  mesh.receiveShadow = true
  mesh.computeBoundingSphere()
  return mesh
}
