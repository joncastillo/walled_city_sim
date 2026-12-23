import type { CounterShop } from '../shared/counter-plan'
import { herbs } from './plan'
import { counterThings } from './counter-things'
import { counterJars } from '../shared/fittings'
import { medicineCabinet } from '../shared/medicine-cabinet'
import { herbs as dried } from '../../../../components/retail/herb-jar'
import { shelfJars } from './shelf-jars'

export const counter: CounterShop = {
  ...herbs, seed: 819, tag: 'road-herbalist', coolLight: false,
  fit(kit) {
    medicineCabinet(kit)
    counterThings(kit)
    shelfJars(kit, 'road-herbalist-jars')
    counterJars(kit, 'road-herbalist-counter-jars', dried)
  },
}
