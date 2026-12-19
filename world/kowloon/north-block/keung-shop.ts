import * as T from 'three'
import { canvasMap } from '../../../materials/canvas-map'
import { wallFinish } from '../../../materials/wall-finish'
import { enamel } from '../../../components/signs/enamel'
import { worker } from '../../../components/characters/worker'
import { provisions } from '../kwong-ming/workshop/provisions'
import { settle, shareMaterials } from './settle'
import { keung, shops, type Shop } from './shops'

// Uncle Keung's provisions shop, moved here from the older lane and set beside the hairdresser.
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
  const keeper = worker(true, new T.Vector3(0, 1.1, .5))
  keeper.model.position.set(3.26, 0, 2.05)
  stock.add(keeper.model)
  const sign = enamel('\u{5f37}\u{8a18}\u{58eb}\u{591a}', 1.9, .42, '#e6dab5', '#7a241c', 0, 'KEUNG STORE')
  sign.position.set(keung.front - .14, 2.8, keung.middle)
  sign.rotation.y = -Math.PI / 2
  stock.add(sign)
  if (!low) {
    const glow = new T.PointLight('#ffd49a', 5, 6, 1.5)
    glow.position.set(s.x + s.nx * 1.4, 2.35, s.z + s.nz * 1.4)
    root.add(glow)
  }
  ;(root.userData.tickers ??= []).push((time: number, dt: number, at: T.Vector3) => {
    const near = (at.x - s.x) ** 2 + (at.z - s.z) ** 2 < 100
    keeper.model.visible = near
    if (near) keeper.update(time, dt, at)
  })
}

// Painted boards on the two buildings at alley B's mouth, with their wording as the owner asked: one across both shops on
// the left, one over the cycle shop on the right.
export function billboards() {
  const g = new T.Group()
  const pair = shops.filter(s => s.lot === 1), cycle = shops.filter(s => s.kind === 'cycle')
  g.add(board(pair, 'Done by GPT Astra', '#8e2118', '#e7ddbd'), board(cycle, 'Done by Claude Sonnet', '#1f4a3a', '#e2d5b0'))
  return g
}

function board(under: Shop[], words: string, ink: string, paper: string) {
  const g = new T.Group(), s = under[0]
  const x = under.reduce((n, p) => n + p.x, 0) / under.length, z = under.reduce((n, p) => n + p.z, 0) / under.length
  const width = under.length > 1 ? 5.4 : 4.2
  g.position.set(x - s.nx * .3, 4.05, z - s.nz * .3)
  g.rotation.y = Math.atan2(-s.nx, -s.nz)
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
