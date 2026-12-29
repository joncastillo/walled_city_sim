import * as T from 'three'
import { washerWoman } from '../../../../components/characters/people/washer'
import { washingPlace } from './washing-place'
import { tag } from '../../../../../engine/tag'
import { washOut } from './plan'
import { wallFinish } from '../../../../materials/wall-finish'
import { windowDisplay } from './window-display'

// Extras for the clinic studies: the washer at the standpipe (cutout clinic-2) and the casts and tooth cards in the left
// window (clinic-3). Positions are in street metres.

function washer() {
  const woman = washerWoman()
  woman.model.position.set(16.28, 0, 5.5 + washOut)
  woman.model.rotation.y = Math.PI
  woman.model.userData.live = true
  return woman
}

// The pavement and the sunk washing trough, after P05: cracked raised concrete running out from the clinic's step,
// the trough set into it with a kerb round a rusty wet floor.
function pavement() {
  const g = new T.Group()
  const concrete = wallFinish('cement', 47, '#e4ddcc', 1.1)
  const slab = (x0: number, x1: number, z0: number, z1: number, top: number, finish: T.Material) => {
    const m = new T.Mesh(new T.BoxGeometry(x1 - x0, top + .02, z1 - z0), finish)
    m.position.set((x0 + x1) / 2, (top - .02) / 2, (z0 + z1) / 2)
    m.receiveShadow = true
    g.add(m)
  }
  const west = 14.82, east = 17.18, north = 5.28 + washOut, south = 6.62 + washOut, end = south + .55
  slab(12.1, west, 5.16, end, .1, concrete)
  slab(east, 18.2, 5.16, end, .1, concrete)
  slab(west, east, 5.16, north, .1, concrete)
  slab(12.1, 18.2, end, end + .22, .05, concrete)
  g.add(washingPlace(west, east, north, south, end, concrete))
  return g
}

export function laneClinic(low: boolean) {
  const g = new T.Group()
  g.add(tag(pavement(), 'shop-dentist-doorstep'))
  const woman = washer(), at = new T.Vector3()
  g.add(tag(windowDisplay(low), 'shop-dentist-casts'), tag(woman.model, 'shop-washer-woman'))
  g.userData.tickers = [(time: number, dt: number, eye: T.Vector3) => {
    if (woman.model.getWorldPosition(at).distanceToSquared(eye) < 100) woman.update(time, dt, eye)
  }]
  // Posed once before anyone is near, so she is never seen standing to attention.
  woman.update(0, .5, at.set(0, -100, 0))
  return g
}
