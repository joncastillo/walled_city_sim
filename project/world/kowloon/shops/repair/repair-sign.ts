import * as T from 'three'
import { enamel, pressed } from '../../../../components/signs/enamel'
import { box, random, rod } from '../../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'
import { aged } from '../../../../materials/oxidation'
import { reclaimed } from '../../../../materials/reclaimed'

// The repair stall's name plate on its timber backing board. Metres; faces +z, origin at the plate's face.
// `back` is how far behind the face the wall stands.
export const repairSignBack = .046
const width = 1.04, height = .236, boardW = 1.13, boardH = .31

function plate(seed: number) {
  const face = enamel('\u{9418}\u{9336}\u{96fb}\u{5668}', width, height, '#d9ceae', '#9a241b', 0, 'RADIO TV CLOCKS', 2)
  return pressed(face, .012, seed)
}

// hung: lettered on both faces and hung from above, for a board that stands clear of any wall.
export function repairSign(hung = false) {
  const g = new T.Group(), r = random(907)
  const wood = reclaimed(3), iron = aged('#4a3a2e'), tin = aged('#6b6a62')
  g.add(plate(11))
  const mid = hung ? -.024 : -.023
  // Three planks, a little unequal, so the edge and the joints read close up.
  let top = boardH / 2
  for (const share of [.34, .35, .31]) {
    const h = boardH * share
    box(g, [(r() - .5) * .006, top - h / 2, mid], [boardW - r() * .008, h - .0025, .022], wood)
    top -= h
  }
  // A folded tin drip over the top edge, tipped forward.
  box(g, [0, boardH / 2 + .006, mid + .006], [boardW + .03, .004, .05], tin).rotation.x = .2
  box(g, [0, boardH / 2 - .004, mid + .031], [boardW + .03, .016, .0025], tin)
  for (const x of [-.42, .42]) {
    // Flat iron straps over the drip, each with a coach bolt.
    box(g, [x, boardH / 2 + .045, mid - .014], [.028, .1, .006], iron)
    box(g, [x, boardH / 2 + .011, mid + .01], [.028, .006, .045], iron)
    rod(g, [x, boardH / 2 + .072, mid - .012], [x, boardH / 2 + .072, mid - .002], .009, iron, 6)
    rod(g, [x, -boardH / 2 + .02, mid + .008], [x, -boardH / 2 + .02, mid + .019], .007, iron, 6)
    // Packing blocks hold the board off the damp plaster.
    if (!hung) for (const y of [-.09, .09]) box(g, [x, y, -repairSignBack + .006], [.05, .04, .012], wood)
  }
  if (hung) {
    const other = plate(23)
    other.position.z = -.048
    other.rotation.y = Math.PI
    g.add(other)
  } else g.add(wallMarks())
  return g
}

// Soft shade under the board, grime along the drip and rust running from the bolts.
function wallMarks() {
  const w = 1.4, h = .8, px = 512 / w, r = random(419)
  const map = canvasMap(512, Math.round(h * px), c => {
    const x = (m: number) => (m + w / 2) * px, y = (m: number) => (.26 - m) * px
    c.filter = 'blur(9px)'
    c.fillStyle = '#0806049c'
    c.fillRect(x(-boardW / 2 - .01), y(boardH / 2 - .02), (boardW + .02) * px, (boardH + .035) * px)
    c.filter = 'none'
    for (const [at, strength] of [[-.42, 1], [.42, .75], [-.55, .5], [.55, .65], [.13, .35], [-.2, .25]]) {
      const from = y(-boardH / 2), length = (.12 + r() * .22) * px * strength
      const run = c.createLinearGradient(0, from, 0, from + length + 10)
      run.addColorStop(0, `rgba(105,52,22,${.75 * strength})`)
      run.addColorStop(1, 'rgba(105,52,22,0)')
      c.fillStyle = run
      for (let i = 0; i < 4; i++) c.fillRect(x(at) + (r() - .5) * 14, from - 6, 1.5 + r() * 4, length * (.5 + r() * .5))
    }
    for (let i = 0; i < 420; i++) {
      c.fillStyle = `rgba(22,18,12,${.1 + r() * .3})`
      c.fillRect(x((r() - .5) * boardW), y(-boardH / 2) + r() * r() * .08 * px, 1 + r() * 2, 1 + r() * 5)
    }
  })
  const marks = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshLambertMaterial({ map, transparent: true, depthWrite: false }))
  marks.position.set(0, .26 - h / 2, -repairSignBack + .002)
  return marks
}
