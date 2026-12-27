import * as T from 'three'
import type { Area } from './areas'

// Builds a tall building a storey at a time, for a device that cannot hold all of it (engine/areas.ts). Its shell
// always stands: the outer walls, the slabs and the roof. The inside of each storey is an area of its own, which is
// built when the player comes near and let go again.
//
// A building gives this and needs nothing else for phones. See agentic_workflows/subtasks/_workflow_shared_build-by-floor.md.
export type Storeyed = {
  id: string
  name: string
  lot: { west: number, east: number, north: number, south: number }
  // The storeys above the ground are 1 to 'top', which may be the roof. The ground is part of storey 1.
  top: number
  floorY(n: number): number
  // Everything on one storey, finished and lit. It must not need another storey, and may be called again.
  build(n: number): T.Group
  // Which part of the building a piece belongs to. An 'unseen' one stands where nobody can come or look.
  part(piece: T.Object3D, n: number): 'shell' | 'inside' | 'unseen'
}

// Metres to a storey at which it is built. The storeys next to the player's own are nearer than this, so she never sees
// one missing up or down the stairs.
const near = 3
// She counts as on a storey from this far below its floor: the last step of the stair.
const step = .2

export const storeyId = (building: Storeyed, n: number) => building.id + '/' + n

// The areas of a building. 'sizes' has the megabytes of each, as measured by tools-project/check-areas.mjs.
type StoreyArea = Area & { name: string, building: Storeyed, storey: number }
export function storeyAreas(building: Storeyed, sizes: Record<string, number>): StoreyArea[] {
  const { lot, floorY, top } = building
  return Array.from({ length: top }, (_, i) => {
    const storey = i + 1, id = storeyId(building, storey)
    const low = floorY(storey) - step, high = storey === top ? Infinity : floorY(storey + 1) - step
    return {
      id, name: building.name + ' ' + storey + '/F', mb: sizes[id] ?? 0, near, building, storey,
      away: (x, z, y) => Math.hypot(Math.max(lot.west - x, 0, x - lot.east), Math.max(lot.north - z, 0, z - lot.south),
        // Exactly at the top is the next storey.
        y >= high ? Math.max(y - high, 1e-3) : Math.max(low - y, 0)),
    }
  })
}

// Builds one storey and keeps one part of it. Nothing else holds the rest, so the browser takes that memory back. Wait
// for a moment (setTimeout) before the next storey, as it only does so between two pieces of work.
export function storeyPart(building: Storeyed, n: number, part: 'shell' | 'inside') {
  const built = building.build(n), kept = new T.Group()
  built.updateMatrixWorld(true)
  for (const piece of [...built.children]) if (building.part(piece, n) === part) kept.add(piece)
  kept.userData.building = building.id
  return kept
}
