import * as T from 'three'
import { canvasMap } from '../../../materials/canvas-map'
import { wallFinish } from '../../../materials/wall-finish'
import { enamel } from '../../../components/signs/enamel'
import { candle } from '../../../components/household/candle'
import { worker } from '../../../components/characters/worker'
import { provisions } from '../kwong-ming/workshop/provisions'
import { settle, shareMaterials } from './settle'
import { keung, shops, type Shop } from './shops'

// His meter has failed, so he trades by candlelight (the older lane's power cut): two on the counter and one by the front.
const stands: [number, number, number, number][] = [[3.33, .888, 1.41, .12], [3.8, .888, 1.45, .075], [.925, .85, 1.36, .1]]

// Uncle Keung's provisions shop, moved here from the older lane and set in the hairdresser's building.
export function keungShop(root: T.Group, room: T.Group, s: Shop, low: boolean) {
  const stock = new T.Group()
  provisions(stock, wallFinish('tile', 94, '#a8b4ad', .48), wallFinish('cement', 14, '#aca597', .91))
  // The stock never moves, and unmerged it took about 2,700 draw calls.
  shareMaterials(stock)
  settle(stock)
  // The model's +x must point into the lot.
  room.rotation.y = Math.atan2(-s.nz, s.nx)
  room.position.set(s.x - s.nx * keung.front + s.nz * keung.middle, 0, s.z - s.nz * keung.front - s.nx * keung.middle)
  room.add(stock)
  const candles = stands.map(([x, y, z, height], i) => {
    const one = candle(height, i + 1, [1.5, 1.1, .7][i])
    one.model.position.set(x, y, z)
    room.add(one.model)
    return one
  })
  const keeper = worker(true, new T.Vector3(0, 1.1, .5))
  keeper.model.position.set(3.26, 0, 2.05)
  stock.add(keeper.model)
  const sign = enamel('\u{5f37}\u{8a18}\u{58eb}\u{591a}', 1.9, .42, '#e6dab5', '#7a241c', 0, 'KEUNG STORE')
  sign.position.set(keung.front - .14, 2.8, keung.middle)
  sign.rotation.y = -Math.PI / 2
  stock.add(sign)
  if (!low) {
    // Only a little spill from the lane, so the candles carry the room.
    const glow = new T.PointLight('#ffd49a', .9, 6, 1.5)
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

// Painted boards on the two buildings at alley B's mouth, with their wording as the owner asked: one across both shops on
// the left, one over the cycle shop on the right.
// A small handbill pasted beside each shop's doorway saying who made it. [along the shop front, distance into the wall],
// both measured in play to sit on flat wall; in shop order.
const spots: [number, number][] = [[-1.35, -.19], [1.62, -.19], [-1.27, -.18], [-1.2, -.18], [1.62, -.005]]

export function billboards() {
  const g = new T.Group()
  const paper = (maker: string, ink: string) => new T.MeshStandardMaterial({ roughness: .95, map: canvasMap(256, 340, c => {
    c.fillStyle = '#e4d9bb'; c.fillRect(0, 0, 256, 340)
    c.strokeStyle = ink; c.lineWidth = 5; c.strokeRect(14, 14, 228, 312)
    c.fillStyle = ink; c.textAlign = 'center'; c.textBaseline = 'middle'
    c.font = '38px serif'; c.fillText('Done by', 128, 92)
    const words = maker.split(' ')
    c.font = 'bold 62px serif'
    words.forEach((word, i) => c.fillText(word, 128, 178 + i * 72, 200))
    // Paste stains and a curled, torn foot.
    for (let i = 0; i < 90; i++) { c.fillStyle = `rgba(120,92,48,${.04 + (i % 7) * .012})`; c.fillRect((i * 97) % 250, (i * 61) % 330, 4 + i % 11, 3 + i % 5) }
    c.fillStyle = '#8d8268'
    for (let x = 0; x < 256; x += 16) c.fillRect(x, 340 - (x * 7 % 13), 16, 14)
  }) })
  const astra = paper('GPT Astra', '#8e2118'), sonnet = paper('Claude Sonnet', '#1f4a3a')
  shops.forEach((s, i) => {
    const [along, into] = spots[i], sheet = new T.Mesh(new T.PlaneGeometry(.3, .4), s.lot === 1 ? astra : sonnet)
    sheet.position.set(s.x + s.tx * along + s.nx * (into - .012), 1.5, s.z + s.tz * along + s.nz * (into - .012))
    sheet.rotation.set(0, Math.atan2(-s.nx, -s.nz), (i % 2 ? 1 : -1) * .045, 'YXZ')
    g.add(sheet)
  })
  return g
}
