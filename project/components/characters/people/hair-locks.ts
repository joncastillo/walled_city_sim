import * as T from 'three'
import { multisampled } from '../../../../engine/quality'
import { random } from '../../../../engine/objects'

// Longitudinal fibres run along V on both the scalp and the tail. Keep the
// colour variation in the texture so mipmaps filter it at walking distance.
function fibres(tips: boolean) {
  const width = 768, height = 256, rand = random(702019)
  const pixels = new Uint8Array(width * height * 4)
  const fibre = Array.from({ length: width }, () => rand() ** 2)
  const root = fibre.map(() => rand() ** 1.25 * 6.6)
  // Stagger neighbouring tips so the fringe breaks up at strand width.
  const lengths = fibre.map((_, i) => height - 2 - 34 * rand() ** 1.7 - 5 * (1 + Math.cos(i * .6)))
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const t = y / height * Math.PI * 2
      // The longer lengths catch light unevenly. A second, finer bend
      // breaks up the parallel bands across the brushed side of a part.
      const wave = Math.sin(t * 3 + x * .06136)
      const u = x + Math.sin(t + x * .01227) * 2 + (tips ? .48 * wave : .96 * wave + .32 * Math.sin(t * 5 + x * .254))
      const i = (Math.floor(u) + width) % width
      const v = T.MathUtils.lerp(fibre[i], fibre[(i + 1) % width], u - Math.floor(u))
      const tone = tips ? 8 + 36 * v + 3.8 * Math.cos(u * .11 + t) + 2.8 * Math.sin(u * .245 + t)
        : 7 + (19 + 29 * rand()) * v + 1.5 * Math.cos(u * .11 + t) + .9 * Math.sin(u * .245 + t)
      const density = tips ? 1 - T.MathUtils.smoothstep(y, lengths[i] - 5, lengths[i] + 4)
        : T.MathUtils.smoothstep(y, root[i] - 2, root[i] + 2)
      const skin = tips ? 0 : 1 - T.MathUtils.smoothstep(y - root[i], 0, 6)
      pixels.set([tone + 99 * skin, tone * .91 + 68 * skin, tone * .87 + 51 * skin, density * 255], (y * width + x) * 4)
    }
  }
  const map = new T.DataTexture(pixels, width, height)
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.colorSpace = T.SRGBColorSpace
  map.magFilter = T.LinearFilter
  map.minFilter = T.LinearMipmapLinearFilter
  map.generateMipmaps = true
  map.anisotropy = 4
  map.needsUpdate = true
  return map
}

// The cuts share two maps, one with visible roots and one with tapered ends.
let roots: T.DataTexture | undefined, ends: T.DataTexture | undefined
export function hairMaterial(tips = false) {
  const map = tips ? (ends ??= fibres(true)) : (roots ??= fibres(false))
  // The UVs converge at a fine tip. Inferring a reflection direction
  // from them can blow out a whole patch of hair in the Ultra lens.
  // Let the curved lock and the fine ridges carry the highlight.
  const material = new T.MeshPhysicalMaterial({
    map, vertexColors: true, roughness: .515, specularIntensity: .18,
    alphaTest: multisampled ? .35 : .012, alphaToCoverage: multisampled,
    transparent: !multisampled, forceSinglePass: true,
    bumpMap: map, bumpScale: .17, side: T.DoubleSide,
  })
  // At walking distance a single strand projects to a fraction of a
  // pixel. Keep the whole silhouette, and draw the individual hairs only
  // when the camera is close enough to resolve them. Same rule on all tiers.
  const at = new T.Vector3()
  material.onBeforeRender = (_renderer, _scene, camera, geometry, object) => {
    const counts = geometry.userData.lockIndices as number[] | undefined
    if (!counts || !geometry.boundingSphere) return
    at.copy(geometry.boundingSphere.center).applyMatrix4(object.modelViewMatrix)
    const scale = object.matrixWorld.getMaxScaleOnAxis() * camera.projectionMatrix.elements[5]
    const far = camera instanceof T.PerspectiveCamera ? T.MathUtils.smoothstep(-at.z / scale, .48, 1.09) : 0
    geometry.setDrawRange(0, counts[Math.round((counts.length - 1) * (1 - far))])
  }
  return material
}

