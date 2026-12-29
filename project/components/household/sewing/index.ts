// The sewing workshop's cloth and fittings, modelled by tools/blender/b1/sewing.py. Each stands in for the
// drawn prop of the same name, which shows until the parts have loaded.
import * as T from 'three'
import { b1Part } from '../../architecture/b1-parts'
import { tradeProps } from '../trade-props'
import { wearPart } from './wear'
import { drapeShade } from './shade'

const modelled = (part: string, drawn: string) => () => {
  const g = new T.Group()
  // Until the parts have loaded, the drawn prop where there is one.
  if (!b1Part(g, part)) return tradeProps.get(drawn)?.clone() ?? g
  if (part === 'sw-awning') drapeShade(g)
  wearPart(g, part)
  return g
}

const parts = Object.fromEntries(([['swmachine', 'machine'], ['swstool', 'stool'], ['swcuttingtable', 'cuttingtable'], ['swsewbench', 'sewbench'],
  ['swdrawers', 'drawers'], ['swcupboard', 'cupboard'], ['swtvshelf', 'tvshelf'], ['swcartons', 'cartons'], ['swsacks', 'sacks'], ['swawning', 'awning'],
  ['swspoolrack', 'spoolrack'], ['swpatternladder', 'patternladder'], ['swhatchwin', 'hatchwin'], ['swceilfan', 'ceilfan'], ['swtubelight', 'tubelight']] as const)
  .map(([kind, drawn]) => [kind, modelled('sw-' + drawn, drawn)]))

export const sewingProps: Record<string, () => T.Object3D> = {
  swdresses: modelled('sw-dresses', 'dresses'), swrail: modelled('sw-rail', 'clothrail'),
  // The rail at the far end of the west wall, mirrored so its garments also face down the room.
  swrailfar: () => { const g = modelled('sw-rail', 'clothrail')(); g.children.forEach(part => part.scale.x = -1); return g },
  swhighstacks: modelled('sw-highstacks', 'highstacks'), swstackshelf: modelled('sw-stackshelf', 'stackshelf'),
  swboltshelf: modelled('sw-boltshelf', 'boltshelf'), swleanbolts: modelled('sw-leanbolts', 'leanbolts'),
  // The brothel's dome-glass clock serves here too (tools/blender/b1/brothel-small.py).
  swclock: modelled('br-clock', 'wallclock'), ...parts,
}
