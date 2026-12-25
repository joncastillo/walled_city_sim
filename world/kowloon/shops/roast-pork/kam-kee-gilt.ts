import * as T from 'three'
import { stackLetters } from '../../../../components/signs/raised-letters'
import { lightGraphics } from '../../../../engine/quality'
import { canvasMap } from '../../../../materials/canvas-map'
import { onceLoaded } from '../../../../materials/painted'

// How far the gilded work stands off the lacquer.
export const giltDepth = .007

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
      c.putImageData(pixels, 0, 0)
      cut.needsUpdate = true
    })
  }, true)
  // A mask is read as plain numbers, not as a colour.
  cut.colorSpace = T.NoColorSpace
  cut.anisotropy = 8
  const skin = { map: painting, alphaMap: cut, alphaTest: .5, emissiveMap: painting, metalness: .4 }
  // 'glow' is the face's own emissive colour, so the gilding takes the same lamp light as its lacquer.
  return (face: T.Mesh) => {
    const { emissive } = face.material as T.MeshStandardMaterial
    // The carved sides catch less light than the burnished tops.
    const edge = new T.MeshStandardMaterial({ ...skin, emissive, color: '#80683c', roughness: .5 })
    const leaf = new T.MeshStandardMaterial({ ...skin, emissive, roughness: .28, envMapIntensity: .9 })
    return stackLetters(face, giltDepth, 5, edge, leaf)
  }
}
