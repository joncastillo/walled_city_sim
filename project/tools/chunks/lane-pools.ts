import * as T from 'three'
import { docOf, tag } from '../../../engine/tag.ts'

// The browser draws the water on the lane's lumpy glaze in the paving's shader (lane-water.ts), and a chunk keeps no
// shaders. So the export lays a level sheet of water there. It sinks under the glaze where the browser has no water,
// and grit and humps stand out of it, so the shore needs no picture.
type Noise = { image: { data: ArrayLike<number>, width: number, height: number } }

// How much water lies at a point of the lane, 0 to 1: laneFilm in lane-water.ts, worked out here for one point.
export function laneFilm(noise: Noise, x: number, z: number) {
  const { data, width, height } = noise.image, { smoothstep, lerp, euclideanModulo } = T.MathUtils
  const read = (u: number, v: number) => {
    const a = euclideanModulo(u, 1) * width - .5, b = euclideanModulo(v, 1) * height - .5
    const i = Math.floor(a), k = Math.floor(b)
    const at = (p: number, q: number) => data[euclideanModulo(q, height) * width + euclideanModulo(p, width)] / 255
    return lerp(lerp(at(i, k), at(i + 1, k), a - i), lerp(at(i, k + 1), at(i + 1, k + 1), a - i), b - k) - .5
  }
  const broad = read(x * .47 + .13, z * .21 + .41), grit = read(x * 1.3 + .37, z * 1.3 + .37)
  const fine = read(x * 4.9 + .71, z * 4.9 + .71), speck = read(x * 13 + .19, z * 13 + .19)
  const reach = (1 - smoothstep(Math.abs(x) + grit * 1.1 + fine * .5, .45, 1.3))
    * smoothstep(z + broad * 3 + grit, -6.9, -4.6) * (1 - smoothstep(z + broad * 2 + grit * 2, -1.3, 1.1))
  const high = broad * .8 + grit * .6 + fine * .7 + speck * .4 - lerp(-.07, .09, 1 - smoothstep(Math.abs(x - .12), .15, .75))
  return (1 - smoothstep(high, -.05, .11)) * reach
}

const step = .02, reach = 8 // The sheet's grid in metres, and how many of its steps the water levels out over.

// The sheet over one piece of glaze. Its heights are the glaze's own, averaged, so it lies level across the hollows.
export function poolOver(glaze: T.Mesh, noise: Noise) {
  glaze.updateWorldMatrix(true, false)
  const p = glaze.geometry.attributes.position, at = new T.Vector3(), box = new T.Box3().setFromObject(glaze)
  const across = Math.ceil((box.max.x - box.min.x) / step) + 1, along = Math.ceil((box.max.z - box.min.z) / step) + 1
  const sum = new Float64Array(across * along), hits = new Uint32Array(across * along)
  for (let i = 0; i < p.count; i++) {
    at.fromBufferAttribute(p, i).applyMatrix4(glaze.matrixWorld)
    const cell = Math.round((at.z - box.min.z) / step) * across + Math.round((at.x - box.min.x) / step)
    sum[cell] += at.y
    hits[cell]++
  }
  const position: number[] = [], wet: boolean[] = [], index: number[] = []
  for (let k = 0; k < along; k++) for (let i = 0; i < across; i++) {
    let total = 0, count = 0
    for (let b = Math.max(0, k - reach); b <= Math.min(along - 1, k + reach); b++)
      for (let a = Math.max(0, i - reach); a <= Math.min(across - 1, i + reach); a++) {
        total += sum[b * across + a]
        count += hits[b * across + a]
      }
    const x = box.min.x + i * step, z = box.min.z + k * step, film = laneFilm(noise, x, z)
    position.push(x, count ? total / count - (1 - T.MathUtils.smoothstep(film, .1, .6)) * .04 : box.min.y, z)
    wet.push(!!count && film > .1)
  }
  for (let k = 0; k < along - 1; k++) for (let i = 0; i < across - 1; i++) {
    const a = k * across + i, b = a + 1, c = a + across, d = c + 1
    if (wet[a] || wet[b] || wet[c] || wet[d]) index.push(a, c, b, b, c, d)
  }
  const geometry = new T.BufferGeometry().setIndex(index)
  geometry.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  // Water is level whatever lies under it.
  geometry.setAttribute('normal', new T.Float32BufferAttribute(position.map((_, i) => i % 3 === 1 ? 1 : 0), 3))
  // The client knows water by this: dark, see-through and almost perfectly smooth (Surfaces.cpp).
  const material = new T.MeshStandardMaterial({ transparent: true, opacity: .56, roughness: .025, metalness: 0 })
  material.color.setRGB(.014, .016, .018, T.LinearSRGBColorSpace)
  material.userData.chunkNoCollision = true
  return tag(new T.Mesh(geometry, material), docOf(glaze) ?? 'lane-wet-grit')
}

export function lanePools(root: T.Object3D, noise: Noise) {
  const found: T.Mesh[] = []
  root.traverse(o => { if ((o as T.Mesh).isMesh && o.userData.wetGlaze) found.push(o as T.Mesh) })
  return new T.Group().add(...found.map(glaze => poolOver(glaze, noise)))
}
