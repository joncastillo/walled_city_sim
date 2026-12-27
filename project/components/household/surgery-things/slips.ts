// Small paper slips: stock notes pasted on a shelf edge, loose ones on a nail or a spike. The writing is only pen
// strokes, so no name, price or date is claimed. All of it is inferred.
import * as T from 'three'
import { material, Parts, texture, type XYZ } from '../../props/parts'

const kinds = 8

// Eight slips side by side, two each of cream, yellowed, pink and ruled white, each browned at its edges and written on.
const paper = () => material('surg-slips', () => {
  const map = texture(kinds * 128, 96, 61, (c, r, w, h) => {
    const cell = w / kinds
    for (let k = 0; k < kinds; k++) {
      const x = k * cell
      c.fillStyle = ['#ddd2ae', '#cdb67e', '#cf9f8c', '#dcd9c8'][k % 4]; c.fillRect(x, 0, cell, h)
      c.strokeStyle = 'rgba(110,74,32,.35)'; c.lineWidth = 7; c.strokeRect(x + 1, 1, cell - 2, h - 2)
      if (k % 4 === 3) { c.fillStyle = 'rgba(160,50,40,.6)'; for (const y of [20, 46, 72]) c.fillRect(x + 6, y + 9, cell - 12, 1.5) }
      // Quick pen strokes in three uneven lines.
      c.strokeStyle = k % 4 === 2 ? 'rgba(40,24,20,.8)' : 'rgba(34,40,70,.82)'
      c.lineWidth = 2.4; c.lineCap = 'round'
      for (const [line, y] of [20, 46, 72].entries()) {
        const end = x + cell - 14 - r() * (line === 2 ? 66 : 28)
        for (let at = x + 12 + r() * 8; at < end; at += 10 + r() * 7) {
          c.beginPath(); c.moveTo(at, y - 7 + r() * 5)
          c.bezierCurveTo(at + r() * 12 - 2, y - 9 + r() * 6, at - 3 + r() * 6, y + r() * 9, at + 5 + r() * 6, y + r() * 7 - 2)
          c.stroke()
        }
      }
      // Foxing and a thumb mark.
      for (let i = 0; i < 26; i++) { c.fillStyle = `rgba(120,70,24,${.12 + r() * .25})`; c.fillRect(x + r() * cell, r() * h, 1 + r() * 2.5, 1 + r() * 2) }
      c.fillStyle = 'rgba(96,64,30,.16)'; c.beginPath(); c.ellipse(x + 20 + r() * 90, h - 14, 13, 9, r(), 0, 7); c.fill()
    }
  })
  return new T.MeshStandardMaterial({ map, roughness: .92, side: T.DoubleSide })
})

// One slip, `w` by `h`, hung from the middle of its top edge at `at` and facing +Z. `lean` swings it about that point;
// `curl` lifts one lower corner off what it lies against. Laid `flat` it lies face up, `lean` turning it in plan.
export function slip(p: Parts, at: XYZ, w: number, h: number, kind: number, lean = 0, curl = .004, flat = false) {
  const shape = new T.PlaneGeometry(w, h, 6, 6), point = shape.getAttribute('position'), uv = shape.getAttribute('uv')
  const side = kind % 2 ? 1 : -1
  for (let i = 0; i < point.count; i++) {
    const u = uv.getX(i), down = 1 - uv.getY(i), out = side > 0 ? u : 1 - u
    point.setZ(i, curl * down * down * out * out + Math.sin(u * 9 + kind) * .0003 * down)
    uv.setX(i, (kind % kinds + .02 + u * .96) / kinds)
  }
  shape.computeVertexNormals()
  if (flat) shape.rotateX(-Math.PI / 2).rotateY(lean)
  else shape.translate(0, -h / 2, 0).rotateZ(lean)
  p.add(paper(), shape, at)
}