// Guides use millimetres in the head's bind frame. Join the sections into
// one mesh per moving part. A lock has a closed cross-section, even at a turn.
export function locks() {
  const position: number[] = [], colour: number[] = [], uv: number[] = [], index: number[] = []
  const along: number[] = []
  const fine: { radius: number, triangles: number[] }[] = []
  const count = () => position.length / 3
  function point(p: T.Vector3, u: number, v: number, shade: number, follow = 0, coverage = 1) {
    position.push(p.x * .001, p.y * .001, p.z * .001)
    colour.push(shade, shade, shade)
    if (!multisampled) colour.push(coverage)
    uv.push(u, v)
    along.push(follow)
  }
  function connect(start: number, rows: number, columns: number, reverse = false, triangles = index) {
    const stride = columns + 1
    for (let i = 0; i < rows; i++) for (let j = 0; j < columns; j++) {
      const a = start + i * stride + j, b = a + 1, c = a + stride, d = c + 1
      if (reverse) triangles.push(a, c, b, c, d, b)
      else triangles.push(a, b, c, c, b, d)
    }
  }
  function lock(path: T.Vector3[], width: (t: number) => number, length: number, sides: number,
    shade = 1, thickness = .68, follow = 0) {
    const start = count(), guide = new T.CatmullRomCurve3(path)
    const radius = width(.4)
    const { normals, binormals } = guide.computeFrenetFrames(length, false)
    const p = new T.Vector3(), offset = new T.Vector3()
    for (let j = 0; j <= length; j++) {
      const t = j / length
      guide.getPointAt(t, p)
      const r = width(t)
      // Without multisampling, a fine tip can turn a whole skin pixel
      // black. Fade it by its radius in millimetres. Keep the vertices,
      // depth and draw count identical to the multisampled cut.
      const coverage = multisampled ? 1 : Math.min(1, (r / .31) ** 1.24)
      for (let k = 0; k <= sides; k++) {
        const u = k / sides, a = u * Math.PI * 2 + t * .64
        offset.copy(p).addScaledVector(normals[j], r * Math.cos(a))
          .addScaledVector(binormals[j], r * Math.sin(a) * thickness)
        point(offset, u * Math.min(1, radius * .05) + start * .13, .074 + .91 * t, shade, follow * t, coverage)
      }
    }
    const triangles: number[] = radius < .22 ? [] : index
    connect(start, length, sides, false, triangles)
    if (triangles !== index) fine.push({ radius, triangles })
  }
  function finish() {
    const mesh = new T.BufferGeometry()
    mesh.setAttribute('position', new T.Float32BufferAttribute(position, 3))
    mesh.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    mesh.setAttribute('color', new T.Float32BufferAttribute(colour, multisampled ? 3 : 4))
    // End a draw only between whole strands. As the camera pulls away
    // the thinnest hairs disappear first, without a switch of hairstyle.
    const counts = [index.length]
    for (const strand of fine.sort((a, b) => b.radius - a.radius)) {
      index.push(...strand.triangles)
      counts.push(index.length)
    }
    mesh.userData.lockIndices = counts
    mesh.setIndex(index)
    mesh.computeBoundingSphere()
    mesh.computeVertexNormals()
    return mesh
  }
  return { point, count, connect, lock, finish, along }
}
export type Locks = ReturnType<typeof locks>

// Use on the person's own head geometry, before fitting the new hair.
export function removeTie(geo: T.BufferGeometry) {
  const { position, uv } = geo.attributes
  // Only the two UV islands behind the occiput belong to the old tied hair.
  const indices = geo.index!.array, scalp: number[] = []
  for (let i = 0; i < indices.length; i += 3) {
    const k = indices[i]
    if (position.getZ(k) > .105 && uv.getX(k) > .55 && uv.getY(k) > .63) continue
    scalp.push(k, indices[i + 1], indices[i + 2])
  }
  geo.setIndex(scalp)
}
