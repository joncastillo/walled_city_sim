import type { CounterShop } from '../shared/counter-plan'
import { herbs } from './plan'
import { medicineCabinet, stockShelves } from '../shared/fittings'

export const counter: CounterShop = {
  ...herbs, seed: 819, tag: 'road-herbalist', coolLight: false,
  fit(kit) {
    medicineCabinet(kit)
    stockShelves(kit, 'road-herbalist-jars', 'road-herbalist-counter-jars')
  },
}
