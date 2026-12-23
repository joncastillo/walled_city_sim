import type { CounterShop } from '../shared/counter-plan'
import { grocer } from './plan'
import { counterJars } from '../shared/fittings'
import { shelfStock } from './shelf-stock'

export const counter: CounterShop = {
  ...grocer, seed: 234, tag: 'road-grocer', coolLight: false,
  fit(kit) {
    shelfStock(kit, 'road-grocer-tins')
    counterJars(kit, 'road-grocer-counter-jars')
  },
}
