import * as T from 'three'
import { random } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { materials, parts, weatherBoard, type Materials, type Parts } from './kit'
import { trades, type Trade } from './trades'

// The row of shops under a Housing Authority podium: a recessed unit to each 4 m bay between white piers, under a
// painted name board. Units are shut behind a corrugated roller shutter, part raised, drawn across with a folding
// gate or wide open. The piers and canopy belong to the building. Metres; shops face +z on the line z = front.
export const SHOP_DEPTH = 1.5
export type Unit = {
  /** Middle of the bay along the row. */
  x: number
  /** What is inside. A unit with no trade stays shuttered. */
  trade?: Trade
  state: 'shut' | 'half' | 'gate' | 'open' | 'office' | 'stair'
  /** Characters on the name board; left out where the building paints its own. */
  name?: string
}

const CEILING = 2.5, BAY = 4

function shutter(p: Parts, m: Materials, x0: number, x1: number, hem: number, z: number, r: () => number) {
  // Each slat is a shallow curve with a hard lap under it.
  const g = new T.PlaneGeometry(x1 - x0, CEILING - hem, 1, Math.round((CEILING - hem) / .015)).translate((x0 + x1) / 2, (CEILING + hem) / 2, z)
  const at = g.attributes.position, uv = g.attributes.uv, shift = r()
  for (let i = 0; i < at.count; i++) {
    const y = at.getY(i)
    at.setZ(i, z + Math.sin((y - hem) / .075 % 1 * Math.PI) * .014)
    uv.setXY(i, uv.getX(i) * .9 + shift, y / CEILING)
  }
  g.computeVertexNormals()
  p.add(m.shutters[Math.floor(r() * m.shutters.length)], g)
  // Bottom bar, its two lifting handles and the padlocked hasp.
  p.box(m.iron, x0, x1, hem, hem + .07, z - .012, z + .034)
  for (const u of [.22, .78]) { const x = x0 + (x1 - x0) * u; p.rod(m.steel, [x - .08, hem + .1, z + .045], [x + .08, hem + .1, z + .045], .008) }
  p.box(m.steel, (x0 + x1) / 2 - .035, (x0 + x1) / 2 + .035, hem + .015, hem + .09, z + .034, z + .056)
}

// An expanding steel gate: pairs of uprights with flats crossed between them, top and bottom rollers.
function gate(p: Parts, m: Materials, x0: number, x1: number, z: number) {
  const n = Math.round((x1 - x0) / .17), step = (x1 - x0) / n
  for (let i = 0; i <= n; i++) {
    const x = x0 + i * step
    p.box(m.iron, x - .009, x + .009, .03, 2.34, z - .006, z + .006)
    if (i === n) break
    for (let y = .18; y < 2.05; y += .48) {
      p.rod(m.iron, [x, y, z + .012], [x + step, y + .34, z + .012], .005, 4)
      p.rod(m.iron, [x, y + .34, z + .018], [x + step, y, z + .018], .005, 4)
      p.add(m.steel, new T.SphereGeometry(.009, 6, 4).translate(x + step / 2, y + .17, z + .022))
    }
  }
  for (const y of [.012, 2.36]) p.box(m.steel, x0 - .02, x1 + .02, y - .012, y + .018, z - .02, z + .02)
}

function boardMap(name: string, seed: number) {
  // Neighbouring seeds start alike, so the colours are drawn from the name itself.
  const r = random(seed)
  const colours = [['#e2dcc6', '#9c231c'], ['#1f1e1b', '#d9b95a'], ['#96261c', '#ece3ca'], ['#1f467a', '#ece3ca'], ['#e2dcc6', '#1d1c1a'], ['#2e5a44', '#ece3ca']]
  const [ground, ink] = colours[(name.charCodeAt(0) + name.length) % colours.length]
  const map = canvasMap(1024, 176, c => {
    c.fillStyle = ground; c.fillRect(0, 0, 1024, 176)
    c.strokeStyle = ink; c.lineWidth = 5; c.strokeRect(14, 14, 996, 148)
    c.fillStyle = ink; c.textAlign = 'center'; c.textBaseline = 'middle'
    c.font = '900 108px "SignBrushEstate", "DFKai-SB", "KaiTi", "Noto Serif CJK TC", serif'
    const chars = [...name]
    chars.forEach((ch, i) => c.fillText(ch, 512 + (i - (chars.length - 1) / 2) * 190, 94))
    // Lifted paint, rain runs and rust from the fixings.
    for (let i = 0; i < 700; i++) { c.fillStyle = r() < .4 ? 'rgba(178,166,138,.24)' : 'rgba(70,52,32,.3)'; c.beginPath(); c.ellipse(r() * 1024, r() * r() * 176, 1 + r() * r() * 7, .8 + r() * 2, r(), 0, 7); c.fill() }
    for (let i = 0; i < 40; i++) {
      const x = r() * 1024, y = r() * 40, long = 30 + r() * 130, run = c.createLinearGradient(0, y, 0, y + long)
      run.addColorStop(0, 'rgba(96,58,28,.45)'); run.addColorStop(1, 'rgba(96,58,28,0)')
      c.fillStyle = run; c.fillRect(x, y, 2 + r() * 6, long)
    }
  })
  weatherBoard(map)
  return new T.MeshLambertMaterial({ map, emissive: '#fff0d8', emissiveMap: map, emissiveIntensity: .12 })
}

