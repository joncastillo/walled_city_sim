import * as T from 'three'
import { about } from '../../../../../engine/tag'
import { box, random, rod } from '../../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'
import { aged } from '../../../../materials/oxidation'
import { reclaimed } from '../../../../materials/reclaimed'
import type { CounterKit } from './counter-plan'

const names = ('\u{7576}\u{6b78} \u{5ddd}\u{828e} \u{767d}\u{828d} \u{719f}\u{5730} \u{9ec3}\u{82aa} \u{9ee8}\u{53c3} \u{767d}\u{8853} \u{8333}\u{82d3} ' +
  '\u{7518}\u{8349} \u{9673}\u{76ae} \u{534a}\u{590f} \u{67b8}\u{675e} \u{83ca}\u{82b1} \u{91d1}\u{9280} \u{9023}\u{7fd8} \u{9ec3}\u{82a9} ' +
  '\u{9ec3}\u{9023} \u{9ec3}\u{67cf} \u{5927}\u{9ec3} \u{8292}\u{785d} \u{67f4}\u{80e1} \u{8584}\u{8377} \u{845b}\u{6839} \u{9ebb}\u{9ec3} ' +
  '\u{6842}\u{679d} \u{8089}\u{6842} \u{4e7e}\u{8591} \u{9644}\u{5b50} \u{5c71}\u{85e5} \u{5c71}\u{6942} \u{795e}\u{66f2} \u{9ea5}\u{82bd} ' +
  '\u{674f}\u{4ec1} \u{6843}\u{4ec1} \u{7d05}\u{82b1} \u{4e39}\u{53c3} \u{675c}\u{4ef2} \u{725b}\u{819d} \u{7e8c}\u{65b7} \u{9632}\u{98a8} ' +
  '\u{7f8c}\u{6d3b} \u{7368}\u{6d3b} \u{539a}\u{6734} \u{6728}\u{9999} \u{7802}\u{4ec1} \u{85ff}\u{9999} \u{9060}\u{5fd7} \u{68d7}\u{4ec1} ' +
  '\u{9f8d}\u{9aa8} \u{7261}\u{8823} \u{77f3}\u{818f} \u{77e5}\u{6bcd} \u{9ea5}\u{51ac} \u{5929}\u{51ac} \u{7389}\u{7af9} \u{6c99}\u{53c3}').split(' ')

const columns = 8, rows = 7, width = .148, height = .062

// One sheet holds all 56 brush-written slips, so the whole cabinet front is one material.
let slips: T.Material | undefined
function labels() {
  return slips ??= new T.MeshLambertMaterial({ map: canvasMap(columns * 128, rows * 56, c => {
    const r = random(23)
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    for (const [n, name] of names.entries()) {
      const x = n % columns * 128, y = Math.floor(n / columns) * 56
      c.fillStyle = ['#d9c79a', '#cfbb8c', '#dfd0a6', '#c7b183'][Math.floor(r() * 4)]
      c.fillRect(x, y, 128, 56)
      c.fillStyle = '#1c130b'
      c.font = 'bold 40px "KaiTi","Noto Serif CJK TC",serif'
      c.fillText(name, x + 64, y + 30, 112)
      for (let i = 0; i < 40; i++) {
        c.fillStyle = 'rgba(94,62,28,' + r() * .3 + ')'
        c.fillRect(x + r() * 126, y + r() * 54, 1 + r() * 5, 1 + r() * 3)
      }
    }
  }) })
}

// Rows of small herb drawers across the back of the shop, each with a named slip in a brass holder
// and a drop ring. Metres in the shop frame, front toward the door at -Z.
export function medicineCabinet({ g, wood }: CounterKit) {
  about(g, 'road-medicine-cabinet', () => {
    const brass = aged('#a8853f'), frame = reclaimed(3), r = random(577)
    const sheet = labels()
    box(g, [0, 1.04, 3.545], [2.7, 2.08, .34], frame)
    // Cornice, plinth and the uprights between the drawer columns.
    box(g, [0, 2.095, 3.52], [2.76, .034, .41], wood)
    box(g, [0, .085, 3.358], [2.72, .1, .046], wood)
    for (let i = 0; i <= columns; i++) box(g, [(i - columns / 2) * .33, 1.1, 3.362], [.011, 1.94, .026], wood)
    for (let j = 0; j <= rows; j++) box(g, [0, .19 + j * .26, 3.362], [2.65, .012, .022], wood)
    for (let i = 0; i < columns; i++) for (let j = 0; j < rows; j++) {
      // Drawers are left a finger's width proud here and there.
      const u = (i - 3.5) * .33, v = .32 + j * .26, out = r() < .1 ? .012 + r() * .03 : r() * .003
      box(g, [u, v, 3.351 - out], [.312, .242, .06], reclaimed((i + 3 * j) % 4))
      const z = 3.319 - out, slip = new T.PlaneGeometry(width, height), uv = slip.attributes.uv
      const n = (rows - 1 - j) * columns + columns - 1 - i
      for (let k = 0; k < 4; k++) uv.setXY(k, (n % columns + uv.getX(k)) / columns, 1 - (Math.floor(n / columns) + 1 - uv.getY(k)) / rows)
      const paper = new T.Mesh(slip, sheet)
      paper.position.set(u, v + .052, z - .0025)
      paper.rotation.y = Math.PI
      g.add(paper)
      for (const s of [-1, 1]) {
        box(g, [u, v + .052 + s * (height / 2 + .003), z - .003], [width + .012, .006, .006], brass)
        box(g, [u + s * (width / 2 + .003), v + .052, z - .003], [.006, height, .006], brass)
      }
      rod(g, [u, v - .018, z], [u, v - .018, z - .016], .008, brass, 8)
      const ring = new T.Mesh(new T.TorusGeometry(.022, .0042, 6, 18), brass)
      ring.position.set(u, v - .04, z - .014)
      ring.rotation.x = -.12
      g.add(ring)
    }
  })
}
