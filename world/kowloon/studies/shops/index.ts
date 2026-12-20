import { tobacco } from './tobacco'
import { riceStore } from './rice'
import { redSign } from './redsign'
import { tiffin } from './tiffin'
import type { Shop } from './kit'

export type { Shop }
// Self-contained shop studies, not yet placed in any map. photo is the reference each one follows.
export const studies: Record<string, { photo: string, build: () => Shop | Promise<Shop> }> = {
  tobacco: { photo: 'P15', build: tobacco },
  rice: { photo: 'P39', build: riceStore },
  redSign: { photo: 'P28', build: redSign },
  tiffin: { photo: 'P35', build: tiffin },
}
