// The bottle shelving beside the passage mouth, after P39: a joined timber stand under a tin soft drink
// board, with salt bags hung off the post. P39 shows the shelves, the board and the salt. The kinds of
// bottle, their label wording and the joinery are inferred.
import { T, box, rod, tube, place, random, canvasMap } from './kit'
import { bottle, board, type Ware } from './wares'
import { art, artMaterial } from './art'
import { glossy } from '../../../../materials/shop-reflection'
import { aged } from '../../../../materials/oxidation'
import { reclaimed } from '../../../../materials/reclaimed'

const ware = (name: string, caption: string, ground: string, ink: string): Ware => ({ name, caption, ground, ink })
// Each kind keeps to its own run of shelf: glass or contents, height, girth, cap and label.
const kinds = [
  { body: '#1c0a04', tall: .26, girth: 1, cap: '#b3281c', label: ware('\u{751f}\u{62bd}', 'SOY SAUCE', '#e6d29a', '#8a1c10') },
  { body: '#c78a1c', tall: .24, girth: 1.08, cap: '#c6a53c', label: ware('\u{82b1}\u{751f}\u{6cb9}', 'PEANUT OIL', '#d8b43c', '#7a140c') },
  { body: '#b8c8bc', tall: .27, girth: .94, cap: '#b3281c', label: ware('\u{7c73}\u{9152}', 'RICE WINE', '#a82a1c', '#f2dc9c') },
  { body: '#2e5a2c', tall: .24, girth: .96, cap: '#c9c4b0', label: ware('\u{6c7d}\u{6c34}', 'SODA', '#e4e0cc', '#1d5a3a') },
  { body: '#5a2a10', tall: .22, girth: 1.05, cap: '#d8d2bc', label: ware('\u{8001}\u{62bd}', 'DARK SOY', '#2c4a70', '#f0e4c0') },
  { body: '#d8d4c2', tall: .23, girth: 1, cap: '#2e5a2c', label: ware('\u{767d}\u{918b}', 'VINEGAR', '#dcd8c8', '#24406a') },
  { body: '#d99a2a', tall: .19, girth: .9, cap: '#c6a53c', label: ware('\u{9ebb}\u{6cb9}', 'SESAME OIL', '#efe0b0', '#6a3208') },
]

// Painted tin: rust bleeding in from the edges and nail heads, and years of flaking.
function weathered(w: number, h: number) {
  const map = canvasMap(512, Math.round(512 * h / w), c => {
    const r = random(3911), W = c.canvas.width, H = c.canvas.height
    for (let i = 0; i < 900; i++) {
      const edge = i % 4, deep = r() ** 4 * 30
      const x = edge === 0 ? deep : edge === 1 ? W - deep : r() * W
      const y = edge === 2 ? deep : edge === 3 ? H - deep : r() * H
      c.fillStyle = ['#6a2e10c0', '#3a1c0ca0', '#a8581c80'][i % 3]
      c.fillRect(x, y, 1 + r() * 5, 1 + r() * 4)
    }
    for (let i = 0; i < 16; i++) {
      const x = r() * W, run = c.createLinearGradient(0, 0, 0, H)
      run.addColorStop(0, '#5a2a0c80')
      run.addColorStop(1, '#5a2a0c00')
      c.fillStyle = run
      c.fillRect(x, 0, 2 + r() * 4, H * (.3 + r() * .7))
    }
    c.fillStyle = '#2a1c1030'
    c.fillRect(0, H * .8, W, H * .2)
  })
  return new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshStandardMaterial({ map, transparent: true, depthWrite: false, roughness: .7 }))
}

