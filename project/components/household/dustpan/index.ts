import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { random, rod, wire } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

// Galvanised sheet gone dull, rusting in blotches, with bright scratches where it scrapes the floor.
let sheet: T.MeshStandardMaterial | undefined
function tin() {
  if (sheet) return sheet
  const map = canvasMap(256, 256, c => {
    const r = random(313)
    c.fillStyle = '#8b9089'
    c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 900; i++) {
      c.fillStyle = ['#a4aaa222', '#5f655f26', '#6e5a3c20'][i % 3]
      c.beginPath()
      c.arc(r() * 256, r() * 256, 1 + r() * 9, 0, Math.PI * 2)
      c.fill()
    }
    // Rust starts in the folds, along the edges of the sheet.
    for (let i = 0; i < 240; i++) {
      const along = r() * 256, inward = r() ** 3 * 46, side = i % 4
      const [x, y] = side < 2 ? [along, side ? 256 - inward : inward] : [side > 2 ? 256 - inward : inward, along]
      c.fillStyle = ['#7a4522a0', '#9a5b2a80', '#4a2a1890'][i % 3]
      c.beginPath()
      c.arc(x, y, .8 + r() * 4, 0, Math.PI * 2)
      c.fill()
    }
    c.strokeStyle = '#d6dad270'
    for (let i = 0; i < 70; i++) {
      const x = 150 + r() * 100, y = r() * 256
      c.lineWidth = .5 + r()
      c.beginPath()
      c.moveTo(x, y)
      c.lineTo(x + 6 + r() * 24, y + (r() - .5) * 5)
      c.stroke()
    }
  })
  return sheet = new T.MeshStandardMaterial({ map, roughness: .46, metalness: .55, side: T.DoubleSide })
}

type Point = [number, number, number]

// One flat piece of bent sheet, from its four corners in order.
function panel(a: Point, b: Point, c: Point, d: Point) {
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute([...a, ...b, ...c, ...a, ...c, ...d], 3))
  g.setAttribute('uv', new T.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1], 2))
  g.computeVertexNormals()
  return g
}

// A folded tin dustpan with an upright wooden grip, standing on the floor. The pivot is the middle of its tray and
// its mouth faces +X. Give a hair colour to leave the last sweepings in it.
export function dustpan(hair?: string) {
  const g = new T.Group()
  // Half widths at the back and at the mouth, and the height of the back.
  const x0 = -.1, x1 = .11, w0 = .105, w1 = .125, high = .072
  const sheets = [
    panel([x0, .004, -w0], [x1, .0012, -w1], [x1, .0012, w1], [x0, .004, w0]),
    panel([x0, .004, -w0], [x0, .004, w0], [x0, high, w0], [x0, high, -w0]),
    // The hood folded over the back keeps the dust from jumping out.
    panel([x0, high, -w0], [x0, high, w0], [x0 + .065, high - .006, w0 + .006], [x0 + .065, high - .006, -w0 - .006]),
  ]
  for (const s of [-1, 1]) sheets.push(panel([x0, .004, s * w0], [x1, .0012, s * w1], [x1 - .012, .009, s * w1], [x0, high, s * w0]))
  g.add(new T.Mesh(mergeGeometries(sheets), tin()))
  // Raw edges turned over a wire.
  for (const s of [-1, 1]) wire(g, [[x0, high, s * w0], [x0 + .065, high - .018, s * (w0 + .006)], [x1 - .012, .009, s * w1]], .0022, '#6f746e')
  rod(g, [x0 + .065, high - .006, -w0 - .006], [x0 + .065, high - .006, w0 + .006], .0024, '#6f746e', 8)
  // A tin socket riveted to the back holds the grip.
  rod(g, [x0 + .004, high - .012, 0], [x0 + .008, high + .06, 0], .0135, tin(), 12)
  rod(g, [x0 + .008, high + .05, 0], [x0 + .022, .36, 0], .011, '#8a6a42', 12)
  rod(g, [x0 + .019, .295, 0], [x0 + .022, .362, 0], .0117, '#5d452a', 12)
  if (hair) {
    const r = random(929), strands: T.BufferGeometry[] = []
    for (let i = 0; i < 70; i++) {
      // Banked against the back, where it slid when the pan was stood down.
      const x = x0 + .012 + r() ** 2 * .1, z = (r() - .5) * .16, turn = r() * 6.3, long = .012 + r() * .024
      const at = (t: number, bend: number) => new T.Vector3(x + Math.cos(turn) * long * t * .5 - Math.sin(turn) * bend * .5,
        .006 + r() * .006, z + Math.sin(turn) * long * t + Math.cos(turn) * bend)
      strands.push(new T.TubeGeometry(new T.CatmullRomCurve3([at(-.5, 0), at(0, long * .3), at(.5, 0)]), 5, .0004 + r() * .0003, 3))
    }
    g.add(new T.Mesh(mergeGeometries(strands), new T.MeshStandardMaterial({ color: hair, roughness: .45 })))
  }
  return g
}