export function podiumShops({ units, front, low = false }: { units: Unit[], front: number, low?: boolean }) {
  const p = parts(front, SHOP_DEPTH), m = materials(), boards = new T.Group(), back = front - SHOP_DEPTH
  units.forEach((unit, k) => {
    const r = random(9100 + Math.round(unit.x * 7)), west = unit.x - BAY / 2, x0 = west + .22, x1 = west + BAY - .22
    // Ceiling slab and name board band, party walls, the floor and the step at the door.
    p.box(m.concrete, west, west + BAY, CEILING, 3.2, back, front - .005)
    for (const [a, b] of [[west, x0], [x1, west + BAY]]) p.box(m.concrete, a, b, 0, CEILING, back, front - .004)
    p.box(m.floor, x0, x1, 0, .025, back, front - .14, .8)
    p.box(m.concrete, x0, x1, 0, .06, front - .14, front + .07, .7)
    // Door frame and the guides the shutter runs in, with its drum box at the head.
    for (const x of [x0, x1 - .055]) p.box(m.steel, x, x + .055, .05, CEILING, front - .13, front - .04)
    if (unit.state !== 'stair' && unit.state !== 'office') p.box(m.iron, x0, x1, CEILING - .17, CEILING, front - .15, front + .03)
    if (unit.name) {
      const board = new T.Mesh(new T.PlaneGeometry(3.4, .58), boardMap(unit.name, 40 + Math.round(unit.x)))
      board.position.set(unit.x, 2.86, front + .045)
      boards.add(board)
      for (const y of [2.55, 3.15]) p.box(m.wood, unit.x - 1.74, unit.x + 1.74, y, y + .035, front - .005, front + .07, .6)
      for (const x of [-1.74, 1.705]) p.box(m.wood, unit.x + x, unit.x + x + .035, 2.58, 3.15, front - .005, front + .07, .6)
    }
    if (unit.state === 'office') {
      // Glazed double doors under a fanlight, a notice case beside them and a letter slot.
      p.box(m.concrete, x0, x1, 0, CEILING, front - .3, front - .16)
      for (const x of [unit.x - .82, unit.x + .02]) {
        p.box(m.wood, x, x + .8, .06, 2.1, front - .16, front - .12, .7)
        p.add(m.mirror, new T.PlaneGeometry(.62, 1.3).translate(x + .4, 1.3, front - .117))
        for (let u = .15; u < .7; u += .13) p.rod(m.iron, [x + u, .65, front - .11], [x + u, 1.95, front - .11], .006, 4)
        p.rod(m.steel, [x + (x < unit.x ? .72 : .08), .95, front - .1], [x + (x < unit.x ? .72 : .08), 1.15, front - .1], .012)
      }
      p.add(m.mirror, new T.PlaneGeometry(1.6, .28).translate(unit.x, 2.28, front - .158))
      p.box(m.wood, x1 - .92, x1 - .12, .95, 1.85, front - .17, front - .11, .5)
      for (let i = 0; i < 6; i++) p.add(m.goods, p.packed(new T.PlaneGeometry(.28, .22).rotateZ((r() - .5) * .08).translate(x1 - .7 + (i % 2) * .36, 1.67 - Math.floor(i / 2) * .27, front - .105), [3, 13, 7][i % 3]))
      return
    }
    if (unit.state === 'stair') {
      // The way through to the estate stair: steps rising into the dark behind a half-drawn gate, a pipe rail.
      p.box(m.stairwell, x0, x1, 0, CEILING, back - .02, back)
      for (let i = 0; i < 7; i++) p.box(m.stairwell, unit.x - .9, unit.x + .9, 0, .16 * (i + 1), back, front - .35 - i * .16, .6)
      for (const x of [unit.x - .92, unit.x + .92]) {
        p.box(m.stairwell, x < unit.x ? x0 : x, x < unit.x ? x : x1, 0, CEILING, front - .3, front - .22)
        p.rod(m.steel, [x + (x < unit.x ? .06 : -.06), .95, front - .35], [x + (x < unit.x ? .06 : -.06), 2.0, back + .1], .02, 8)
      }
      gate(p, m, unit.x - .9, unit.x - .35, front - .16)
      return
    }
    if (unit.state === 'shut' || !unit.trade) {
      shutter(p, m, x0 + .04, x1 - .04, .06, front - .09, r)
      return
    }
    // The room: walls, a fluorescent tube on the ceiling and the trade's fittings.
    const wall = m.walls[k % m.walls.length]
    const foot = .026, height = CEILING - foot - .001, mid = foot + height / 2
    const rear = back + .006, reveal = front - .14 - rear
    p.add(wall, new T.PlaneGeometry(x1 - x0 - .008, height, 1, 4).translate(unit.x, mid, rear))
    for (const [x, s] of [[x0 + .004, 1], [x1 - .004, -1]]) {
      const side = new T.PlaneGeometry(reveal, height, 3, 4)
      p.add(wall, side.rotateY(s * Math.PI / 2).translate(x, mid, rear + reveal / 2))
    }
    p.box(m.enamel, unit.x - .66, unit.x + .66, CEILING - .06, CEILING - .025, front - .66, front - .5)
    p.rod(m.tube, [unit.x - .62, CEILING - .085, front - .58], [unit.x + .62, CEILING - .085, front - .58], .022, 8)
    trades[unit.trade]({ p, m, x0, x1, front: front - .14, back, r, low })
    if (unit.state === 'half') shutter(p, m, x0 + .04, x1 - .04, 1.5 + r() * .35, front - .08, r)
    if (unit.state === 'gate') gate(p, m, x0 + .06, x1 - .06, front - .08)
  })
  const group = p.done()
  group.add(boards)
  group.name = 'podium-shops'
  return group
}
