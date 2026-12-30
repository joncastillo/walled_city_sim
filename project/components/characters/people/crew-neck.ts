import * as T from 'three'
import { random } from '../../../../engine/objects'

// Opening in the boy's shirt, from the centre back around the neck.
// Use the seam's skin weights so the ribbing moves with his shoulders.
const boy = [
  636,1656,339,1655,635,1616,319,1505,286,1506,640,2359,639,2138,530,2137,534,2151,643,1403,
  249,1361,227,1363,642,2360,641,1404,250,898,62,899,638,2357,634,2355,633,2356,637,2358,
]
// The opening on the smaller, seated girl's shirt follows a different seam.
const small = [
  1399,331,1398,332,1400,426,1571,425,1570,424,1394,328,1393,329,1395,428,1572,427,1397,330,1396,396,
  1546,421,1569,420,1568,419,815,111,816,423,1567,418,820,114,821,422,818,112,817,113,819,429,
]
// Across the shirt, above its surface (millimetres), and relative brightness.
const roll = [
  [-2,-2,.52], [-2,1,.71], [-1,2.6,.93], [0,3.5,1], [2,3.8,1.03],
  [7,3.5,.95], [9,3.2,.83], [9.5,3.3,.96], [10,3,.91], [10.5,2,.75], [11,-2,.58],
]
let knit: T.DataTexture | undefined
export function ribs() {
  if (knit) return knit
  const next = random(32047), pixels = new Uint8Array(128 * 64 * 4)
  for (let i = 0; i < 128 * 64; i++) {
    const j = i % 128, row = Math.floor(i / 128)
    const yarn = 2 * Math.PI * (j / 8 + .067 * Math.sin(row * 1.72))
    const v = Math.round(217 + 18 * Math.cos(yarn) + 7 * Math.sin(yarn + row * 1.72) + next() * 10)
    pixels.set([v,v,v,255], i * 4)
  }
  knit = new T.DataTexture(pixels, 128, 64)
  knit.colorSpace = T.SRGBColorSpace
  knit.wrapS = knit.wrapT = T.RepeatWrapping
  knit.magFilter = T.LinearFilter
  knit.minFilter = T.LinearMipmapLinearFilter
  knit.generateMipmaps = true
  knit.needsUpdate = true
  return knit
}

export function crewNeck(shirt: T.SkinnedMesh, colour: string) {
  const edge = shirt.name === 'meiTop' ? small : boy
  const { position, normal, skinWeight, skinIndex, uv } = shirt.geometry.attributes
  const points: number[] = [], offsets: number[] = [], triangles: number[] = [], shade: number[] = []
  const bones: number[] = [], weights: number[] = []
  const at = (j: number) => new T.Vector3().fromBufferAttribute(position, edge[(j + edge.length) % edge.length])
  const up = (j: number) => new T.Vector3().fromBufferAttribute(normal, edge[(j + edge.length) % edge.length])
  const width = roll.length
  for (let j = 0; j <= edge.length; j++) {
    const i = edge[j % edge.length]
    const p = at(j), tangent = at(j + 1).sub(at(j - 1)).normalize()
    const n = up(j).multiplyScalar(2).add(up(j - 1)).add(up(j + 1)).normalize()
    const outward = n.clone().cross(tangent).normalize()
    if (edge === small) outward.negate()
    for (const [k, [d,h,v]] of roll.entries()) {
      const point = p.clone().addScaledVector(outward, d / 1000).addScaledVector(n, h / 1000)
      points.push(point.x, point.y, point.z)
      offsets.push(j / 4, (d + 2) / 13)
      shade.push(v,v,v)
      bones.push(skinIndex.getX(i), skinIndex.getY(i), skinIndex.getZ(i), skinIndex.getW(i))
      weights.push(skinWeight.getX(i), skinWeight.getY(i), skinWeight.getZ(i), skinWeight.getW(i))
      if (j && k) {
        const a = j * width + k, b = a - width
        triangles.push(b - 1, a - 1, a, b - 1, a, b)
      }
    }
  }
  const geometry = new T.BufferGeometry()
  geometry.setIndex(triangles)
  geometry.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(offsets, 2))
  geometry.setAttribute('color', new T.Float32BufferAttribute(shade, 3))
  geometry.setAttribute('skinIndex', new T.Uint16BufferAttribute(bones, 4))
  geometry.setAttribute('skinWeight', new T.Float32BufferAttribute(weights, 4))
  geometry.computeVertexNormals()
  const material = new T.MeshStandardMaterial({
    color: colour, vertexColors: true, roughness: .88, side: T.DoubleSide, map: ribs(), bumpMap: ribs(), bumpScale: .12,
  })
  const band = new T.SkinnedMesh(geometry, material)
  band.name = 'boundNeck'
  band.bind(shirt.skeleton, shirt.bindMatrix)
  band.boundingSphere = shirt.boundingSphere?.clone() ?? null
  band.castShadow = band.receiveShadow = true
  shirt.parent!.add(band)

  if (edge === small) return
  // The cuff turn and the soles occupy isolated parts of the top atlas.
  const dye = new T.Color(colour), fibers = new T.BufferAttribute(new Float32Array(position.count * 3), 3)
  for (let i = 0; i < position.count; i++) {
    const cuff = Math.abs(position.getX(i)) > .25 ? T.MathUtils.smoothstep(uv.getY(i), .754, .764) : 0
    const ink = position.getY(i) < .01 ? .95 : cuff
    fibers.setXYZ(i, 1 + ink * (dye.r - 1), 1 + ink * (dye.g - 1), 1 + ink * (dye.b - 1))
  }
  shirt.geometry.setAttribute('color', fibers)
  const cotton = shirt.material as T.MeshStandardMaterial
  cotton.vertexColors = true
  cotton.needsUpdate = true
}
