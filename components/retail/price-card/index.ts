import * as T from 'three'
import { random, rod } from '../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

// A brush-written price on a torn piece of carton, held on a split bamboo stick.
// Origin at the foot of the stick; the writing faces +z.
export function priceCard(name: string, price: string, width = .11, stick = .08) {
  const g = new T.Group(), height = width * .68
  const r = random(name.charCodeAt(0) + price.length * 71)
  const map = canvasMap(256, 176, c => {
    c.fillStyle = '#c9a86a'
    c.fillRect(0, 0, 256, 176)
    for (let i = 0; i < 1400; i++) {
      c.fillStyle = r() < .5 ? '#7a5a2a2a' : '#f0deb02a'
      c.fillRect(r() * 256, r() * 176, 1 + r() * 5, 1)
    }
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillStyle = '#1d140c'
    c.font = '900 ' + Math.min(86, 224 / name.length) + 'px "KaiTi", "Noto Serif CJK TC", serif'
    c.fillText(name, 128, 58)
    c.fillStyle = '#9c2416'
    c.font = 'bold 62px "Comic Sans MS", cursive'
    c.fillText(price, 128, 134, 220)
    c.fillStyle = '#4a2c1233'
    for (let i = 0; i < 4; i++) {
      c.beginPath()
      c.arc(r() * 256, r() * 176, 6 + r() * 20, 0, 7)
      c.fill()
    }
  })
  const face = new T.PlaneGeometry(width, height, 6, 4)
  const p = face.attributes.position
  // Ragged edge and a slight bow, so it does not read as a printed plate.
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i)
    if (Math.abs(x) > width * .49 || Math.abs(y) > height * .49) p.setXY(i, x + (r() - .5) * .006, y + (r() - .5) * .006)
    p.setZ(i, (x / width) ** 2 * .012)
  }
  face.computeVertexNormals()
  const card = new T.Mesh(face, new T.MeshLambertMaterial({ map, side: T.DoubleSide, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: .12 }))
  card.position.set(0, stick + height / 2 - .012, .004)
  card.rotation.z = (r() - .5) * .14
  g.add(card)
  rod(g, [0, 0, 0], [0, stick + height * .35, 0], .0028, '#8d7443', 6)
  return g
}
