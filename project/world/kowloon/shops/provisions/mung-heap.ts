import * as T from 'three'
import { random } from '../../../../../engine/objects'
import { lightGraphics } from '../../../../../engine/quality'
import { canvasMap } from '../../../../materials/canvas-map'
import { mungSeeds } from './mung-spill'

// Metres above the sack base. The far shoulder is higher than the scooped side.
function height(x: number, z: number) {
  const d = (x * x + (z / .9) ** 2) / .1 ** 2
  return .257 - .017 * d - .018 * z + .0008 * Math.sin(93 * x) * Math.cos(81 * z)
}

// Only the shaded layer glimpsed through the gaps needs a continuous surface.
function lowerLayer() {
  const r = random(891)
  const map = canvasMap(512, 512, c => {
    c.fillStyle = '#242508'
    c.fillRect(0, 0, 512, 512)
    for (let i = 0; i < 3600; i++) {
      const x = r() * 512, y = r() * 512
      const shade = c.createRadialGradient(x, y, 0, x, y, 7)
      shade.addColorStop(0, i % 3 ? '#69742d' : '#555d20')
      shade.addColorStop(1, '#292c0b')
      c.fillStyle = shade
      c.beginPath()
      c.ellipse(x, y, 6.6, 5, r() * Math.PI, 0, Math.PI * 2)
      c.fill()
    }
  })
  const bed = new T.RingGeometry(0, .101, 64, 18)
  bed.rotateX(-Math.PI / 2)
  const p = bed.attributes.position
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i) * .9
    p.setXYZ(i, x, height(x, z), z)
  }
  bed.computeVertexNormals()
  return new T.Mesh(bed, new T.MeshStandardMaterial({ map, roughness: .88 }))
}

export function mungHeap() {
  const group = new T.Group(), r = random(5812)
  const seeds = lightGraphics ? mungSeeds(960, 6, 4) : mungSeeds(960, 10, 6)
  const piece = new T.Object3D()
  const tone = new T.Color()
  const skins = ['#e0deaf', '#b7c797', '#fffad6', '#ccc682', '#f2dfac']
  let count = 0
  // Try the larger seeds first, then let smaller ones settle in the gaps.
  // Each cell is wider than a seed, so only its eight neighbours can also touch.
  const cells = new Map<number, { x: number, z: number, radius: number }[]>()
  function reserve(x: number, z: number, radius: number) {
    const key = Math.floor(x / .006) + 40 * Math.floor(z / .006)
    for (let row = -40; row <= 40; row += 40) {
      for (let col = -1; col <= 1; col++) {
        const nearby = cells.get(key + row + col)
        if (nearby?.some(s => (x - s.x) ** 2 + (z - s.z) ** 2 < (radius + s.radius + .00004) ** 2)) return false
      }
    }
    if (!cells.has(key)) cells.set(key, [])
    cells.get(key)!.push({ x, z, radius })
    return true
  }
  for (let i = 0; i < 12000 && count < seeds.instanceMatrix.count; i++) {
    const x = .196 * (r() - .5), z = .1764 * (r() - .5)
    if (x * x + (z / .9) ** 2 > .098 ** 2 || Math.hypot(x + .055, z + .02) < .0066) continue
    const radius = .00225 + .0003 * r() + .00025 * (1 - i / 12000)
    if (!reserve(x, z, radius)) continue
    piece.scale.set(radius, radius * .76, radius * .79)
    piece.rotation.set(r() * 6.28, r() * 6.28, r() - .5, 'YXZ')
    piece.position.set(x, height(x, z) + radius * .98 + r() * .00016, z)
    piece.updateMatrix()
    seeds.setMatrixAt(count, piece.matrix)
    // Light falls off under the bowl and near the turned cuff.
    const along = .796 * (x - .03) - .605 * (z - .02)
    const across = .605 * (x - .03) + .796 * (z - .02)
    const cover = Math.exp(-((along / .034) ** 4 + (across / .021) ** 2))
    const edge = (x * x + (z / .9) ** 2) / .098 ** 2
    tone.set(skins[Math.floor(r() * skins.length)])
    seeds.setColorAt(count++, tone.multiplyScalar(1 - .56 * cover - .32 * edge ** 6))
  }
  seeds.count = count
  group.add(lowerLayer(), seeds)
  return group
}
