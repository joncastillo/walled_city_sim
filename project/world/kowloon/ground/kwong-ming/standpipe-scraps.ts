import * as T from 'three'
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js'
import { random } from '../../../../../engine/objects'

// A torn, creased piece of sheet or cloth hanging from its top edge at y = 0, ragged towards the foot.
export function torn(width: number, height: number, seed: number, material: T.Material) {
  const r = random(seed * 13 + 7)
  const geometry = new T.PlaneGeometry(width, height, 7, 12).translate(0, -height / 2, 0)
  const at = geometry.attributes.position, phase = r() * 6
  const ragged = Array.from({ length: 8 }, () => r() * .24)
  for (let i = 0; i < at.count; i++) {
    let x = at.getX(i), y = at.getY(i)
    const down = -y / height, column = Math.round((x / width + .5) * 7)
    if (down > .99) y += ragged[column] * height
    x *= .55 + .45 * Math.sin(down * 2.6 + .45) + .1 * Math.sin(down * 17 + phase)
    const crease = Math.sin(x * 90 + down * 7 + phase) * .011 + Math.sin(down * 23 + x * 40) * .006
    // Creases break at odd places. The jitter comes from the point itself, so shared corners stay together.
    const jitter = (k: number) => (Math.sin(at.getX(i) * 913 + at.getY(i) * 577 + k * 41 + seed) * 43758.5453 % 1) * .045
    at.setXYZ(i, x + jitter(1) * width, y + (down > .01 ? jitter(2) * height * .5 : 0), crease * (.3 + down) + jitter(3) * width)
  }
  geometry.computeVertexNormals()
  return new T.Mesh(geometry, material)
}

// A screwed-up lump of paper, cloth or thin plastic, resting on its flattened underside at y = 0.
// A screwed-up lump of paper, cloth or thin plastic, resting on its flattened underside at y = 0. `film` breaks it
// into many small flat creases with shallow hollows, as thin plastic does.
export function crumpled(radius: number, seed: number, material: T.Material, squash: number, film = false) {
  const r = random(seed), geometry = new T.IcosahedronGeometry(radius, film ? 6 : 3), at = geometry.attributes.position
  const p = new T.Vector3(), phase = r() * 6, depth = film ? .45 : 1
  const folds = [7, 9.5, 13].map(k => [new T.Vector3(r() - .5, r() - .5, r() - .5).normalize(), k] as const)
  for (let i = 0; i < at.count; i++) {
    p.fromBufferAttribute(at, i)
    const fold = 1 + depth * (.28 * Math.sin(p.x / radius * 4.1 + phase) * Math.sin(p.y / radius * 3.7) + .2 * Math.sin(p.z / radius * 6.3 + p.x / radius * 5))
    // Creases from the point itself, so faces that share a corner stay joined. Three slanted waves never line up.
    let crease = 0
    if (film) for (const [n, k] of folds) crease += .075 * (Math.abs(Math.sin(p.dot(n) / radius * k + phase)) - .64)
    p.multiplyScalar(fold + crease)
    at.setXYZ(i, p.x, p.y * squash, p.z)
  }
  geometry.computeVertexNormals()
  // Film rounds over its swells and breaks hard at its folds.
  const mesh = new T.Mesh(film ? toCreasedNormals(geometry, .5) : geometry, material)
  mesh.position.y = radius * squash * .85
  return mesh
}
