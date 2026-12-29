import * as T from 'three'
import { canvasMap } from '../../../../../../materials/canvas-map'
import { fbm, hash, smooth } from '../../../../../../materials/lattice-noise'
import { lightGraphics } from '../../../../../../../engine/quality'

let metal: T.MeshStandardMaterial | undefined

// One seamless sheet around the bore. Pitted patches lose their sheen
// at the same boundaries where the grey coating gives way to oxide.
export function pipeMetal() {
  if (metal) return metal
  const w = lightGraphics ? 64 : 256, h = w * 4
  const relief = new Uint8Array(w * h * 4)
  const map = canvasMap(w, h, c => {
    const pixels = c.createImageData(w, h)
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const u = x / w, v = y / h, i = 4 * (y * w + x)
      const grain = hash(x, y, 771) - .5
      const wash = fbm(u, v, 5, 12, 17)
      const scale = fbm(u, v, 19, 76, 41, 3)
      const pit = smooth(.61, .68, .48 * wash + .52 * scale + .13 * grain)
      const grey = 148 + 98 * wash + 42 * scale + 42 * grain
      pixels.data[i] = grey + pit * (178 + 88 * scale + 42 * grain - grey)
      pixels.data[i + 1] = grey + pit * (42 + 105 * scale + 32 * grain - grey)
      pixels.data[i + 2] = grey + pit * (39 + 53 * scale - grey)
      pixels.data[i + 3] = 255
      relief[i] = 104 + scale * 56 + grain * 29 - pit * 65
      relief[i + 1] = 121 + wash * 80 + pit * 50
      relief[i + 3] = 255
    }
    c.putImageData(pixels, 0, 0)
  })
  const wear = new T.DataTexture(relief, w, h)
  wear.flipY = true
  wear.wrapS = wear.wrapT = T.RepeatWrapping
  wear.generateMipmaps = true
  wear.minFilter = T.LinearMipmapLinearFilter
  wear.magFilter = T.LinearFilter
  wear.needsUpdate = true
  metal = new T.MeshStandardMaterial({
    map, vertexColors: true, metalness: .26, roughnessMap: wear,
    bumpMap: lightGraphics ? null : wear, bumpScale: .00085,
  })
  return metal
}
