import * as T from 'three'
import { random } from '../../../../../../engine/objects'
import { tier } from '../../../../../../engine/quality'
import { canvasMap } from '../../../../../../materials/canvas-map'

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
      c.fillStyle = tier === 'low' ? '#332f24da' : '#40372899'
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
  return new T.MeshStandardMaterial({ map, roughness: .84, vertexColors: true })
}

// The box keeps its lightmap receiver. Cut it back to the two seams so
// the grooved strip owns the top edge, with no hidden face below it.
export function streetNosing(step: T.BoxGeometry, seed: number) {
  const { position, normal, uv } = step.attributes
  const { width, depth } = step.parameters
  const front = width / 2
  for (let i = 0; i < position.count; i++) {
    if (position.getX(i) < 0 || position.getY(i) < 0) continue
    if (normal.getY(i) > .5) {
      position.setX(i, front - inset)
      // Stop at the last mosaic course. The grooves now have their own profile.
      uv.setY(i, 1 - (256 * (seed % 4) + 118) / 1024)
    } else if (normal.getX(i) > .5) position.setY(i, position.getY(i) - drop)
  }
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

  // A chipped section cuts through the grooves and leaves coarser aggregate.
  const section = [[-inset, 0, .88]]
  if (!low) for (let i = 0; i < 4; i++) {
    const x = -.036 + i * .009
    section.push([x - .002, 0, 1.13], [x, -.002, .22], [x + .002, 0, 1.28])
  }
  section.push([.001, 0, 1.39], [.007, -.002, 1.15], [.009, -.009, .94],
    [.007, -.015, .85], [0, -drop, .75])
  const n = section.length
  let last = -Infinity
  for (const z of samples) {
    if (z - last < .0005) continue
    last = z
    // Break the rolled edge back to irregular planes of exposed bedding.
    const gouge = Math.max(0, ...chips.map(c => c.depth * (1 - Math.abs(z - c.z) / c.reach)))
    const chip = Math.min(1, Math.sqrt(gouge) * (.66 + .63 * r()))
    const margin = Math.max(0, (Math.abs(z) - width * .41) / (width * .09))
    const grain = .85 + r() * .3 - margin * .22
    const base = points.length / 3
    for (const [i, [x, y, tint]] of section.entries()) {
      const weight = (x + inset) / (inset + .009)
      const cut = chip * weight
      const broken = cut * (1 + y / drop)
      points.push(x - .039 * broken, y - .015 * broken, z)
      const exposed = Math.min(1, 2 * cut)
      const tone = grain * (tint * (1 - exposed) + exposed * (.09 + .6 * r()))
      colors.push(tone, tone * 1.02, tone * 1.08)
      const across = x < .005 && y > -.003 ? x + inset : .052 - y
      uv.push(.5 + (seed % 2 ? z : -z) / width, 1 - (64 * (seed % 4) + 4 + 800 * across) / 256)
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
