import type { CounterShop } from '../shared/counter-plan'
import { grocer } from './plan'
import { stockShelves } from '../shared/fittings'

export const counter: CounterShop = {
  ...grocer, seed: 234, tag: 'road-grocer', coolLight: false,
  fit(kit) {
    stockShelves(kit, 'road-grocer-tins', 'road-grocer-counter-jars')
  },
}
