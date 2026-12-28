import * as T from 'three'
import { random } from '../../../../../../../engine/objects'
import { tier } from '../../../../../../../engine/quality'
import { canvasMap } from '../../../../../../materials/canvas-map'
import { streetTileUV } from './entry-mosaic'

// P38 and P22 show a pale grooved strip between the square mosaic and
// the rounded front. Dimensions in metres are inferred.
const inset = .046, drop = .018

// Four bands of fine aggregate shared by this flight. Grime collects
// at the ends. The scored lines stay visible on the simpler Low profile.
export function streetEdge() {
  const map = canvasMap(1024, 256, c => {
    const r = random(732)
    const image = c.createImageData(1024, 256)
    for (let y = 0; y < 256; y++) for (let x = 0; x < 1024; x++) {
      const edge = Math.min(x, 1023 - x)
      const dust = Math.max(0, 1 - edge / (85 + 20 * Math.sin(.15 * y)))
      const stone = r(), grit = stone < .06 ? -75 : stone > .92 ? 40 : r() * 55 - 28
      const offset = (y * 1024 + x) * 4
      const value = 207 + grit - dust * (60 + r() * 70)
      image.data[offset] = value
      image.data[offset + 1] = value - 4
      image.data[offset + 2] = value - 16
      image.data[offset + 3] = 255
    }
    c.putImageData(image, 0, 0)
    for (let i = 0; i < 1650; i++) {
      c.fillStyle = r() > .4 ? '#302b2066' : '#f6f4ea99'
      c.fillRect(1024 * r(), 256 * r(), 1 + r() * 5, 1 + r() * 3)
    }
    for (let i = 0; i < 4; i++) for (let k = 0; k < 4; k++) {
      const y = i * 64 + 10.6 + k * 7.2
      c.fillStyle = tier === 'low' ? '#332f24da' : '#40372832'
      c.fillRect(0, y, 1024, 2.6)
      // Fine grit packs into the channels, especially beyond the walking line.
      for (let j = 0; j < 60; j++) {
        const side = r() < .5 ? 0 : 1
        const x = 1024 * side + (1 - 2 * side) * 515 * r() ** 2
        c.fillStyle = j % 4 ? '#28271ed4' : '#d1bda77d'
        c.fillRect(x, y - 1 + 2 * r(), 2 + 21 * r(), 1 + 2 * r())
      }
    }
  })
  if (tier === 'low') return new T.MeshStandardMaterial({ map, roughness: .84, vertexColors: true })

  // Red holds grain height and green holds roughness. Shoes polish the
  // shoulders of the grooves but leave the channels and returns rough.
  const relief = canvasMap(1024, 256, c => {
    const r = random(1206)
    const image = c.createImageData(1024, 256)
    for (let y = 0; y < 256; y++) {
      const row = y % 64 + .5
      const groove = Math.round((row - 12) / 7.2)
      const channel = groove >= 0 && groove < 4 && Math.abs(row - 12 - groove * 7.2) < 1.25
      const crown = channel ? 0 : T.MathUtils.smoothstep(row, 4, 15) * (1 - T.MathUtils.smoothstep(row, 42, 55))
      const centre = 512 + 47 * Math.sin(Math.floor(y / 64) * 4)
      for (let x = 0; x < 1024; x++) {
        const path = Math.abs(x - centre) + 17 * Math.sin(x * .05 + y * .12)
        const polish = crown * (1 - T.MathUtils.smoothstep(path, 80, 385))
        const grit = r() < .035 ? -85 : r() * 52 - 26
        const offset = (y * 1024 + x) * 4
        image.data[offset] = 128 + grit * (1 - .65 * polish)
        image.data[offset + 1] = 226 - 94 * polish - grit * .28
        image.data[offset + 3] = 255
      }
    }
    c.putImageData(image, 0, 0)
  })
  relief.colorSpace = T.NoColorSpace
  return new T.MeshStandardMaterial({
    map, bumpMap: relief, bumpScale: .24, roughnessMap: relief, vertexColors: true,
  })
}

