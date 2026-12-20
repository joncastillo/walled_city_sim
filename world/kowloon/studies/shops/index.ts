import { tobacco, tobaccoFigures } from './tobacco'
import { riceStore, riceFigures } from './rice'
import { redSign } from './redsign'
import { tiffin, figures } from './tiffin'
import { loadArt } from './art'
import { noodleWorks, noodleFigures } from './noodle'
import { metalShop, metalFigures } from './metalshop'
import { packing, packingFigures } from './packing'
import type { Shop } from './kit'

export type { Shop }
const study = (photo: string, build: () => Shop, load?: () => Promise<void>) => ({ photo, build: async () => { await Promise.all([loadArt(), load?.()]); return build() } })
// Self-contained shop studies, not yet placed in any map. photo is the reference each one follows.
export const studies: Record<string, ReturnType<typeof study>> = {
  tobacco: study('P15', tobacco, tobaccoFigures),
  rice: study('P39', riceStore, riceFigures),
  redSign: study('P28', redSign),
  tiffin: study('P35', tiffin, figures),
  noodle: study('study-8', noodleWorks, noodleFigures),
  metal: study('P65', metalShop, metalFigures),
  packing: study('P36', packing, packingFigures),
}
