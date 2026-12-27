import * as T from 'three'
import { loadGoods } from '../../../../components/retail/goods'
import { loadProduce } from '../../../../components/retail/produce'
import { keungStock, stands } from '../keung-shop'
import { shopScene } from '../shop-bake'

export async function bakeScene() {
  await Promise.all([loadGoods(), loadProduce()])
  const size = 768
  const room = shopScene(keungStock(), size)
  // The keeper is moving. Bake the steady candle glow only, and leave
  // the flickering highlights and the keeper under the live lights.
  for (const [x, y, z, h] of stands) {
    const flame = new T.Mesh(new T.SphereGeometry(.043, 10, 6), new T.MeshBasicMaterial())
    flame.position.set(x, y + h + .032, z)
    room.add(flame)
  }
  return { room, size, samples: 128, lamp: 68, lampColor: [1, .56, .25], sky: [.19, .22, .28] }
}
