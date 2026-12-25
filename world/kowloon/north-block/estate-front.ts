import * as T from 'three'
import { random } from '../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { estateFlats } from '../../../components/architecture/estate-flat'
import { concrete } from './estate-relief'
import { merge, slab } from './farside'
import { slabBalcony, slabGrid } from './estate-grid'

// The front of Mei Tung House with depth: walls with real openings, and behind each a flat of its own. The slab's
// lengths take windows and balconies on a 3.2 m bay; the flats over the shops take one wide casement to a 4 m bay.
// Which household has what is invented; the block's 1989 front is known only from the air.
const { podiumTop, storey, bay, endBay, deckBack } = slabGrid

type Length = [number, number, number, number]

// A piece of wall, with the facade picture's own place: storeys counted from the foot of the picture.
function wall(list: T.BufferGeometry[], x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, base: number, tw: number, th: number) {
  if (x1 - x0 > .001 && y1 - y0 > .001) list.push(slab(x0, x1, y0 - base, y1 - base, z0, z1, tw, th).translate(0, base, 0))
}

/**
 * The slab set back on the deck. Fills walls with the wall pieces (to be drawn with slabWallTile) and returns the
 * flats' own parts.
 */
export function slabFront(lengths: Length[], front: number, walls: T.BufferGeometry[]) {
  const flats = estateFlats(1974), r = flats.random, thick = .3, recess = .55, core = 1
  for (const [x0, x1, floors, back] of lengths) {
    const z = front - deckBack - back, a = x0 + endBay, b = x1 - endBay, top = podiumTop + (floors - 2) * storey
    const first = Math.ceil(a / bay), end = Math.floor(b / bay)
    const piece = (p0: number, p1: number, q0: number, q1: number, deep = thick) => wall(walls, p0, p1, q0, q1, z - deep, z, podiumTop, bay * 4, storey * 4)
    piece(a, first * bay, podiumTop, top, core)
    piece(end * bay, b, podiumTop, top, core)
    // Behind the deepest room, a balcony's window, and before the solid core at 1 m.
    flats.backstop(first * bay, end * bay, podiumTop, top, z - .9)
    for (let k = first; k < end; k++) for (let f = 0; f < floors - 2; f++) {
      const x = k * bay, y = podiumTop + f * storey
      if (slabBalcony(k)) {
        const o = { x0: x + .16, x1: x + 3.04, y0: y + .07, y1: y + 2.5, z }
        const deep = recess + .04
        piece(x, x + bay, y, o.y0, deep); piece(x, x + bay, o.y1, y + storey, deep)
        piece(x, o.x0, o.y0, o.y1, deep); piece(o.x1, x + bay, o.y0, o.y1, deep)
        flats.balcony(o, recess)
        continue
      }
      const main = { x0: x + .3, x1: x + 1.95, y0: y + .82, y1: y + 2.15, z }, side = { x0: x + 2.3, x1: x + 2.95, y0: y + .99, y1: y + 1.93, z }
      piece(x, x + bay, y, main.y0); piece(x, x + bay, main.y1, y + storey)
      piece(x, main.x0, main.y0, main.y1); piece(main.x1, side.x0, main.y0, main.y1); piece(side.x1, x + bay, main.y0, main.y1)
      piece(side.x0, side.x1, main.y0, side.y0); piece(side.x0, side.x1, side.y1, main.y1)
      const goods = r() < .45, caged = r() < .24
      flats.casement(main, 3, goods || caged)
      flats.louvres(side)
      // The ledge: its top a little over the foot of the opening, its underside clear of the washing poles.
      flats.stone(main.x0 - .06, main.x1 + .06, y + .75, y + .826, z - .19, z + .09)
      flats.stain('shade', x + 1.12, y + .75, 1.77, .2, z)
      for (const u of [.36, 1.89]) flats.stain('dirt', x + u + (r() - .5) * .12, y + .75, .22, .5 + r() * .5, z + .002)
      if (r() < .5) flats.stain('dirt', x + .7 + r() * .9, y + .75, .5 + r() * .5, .35 + r() * .4, z + .001)
      if (r() < .3) flats.stain('rust', x + 2.62, y + .99, .5, .5 + r() * .5, z)
      if (goods) flats.clutter(main.x0, main.x1, y + .826, z + .025)
      if (caged) {
        // A window grille the household has had welded on, standing out from the wall.
        const hue = r() < .5 ? '#48564a' : '#6b6a62', out = z + .24
        for (const q of [y + .84, y + 1.3, y + 2.19]) {
          flats.paint(hue, x + .26, x + 1.99, q, q + .022, out, out + .018)
          for (const u of [.26, 1.968]) flats.paint(hue, x + u, x + u + .022, q, q + .018, z - .008, out - .002)
        }
        for (let u = .265; u < 1.99; u += .145) flats.paint(hue, x + u, x + u + .012, y + .842, y + 2.205, out + .019, out + .031)
        flats.stain('rust', x + 1.12, y + .83, 1.75, .45, z + .003)
      }
      if (r() < .42) flats.cooler(x + 2.33, y + .34, z, .34)
      // Each fourth bay carries the waste pipe down its side.
      if (((k % 4) + 4) % 4 === 3) {
        flats.rod(new T.Vector3(x + 3.09, y, z + .065), new T.Vector3(x + 3.09, y + storey, z + .065), .045, '#6c6a5f')
        flats.paint('#57554b', x + 3.03, x + 3.15, y + 2.3, y + 2.36, z, z + .12)
        flats.stain('rust', x + 3.09, y + 2.3, .24, .9, z)
      }
    }
  }
  return flats.build(concrete('#cfc7ae'))
}

