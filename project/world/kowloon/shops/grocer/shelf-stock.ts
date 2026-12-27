import * as T from 'three'
import { stockRun, type Stock } from '../../../../components/retail/plank-shelf'
import { about } from '../../../../../engine/tag'
import { shopEntry, type CounterKit } from '../shared/counter-plan'
import { wallShelves } from '../shared/fittings'

// Printed tins and packets in two rows on each board. The wares are illustrative.
// [front goods, back goods, front stack, back stack] from the lowest board up.
const rows: [Stock, Stock, number, number][] = [['tins', 'tins', 2, 2], ['flat', 'tins', 3, 2], ['boxes', 'paper', 3, 1]]
const size = 1.3

export function shelfStock(kit: CounterKit, tag: string) {
  const tops = wallShelves(kit, tag)
  about(kit.g, tag, () => {
    for (const [i, top] of tops.entries()) {
      const [front, back, low, high] = rows[i]
      // Each run is built facing +Z, then turned so it faces the aisle.
      for (const [kind, stack, x] of [[front, low, 1.03], [back, high, 1.27]] as const) {
        const run = new T.Group()
        run.position.set(x, top, shopEntry.counterStart + .08)
        run.rotation.y = -Math.PI / 2
        run.scale.setScalar(size)
        kit.g.add(run)
        stockRun(run, kind, 0, 2.72 / size, () => 0, 0, stack, i * 13 + Math.round(x * 100))
      }
    }
  })
}