// The box keeps its lightmap receiver. Cut it back to the two seams so
// the grooved strip owns the top edge, with no hidden face below it.
export function streetNosing(step: T.BoxGeometry, seed: number) {
  const { position, normal } = step.attributes
  const { width, depth } = step.parameters
  const front = width / 2
  for (let i = 0; i < position.count; i++) {
    if (position.getX(i) < 0 || position.getY(i) < 0) continue
    if (normal.getY(i) > .5) position.setX(i, front - inset)
    else if (normal.getX(i) > .5) position.setY(i, position.getY(i) - drop)
  }
  streetTileUV(step, seed, drop)
  return strip(depth, seed)
}

function strip(width: number, seed: number) {
  const r = random(7413 + seed * 67)
  const low = tier === 'low'
  const count = low ? 9 : 14
  const points: number[] = [], colors: number[] = [], faces: number[] = []
  const uv: number[] = []
  const chips = Array.from({ length: 2 + seed % 3 }, () => ({
    z: (r() - .5) * (width - .08), reach: .008 + r() * .029, depth: .32 + .67 * r(),
  }))
  // The outer corner is particularly broken on the first tread in P38.
  if (seed < 3 || seed % 5 === 0) {
    const reach = seed === 0 ? .107 : .031 + .026 * r()
    chips.push({ z: -width / 2, reach, depth: 1 })
    chips.push({ z: -width / 2 + reach * .54, reach: reach * .38, depth: .91 })
  }
  const samples = Array.from({ length: count + 1 }, (_, i) => width * (i / count - .5))
  for (const { z, reach } of chips) {
    for (const t of (low ? [-1, 0, 1] : [-1, -.64, -.31, 0, .22, .75, 1])) {
      samples.push(T.MathUtils.clamp(z + t * reach, -width / 2, width / 2))
    }
  }
  samples.sort((a, b) => a - b)

  // Distance around the roll keeps the aggregate at the same scale as
  // the top. Both the full and simplified sections end at the riser.
  const section = [[-inset, 0, .88, 0]]
  if (!low) for (let i = 0; i < 4; i++) {
    const x = -.036 + i * .009
    section.push([x - .002, 0, 1.04, inset + x - .002], [x, -.002, .42, inset + x],
      [x + .002, 0, 1.07, inset + x + .002])
  }
  const radius = drop / 2, segments = low ? 4 : 8
  const length = inset + Math.PI * radius
  for (let i = 0; i <= segments; i++) {
    const angle = Math.PI * i / segments
    section.push([i === segments ? 0 : radius * Math.sin(angle), radius * (Math.cos(angle) - 1),
      1.03 - .24 * i / segments, inset + radius * angle])
  }

  const n = section.length
  let last = -Infinity
  for (const z of samples) {
    if (z - last < .0005 || (z < width / 2 && width / 2 - z < .0005)) continue
    last = z
    const gouge = Math.max(0, ...chips.map(c => c.depth * (1 - Math.abs(z - c.z) / c.reach)))
    const chip = Math.min(1, Math.sqrt(gouge) * (.72 + .52 * r()))
    const margin = T.MathUtils.smoothstep(Math.abs(z) / width, .39, .5)
    const grain = .96 + r() * .08 - margin * .16
    const wear = (1 - margin) * (.0004 + .0006 * r())
    const base = points.length / 3
    for (const [i, [x, y, tint, across]] of section.entries()) {
      // Break back to a sloping facet. The grooves fade out on the
      // fracture instead of being squeezed into the damaged corner.
      const start = inset - .036 * chip
      const t = Math.max(0, (across - start) / (length - start))
      const broken = chip * T.MathUtils.smoothstep(across, start, start + .008)
      const roll = T.MathUtils.smoothstep(across, .022, inset) * (length - across) / (length - inset)
      const px = T.MathUtils.lerp(x, (start - inset) * (1 - t), broken)
      const py = T.MathUtils.lerp(y - wear * roll, -drop * t, broken)
      points.push(px, py, z)
      const tone = grain * T.MathUtils.lerp(tint, .38 + .48 * r(), broken)
      colors.push(tone, tone * 1.02, tone * 1.08)
      const u = .5 + (Math.floor(seed / 4) % 2 ? z : -z) / width
      uv.push(u, 1 - (64 * (seed % 4) + 4 + 800 * across) / 256)
      if (base && i < n - 1) {
        const p = base + i
        faces.push(p - n, p, p + 1, p - n, p + 1, p - n + 1)
      }
    }
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geometry.setIndex(faces)
  geometry.computeVertexNormals()
  return geometry
}
