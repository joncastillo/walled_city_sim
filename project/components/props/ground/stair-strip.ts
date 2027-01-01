import { Float32BufferAttribute, MathUtils, PlaneGeometry } from 'three'
import { random } from '../../../../engine/objects'

// Three flutes in cast stone. The shoulder wears away first, leaving a shallow
// trough underfoot and a darker, rougher channel near the ends.
export function paintStrip(
  c: CanvasRenderingContext2D, top: number, rows: number, seed: number, relief?: CanvasRenderingContext2D
) {
  const w = c.canvas.width, r = random(seed + 5)
  const stone = c.createImageData(w, rows), depth = relief?.createImageData(w, rows)
  const path = w * (.42 + r() * .16)
  const smooth = MathUtils.smoothstep
  const chips = Array.from({ length: 3 }, () => {
    const cut = new Float32Array(w)
    for (let i = 0; i < w / 65; i++) {
      const centre = r() * w, radius = 2 + 16 * r() ** 2
      for (let x = Math.max(0, Math.floor(centre - radius)); x < Math.min(w, centre + radius); x++) {
        cut[x] = Math.max(cut[x], (1 - Math.abs(centre - x) / radius) * (.6 + r() * .4))
      }
    }
    return cut
  })
  for (let x = 0; x < w; x++) {
    const worn = 1 - smooth(Math.abs(x - path) / w, .02, .32)
    const stain = Math.sin(x * .027 + seed) * Math.sin(x * .061) * 14
    for (let y = 0; y < rows; y++) {
      const i = 4 * (y * w + x)
      const row = MathUtils.clamp(Math.round((y - 15) / 19), 0, 2)
      const chip = chips[row][x]
      const offset = y - 15 - row * 19 + .46 * Math.sin(x * .047 + row) + (r() - .5) * .65
      const distance = Math.abs(offset) - chip * 4
      const groove = 1 - smooth(distance, 1, 5.5 + worn)
      const bevel = Math.sign(offset) * (1 - smooth(Math.abs(distance - 4), 0, 2.5))
      const grit = (r() - .5) * 24 + (r() < .04 ? (r() - .5) * 100 : 0)
      const seam = 1 - smooth(y, 0, 4)
      const shade = 127 + worn * 36 + stain + grit - seam * 61 - groove * (76 - worn * 26) + bevel * 28
      stone.data[i] = shade
      stone.data[i + 1] = shade * .95
      stone.data[i + 2] = shade * .82
      stone.data[i + 3] = 255
      if (depth) {
        depth.data[i] = 196 - groove * (158 - worn * 53) - seam * 140 + grit * .45
        depth.data[i + 1] = 185 - worn * 73 + groove * 91 + grit
        depth.data[i + 3] = 255
      }
    }
  }
  c.putImageData(stone, 0, top)
  if (depth) relief?.putImageData(depth, 0, top)
}

// The visible return only. The first and last rows meet the tread and riser
// at their edges. Keeping the back open leaves the concrete core clear.
export function stairLip(wide: number, seed: number) {
  const r = random(seed + 43)
  const count = Math.ceil(wide / .009)
  const profile = [[0, 2], [2.8, 1.6], [5, .3], [6.6, -2], [7, -5], [7, -13], [6, -16], [4, -17.6], [2, -18]]
  const geo = new PlaneGeometry(wide, .02, count, profile.length - 1)
  const pos = geo.attributes.position, uv = geo.attributes.uv
  const colours: number[] = []
  const path = .42 + r() * .16
  for (let x = 0; x <= count; x++) {
    const wear = 1 - MathUtils.smoothstep(Math.abs(x / count - path), .02, .34)
    const knock = r() ** 14 * 2.2
    for (const [row, [z, y]] of profile.entries()) {
      const i = row * (count + 1) + x
      const cut = row > 0 && row < 7 ? (knock + .42 * r() + wear * .55) * Math.min(1, z / 6) : 0
      pos.setXYZ(i, pos.getX(i), (y - (row < 4 ? cut * .55 : 0)) / 1000, (z - cut) / 1000)
      uv.setXY(i, x / count * wide * 10, 1 - row * .026)
      const tone = (.87 + .42 * wear + r() * .17 - cut * .17) * (row > 5 ? .66 : 1)
      colours.push(tone, tone, tone)
    }
  }
  geo.setAttribute('color', new Float32BufferAttribute(colours, 3))
  geo.computeVertexNormals()
  return geo
}