export function bottles(g: T.Group, r: () => number) {
  const wood = reclaimed(3), dark = '#241a10', iron = aged('#3a342a'), shelfZ = -1.72

  // Post between the passage and the store front: a squared timber with a foot block and old nails.
  box(g, [-.07, 1.3, -.95], [.07, 2.6, .07], wood)
  box(g, [-.07, .06, -.95], [.095, .12, .095], dark)
  for (const y of [.74, 1.21, 1.5, 1.92]) rod(g, [-.07, y, -.915], [-.064, y + .012, -.895], .0035, iron, 6)

  // Uprights, plank backing, a plinth and a top rail.
  for (const x of [.02, .66]) box(g, [x, 1.18, shelfZ], [.036, 2.36, .27], wood)
  for (let i = 0; i < 5; i++) box(g, [.096 + i * .122, 1.18, shelfZ - .12 - (i % 2) * .003], [.119, 2.36, .012], reclaimed(1 + i % 3))
  box(g, [.34, .06, shelfZ + .1], [.6, .12, .03], dark)
  box(g, [.34, 2.19, shelfZ + .12], [.68, .045, .03], wood)

  for (const [row, y] of [.42, .72, 1.02, 1.36, 1.66, 1.98].entries()) {
    board(g, .038, .642, y, shelfZ, .26, '#8a7452')
    // Cleats carry each shelf, and a thin rail keeps the bottles from walking off.
    for (const x of [.046, .634]) box(g, [x, y - .034, shelfZ], [.018, .02, .24], dark)
    for (const x of [.048, .632]) rod(g, [x, y, shelfZ + .122], [x, y + .058, shelfZ + .122], .004, iron, 6)
    rod(g, [.048, y + .055, shelfZ + .122], [.632, y + .055, shelfZ + .122], .0028, iron, 6)
    for (let depth = 0; depth < 2; depth++) for (let i = 0; i < 8; i++) {
      // Sold from the front: now and then a place stands empty.
      if (!depth && r() < .09) continue
      const kind = kinds[(row * 3 + Math.floor((i + depth * 2) / 3)) % kinds.length]
      const tall = Math.min(kind.tall, row === 4 ? .23 : .265) + (r() - .5) * .008
      const made = place(g, new T.Group(), .078 + i * .075 + depth * .012, y, shelfZ + .055 - depth * .095 + (r() - .5) * .016, -Math.PI / 2 + (r() - .5) * .5)
      made.scale.set(kind.girth, 1, kind.girth)
      bottle(made, 0, 0, 0, tall, kind.body, kind.label, kind.cap)
    }
  }

  // The tin board, nailed to a batten.
  box(g, [.34, 2.33, shelfZ + .135], [.7, .28, .018], '#4a3a26')
  place(g, art('coke', .68, .26), .34, 2.33, shelfZ + .146)
  place(g, weathered(.68, .26), .34, 2.33, shelfZ + .1475)
  for (const x of [.015, .665]) for (const y of [2.215, 2.445]) rod(g, [x, y, shelfZ + .14], [x, y, shelfZ + .153], .007, iron, 8)

  // Saxo salt bags hung by the post: filled paper, bellied, with the top folded over a string.
  const paper = glossy({ color: '#e4e2d8' }, .08)
  for (let i = 0; i < 2; i++) {
    const filled = new T.BoxGeometry(.11, .24, .05, 8, 14, 3), at = filled.attributes.position
    for (let j = 0; j < at.count; j++) {
      const x = at.getX(j), y = at.getY(j), up = y / .24 + .5
      const belly = 1 + .35 * Math.sin(Math.PI * Math.min(1, up * 1.4)) - .9 * Math.max(0, up - .72) / .28
      at.setXYZ(j, x * (1 - .12 * Math.max(0, up - .8) / .2), y, at.getZ(j) * belly * (1 - .25 * (x / .055) ** 2) + .002 * Math.sin(y * 130 + x * 90 + i))
    }
    filled.computeVertexNormals()
    const salt = new T.Mesh(filled, [paper, paper, paper, paper, artMaterial('saxo'), paper])
    const x = -.02 + i * .13, y = 1.36 - i * .03
    place(g, salt, x, y, -.9, -.1 + i * .25)
    box(g, [x, y + .128, -.9], [.096, .022, .012], paper).rotation.y = -.1 + i * .25
    rod(g, [x, y + .135, -.9], [-.02 + i * .13, 1.8, -.92], .002, '#3a352c', 4)
  }
  tube(g, .34, 2.14, shelfZ + .28, .5, 1.5)
}
