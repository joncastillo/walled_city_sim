import * as T from 'three'

// Cut acrylic characters standing off their board. face is a board already painted with red characters on a pale
// ground; the red is lifted out of its picture and stacked in thin layers over it, dark at the cut edges and glossy
// on the face, so the letters have thickness and catch the light. Works on whatever lettering the board carries.
export function raisedLetters(face: T.Mesh, depth = .012, layers = 6) {
  const map = (face.material as T.MeshStandardMaterial).map!
  const image = map.image as HTMLImageElement | ImageBitmap
  const canvas = document.createElement('canvas')
  // Twice the painting's size, so the cut edges stay smooth close up.
  canvas.width = image.width * 2
  canvas.height = image.height * 2
  const c = canvas.getContext('2d', { willReadFrequently: true })!
  c.drawImage(image, 0, 0, canvas.width, canvas.height)
  const pixels = c.getImageData(0, 0, canvas.width, canvas.height), d = pixels.data
  for (let i = 0; i < d.length; i += 4) {
    // A soft step round the threshold, not a hard one: the filtered edge of the mask then cuts cleanly.
    const redness = d[i] - Math.max(d[i + 1], d[i + 2])
    d[i] = d[i + 1] = d[i + 2] = Math.max(0, Math.min(255, (redness - 50) * 6 + 128))
  }
  c.putImageData(pixels, 0, 0)
  const cut = new T.CanvasTexture(canvas)
  cut.flipY = map.flipY
  cut.wrapS = map.wrapS
  cut.wrapT = map.wrapT
  cut.anisotropy = 8
  const edge = new T.MeshStandardMaterial({ color: '#4c0b08', alphaMap: cut, alphaTest: .5, roughness: .5 })
  const front = new T.MeshPhysicalMaterial({ color: '#c9140e', alphaMap: cut, alphaTest: .5, roughness: .16, clearcoat: 1, clearcoatRoughness: .12, emissive: '#c9140e', emissiveIntensity: .2 })
  return stackLetters(face, depth, layers, edge, front)
}

// Stack cut-out copies of a flat face out along its normal. Both materials need an alpha map and alpha test:
// edge shows on the sides of the letters, front on the outermost layer.
export function stackLetters(face: T.Mesh, depth: number, layers: number, edge: T.Material, front: T.Material) {
  const g = new T.Group()
  // The face's own normal, in the space of its parent.
  const out = new T.Vector3().fromBufferAttribute(face.geometry.attributes.normal, 0).applyQuaternion(face.quaternion).normalize()
  for (let i = 1; i <= layers; i++) {
    const layer = new T.Mesh(face.geometry, i === layers ? front : edge)
    layer.position.copy(face.position).addScaledVector(out, depth * i / layers)
    layer.quaternion.copy(face.quaternion)
    layer.scale.copy(face.scale)
    layer.receiveShadow = true
    g.add(layer)
  }
  return g
}
