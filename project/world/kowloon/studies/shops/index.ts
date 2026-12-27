import { describe } from '../../../../../engine/entities'
import { tobacco, tobaccoFigures } from './tobacco'
import { riceStore, riceFigures } from './rice'
import { redSign } from './redsign'
import { tiffin, figures } from './tiffin'
import { loadArt } from './art'
import { noodleWorks, noodleFigures } from './noodle'
import { metalShop, metalFigures } from './metalshop'
import { packing, packingFigures } from './packing'
import type { Shop } from './kit'
import { dentureStudy, uprightStudy, jambStudy } from './signboards'
import { spillStudy, spillFigures } from './spill'
import { age } from './age'
import { castsStudy } from './casts'
import { dentalFrontStudy } from './dentalfront'
import { roofSignStudy } from './farfronts'
import { nightFrontStudy } from './night-front'
import { loadPeople, loadCrowd } from '../../../../components/characters/people'
import { colaStudy, kentStudy, nameBoardStudy, toothBillStudy, shutterStudy } from './roadfronts'

export type { Shop }
const study = (photo: string, build: () => Shop, load?: () => Promise<void>, grime = 0) => ({ photo, build: async () => {
  await Promise.all([loadArt(), load?.()])
  const shop = build()
  describe(shop.group, 'scene', shop.group.name || 'Shop study', [photo])
  if (grime) age(shop.group, grime)
  return shop
} })
// Self-contained shop studies; south/walk/study-shops.ts places them. photo is the reference each one follows.
export const studies: Record<string, ReturnType<typeof study>> = {
  tobacco: study('P15', tobacco, tobaccoFigures, .75),
  rice: study('P39', riceStore, riceFigures, .6),
  redSign: study('P28', redSign, undefined, .65),
  tiffin: study('P35', tiffin, figures, .5),
  noodle: study('study-8', noodleWorks, noodleFigures),
  metal: study('P65', metalShop, metalFigures),
  packing: study('P36', packing, packingFigures),
  denture: study('P47', dentureStudy),
  spill: study('P07', spillStudy, spillFigures),
  jamb: study('P14', jambStudy),
  upright: study('P47', uprightStudy),
  casts: study('P19', castsStudy),
  dentalFront: study('P05', dentalFrontStudy, () => loadPeople(true).then(loadCrowd)),
  roofSign: study('P60', roofSignStudy),
  nightFront: study('P61', nightFrontStudy, () => loadPeople()),
  cola: study('P03', colaStudy),
  kent: study('P06', kentStudy),
  nameBoard: study('P18', nameBoardStudy),
  toothBill: study('P18', toothBillStudy),
  shutter: study('P04', shutterStudy, () => loadPeople().then(loadCrowd)),
}
