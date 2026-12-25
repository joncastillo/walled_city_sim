import * as T from 'three'
import { canvasMap } from '../../../materials/canvas-map'
import { box } from '../../../engine/objects'
import { wallFinish } from '../../../materials/wall-finish'
import { enamel } from '../../../components/signs/enamel'
import { candle } from '../../../components/household/candle'
import { worker } from '../../../components/characters/worker'
import { ownHeads } from '../../../components/characters/people/own-heads'
import { provisions } from '../shops/provisions'
import { lightStock } from './shop-light'
import { settle, shareMaterials } from '../shops/shared/settle'
import { keung, rowLot, shops, type Shop } from './shops'

// His meter has failed, so he trades by candlelight (the older lane's power cut): two on the counter and one by the front.
export const stands: [number, number, number, number][] = [[3.33, .888, 1.41, .12], [3.8, .888, 1.45, .075], [.925, .85, 1.36, .1]]

export function keungStock() {
  const stock = new T.Group()
  provisions(stock, wallFinish('tile', 94, '#a8b4ad', .48), wallFinish('cement', 14, '#aca597', .91))
  // The back store would run out of the building: it goes, and its doorway is left dark.
  for (const m of [...stock.children]) if (new T.Box3().setFromObject(m).min.x > 5.15) stock.remove(m)
  box(stock, [5.2, 1.31, .92], [.02, 2.62, 1.68], '#0b0a09')
  // A faded cloth on a cord hangs across the upper part of the doorway, parted in the middle.
  const cloth = new T.MeshStandardMaterial({ color: '#4c6076', roughness: .95, side: T.DoubleSide })
  for (const side of [-1, 1]) {
    const panel = new T.PlaneGeometry(.76, 1.12, 18, 8), p = panel.attributes.position
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i) / .76, hang = .5 - p.getY(i) / 1.12
      p.setZ(i, Math.sin(u * 34 + side) * .028 * (.3 + hang))
      p.setX(i, p.getX(i) + side * Math.max(0, -side * u) * hang * hang * .2)
    }
    panel.computeVertexNormals()
    const half = new T.Mesh(panel, cloth)
    half.position.set(5.13, 1.58, .92 + side * .39)
    half.rotation.y = -Math.PI / 2
    stock.add(half)
  }
  box(stock, [5.13, 2.15, .92], [.012, .012, 1.68], '#8b7c5e')
  // Strings of dried sausage hang from the same cord at both jambs.
  const meat = [new T.MeshStandardMaterial({ color: '#6e2a1e', roughness: .35 }), new T.MeshStandardMaterial({ color: '#4a1d16', roughness: .4 })]
  for (const [at, n] of [[.5, 6], [1.34, 5]]) for (let k = 0; k < n; k++) {
    const z = at + (k - n / 2) * .028, long = .24 + (k * 5 % 3) * .025, x = 5.075 - (k % 2) * .022
    box(stock, [x, 2.085, z], [.004, .13, .004], '#b5a272')
    const link = new T.Mesh(new T.CapsuleGeometry(.012, long, 3, 8), meat[(k * 3) % 2])
    link.position.set(x, 2.02 - long / 2, z)
    link.rotation.x = ((k * 7 % 5) - 2) * .025
    stock.add(link)
  }
  return stock
}

// Uncle Keung's provisions shop, moved here from the older lane and set in the hairdresser's building.
export function keungShop(root: T.Group, room: T.Group, s: Shop, low: boolean) {
  const stock = keungStock()
  // The stock never moves, and unmerged it took about 2,700 draw calls.
  shareMaterials(stock)
  lightStock(stock)
  settle(stock)
  // The model's +x must point into the lot.
  room.rotation.y = Math.atan2(-s.nz, s.nx)
  room.position.set(s.x - s.nx * keung.front + s.nz * keung.middle, 0, s.z - s.nz * keung.front - s.nx * keung.middle)
  room.add(stock)
  piers(root, s)
  const candles = stands.map(([x, y, z, height], i) => {
    const one = candle(height, i + 1, [1.5, 1.1, .7][i])
    one.model.position.set(x, y, z)
    // A chipped enamel saucer under each, to catch the wax.
    const dish = new T.Mesh(new T.LatheGeometry([[0, 0], [.04, 0], [.062, .012], [.066, .016], [.058, .013], [.038, .004], [0, .004]].map(([r, h]) => new T.Vector2(r, h)), 24), new T.MeshStandardMaterial({ color: '#d8d6c8', roughness: .22, side: T.DoubleSide }))
    const rim = new T.Mesh(new T.TorusGeometry(.064, .0025, 6, 28).rotateX(Math.PI / 2), new T.MeshStandardMaterial({ color: '#2c4a63', roughness: .3 }))
    dish.position.set(x, y - .002, z)
    rim.position.set(x, y + .0135, z)
    room.add(dish, rim)
    room.add(one.model)
    return one
  })
  const keeper = worker(true, new T.Vector3(0, 1.1, .5), 'keeper', ownHeads.northKeeper)
  keeper.model.position.set(3.26, 0, 2.05)
  stock.add(keeper.model)
  const sign = enamel('\u{5f37}\u{8a18}\u{58eb}\u{591a}', 1.9, .42, '#e6dab5', '#7a241c', 0, 'KEUNG STORE')
  sign.position.set(keung.front - .14, 2.8, keung.middle)
  sign.rotation.y = -Math.PI / 2
  stock.add(sign)
  if (!low) {
    // Only a little spill from the lane, so the candles carry the room.
    const glow = new T.PointLight('#ffc47a', .7, 5, 1.5)
    glow.position.set(s.x + s.nx * 1.4, 2.35, s.z + s.nz * 1.4)
    root.add(glow)
  }
  ;(root.userData.tickers ??= []).push((time: number, dt: number, at: T.Vector3) => {
    const near = (at.x - s.x) ** 2 + (at.z - s.z) ** 2 < 100
    keeper.model.visible = near
    for (const one of candles) one.flicker(time)
    if (near) keeper.update(time, dt, at)
  })
}

