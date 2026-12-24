// The 7/F operating room's own fittings (world/kowloon/buildings/mei-building/rooms/operating-room). Each takes the
// place of a simpler drawn prop, in that prop's own frame.
import type * as T from 'three'
import { cupboard } from './cupboard'
import { bracketBasin, frames, pedestalSink, screen, window } from './fittings'
import { lamp } from './lamp'
import { drip, forcepsTray, trolley } from './trolley'

export const theatreProps: Record<string, () => T.Object3D> = {
  orlamp: lamp,
  ortrolley: trolley,
  orforceps: forcepsTray,
  ordrip: drip,
  orscreen: screen,
  orsink: pedestalSink,
  orbasin: bracketBasin,
  orwindow: () => window(false),
  orshelfwindow: () => window(true),
  orframes: frames,
  orcupboard: cupboard,
}
