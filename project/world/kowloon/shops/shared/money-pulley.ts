import * as T from 'three'
import { box, paint, random, rod, wire, type XYZ } from '../../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'

// The tin runs on a pulley hooked over the rail: its cord passes over the sheave and comes down to a wooden
// toggle by the keeper's hand. Notes stick out of the tin. The sheave's near side is over the tin (shop-treats.ts).
export function moneyPulley(g: T.Group) {
  const x = 3.04, y = 2.5, z = 1.5
  const iron = new T.MeshStandardMaterial({ color: '#5c554a', metalness: .7, roughness: .5 })
  const brass = new T.MeshStandardMaterial({ color: '#8c7444', metalness: .75, roughness: .42 })
  // Axle of the sheave, and the radius the cord's centre rides at.
  const cx = x + .021, cy = y - .05, ride = .021
  const profile = [[.004, -.005], [.024, -.005], [.0242, -.0032], [.019, -.0012], [.019, .0012], [.0242, .0032], [.024, .005], [.004, .005]]
  const sheave = new T.Mesh(new T.LatheGeometry(profile.map(([r, h]) => new T.Vector2(r, h)), 32), brass)
  sheave.rotation.x = Math.PI / 2
  sheave.position.set(cx, cy, z)
  g.add(sheave)
  rod(g, [cx, cy, z - .0105], [cx, cy, z + .0105], .0042, iron, 10)
  // Two cheek straps from the axle to a yoke that clears the cord.
  for (const side of [-1, 1]) box(g, [cx, cy + .014, z + side * .0075], [.01, .04, .002], iron)
  box(g, [cx, cy + .0365, z], [.012, .005, .017], iron)
  // An open wire hook from the yoke, round the rail (axis at y, z + .02).
  wire(g, [[cx, cy + .039, z], [cx, y - .008, z + .011], [cx, y, z + .0092], [cx, y + .0077, z + .0123],
    [cx, y + .0108, z + .02], [cx, y + .0077, z + .0277], [cx, y - .001, z + .0308]], .0018, iron)
  // Over the top of the sheave, then away to the toggle.
  const leave = .2, cord = '#c3b48f'
  const over = new T.Mesh(new T.TorusGeometry(ride, .002, 6, 24, Math.PI - leave), paint(cord))
  over.position.set(cx, cy, z)
  over.rotation.z = leave
  g.add(over)
  const off: XYZ = [cx + Math.cos(leave) * ride, cy + Math.sin(leave) * ride, z]
  wire(g, [off, [x + .14, y - .5, z + .058], [x + .24, y - .98, z + .12]], .002, cord)
  // A turned toggle, waisted where the fingers go, with the cord's stopper knot under it.
  const turned = [[0, 0], [.008, .001], [.0115, .012], [.0075, .03], [.0105, .048], [.006, .059], [0, .06]]
  const toggle = new T.Mesh(new T.LatheGeometry(turned.map(([r, h]) => new T.Vector2(r, h)), 16),
    new T.MeshStandardMaterial({ color: '#7a5530', roughness: .46 }))
  toggle.position.set(x + .24, y - 1.04, z + .12)
  g.add(toggle)
  const stop = new T.Mesh(new T.SphereGeometry(.0048, 10, 8), paint(cord))
  stop.position.set(x + .24, y - 1.042, z + .12)
  g.add(stop)
  for (const [i, tone] of ['#49694c', '#905338', '#60577a'].entries()) {
    const note = foldedNote(i, tone)
    // Rest the bottom corners on the change, with separate folds clear of the bail and each other.
    const tilt = (i - 1) * .13
    const rise = .0375 * Math.cos(tilt) + .019 * Math.abs(Math.sin(tilt))
    note.position.set(x + (i - 1) * .028, y - .46 + .0641 + rise, z + (i - 1) * .0195)
    note.rotation.set(0, .12, Math.PI / 2 + tilt)
    g.add(note)
  }
}

// Inferred paper and linework. Keep the existing marks, without claiming an exact issue.
function notePaper(index: number, ink: string) {
  const map = canvasMap(512, 256, c => {
    const rand = random(651 + index)
    c.fillStyle = '#d8cba9'
    c.fillRect(0, 0, 512, 256)
    c.strokeStyle = c.fillStyle = ink
    for (const inset of [10, 14, 19, 26, 28]) {
      c.lineWidth = inset === 19 ? 6 : 1.5
      c.strokeRect(inset, inset, 512 - inset * 2, 256 - inset * 2)
    }
    c.lineWidth = 1
    for (let y = 39; y < 220; y += 4) {
      c.beginPath()
      for (let x = 30; x <= 482; x += 2) {
        c.lineTo(x, y + 6 * Math.sin(x * .13 + y * .12))
      }
      c.stroke()
    }
    // Interlaced ovals in the border and around the denomination.
    for (const x of [112, 400]) {
      c.save()
      c.translate(x, 128)
      c.fillStyle = '#e2d7ba'
      c.beginPath()
      c.arc(0, 0, 62, 0, 2 * Math.PI)
      c.fill()
      for (let j = 0; j < 48; j++) {
        c.rotate(Math.PI / 24)
        c.beginPath()
        c.ellipse(0, 0, 77, 51, 0, 0, 2 * Math.PI)
        c.stroke()
      }
      c.restore()
    }
    c.font = 'bold 68px serif'
    c.textAlign = 'center'
    c.fillText(['\u62fe', '\u4f0d', '\u58f9'][index], 400, 152)
    for (let i = 0; i < 12500; i++) {
      c.fillStyle = rand() < .5 ? '#f4eacc59' : '#693b1929'
      c.fillRect(rand() * 512, rand() * 256, 1 + rand() * 3, 1)
    }
    const fold = c.createLinearGradient(242, 0, 270, 0)
    fold.addColorStop(0, '#573b2200')
    fold.addColorStop(.42, '#573b2250')
    fold.addColorStop(.55, '#fff4d580')
    fold.addColorStop(1, '#fff4d500')
    c.fillStyle = fold
    c.fillRect(242, 0, 28, 256)
  })
  return new T.MeshStandardMaterial({ map, roughness: .88, side: T.DoubleSide })
}

// The two leaves meet on one long fold. A softened free edge curls away from the crease.
function foldedNote(index: number, ink: string) {
  const paper = notePaper(index, ink)
  const note = new T.Group()
  for (const side of [-1, 1]) {
    const shape = new T.PlaneGeometry(.075, .038, 20, 8)
    const { position, uv } = shape.attributes
    for (let i = 0; i < position.count; i++) {
      const x = position.getX(i), y = position.getY(i)
      const open = 1 - uv.getY(i)
      const bow = .004 * Math.sin(x * 45 + index) + .0015 * Math.cos(y * 110 + index)
      const crease = .0012 * Math.exp(-Math.abs(x) / .003)
      const curl = .001 * open + .0015 * open ** 4 * Math.sin(x * 80 + index) ** 2
      position.setZ(i, bow + crease + side * curl)
      if (side < 0) uv.setX(i, 1 - uv.getX(i))
    }
    shape.computeVertexNormals()
    note.add(new T.Mesh(shape, paper))
  }
  return note
}
