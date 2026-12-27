import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { random } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

// Stone and cement worn by feet and weather. Metres. See README.md.
const made = new Map<string, T.MeshStandardMaterial>()
export function stoneFinish(base = '#77736a', roughness = .7) {
  const key = base + roughness
  let material = made.get(key)
  if (material) return material
  const r = random(911)
  const map = canvasMap(256, 256, c => {
    c.fillStyle = base
    c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 4200; i++) {
      c.fillStyle = ['#1d1a1470', '#e8e2d250', '#5a4a3060', '#2c332a50'][Math.floor(r() * 4)]
      c.fillRect(r() * 256, r() * 256, 1 + r() * 2.4, 1 + r() * 2.4)
    }
    for (let i = 0; i < 46; i++) {
      const x = r() * 256, y = r() * 256, size = 6 + r() * 34
      const stain = c.createRadialGradient(x, y, 0, x, y, size)
      stain.addColorStop(0, i % 3 ? '#1a140c55' : '#c8c0ac40')
      stain.addColorStop(1, '#00000000')
      c.fillStyle = stain
      c.fillRect(x - size, y - size, size * 2, size * 2)
    }
  })
  material = new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 1.4, roughness })
  made.set(key, material)
  return material
}

// A step or sill: rounded arrises, a middle polished hollow by feet and bites out of the front edge.
// Origin at the middle of its base; the worn front faces -Z.
export function wornSill(width: number, height: number, depth: number, seed = 1, material: T.Material = stoneFinish()) {
  const r = random(seed * 97 + 13)
  const geometry = new RoundedBoxGeometry(width, height, depth, 3, Math.min(height, depth) * .3)
  // Subdivide the long faces so wear can shape them.
  const fine = new T.BoxGeometry(width, height, depth, Math.ceil(width / .025), 3, Math.max(3, Math.ceil(depth / .02)))
  geometry.dispose()
  const at = fine.attributes.position, uv = fine.attributes.uv
  const bites = Array.from({ length: 5 }, () => [(r() - .5) * width, .012 + r() * .035, .25 + r() * .55])
  for (let i = 0; i < at.count; i++) {
    let x = at.getX(i), y = at.getY(i), z = at.getZ(i)
    const top = y > height / 2 - 1e-4, front = -z / depth * 2
    const edge = Math.max(0, Math.abs(z) / depth * 2 - .7) / .3, end = Math.max(0, Math.abs(x) / width * 2 - .94) / .06
    if (top) {
      y -= height * (.2 * edge * edge + .16 * end * end)
      y -= height * .2 * Math.exp(-((x / (width * .24)) ** 2)) * Math.max(0, .5 + front * .5)
      y += .0016 * Math.sin(x * 83 + z * 57) + .0012 * Math.sin(x * 211 - z * 131)
    }
    if (front > .99) for (const [bx, wide, deep] of bites) {
      const near = Math.max(0, 1 - Math.abs(x - bx) / wide)
      if (y > 0) { z += near * height * deep * .7; y -= near * height * deep * .5 }
    }
    at.setXYZ(i, x, y, z)
    uv.setXY(i, (x + seed * .37) / .5, (z + y) / .5)
  }
  fine.computeVertexNormals()
  const mesh = new T.Mesh(fine, material)
  mesh.position.y = height / 2
  const g = new T.Group()
  g.add(mesh)
  return g
}

// A loose lump of broken concrete or stone, flat enough to lie where it fell.
export function rubble(radius: number, seed: number, material: T.Material = stoneFinish('#6f6b60', .85)) {
  const r = random(seed * 41 + 3)
  const geometry = new T.IcosahedronGeometry(radius, 2), at = geometry.attributes.position
  const planes = Array.from({ length: 7 }, () => ({
    n: new T.Vector3(r() - .5, r() - .5, r() - .5).normalize(), d: radius * (.55 + r() * .3) }))
  const p = new T.Vector3(), squash = .48 + r() * .3, long = 1 + r() * .45
  for (let i = 0; i < at.count; i++) {
    p.fromBufferAttribute(at, i)
    // Cut the ball with random planes: broken faces and sharp arrises.
    for (const { n, d } of planes) { const over = p.dot(n) - d; if (over > 0) p.addScaledVector(n, -over) }
    p.multiplyScalar(1 + .06 * Math.sin(p.x * 190 + seed) * Math.sin(p.y * 170) * Math.sin(p.z * 210))
    at.setXYZ(i, p.x * long, p.y * squash, p.z)
  }
  geometry.computeVertexNormals()
  const mesh = new T.Mesh(geometry, material)
  mesh.userData.sink = radius * squash * .7
  return mesh
}