/**
 * The pierced concrete screens that light the stairs: to each storey a grid of bars standing out over the dark of
 * the stair, on a sill.
 */
export function screenBlocks(screens: [number, number, number, number, number][], tall: number) {
  const bars: T.BufferGeometry[] = [], holes: T.BufferGeometry[] = []
  for (const [x0, x1, foot, storeys, z] of screens) for (let f = 0; f < storeys; f++) {
    // The picture's screen runs from 14 to 114 of its 128 pixels down each storey.
    const y0 = foot + f * tall + tall * 14 / 128, y1 = foot + f * tall + tall * 114 / 128
    holes.push(new T.PlaneGeometry(x1 - x0, y1 - y0).translate((x0 + x1) / 2, (y0 + y1) / 2, z + .004))
    for (let i = 0; i <= 6; i++) { const x = x0 + (x1 - x0) * i / 6; bars.push(slab(x - .03, x + .03, y0, y1, z - .01, z + .09, 3, 3)) }
    for (let j = 0; j <= 10; j++) { const y = y0 + (y1 - y0) * j / 10; bars.push(slab(x0 + .032, x1 - .032, y - .028, y + .028, z - .01, z + .075, 3, 3)) }
    bars.push(slab(x0 - .12, x1 + .12, y0 - .12, y0 - .032, z - .01, z + .16, 3, 3))
  }
  const g = new T.Group()
  // The stair's shade behind the blocks.
  g.add(new T.Mesh(merge(holes), new T.MeshBasicMaterial({ color: '#23261f' })), new T.Mesh(merge(bars), concrete('#b9bda6')))
  return g
}

/** The flats over the shops, bay by bay, in front of the wall the piers stand on. */
export function podiumFront(west: number, east: number, step: number, front: number, walls: T.BufferGeometry[]) {
  const flats = estateFlats(1987), r = flats.random, thick = .56, high = 2.9
  for (const [base, from] of [[3.3, west], [podiumTop, step]]) {
    const piece = (p0: number, p1: number, q0: number, q1: number) => wall(walls, p0, p1, q0, q1, front - thick, front, base, 16, high)
    const first = Math.ceil((from - west) / 4 - .001), count = Math.floor((east - west) / 4 + .001)
    // Wall without windows where a bay is cut short by the step or the end.
    if (west + first * 4 - from > 2) {
      const end = west + first * 4, o = { x0: end - 2, x1: end - 1.2, y0: base + 1.3, y1: base + 2.4, z: front }
      piece(from, end, base, o.y0); piece(from, end, o.y1, base + high)
      piece(from, o.x0, o.y0, o.y1); piece(o.x1, end, o.y0, o.y1)
      flats.louvres(o)
      flats.stone(o.x0 - .06, o.x1 + .06, o.y0 - .07, o.y0 + .006, front - .18, front + .08)
      flats.stain('dirt', (o.x0 + o.x1) / 2, o.y0 - .07, 1, .9, front)
    } else piece(from, west + first * 4, base, base + high)
    piece(west + count * 4, east, base, base + high)
    for (let n = first; n < count; n++) {
      const x = west + n * 4, sill = base + 1.2, head = base + 2.56
      const o = { x0: x + .42, x1: x + 3.58, y0: sill, y1: head, z: front }
      piece(x, x + 4, base, sill); piece(x, x + 4, head, base + high)
      piece(x, o.x0, sill, head); piece(o.x1, x + 4, sill, head)
      const goods = r() < .5, cooled = r() < .4
      flats.casement(o, 4, goods || cooled)
      // The painted panel under the window, faded and patched.
      flats.paint(['#b98d62', '#8c9a7e', '#b5ad94', '#9a9c92', '#c0a878'][Math.floor(r() * 5)], x + .46, x + 3.54, base + .22, base + 1.0, front - .01, front + .012)
      for (let i = 0; i < 4; i++) flats.stain('dirt', x + .55 + i * .8 + r() * .4, sill - .14, .3 + r() * .5, .3 + r() * .7, front + .012)
      flats.stain('shade', x + 2, sill - .14, 3.2, .22, front + .016)
      // A moulded edge round the panel, and here and there a patch where the paint has come off to the render.
      for (const q of [base + .22, base + .97]) flats.paint('#c6c2b0', x + .46, x + 3.54, q, q + .03, front + .018, front + .03)
      for (const u of [.46, 1.99, 3.51]) flats.paint('#c6c2b0', x + u, x + u + .03, base + .252, base + .968, front + .018, front + .028)
      if (r() < .45) flats.paint('#9d9a8c', x + .7 + r() * 2.3, x + 3.2, base + .3 + r() * .2, base + .55, front + .012, front + .014)
      if (goods) flats.clutter(x + .45, x + 1.35, sill, front + .1)
      if (cooled) {
        flats.cooler(x + 2.86, sill + .002, front, .3, false)
      }
      // Poles pushed out from brackets under the sill, with the washing along the rail across them.
      if (r() < .62) {
        const y = sill - .17 - r() * .08
        for (const u of [.94, 3]) flats.paint('#4a4c46', x + u - .015, x + u + .015, y - .015, y + .015, front, front + .72)
        flats.rod(new T.Vector3(x + .8, y + .022, front + .672), new T.Vector3(x + 3.14, y + .022, front + .672), .013, '#a88c52')
        flats.hang(x + .98, x + 2.96, y + .01, front + .672, .7)
      }
    }
  }
  return flats.build(concrete('#e2ddcb'))
}

