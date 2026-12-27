import * as T from 'three'
import { stackLetters } from '../../../../components/signs/raised-letters'
import { lightGraphics } from '../../../../../engine/quality'
import { canvasMap } from '../../../../materials/canvas-map'
import { onceLoaded } from '../../../../materials/painted'
import { leafSquares } from './kam-kee-finish'

// How far the gilded work stands off the lacquer.
export const giltDepth = .007

// Blur the mask's grey, along the rows and then down the columns. Its soft edge is what rounds the letters:
// each higher layer is cut at a higher grey, so it stands a little inside the one below.
function soften(d: Uint8ClampedArray, w: number, h: number, reach: number) {
  const line = new Float32Array(Math.max(w, h))
  for (const [count, length, next, step] of [[h, w, w, 1], [w, h, 1, w]]) for (let n = 0; n < count; n++) {
    for (let i = 0; i < length; i++) line[i] = d[(n * next + i * step) * 4]
    for (let i = 0; i < length; i++) {
      let sum = 0
      for (let k = -reach; k <= reach; k++) sum += line[Math.max(0, Math.min(length - 1, i + k))]
      const at = (n * next + i * step) * 4
      d[at] = d[at + 1] = d[at + 2] = sum / (reach * 2 + 1)
    }
  }
}

// The raised gilding on the board's faces. Its outline is cut from the painting itself: red lacquer has little
// green in it, gold leaf has much more, so the characters and fillets stand up exactly where they are painted.
export function giltRelief(painting: T.Texture) {
  const w = lightGraphics ? 768 : 1536, h = lightGraphics ? 186 : 372
  // Black cuts everything away until the painting arrives. The size stays fixed, so the upload can be replaced.
  const cut = canvasMap(w, h, c => {
    c.fillStyle = '#000'
    c.fillRect(0, 0, w, h)
    onceLoaded('kamkeeboard', image => {
      c.drawImage(image, 0, 0, w, h)
      const pixels = c.getImageData(0, 0, w, h), d = pixels.data
      for (let i = 0; i < d.length; i += 4)
        d[i] = d[i + 1] = d[i + 2] = Math.max(0, Math.min(255, (d[i + 1] - 92) * 6 + 128))
      soften(d, w, h, Math.round(w / 400))
      c.putImageData(pixels, 0, 0)
      cut.needsUpdate = true
    })
  }, true)
  // A mask is read as plain numbers, not as a colour.
  cut.colorSpace = T.NoColorSpace
  cut.anisotropy = 8
  const squares = leafSquares()
  const skin = { map: painting, alphaMap: cut, emissiveMap: painting, metalness: .5 }
  // 'glow' is the face's own emissive colour, so the gilding takes the same lamp light as its lacquer.
  return (face: T.Mesh) => {
    const { emissive } = face.material as T.MeshStandardMaterial
    // The carved sides catch less light than the burnished tops.
    const edge = new T.MeshStandardMaterial({ ...skin, emissive, color: '#8f7444', roughness: .46 })
    const leaf = new T.MeshStandardMaterial({ ...skin, emissive, roughness: .42, roughnessMap: squares, bumpMap: squares, bumpScale: .25, envMapIntensity: .9 })
    const layers = 6, made = stackLetters(face, giltDepth, layers, edge, leaf)
    made.children.forEach((child, i) => {
      const part = child as T.Mesh, material = (part.material as T.Material).clone()
      material.alphaTest = .14 + .58 * (i / (layers - 1)) ** 1.6
      part.material = material
    })
    return made
  }
}
