import * as T from 'three'
import { canvasMap } from '../../../materials/canvas-map'
import { onceLoaded } from '../../../materials/painted'
import { rod, wire } from '../../../../engine/objects'

// A hand-brushed card tag on a twist of wire. Metres. The pivot is the middle of the card, its face +z.
export function nameTag(text: string, width = .1, height = .062) {
  const g = new T.Group()
  const brush = (c: CanvasRenderingContext2D) => {
    c.fillStyle = '#8e1f17'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.font = 'bold 118px "KaiTi", "Noto Serif CJK TC", serif'
    c.fillText(text, 192, 134)
  }
  const map = canvasMap(384, 240, c => {
    c.fillStyle = '#c9a874'
    c.fillRect(0, 0, 384, 240)
    brush(c)
    onceLoaded('manila', card => {
      c.drawImage(card, 0, 0, 384, 240)
      brush(c)
      map.needsUpdate = true
    })
  })
  const face = new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: .6, roughness: .9 })
  const edge = new T.MeshStandardMaterial({ map, color: '#a89878', roughness: .95 })
  const card = new T.BoxGeometry(width, height, .0014, 16, 10, 1), p = card.attributes.position
  // Damp has bowed the card and lifted one bottom corner.
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) / width, v = p.getY(i) / height
    p.setZ(i, p.getZ(i) + .0035 * u * u + .006 * Math.max(0, u + .1) * Math.max(0, -v - .1) * 2)
  }
  card.computeVertexNormals()
  g.add(new T.Mesh(card, [edge, edge, edge, edge, face, edge]))
  const brass = new T.MeshStandardMaterial({ color: '#8a6c34', metalness: .8, roughness: .4 })
  const eyelet = new T.Mesh(new T.TorusGeometry(.0033, .0011, 6, 16), brass)
  eyelet.position.set(0, height / 2 - .007, .0012)
  g.add(eyelet)
  const top = height / 2 + .022, iron = new T.MeshStandardMaterial({ color: '#57524a', metalness: .7, roughness: .5 })
  for (const s of [-1, 1])
    wire(g, [[0, height / 2 - .007, .002], [s * .008, height / 2 + .006, .004], [s * .001, top, -.001]], .0007, iron)
  rod(g, [0, top, -.005], [0, top, .001], .003, iron, 10)
  return g
}