/** Rain dirt, damp at each floor and old patching on a painted wall, without any window in the picture. */
function weather(c: CanvasRenderingContext2D, r: () => number, w: number, h: number, n: number) {
  for (let i = 0; i < n; i++) {
    const x = r() * w, y = r() * h, long = h * (.03 + r() * r() * .2)
    const g = c.createLinearGradient(0, y, 0, y + long)
    g.addColorStop(0, `rgba(72,62,44,${.08 + r() * .2})`); g.addColorStop(1, 'rgba(72,62,44,0)')
    c.fillStyle = g; c.fillRect(x, y, 1 + r() * r() * 9, long)
  }
  for (let i = 0; i < w * h / 90; i++) { c.fillStyle = r() < .5 ? 'rgba(60,54,40,.09)' : 'rgba(255,250,230,.09)'; c.fillRect(r() * w, r() * h, 1 + r() * 3, 1 + r() * 3) }
}

/** Four bays by four storeys of the slab's painted wall (12.8 m by 11 m), with nothing drawn that is built. */
export function slabWallTile() {
  return canvasMap(1024, 1024, c => {
    const r = random(529)
    c.scale(2, 2)
    c.fillStyle = '#d6cbaa'; c.fillRect(0, 0, 512, 512)
    for (let row = 0; row < 4; row++) {
      const y = row * 128
      c.fillStyle = '#c9bb97'; c.fillRect(0, y + 30, 512, 58)
      for (let col = 0; col < 4; col++) {
        const x = col * 128
        c.fillStyle = ['#c9a883', '#c4a07c', '#bfae8c'][Math.floor(r() * 3)]; c.fillRect(x + 78, y + 30, 14, 58)
        // A patch repainted in a shade that does not match.
        if (r() < .4) { c.fillStyle = r() < .5 ? 'rgba(232,224,196,.55)' : 'rgba(168,160,134,.4)'; c.fillRect(x + r() * 90, y + 94 + r() * 10, 14 + r() * 34, 8 + r() * 18) }
      }
      // The slab edge of each floor: a shadowed drip line with damp gathering on it.
      c.fillStyle = 'rgba(60,52,36,.4)'; c.fillRect(0, y + 125, 512, 1.6)
      c.fillStyle = 'rgba(244,238,216,.5)'; c.fillRect(0, y + 126.6, 512, 1.4)
      for (let i = 0; i < 60; i++) { c.fillStyle = `rgba(74,76,54,${r() * .18})`; c.fillRect(r() * 512, y + 119 + r() * 5, 4 + r() * 20, 2 + r() * 5) }
    }
    weather(c, r, 512, 512, 420)
  })
}

/** Four 4 m bays of the bare concrete over the shops (16 m by 2.9 m). */
export function podiumWallTile() {
  return canvasMap(1024, 256, c => {
    const r = random(531)
    c.fillStyle = '#b3afa0'; c.fillRect(0, 0, 1024, 256)
    for (let i = 0; i < 40; i++) { c.fillStyle = r() < .5 ? 'rgba(206,200,182,.3)' : 'rgba(92,88,74,.18)'; c.fillRect(r() * 1024, r() * 256, 20 + r() * 90, 12 + r() * 50) }
    weather(c, r, 1024, 256, 260)
  })
}
