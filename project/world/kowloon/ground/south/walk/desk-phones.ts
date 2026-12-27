import * as T from 'three'
import { box, random, rod, wire } from '../../../../../../engine/objects'
import { artMap } from '../../../../../materials/painted'
import { canvasMap } from '../../../../../materials/canvas-map'
import { telephone } from '../../../../../components/props/telephone'

const top = .72, wallZ = -.233

// A leaf cut from the desk's picture atlas (see the pixel boxes), slightly lifted at its foot.
function paper(g: T.Group, [x0, y0, x1, y1]: number[], w: number, h: number, material: T.Material) {
  const geometry = new T.PlaneGeometry(w, h, 6, 8), uv = geometry.attributes.uv, at = geometry.attributes.position
  for (let i = 0; i < uv.count; i++) {
    const u = uv.getX(i), v = uv.getY(i)
    uv.setXY(i, (x0 + u * (x1 - x0)) / 512, 1 - (y1 - v * (y1 - y0)) / 512)
    at.setZ(i, .012 * (1 - v) ** 3 * (.3 + u) + .0015 * Math.sin(u * 9 + v * 7))
  }
  geometry.computeVertexNormals()
  const leaf = new T.Mesh(geometry, material)
  g.add(leaf)
  return leaf
}

// Stitched account books: blue cloth boards, a block of leaves with each edge showing, a title slip on top.
function ledgers(g: T.Group, x: number, z: number, count: number, seed: number, papers: T.Material) {
  const r = random(seed)
  const edges = canvasMap(128, 64, c => {
    c.fillStyle = '#c9b78c'; c.fillRect(0, 0, 128, 64)
    for (let y = 1; y < 64; y += 3) { c.fillStyle = 'rgba(92,70,38,' + (.25 + r() * .45) + ')'; c.fillRect(0, y, 128, 1) }
    for (let i = 0; i < 26; i++) { c.fillStyle = 'rgba(80,56,28,.25)'; c.fillRect(r() * 128, r() * 64, 2 + r() * 14, 1 + r() * 4) }
  })
  const leaves = new T.MeshStandardMaterial({ map: edges, roughness: .95 })
  const cloths = ['#27364f', '#1d2a3c', '#5a2a20', '#2d3b34'].map(color => new T.MeshStandardMaterial({ color, roughness: .85 }))
  const thread = new T.MeshStandardMaterial({ color: '#cfc3a0', roughness: .9 })
  let y = top
  for (let i = 0; i < count; i++) {
    const h = .018 + r() * .012, w = .22 + r() * .025, d = .175 + r() * .025, cloth = cloths[Math.floor(r() * cloths.length)]
    const book = new T.Group()
    book.position.set(x + (r() - .5) * .022, y, z + (r() - .5) * .014)
    book.rotation.y = (r() - .5) * .13
    g.add(book)
    box(book, [.003, h / 2, 0], [w - .008, h - .006, d - .006], leaves)
    for (const side of [.0015, h - .0015]) box(book, [0, side, 0], [w, .003, d], cloth)
    box(book, [-w / 2 + .006, h / 2, 0], [.012, h, d + .001], cloth)
    for (let k = 0; k < 4; k++) box(book, [-w / 2 + .014, h + .0004, -d * .36 + k * d * .24], [.024, .0008, .0018], thread)
    if (i === count - 1) {
      const slip = paper(book, [(seed % 3) * 64, 384, (seed % 3) * 64 + 64, 512], .034, .07, papers)
      slip.rotation.set(-Math.PI / 2, 0, -.05)
      slip.position.set(w * .3, h + .0012, .005)
    }
    y += h
  }
  return y
}

// The two paid sets on their account books, their lines run to a box on the wall, and the papers pinned above.
export function deskPhoneCorner(g: T.Group) {
  const papers = new T.MeshStandardMaterial({ map: artMap('deskpapers'), roughness: .9, side: T.DoubleSide })
  const pin = new T.MeshStandardMaterial({ color: '#9a7a3a', roughness: .35, metalness: .8 })
  for (const [region, x, y, w, h, turn] of [
    [[0, 0, 256, 384], -.33, .47, .15, .225, .025], [[256, 0, 512, 320], -.04, .45, .128, .16, -.05], [[256, 320, 512, 512], .1, .4, .11, .082, .12],
  ] as const) {
    const leaf = paper(g, [...region], w, h, papers)
    leaf.position.set(x, top + y, wallZ + .006)
    leaf.rotation.z = turn
    const head: [number, number, number] = [x - Math.sin(turn) * (h / 2 - .012), top + y + Math.cos(turn) * (h / 2 - .012), wallZ + .008]
    rod(g, head, [head[0], head[1], head[2] + .004], .006, pin, 10)
  }
  const left = ledgers(g, -.27, -.07, 6, 31, papers), right = ledgers(g, -.005, -.07, 5, 47, papers)
  // Black bakelite, and the ivory set the telephone company lent out later.
  const line = new T.MeshStandardMaterial({ color: '#1c1a17', roughness: .55 })
  for (const [x, y, turn, color] of [[-.27, left, .08, undefined], [-.005, right, -.2, '#b4a883']] as const) {
    const set = new T.Group()
    set.position.set(x, y, -.085)
    set.rotation.y = .42 + turn
    g.add(set)
    telephone(set, 0, 0, 0, false, color)
    wire(g, [[x, y + .035, -.18], [x + .02, y + .006, -.205], [x * .5 - .08, top + .1, -.222], [-.14, top + .2, -.222]], .0035, line)
  }
  // Today's order, torn off the pad and left by the abacus.
  const slip = paper(g, [256, 320, 512, 512], .13, .098, papers)
  slip.rotation.set(-Math.PI / 2, 0, .45)
  slip.position.set(-.415, top + .002, .1)
  // The junction box, and the one line out along the wall.
  box(g, [-.14, top + .225, wallZ + .014], [.06, .046, .028], new T.MeshStandardMaterial({ color: '#8d836a', roughness: .6 }))
  rod(g, [-.14, top + .225, wallZ + .028], [-.14, top + .225, wallZ + .031], .006, pin, 8)
  wire(g, [[-.14, top + .245, wallZ + .012], [-.17, top + .34, wallZ + .008], [-.2, top + .5, wallZ + .008], [-.19, top + .66, wallZ + .006]], .0035, line)
  for (const y of [.34, .5]) box(g, [y > .4 ? -.2 : -.17, top + y, wallZ + .011], [.016, .006, .005], pin)
}
