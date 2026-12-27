import * as T from 'three'
import { box, random, rod, wire } from '../../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'

// What two stacked produce crates show close to: nail heads at every slat end, iron strap on the corners and
// the empties waiting in the top one, standing in a divided straw bed. Labels are invented.
// at is the footprint [west, east, north, south].
export function crateDetail(g: T.Group, [a, b, c, d]: readonly number[], top: number) {
  const nail = '#77716a', strap = '#4a4038', r = random(62)
  for (const level of [0, 1]) {
    const base = level * .34
    for (const y of [.078, .151, .224, .295]) for (const x of [a, b]) for (const z of [c + .037, d - .037]) {
      const out = x === a ? -1 : 1
      rod(g, [x - out * .003, base + y, z], [x + out * .0035, base + y + .001, z], .0055, nail, 8)
      const end = z < (c + d) / 2 ? c : d, side = end === c ? -1 : 1, nx = x - out * .037
      rod(g, [nx, base + y, end - side * .003], [nx, base + y, end + side * .0035], .0055, nail, 8)
    }
    for (const x of [a, b]) for (const z of [c, d]) {
      const ox = x === a ? -.002 : .002, oz = z === c ? -.002 : .002
      rod(g, [x + ox, base + .04, z + oz], [x + ox, base + .33, z + oz], .006, strap, 6)
    }
  }
  empties(g, [a, b, c, d], top - .34 + .058, r)
}

// One soy bottle's outline, turned: flat foot, straight body, round shoulder, long neck and a lip.
const outline = [[0, 0], [.029, 0], [.033, .006], [.033, .17], [.031, .188], [.024, .205], [.014, .222], [.0115, .236],
  [.0115, .272], [.0145, .276], [.0145, .283], [0, .283]].map(([x, y]) => new T.Vector2(x, y))

function empties(g: T.Group, [a, b, c, d]: readonly number[], floor: number, r: () => number) {
  const body = new T.LatheGeometry(outline, 24)
  const glass = ['#3d7354', '#8a5a24', '#9dbfb0'].map(color =>
    new T.MeshStandardMaterial({ color, roughness: .07, metalness: .35, transparent: true, opacity: .84 }))
  const cork = new T.MeshStandardMaterial({ color: '#9a8250', metalness: .8, roughness: .35 })
  const labels = ['#c9bd9a', '#a9372a'].map((paper, i) => new T.MeshStandardMaterial({ roughness: .8, map: canvasMap(256, 96, m => {
    m.fillStyle = paper; m.fillRect(0, 0, 256, 96)
    m.strokeStyle = m.fillStyle = i ? '#e8dcb8' : '#7a2418'
    m.lineWidth = 4; m.strokeRect(6, 6, 244, 84)
    m.font = 'bold 42px "KaiTi","Noto Serif CJK TC",serif'; m.textAlign = 'center'
    for (const x of [64, 192]) m.fillText('\u751f\u62bd', x, 62)
  }) }))
  // Packing straw over the slats, and thin laths dividing the bottles.
  box(g, [(a + b) / 2, floor + .012, (c + d) / 2], [b - a - .08, .022, d - c - .08], '#6e5a2e')
  for (let i = 0; i < 170; i++) {
    const x = a + .045 + r() * (b - a - .09), z = c + .045 + r() * (d - c - .09), turn = r() * 6, long = .02 + r() * .035
    wire(g, [[x, floor + .025 + r() * .012, z], [x + Math.cos(turn) * long, floor + .026 + r() * .02, z + Math.sin(turn) * long]],
      .0012, i % 3 ? '#b59a55' : '#8a7038')
  }
  const across = 4, along = 7, wide = (b - a - .07) / across, deep = (d - c - .07) / along
  for (let i = 1; i < across; i++) box(g, [a + .035 + i * wide, floor + .09, (c + d) / 2], [.006, .045, d - c - .06], '#5b4128')
  for (let k = 1; k < along; k++) box(g, [(a + b) / 2, floor + .088, c + .035 + k * deep], [b - a - .06, .045, .006], '#5b4128')
  for (let i = 0; i < across; i++) for (let k = 0; k < along; k++) {
    if (r() < .2) continue
    const made = new T.Group(), kind = k < 3 ? 0 : k < 5 ? 1 : 2
    made.position.set(a + .035 + (i + .5) * wide, floor + .022, c + .035 + (k + .5) * deep)
    made.rotation.set((r() - .5) * .07, r() * 6, (r() - .5) * .07)
    const size = .94 + r() * .1
    made.scale.set(Math.min(size, wide / .07), size, Math.min(size, deep / .07))
    made.add(new T.Mesh(body.clone(), glass[kind]))
    if (r() < .75) {
      const label = new T.Mesh(new T.CylinderGeometry(.0336, .0336, .068, 24, 1, true), labels[r() < .7 ? 0 : 1])
      label.position.y = .105
      made.add(label)
    }
    // Some still wear their cap.
    if (r() < .5) rod(made, [0, .281, 0], [0, .291, 0], .0155, cork, 14)
    g.add(made)
  }
}
