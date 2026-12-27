// The 7/F operating room's own fittings (world/kowloon/buildings/mei-building/rooms/operating-room). Each takes the
// place of a simpler drawn prop, in that prop's own frame.
import type * as T from 'three'
import { casement } from './casement'
import { cupboard } from './cupboard'
import { drip } from './drip-bottle'
import { bracketBasin, frames, pedestalSink, screen } from './fittings'
import { cylinder, pedalBin } from './gear'
import { coatAndApron, dryingGloves } from './garments'
import { lamp } from './lamp'
import { linenShelves, mopBucket, steriliserTable } from './scullery'
import { forcepsTray, trolley } from './trolley'

export const theatreProps: Record<string, () => T.Object3D> = {
  orlamp: lamp,
  ortrolley: trolley,
  orforceps: forcepsTray,
  ordrip: drip,
  orscreen: screen,
  orsink: pedestalSink,
  orbasin: bracketBasin,
  orwindow: () => casement(false),
  orshelfwindow: () => casement(true),
  orframes: frames,
  orcupboard: cupboard,
  orcylinder: cylinder,
  orbin: pedalBin,
  orcoat: coatAndApron,
  orgloves: dryingGloves,
  orsteriliser: steriliserTable,
  ormop: mopBucket,
  orlinen: linenShelves,
}
