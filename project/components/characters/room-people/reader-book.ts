import * as T from 'three'
import { soft } from './hands'

const tilt = .28
const across = 20, rows = 12

// Broken strokes at the scale of the printed columns. No text is known for this book.
function paper() {
  const width = 128, height = 176
  const pixels = new Uint8Array(width * height * 4)
  let seed = 73
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const i = (y * width + x) * 4
    const col = Math.floor(x / 21)
    const printed = x % 21 >= 5 && x % 21 < 15 && y > 16 + (col % 3) * 12 && y < 161 && y % 12 < 10
    const tone = 1 - random() * .045 - (printed && random() < .46 ? .68 : 0)
    pixels[i] = 233 * tone
    pixels[i + 1] = 226 * tone
    pixels[i + 2] = 205 * tone
    pixels[i + 3] = 255
  }
  const map = new T.DataTexture(pixels, width, height)
  map.colorSpace = T.SRGBColorSpace
  map.generateMipmaps = true
  map.minFilter = T.LinearMipmapLinearFilter
  map.magFilter = T.LinearFilter
  map.needsUpdate = true
  return new T.MeshStandardMaterial({ map, roughness: .92, side: T.DoubleSide })
}

export function readerBook() {
  const book = new T.Group()
  const cover = new T.MeshStandardMaterial({ color: '#8c3a2c', roughness: .8 })
  const edges = new T.MeshStandardMaterial({ color: '#d6cdb6', roughness: .95 })
  const print = paper()
  for (const s of [-1, 1]) {
    const half = new T.Group()
    const board = new T.Mesh(new T.BoxGeometry(.11, .15, .004), cover)
    board.position.x = s * .055
    const block = new T.Mesh(new T.BoxGeometry(.102, .14, .006), [edges, edges, edges, edges, edges, print])
    block.position.set(s * .053, 0, -.0051)
    half.add(board, block)
    half.position.x = s * .0007
    half.rotation.y = s * tilt
    book.add(half)
  }
  book.position.set(0, .33, .3)
  book.rotation.x = .55

  const surface = new T.PlaneGeometry(.102, .14, across, rows)
  const sheet = new T.Mesh(surface, print)
  const points = surface.attributes.position
  surface.boundingSphere = new T.Sphere(new T.Vector3(), .14)
  if (points instanceof T.BufferAttribute) points.setUsage(T.DynamicDrawUsage)
  book.add(sheet)
  const corner = new T.Vector3()
  const released = new T.Vector3()

  // Integrate equal strips from the binding so the paper keeps its width as it bends.
  // Lift the lower corner first. The top trails it and settles after the hand lets go.
  function turn(u: number) {
    const lift = soft((u - 6.28) / .36) * (1 - soft((u - 6.65) / .8))
    sheet.visible = u > 6.28 && u < 8.08
    if (u < 6 || u > 8.45) return
    for (let j = 0; j <= rows; j++) {
      const down = j / rows
      const progress = soft((u - 6.64 - .24 * (1 - down)) / 1.2)
      const curl = lift * (.08 + .38 * down ** 3)
      let x = 0, z = -.0099
      for (let i = 0; i <= across; i++) {
        if (i) {
          const r = (i - .5) / across
          const bend = curl * r * r + .24 * (2 * r - 1) * Math.sin(Math.PI * progress)
          const angle = tilt + (Math.PI - 2 * tilt) * progress + bend
          x += .102 / across * Math.cos(angle)
          z -= .102 / across * Math.sin(angle)
        }
        points.setXYZ(j * (across + 1) + i, x, .14 * (.5 - down), z)
      }
    }
    points.needsUpdate = true
    surface.computeVertexNormals()
    corner.fromBufferAttribute(points, rows * (across + 1) + across - 1)
    // After release the hand clears the lower edge while the paper falls away.
    const leave = soft((u - 7.31) / .38)
    released.set(.015, -.112, -.061)
    corner.lerp(released, leave)
  }
  return { book, turn, corner }
}
