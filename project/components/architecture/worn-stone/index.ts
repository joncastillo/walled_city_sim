import * as T from 'three'
import { random } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

// Old concrete underfoot: blotched, pitted and gritty, wet in the hollows, with an optional crack (moma96).
// `crack` is a line across the picture in shares of its width and height.
export function wornConcrete(seed: number, base: string, crack?: [number, number][]) {
  const size = 512
  const blot = (c: CanvasRenderingContext2D, x: number, y: number, radius: number, colour: string) => {
    const fade = c.createRadialGradient(x, y, 0, x, y, radius)
    fade.addColorStop(0, `rgba(${colour},.5)`); fade.addColorStop(1, `rgba(${colour},0)`)
    c.fillStyle = fade; c.fillRect(x - radius, y - radius, radius * 2, radius * 2)
  }
  const split = (c: CanvasRenderingContext2D, q: () => number) => {
    if (!crack) return
    const path = crack.flatMap(([x, y], i) => {
      if (!i) return [[x * size, y * size]]
      const [px, py] = crack[i - 1]
      return Array.from({ length: 9 }, (_, k) => {
        const t = (k + 1) / 9, jag = k < 8 ? 1 : 0
        return [(px + (x - px) * t) * size + (q() - .5) * 12 * jag, (py + (y - py) * t) * size + (q() - .5) * 18 * jag]
      })
    })
    c.lineCap = 'round'
    for (const [lift, colour, wide] of [[2, 'rgba(160,154,138,.3)', 2], [0, '#0b0a08', 2]] as const) {
      c.strokeStyle = colour
      for (let i = 1; i < path.length; i++) {
        c.lineWidth = wide + (lift ? 0 : 5 * Math.sin(i / path.length * Math.PI) * (.5 + q() * .5))
        c.beginPath(); c.moveTo(path[i - 1][0], path[i - 1][1] + lift); c.lineTo(path[i][0], path[i][1] + lift); c.stroke()
      }
    }
  }
  const map = canvasMap(size, size, c => {
    const q = random(seed)
    c.fillStyle = base; c.fillRect(0, 0, size, size)
    for (let i = 0; i < 150; i++) blot(c, q() * size, q() * size, 8 + q() * q() * 90, ['20,18,14', '160,152,132', '70,58,40', '24,26,24'][i % 4])
    // Grit and aggregate, then pits: a dark hollow with a light lower lip.
    for (let i = 0; i < 9000; i++) {
      c.fillStyle = i % 3 ? 'rgba(16,14,12,.45)' : 'rgba(150,144,128,.22)'
      c.fillRect(q() * size, q() * size, 1 + q() * 2, 1 + q() * 2)
    }
    for (let i = 0; i < 260; i++) {
      const x = q() * size, y = q() * size, r = .8 + q() * q() * q() * 8
      c.fillStyle = 'rgba(170,164,148,.3)'; c.beginPath(); c.ellipse(x, y + r * .5, r, r * .7, 0, 0, 7); c.fill()
      c.fillStyle = 'rgba(14,12,10,.75)'; c.beginPath(); c.ellipse(x, y, r, r * .7, q() * 3, 0, 7); c.fill()
    }
    split(c, random(seed + 1))
  })
  // Water lies in patches and shines; the rest is matt.
  const wet = canvasMap(256, 256, c => {
    const q = random(seed + 2)
    c.fillStyle = '#c8c8c8'; c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 26; i++) blot(c, q() * 256, q() * 256, 14 + q() * 52, '20,20,20')
  })
  wet.colorSpace = T.NoColorSpace
  for (const texture of [map, wet]) texture.wrapS = texture.wrapT = T.RepeatWrapping
  return new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 2.4, roughness: .62, roughnessMap: wet, metalness: .1 })
}

// A block of worn stone or concrete with round, chipped arrises, centred on the origin.
// Give `round` less than half the thinnest side, and more `segments` along a long one.
export function wornBlock(width: number, height: number, depth: number, material: T.Material, seed: number, chip = .012,
  segments: [number, number, number] = [14, 6, 14], round = .014) {
  const r = random(seed)
  const geometry = new T.BoxGeometry(width, height, depth, ...segments), p = geometry.attributes.position, uv = geometry.attributes.uv
  const half = [width / 2, height / 2, depth / 2]
  const bites = Array.from({ length: 9 }, () => ({ at: half.map(h => (r() < .5 ? -h : h) * (r() < .7 ? 1 : r())), size: .03 + r() * .06 }))
  const v = new T.Vector3()
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i)
    const at = v.toArray()
    // Rounded arrises: pull each point onto a box with a small radius, then knock pieces out.
    const core = at.map((n, a) => T.MathUtils.clamp(n, -half[a] + round, half[a] - round))
    const out = new T.Vector3(...at.map((n, a) => n - core[a]) as [number, number, number])
    if (out.length() > round) out.setLength(round)
    v.set(core[0] + out.x, core[1] + out.y, core[2] + out.z)
    let bite = 0
    for (const b of bites) bite = Math.max(bite, chip * Math.max(0, 1 - Math.hypot(...at.map((n, a) => n - b.at[a])) / b.size))
    // Points that share a place move together, so the block stays closed.
    const lump = (k: number) => Math.sin(at[0] * k + at[1] * k * 1.7 + at[2] * k * 2.3) * Math.min(.002, round / 6)
    v.x += lump(71) - Math.sign(at[0]) * bite; v.y += lump(53) - Math.sign(at[1]) * bite; v.z += lump(89) - Math.sign(at[2]) * bite
    p.setXYZ(i, v.x, v.y, v.z)
    // The picture is laid by size, so small and large faces wear alike.
    const n = geometry.attributes.normal, side = Math.abs(n.getX(i)) > .5 ? [at[2], at[1]] : Math.abs(n.getY(i)) > .5 ? [at[0], at[2]] : [at[0], at[1]]
    uv.setXY(i, side[0] * 1.6 + seed * .13, side[1] * 1.6 + seed * .29)
  }
  geometry.computeVertexNormals()
  return new T.Mesh(geometry, material)
}
