import * as T from 'three'
import { canvasMap } from '../../../materials/canvas-map'
import { shopFinish } from '../../../materials/shop-finish'
import { random } from '../../../../engine/objects'

// A thread-bound Chinese account book: soft cloth covers, a pale title slip and a stitched spine. Metres.
// The pivot is the middle of the underside. The spine is the -x side and the title reads from +z.
const titles = ['\u{6d41}\u{6c34}\u{5e33}', '\u{9032}\u{8ca8}\u{5e33}', '\u{8cd2}\u{6578}\u{7c3f}']
const slips = new Map<string, T.MeshStandardMaterial>()
function slip(title: string) {
  if (!slips.has(title)) {
    const map = canvasMap(96, 288, c => {
      const r = random(title.charCodeAt(0))
      c.fillStyle = '#d8c69a'
      c.fillRect(0, 0, 96, 288)
      for (let i = 0; i < 260; i++) {
        c.fillStyle = 'rgba(110,78,40,' + (.04 + r() * .16) + ')'
        c.fillRect(r() * 96, r() * 288, 1 + r() * 4, 1 + r() * 4)
      }
      c.strokeStyle = '#4a3624'
      c.lineWidth = 3
      c.strokeRect(9, 10, 78, 268)
      c.fillStyle = '#221a14'
      c.font = '600 58px "PMingLiU", "Noto Serif TC", "Noto Serif CJK TC", serif'
      c.textAlign = 'center'
      c.textBaseline = 'middle'
      ;[...title].forEach((ch, i) => c.fillText(ch, 48, 62 + i * 78))
    })
    slips.set(title, new T.MeshStandardMaterial({ map, roughness: .85 }))
  }
  return slips.get(title)!
}

export function ledger(width = .2, depth = .27, thick = .022, seed = 1) {
  const g = new T.Group(), r = random(seed)
  const cloth = shopFinish('ledgercloth', .82, 0, '#ffffff', 1.2), pages = shopFinish('pageedges', .9, 0, '#f4e6c4', 1.5)
  const thread = new T.MeshStandardMaterial({ map: cloth.map, color: '#ffffff', emissive: '#8a7c60', emissiveIntensity: .12, roughness: .7 })
  const box = (finish: T.Material, w: number, h: number, d: number, x: number, y: number, z: number) => {
    const mesh = new T.Mesh(new T.BoxGeometry(w, h, d), finish)
    mesh.position.set(x, y, z)
    g.add(mesh)
    return mesh
  }
  const cover = .0016
  box(cloth, width, cover, depth, 0, cover / 2, 0)
  box(cloth, width, cover, depth, 0, thick - cover / 2, 0)
  // The leaves sit a little inside the covers, in gatherings that are never quite flush.
  const sheets = 5, each = (thick - cover * 2) / sheets
  for (let i = 0; i < sheets; i++)
    box(pages, width - .004 - r() * .003, each, depth - .005 - r() * .003, r() * .001, cover + each * (i + .5), r() * .001)
  // The sewn edge: a cloth back, four stitches over the top cover and the thread running between them.
  box(cloth, .004, thick, depth, -width / 2 + .001, thick / 2, 0)
  const sewn = -width / 2 + .017
  box(thread, .0012, .0006, depth, sewn, thick + .0002, 0)
  for (const at of [-.42, -.15, .15, .42]) box(thread, .018, .0006, .0012, -width / 2 + .009, thick + .0002, at * depth)
  const label = new T.Mesh(new T.PlaneGeometry(width * .2, depth * .6), slip(titles[seed % titles.length]))
  label.rotation.x = -Math.PI / 2
  label.position.set(width * .28, thick + .0004, -depth * .1)
  g.add(label)
  return g
}

// A working pile, each book knocked a little out of line.
export function ledgers(count: number, seed = 1, width = .2, depth = .27, thick = .022) {
  const g = new T.Group(), r = random(seed + 90)
  let y = 0
  for (let i = 0; i < count; i++) {
    const h = thick * (.8 + r() * .4), book = ledger(width * (.94 + r() * .08), depth * (.95 + r() * .06), h, seed + i)
    book.position.set((r() - .5) * .014, y, (r() - .5) * .014)
    book.rotation.y = (r() - .5) * .14
    g.add(book)
    y += h + .0006
  }
  g.userData.height = y
  return g
}
