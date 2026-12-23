// The sewing workshop's cloth and fittings, modelled by tools-project/blender/b1/sewing.py. Each stands in for the
// drawn prop of the same name, which shows until the parts have loaded.
import * as T from 'three'
import { b1Part } from '../../architecture/b1-parts'
import { tradeProps } from '../trade-props'

const modelled = (part: string, drawn: string) => () => {
  const g = new T.Group()
  if (!b1Part(g, part)) return tradeProps.get(drawn)!.clone()
  return g
}

export const sewingProps: Record<string, () => T.Object3D> = {
  swdresses: modelled('sw-dresses', 'dresses'), swrail: modelled('sw-rail', 'clothrail'),
  swhighstacks: modelled('sw-highstacks', 'highstacks'), swstackshelf: modelled('sw-stackshelf', 'stackshelf'),
  swboltshelf: modelled('sw-boltshelf', 'boltshelf'), swleanbolts: modelled('sw-leanbolts', 'leanbolts'),
}