// The old lane's room is narrower than the frontage, so tiled piers close the sides.
function piers(root: T.Group, s: Shop) {
  const tile = wallFinish('tile', 94, '#a8b4ad', .48)
  for (const side of [-1, 1]) {
    const u = side * (s.width / 2 - .17)
    box(root, [s.x + s.tx * u + s.nx * .09, 1.5, s.z + s.tz * u + s.nz * .09], [.34, 3, .18], tile).rotation.y = Math.atan2(s.nx, s.nz)
  }
}

// Painted boards on the two buildings at alley B's mouth, with their wording as the owner asked: one across both shops on
// the left, one over the cycle shop on the right.
// A small mark sprayed beside each shop's doorway saying who made it. [along the shop front, distance into the wall],
// both measured in play to sit on flat wall; in shop order.
const spots: ([number, number, number?] | null)[] = [[-1.95, -.035], [-2.22, -.008], [-1.27, -.18], [2.2, -.022, .48], [1.42, -.002], [1.42, -.002], null]

export function billboards() {
  const g = new T.Group()
  // Who built each shop, sprayed small beside its doorway: the OpenAI knot for the shop made with GPT Astra and the
  // Anthropic mark for those made with Claude.
  const spray = (ink: string, draw: (c: CanvasRenderingContext2D) => void) => new T.MeshStandardMaterial({ roughness: .9, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, map: canvasMap(256, 256, c => {
    c.strokeStyle = c.fillStyle = ink; c.lineCap = c.lineJoin = 'round'
    c.shadowColor = ink; c.shadowBlur = 9
    draw(c)
    // Overspray and two runs of paint.
    c.shadowBlur = 0
    for (let i = 0; i < 260; i++) { const a = i * 2.4, d = 70 + (i * 37) % 56; c.globalAlpha = .12 + (i % 5) * .07; c.fillRect(128 + Math.cos(a) * d, 128 + Math.sin(a) * d, 2 + i % 3, 2 + i % 3) }
    c.globalAlpha = .7; c.fillRect(92, 180, 5, 54); c.fillRect(167, 176, 4, 34)
  }) })
  const astra = spray('#e8e6dc', c => {
    c.lineWidth = 13; c.translate(128, 122)
    for (let k = 0; k < 6; k++) {
      c.save(); c.rotate(k * Math.PI / 3)
      c.beginPath(); c.moveTo(-32, 4); c.lineTo(-32, -52); c.arc(-2, -52, 30, Math.PI, Math.PI * 1.84); c.stroke()
      c.restore()
    }
    c.setTransform(1, 0, 0, 1, 0, 0)
  })
  const sonnet = spray('#d97757', c => {
    const path = (points: [number, number][]) => { points.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath() }
    c.beginPath()
    path([[30, 190], [78, 62], [110, 62], [158, 190], [125, 190], [115, 162], [72, 162], [62, 190]])
    path([[82, 135], [94, 100], [106, 135]])
    c.fill('evenodd')
    c.beginPath(); path([[136, 62], [169, 62], [226, 190], [193, 190]]); c.fill()
  })
  shops.forEach((s, i) => {
    const spot = spots[i]
    if (!spot) return // A stair carries its number instead.
    const [along, into, high = 1.45] = spot, sheet = new T.Mesh(new T.PlaneGeometry(.36, .36), s.lot === rowLot ? astra : sonnet)
    sheet.position.set(s.x + s.tx * along + s.nx * (into - .012), high, s.z + s.tz * along + s.nz * (into - .012))
    sheet.rotation.set(0, Math.atan2(-s.nx, -s.nz), (i % 2 ? 1 : -1) * .06, 'YXZ')
    g.add(sheet)
  })
  return g
}
