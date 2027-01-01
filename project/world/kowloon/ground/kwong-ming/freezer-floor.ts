import * as T from 'three'
import { random } from '../../../../../engine/objects'
import { noise } from '../../../../components/architecture/wall-decay/noise'
import { canvasMap } from '../../../../materials/canvas-map'

// The freezer faces -X. Its front feet are 230 mm from centre along the short axis.
export function freezerShade(width: number, depth: number) {
  const map = canvasMap(256, 256, c => {
    c.scale(256 / width, 256 / depth)
    c.translate(width / 2, depth / 2)
    c.filter = 'blur(10px)'
    c.fillStyle = '#100c08ab'
    c.fillRect(-.268, -.34, .536, .68)
    c.filter = 'none'
    for (const x of [-.23, .23]) for (const z of [-.304, .304]) {
      const shade = c.createRadialGradient(x, z, .03, x, z, .07)
      shade.addColorStop(0, '#080604f0')
      shade.addColorStop(.3, '#08060487')
      shade.addColorStop(1, '#08060400')
      c.fillStyle = shade
      c.fillRect(x - .07, z - .07, .14, .14)
    }
  })
  return new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false })
}

// Condensation beneath the plug. The centre reflects the light, the damp fringe stays dull.
export function freezerWater() {
  const size = 256, r = random(917)
  const surface = new ImageData(size, size)
  // A few separate beads near the outlet and along the leading edge.
  const beads = new Float32Array(size * size).fill(256)
  for (let n = 0; n < 36; n++) {
    const cx = Math.floor(n < 15 ? 206 + r() * 36 : 29 + r() * 58)
    const cy = Math.floor(60 + r() * 134), radius = 1 + r() ** 3 * 4
    for (let y = cy - 6; y <= cy + 6; y++) for (let x = cx - 6; x <= cx + 6; x++) {
      const i = y * size + x
      beads[i] = Math.min(beads[i], Math.hypot(x - cx, (y - cy) * 1.22) - radius)
    }
  }
  const map = canvasMap(size, size, c => {
    const film = c.createImageData(size, size)
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      const i = (y * size + x) * 4
      const fleck = noise(x / 4, y / 4)
      const spread = noise(x / 32, y / 29) * 32 + noise(x / 11, y / 10) * 9 + fleck * 4
      const pool = Math.hypot((x - 135) * .97, y - 129) - 53
      const run = Math.hypot((x - 193) * .88, y - 128) - 5
      const edge = Math.min(Math.min(pool, run) - spread, beads[y * size + x] * 3)
      const wet = 1 - T.MathUtils.smoothstep(edge, -2, 1)
      const damp = 1 - T.MathUtils.smoothstep(edge, 0, 6 + fleck * 12)
      film.data[i] = 43 - wet * 19
      film.data[i + 1] = 35 - wet * 7
      film.data[i + 2] = 23 + wet * 3
      film.data[i + 3] = damp * (46 + r() * 35) + wet * 52
      surface.data[i] = 48 + wet * 140 + fleck * (1 - wet) * 48
      surface.data[i + 1] = 219 - wet * 185 + fleck * 12
      surface.data[i + 3] = 255
    }
    c.putImageData(film, 0, 0)
  })
  const relief = canvasMap(size, size, c => c.putImageData(surface, 0, 0))
  relief.colorSpace = T.NoColorSpace
  for (const layer of [map, relief]) layer.wrapS = layer.wrapT = T.ClampToEdgeWrapping
  return new T.MeshStandardMaterial({
    map, transparent: true, depthWrite: false, roughnessMap: relief, bumpMap: relief, bumpScale: .0007,
  })
}
