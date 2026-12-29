import * as T from 'three'
import { box, paint, rod, wire, type XYZ } from '../../../../../engine/objects'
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
  const notes = ['#7a9a6a', '#b0704a', '#8a86a8'].map((tone, i) => new T.MeshLambertMaterial({
    emissive: '#1a1a12', map: canvasMap(128, 64, c => {
      c.fillStyle = '#d8d0b4'; c.fillRect(0, 0, 128, 64)
      c.fillStyle = tone; c.fillRect(5, 5, 118, 54)
      c.fillStyle = '#e4dcc0'; c.beginPath(); c.arc(34, 32, 18, 0, 7); c.fill()
      c.font = 'bold 30px serif'; c.fillText(['\u62fe', '\u4f0d', '\u58f9'][i], 76, 42)
    }),
  }))
  for (const [i, material] of notes.entries()) {
    const shape = new T.PlaneGeometry(.075, .038, 4, 1), p = shape.attributes.position
    for (let v = 0; v < p.count; v++) p.setZ(v, Math.sin(p.getX(v) * 40 + i) * .006)
    shape.computeVertexNormals()
    const note = new T.Group()
    // Printed on both sides, a paper's thickness apart, so neither reads in mirror writing.
    const uv = shape.attributes.uv, backShape = shape.clone()
    const backUv = backShape.attributes.uv
    for (let v = 0; v < uv.count; v++) backUv.setX(v, 1 - uv.getX(v))
    backShape.setIndex(Array.from(shape.index!.array).reverse())
    backShape.computeVertexNormals()
    const back = new T.Mesh(backShape, material)
    back.position.z = -.0003
    note.add(new T.Mesh(shape, material), back)
    // Rest the bottom corners on the change, with separate folds clear of the bail and each other.
    const tilt = (i - 1) * .13
    const rise = .0375 * Math.cos(tilt) + .019 * Math.abs(Math.sin(tilt))
    note.position.set(x + (i - 1) * .028, y - .46 + .0641 + rise, z + (i - 1) * .0195)
    note.rotation.set(0, .12, Math.PI / 2 + tilt)
    g.add(note)
  }
}
