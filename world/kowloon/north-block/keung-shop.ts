import * as T from 'three'
import { canvasMap } from '../../../materials/canvas-map'
import { wallFinish } from '../../../materials/wall-finish'
import { enamel } from '../../../components/signs/enamel'
import { candle } from '../../../components/household/candle'
import { worker } from '../../../components/characters/worker'
import { provisions } from '../kwong-ming/workshop/provisions'
import { settle, shareMaterials } from './settle'
import { keung, recess, shops, type Shop } from './shops'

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
export function billboards() {
  const g = new T.Group()
  const astra = ['Done by GPT Astra', '#8e2118', '#e7ddbd'] as const, sonnet = ['Done by Claude Sonnet', '#1f4a3a', '#e2d5b0'] as const
  // High on the road faces either side of the lane mouth.
  g.add(board(6.2, 1.1, 0, 1, 4.6, 5.4, ...astra), board(-6, 1.3, 0, 1, 4.6, 4.2, ...sonnet))
  // Over the doors in the lane. Past the first few metres the extensions overhang, so the board goes on their face.
  const over = (s: Shop, [words, ink, paper]: typeof astra | typeof sonnet) => {
    const out = s.z > 6 ? recess(s) + .04 : .06
    g.add(board(s.x - s.nx * out, s.z - s.nz * out, s.nx, s.nz, 3.45, 2.4, words, ink, paper))
  }
  for (const s of shops) over(s, s.lot === 1 ? astra : sonnet)
  return g
}

// (nx, nz) points into the wall the board hangs on.
function board(x: number, z: number, nx: number, nz: number, y: number, width: number, words: string, ink: string, paper: string) {
  const g = new T.Group()
  g.position.set(x, y, z)
  g.rotation.y = Math.atan2(-nx, -nz)
  const map = canvasMap(1024, 224, c => {
    c.fillStyle = paper; c.fillRect(0, 0, 1024, 224)
    c.strokeStyle = ink; c.lineWidth = 14; c.strokeRect(14, 14, 996, 196)
    c.fillStyle = ink; c.textAlign = 'center'; c.textBaseline = 'middle'
    c.font = 'bold 104px sans-serif'; c.fillText(words, 512, 118, 940)
    // Weathering: rain streaks and flaked paint.
    let n = 7
    const rand = () => (n = (n * 16807) % 2147483647) / 2147483647
    for (let i = 0; i < 240; i++) {
      c.fillStyle = 'rgba(70,56,40,' + (.04 + rand() * .1) + ')'
      c.fillRect(rand() * 1024, rand() * 90, 2 + rand() * 5, 20 + rand() * 120)
    }
  })
  const face = new T.MeshLambertMaterial({ map, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: .22 })
  const frame = new T.MeshLambertMaterial({ color: '#3b332b' })
  g.add(new T.Mesh(new T.BoxGeometry(width, width * .219, .1), [frame, frame, frame, frame, face, frame]))
  return g
}
