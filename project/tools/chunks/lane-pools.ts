import * as T from 'three'
import { tag } from '../../../engine/tag.ts'

// The browser draws the water on the lane in the paving's shader (lane-water.ts), and a chunk keeps no shaders. So the
// export lays one smooth sheet of water over the paving and its lumpy glaze. A picture says where the water lies and
// gives it soft edges, and the tallest lumps stand out of it.
type Noise = { image: { data: ArrayLike<number>, width: number, height: number } }

// How much water lies at a point of the lane and how soaked the concrete is, 0 to 1: laneFilm and soak in
// lane-water.ts, worked out here for one point.
export function laneWater(noise: Noise, x: number, z: number) {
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
  const film = (1 - smoothstep(high, -.05, .11)) * reach
  return { film, soak: Math.max((1 - smoothstep(high, 0, .32)) * reach, film) }
}

// The stretch of lane that can be wet, in metres, the sheet's grid and the size of its picture in points a metre.
const wet = { west: -1.45, east: 1.45, north: -7.2, south: 1.4 }, step = .05, points = 160
// How far the water stands over the ground that carries it.
const lift = .003
// How much of the water's shine the soaked concrete round a pool has.
const damp = .5

// The height the water stands at in each square of the grid: most of the ground there is under it. Smoothed, so that
// it is as good as level and dips only where the road does.
function waterHeights(ground: T.Mesh[], across: number, along: number) {
  const seen: number[][] = Array.from({ length: across * along }, () => []), at = new T.Vector3()
  for (const mesh of ground) {
    mesh.updateWorldMatrix(true, false)
    const p = mesh.geometry.attributes.position
    for (let n = 0; n < p.count; n++) {
      at.fromBufferAttribute(p, n).applyMatrix4(mesh.matrixWorld)
      const i = Math.round((at.x - wet.west) / step), k = Math.round((at.z - wet.north) / step)
      if (i >= 0 && k >= 0 && i < across && k < along) seen[k * across + i].push(at.y)
    }
  }
  let height = seen.map(all => all.sort((a, b) => a - b)[Math.floor(all.length * .8)])
  for (let round = 0; round < 6; round++) height = height.map((own, n) => {
    const i = n % across, k = (n - i) / across, near: number[] = []
    for (let b = Math.max(0, k - 1); b <= Math.min(along - 1, k + 1); b++)
      for (let a = Math.max(0, i - 1); a <= Math.min(across - 1, i + 1); a++)
        if (height[b * across + a] !== undefined) near.push(height[b * across + a])
    return near.length ? near.reduce((sum, y) => sum + y) / near.length : own
  })
  return height.map(y => (y ?? 0) + lift)
}

export function poolOver(ground: T.Mesh[], noise: Noise) {
  const wide = wet.east - wet.west, long = wet.south - wet.north
  const across = Math.round(wide / step) + 1, along = Math.round(long / step) + 1
  const height = waterHeights(ground, across, along), position: number[] = [], uv: number[] = [], index: number[] = []
  for (let k = 0; k < along; k++) for (let i = 0; i < across; i++) {
    position.push(wet.west + i * step, height[k * across + i], wet.north + k * step)
    uv.push(i / (across - 1), k / (along - 1))
    const a = k * across + i, b = a + 1, c = a + across, d = c + 1
    if (i < across - 1 && k < along - 1) index.push(a, c, b, b, c, d)
  }
  const geometry = new T.BufferGeometry().setIndex(index)
  geometry.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  // Water is level whatever lies under it.
  geometry.setAttribute('normal', new T.Float32BufferAttribute(position.map((_, i) => i % 3 === 1 ? 1 : 0), 3))
  const w = Math.round(wide * points), h = Math.round(long * points), pixels = new Uint8Array(w * h * 4).fill(255)
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    // Where the browser has a thin film, traced light would show next to nothing, so the pools run fuller here.
    const { film, soak } = laneWater(noise, wet.west + (x + .5) / points, wet.north + (y + .5) / points)
    pixels[(y * w + x) * 4 + 3] = Math.round(255 * Math.max(T.MathUtils.smoothstep(film, .02, .45), damp * soak))
  }
  const picture = new T.DataTexture(pixels, w, h)
  picture.colorSpace = T.SRGBColorSpace
  picture.needsUpdate = true
  // The client knows water by this: dark, see-through and almost perfectly smooth (Surfaces.cpp). A film this thin
  // shows the soaked concrete under it, so it has that colour and not black.
  const material = new T.MeshStandardMaterial({ map: picture, transparent: true, opacity: .9, roughness: .025, metalness: 0 })
  material.color.setRGB(.045, .041, .034, T.LinearSRGBColorSpace)
  material.userData.chunkNoCollision = true
  return tag(new T.Mesh(geometry, material), 'lane-wet-grit')
}

export function lanePools(root: T.Object3D, noise: Noise) {
  const ground: T.Mesh[] = []
  // Merging the lane's pieces drops the marks of a mesh, so the wet ground is known by its finish (lane-water.ts).
  root.traverse(o => {
    const mesh = o as T.Mesh
    if (mesh.isMesh && [mesh.material].flat().some(one => one?.userData.chunkDull)) ground.push(mesh)
  })
  if (!ground.length) throw Error('The wet ground of the lane was not found, so it would have no water.')
  return new T.Group().add(poolOver(ground, noise))
}
