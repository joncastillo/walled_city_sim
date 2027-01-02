import type { Object3D } from 'three'
import { suspend } from '../../../../../engine/cloth'
import { windowRack, type Mount } from '../../../../components/architecture/window-drying'
import type { Blocks } from './surfaces'
import racks from './data/window-drying.json'

export type DryingPlace = Mount & { id: string, lot: string, floor: number }

// The pinned strip includes the pegs. Keep a wet hem within 60 mm of rest under wind.
export function hangWindowWash(root: Object3D) {
  for (const part of root.children) if (part.name.includes(' linen/')) suspend(part,0,1,.119,.0014,1.35)
}

export function windowDrying(out: Blocks, include: ((id: string) => boolean) | undefined, fine: boolean,
  places: DryingPlace[] = racks) {
  for (const row of places) {
    if (include && !include(row.lot)) continue
    const frame = out.at('thin',row.at), fabric = out.at('linen',row.at)
    windowRack(frame,fabric,row,fine)
    const label = row.lot+' '+row.floor+'/F window drying '+row.kind+', inferred'
    for (const batch of [frame,fabric]) batch.mark(row.id,row.at,row.y,row.kind==='rack' ? label+' (braced)' : label)
  }
}
