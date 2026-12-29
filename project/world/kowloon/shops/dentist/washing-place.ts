import * as T from 'three'
import { paintedMaps } from '../../../../../engine/lazy-maps'
import { fbm, hash, smooth } from '../../../../materials/lattice-noise'
import { wallFinish } from '../../../../materials/wall-finish'

const rim = .16, paving = .1, bed = .006

// P05 notes in docs/textures/pending.md describe a continuous cast rim.
// Keep the footprint fixed and take chips out of the two upper edges only.
function castRim(width: number, depth: number) {
  const positions: number[] = [], uv: number[] = [], colours: number[] = [], indices: number[] = []
  const halfX = width / 2, halfZ = depth / 2
  const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]]
  const profile = [
    [0, paving, .55], [0, .148, .86], [.004, .163, .96], [.014, .17, 1],
    [rim - .014, .17, .94], [rim - .004, .163, .78], [rim, .148, .63],
    [rim, .052, .45], [rim, .025, .29], [rim, bed, .18],
  ]
  const stride = profile.length
  for (let side = 0; side < 4; side++) {
    const [ax, az] = corners[side], [bx, bz] = corners[(side + 1) % 4]
    const count = Math.ceil((side % 2 ? depth : width) / .035)
    for (let i = 0; i < count; i++) {
      const x = ax + (bx - ax) * i / count, z = az + (bz - az) * i / count
      const wear = hash(i, side, 19), stain = hash(i, side, 83)
      for (const [inset, height, shade] of profile) {
        const chip = height > .15 ? .001 * wear + .004 * wear ** 12 : 0
        const inner = inset === rim
        const y = height === .052 || height === .025 ? height + .014 * (stain - .5) : height
        positions.push(x * (halfX - inset), y - chip, z * (halfZ - inset))
        uv.push((x + 1) / 2, (1 - z) / 2)
        const tone = shade * (.88 + .12 * stain)
        colours.push(tone, tone * (inner ? .83 : .98), tone * (inner ? .61 : .94))
      }
    }
  }
  // Join each cross section to the next, including the last corner.
  const total = positions.length / 3
  for (let i = 0; i < total; i += stride) {
    const next = (i + stride) % total
    for (let j = 0; j < stride - 1; j++) {
      const a = i + j, b = next + j
      indices.push(a, a + 1, b, b, a + 1, b + 1)
    }
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geometry.setAttribute('color', new T.Float32BufferAttribute(colours, 3))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  const finish = wallFinish('cement', 91, '#c4bdab', 1.4)
  finish.vertexColors = true
  return new T.Mesh(geometry, finish)
}

// One surface per level. Water darkens the cement and fills its pores.
// Red stores height and green stores roughness in the same linear texture.
function wetConcrete(width: number, depth: number, basin: boolean) {
  const [map, relief] = paintedMaps(2, 512, basin ? 256 : 128, ([paint, detail], w, h, j) => {
    const v = (j + .5) / h, z = (1 - v) * depth
    for (let i = 0; i < w; i++) {
      const u = (i + .5) / w, x = (u - .5) * width
      const grain = hash(i, j, 61)
      const mottling = fbm(u, v, 9, basin ? 5 : 2, 31)
      const grit = fbm(u, v, 48, basin ? 24 : 12, 47, 2)
      const edge = Math.min(width / 2 - Math.abs(x), z, depth - z)
      const slime = basin ? 1 - smooth(.01, .15, edge + .11 * (grit - .5)) : 0
      const splash = .36 - z - Math.abs(x - .15) * .24 + .76 * (mottling - .5) + .18 * (grit - .5)
      const wet = basin ? .6 + .4 * smooth(.32, .53, mottling) : smooth(-.12, .06, splash)
      const pool = smooth(.75, .99, wet)
      const rust = basin ? smooth(.24, .7, mottling + .15 * (grit - .5)) : 0
      const tone = (.8 + .26 * grit + .15 * (grain - .5)) * (1 - .33 * wet)
      const at = 4 * (j * w + i)
      paint[at] = (202 - 35 * rust) * tone * (1 - .72 * slime)
      paint[at + 1] = (194 - 96 * rust) * tone * (1 - .52 * slime)
      paint[at + 2] = (175 - 119 * rust) * tone * (1 - .66 * slime)
      paint[at + 3] = 255
      const ripple = Math.sin(105 * Math.hypot(x - .18, z - .35) + 3 * mottling)
      detail[at] = 128 + (1 - pool) * (100 * (grit - .5) + 75 * (grain - .5)) + (basin ? pool * ripple * 12 : 0)
      detail[at + 1] = 219 - 104 * wet - 93 * pool + 18 * grit
      detail[at + 3] = 255
    }
  })
  map.colorSpace = T.SRGBColorSpace
  for (const layer of [map, relief]) {
    layer.generateMipmaps = true
    layer.minFilter = T.LinearMipmapLinearFilter
    layer.magFilter = T.LinearFilter
    layer.needsUpdate = true
  }
  const surface = new T.MeshStandardMaterial({ map, bumpMap: relief, bumpScale: .004, roughnessMap: relief })
  return new T.Mesh(new T.PlaneGeometry(width, depth).rotateX(-Math.PI / 2), surface)
}

// Street coordinates in metres. The existing lower step hides the bottom of the riser.
export function washingPlace(west: number, east: number, north: number, south: number, end: number, cement: T.Material) {
  const group = new T.Group(), width = east - west, depth = south - north
  const x = (east + west) / 2, z = (north + south) / 2
  const kerb = castRim(width, depth)
  kerb.position.set(x, 0, z)
  const floor = wetConcrete(width - 2 * rim, depth - 2 * rim, true)
  floor.position.set(x, bed, z)
  const apron = wetConcrete(width, end - south, false)
  apron.position.set(x, paving, (south + end) / 2)
  const riser = new T.Mesh(new T.PlaneGeometry(width, paving - .05), cement)
  riser.position.set(x, (paving + .05) / 2, end)
  for (const mesh of [kerb, floor, apron, riser]) {
    mesh.receiveShadow = true
    group.add(mesh)
  }
  return group
}
