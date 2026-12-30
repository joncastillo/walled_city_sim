import * as T from 'three'
import { canvasMap } from '../../../materials/canvas-map'
import { fbm, hash, smooth } from '../../../materials/lattice-noise'

// One strip each for left, right, sill and head. Measure wear in metres from the
// centre of each member so the stains start at the actual fasteners.
const strip = 80, width = strip * 4, height = 1024
export function grilleFinish(h: number, span: number, bolts: number[]) {
  const relief = new ImageData(width, height)
  const map = canvasMap(width, height, c => {
    const paint = c.createImageData(width, height)
    for (let i = 0; i < width; i++) {
      const part = Math.floor(i / strip), upright = part < 2
      const u = (i % strip + .5) / strip, across = (u - .5) * .08
      const edge = 1 - smooth(.002, .009, Math.abs(Math.abs(across) - .015))
      const length = upright ? h : span
      for (let j = 0; j < height; j++) {
        const v = (j + .5) / height, along = (.5 - v) * length
        const grain = hash(i, j, 41)
        const patch = fbm(u, v, 6, Math.round(length * 75), 53 + part)
        const speckle = fbm(u, v, 18, Math.round(length * 225), 68 + part, 2)
        let wet = part === 2 ? .09 : 0
        if (upright) {
          wet = .09 * (1 - smooth(0, .16, along + h / 2))
          for (const y of bolts) {
            const down = y - along
            wet += .34 * (1 - smooth(.005, .012, Math.hypot(across, down)))
            if (down <= 0 || down > .095) continue
            const drift = across + (patch - .5) * .008
            wet += .21 * (1 - down / .095) * (1 - smooth(0, .006, Math.abs(drift)))
          }
        }
        // A narrow lip of faded paint stands above the pitted oxide.
        const loss = patch * .62 + speckle * .28 + grain * .1 + edge * .12 + wet
        const rust = smooth(.692, .73, loss)
        const lip = smooth(.65, .69, loss) * (1 - rust)
        const grey = 26 + patch * 27 + grain * 12 + lip * 48 + edge * 12
        const scale = .46 + speckle * .62 + grain * .36
        const k = (j * width + i) * 4
        paint.data[k] = grey * (1 - rust) + 122 * scale * rust
        paint.data[k + 1] = grey * (1 - rust) + 60 * scale * rust
        paint.data[k + 2] = (grey - 4) * (1 - rust) + 28 * scale * rust
        paint.data[k + 3] = 255
        const depth = 146 + lip * 65 - rust * 87 + (grain - .5) * (18 + rust * 97)
        relief.data[k] = relief.data[k + 1] = relief.data[k + 2] = depth
        relief.data[k + 3] = 255
      }
    }
    c.putImageData(paint, 0, 0)
  }, false, 512)
  const bumpMap = canvasMap(width, height, c => c.putImageData(relief, 0, 0), false, 512)
  bumpMap.colorSpace = T.NoColorSpace
  return new T.MeshStandardMaterial({ map, bumpMap, bumpScale: .7, roughness: .78, metalness: .18 })
}

// Project across the rounded front, with a margin between strips for filtering.
export function frameUV(g: T.BufferGeometry, part: number, length: number) {
  const { position, uv } = g.attributes
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i), y = position.getY(i)
    const across = part < 2 ? x : y, along = part < 2 ? y : x
    const side = (.011 - position.getZ(i)) * T.MathUtils.clamp(across / .009, -1, 1)
    uv.setXY(i, (part + .5 + (across + side) / .08) / 4, .5 + along / length)
  }
}
