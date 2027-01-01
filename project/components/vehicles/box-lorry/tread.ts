import * as T from 'three'
import { random } from '../../../../engine/objects'
import { lightGraphics } from '../../../../engine/quality'
import { canvasMap } from '../../../materials/canvas-map'

// Follow the section in model/wheels.py. Across the crown use half-widths, then
// turn down the sidewall so the moulded ribs don't fold back over the tread.
function tyreUVs(geometry: T.BufferGeometry) {
  const p = geometry.getAttribute('position')
  const uv = new T.BufferAttribute(new Float32Array(2 * p.count), 2)
  for (let i = 0; i < p.count; i++) {
    const front = p.getX(i) > 0
    const x = p.getX(i) - (front ? 1.86 : -1.5)
    const radius = Math.hypot(x, p.getY(i) - .385)
    const z = Math.abs(p.getZ(i))
    const centre = front ? .835 : z < .745 ? .63 : .86
    const h = (z - centre) / (front ? .1075 : .1)
    const section = Math.abs(h) >= .81 || radius < .37 ? .82 + (.381 - radius) * 10 : Math.abs(h)
    // Fold at the front and back vertices of the lathe, with six repeats per half turn.
    const u = Math.acos(T.MathUtils.clamp(x / radius, -1, 1)) * 6 / Math.PI
    uv.setXY(i, u, .5 + Math.sign(h) * section / 4.8)
  }
  geometry.setAttribute('uv', uv)
}

// Dust catches on the running faces. The three deep grooves stay dark, with
// narrower staggered cuts across the shoulders and a scuffed band on the wall.
function treadMap() {
  const noise = random(714)
  const smooth = T.MathUtils.smoothstep
  return canvasMap(256, 512, c => {
    const pixels = c.createImageData(256, 512)
    for (let y = 0; y < 512; y++) {
      const across = (y - 255.5) * 4.8 / 512
      const d = Math.abs(across)
      const groove = Math.min(d, Math.abs(d - .32) * .75)
      const rib = smooth(groove, .032, .068)
      const shoulder = smooth(d, .39, .44) * (1 - smooth(d, .94, 1.04))
      const wall = smooth(d, .83, 1.14)
      for (let x = 0; x < 256; x++) {
        const phase = (x + .5) / 64 + (across < 0 ? .5 : 0)
        const width = .055 + .034 * smooth(d, .5, .92)
        const cut = 1 - smooth(Math.abs(phase - Math.round(phase)), width * .4, width)
        const land = rib * (1 - shoulder * cut)
        const scuff = Math.sin(x * Math.PI / 64 + d * 9) * 7 + Math.sin(d * 170) * 3
        const side = 151 + scuff + 35 * (1 - smooth(Math.abs(d - 1.2), 0, .06)) - 50 * smooth(d, 1.9, 2.14)
        const value = (86 + 143 * land) * (1 - wall) + side * wall + (noise() - .5) * 24
        const i = (y * 256 + x) * 4
        pixels.data[i] = pixels.data[i + 1] = pixels.data[i + 2] = value
        pixels.data[i + 3] = 255
      }
    }
    c.putImageData(pixels, 0, 0)
  })
}

export function dressTyres(geometry: T.BufferGeometry, rubber: T.MeshStandardMaterial) {
  tyreUVs(geometry)
  if (rubber.map) return
  rubber.color.multiplyScalar(2)
  rubber.map = treadMap()
  if (!lightGraphics) {
    rubber.bumpMap = rubber.map
    rubber.bumpScale = .002
  }
}
